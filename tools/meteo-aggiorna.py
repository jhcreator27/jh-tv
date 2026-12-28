#!/usr/bin/env python3
"""Dati pubblici: DWD MOSMIX, osservazioni METAR NOAA/AWC, NOAA GFS-Wave e DPC.
Nessuna chiave, nessun accesso a servizi a pagamento. Output editoriale derivato."""
import argparse, concurrent.futures, datetime as dt, html, io, json, math, re, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET, zipfile
from pathlib import Path
from zoneinfo import ZoneInfo
UTC=dt.timezone.utc; ROME=ZoneInfo("Europe/Rome")
DWD="https://opendata.dwd.de/weather/local_forecasts/mos/MOSMIX_L/single_stations/"
AWC="https://aviationweather.gov/api/data/metar"
DPC="https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/"
DPC_RAW="https://raw.githubusercontent.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/master/files/"
NOAA="https://noaa-gfs-bdp-pds.s3.amazonaws.com/"
# Stazioni DWD MOSMIX documentate nel catalogo ufficiale. Le province non sono
# punti meteo: indichiamo il luogo della stazione e non calcoliamo valori fittizi.
STATIONS=[
 ("palermo","Palermo","Punta Raisi","16405","LICJ","sicilia",38.176,13.091),
 ("trapani","Trapani","Birgi","16429","LICT","sicilia",37.911,12.488),
 ("agrigento","Agrigento","Porto Empedocle","P0531",None,"sicilia",37.283,13.533),
 ("entroterra","Entroterra siciliano","Prizzi","16434","LICX","sicilia",37.717,13.433),
 ("caltanissetta","Provincia di Caltanissetta","Gela","16453",None,"sicilia",37.083,14.217),
 ("ragusa","Ragusa","Ragusa","P0518",None,"sicilia",36.917,14.717),
 ("siracusa","Siracusa","Siracusa","16464",None,"sicilia",37.067,15.283),
 ("catania","Catania","Fontanarossa","16460","LICC","sicilia",37.467,15.064),
 ("messina","Messina","Messina","16420","LICF","sicilia",38.200,15.550),
 ("lipari","Eolie","Lipari, settore sud-est","E3915",None,"sicilia",38.517,15.0),
 ("pantelleria","Pantelleria","Pantelleria","E3712",None,"sicilia",37.0,12.0),
 ("aosta","Valle d’Aosta","Aosta","16054",None,"nord",45.733,7.35),
 ("torino","Piemonte","Torino","16059","LIMF","nord",45.217,7.65),
 ("milano","Lombardia","Milano Linate","16080","LIML","nord",45.45,9.283),
 ("genova","Liguria","Genova","16120","LIMJ","nord",44.417,8.85),
 ("bolzano","Trentino-Alto Adige","Bolzano","16020","LIPB","nord",46.467,11.333),
 ("venezia","Veneto","Venezia","16105","LIPZ","nord",45.5,12.333),
 ("trieste","Friuli Venezia Giulia","Trieste","16110","LIVT","nord",45.65,13.75),
 ("bologna","Emilia-Romagna","Bologna","16140","LIPE","nord",44.533,11.3),
 ("firenze","Toscana","Firenze","16170","LIRQ","centro",43.8,11.2),
 ("perugia","Umbria","Perugia","16181","LIRZ","centro",43.083,12.5),
 ("ancona","Marche","Falconara","16191","LIPY","centro",43.617,13.367),
 ("roma","Lazio","Roma Ciampino","16239","LIRA","centro",41.783,12.583),
 ("aquila","Abruzzo","L’Aquila","16226",None,"centro",42.367,13.317),
 ("campobasso","Molise","Campobasso","16252","LIBS","sud",41.567,14.65),
 ("napoli","Campania","Napoli","16289","LIRN","sud",40.85,14.3),
 ("bari","Puglia","Bari","16270","LIBD","sud",41.133,16.783),
 ("potenza","Basilicata","Potenza","16300","LIBZ","sud",40.633,15.8),
 ("lamezia","Calabria","Lamezia Terme","16362","LICA","sud",38.9,16.25),
 ("cagliari","Sardegna","Cagliari","16560","LIEE","sud",39.25,9.05)]
SEA=[("tirreno","Tirreno al largo di Palermo",38.5,13.5),("canale","Canale di Sicilia",36.75,14.5),("ionio","Ionio a est della Sicilia",37.5,16.0),("sardegna","Mare di Sardegna",39.5,7.5),("ligure","Mar Ligure",43.8,9.0),("adriatico","Adriatico centrale",43.4,14.3)]
NS={"k":"http://www.opengis.net/kml/2.2","d":"https://opendata.dwd.de/weather/lib/pointforecast_dwd_extension_V1_0.xsd"}
UA="JH NEWS Meteo/1.0 (https://jhtv.eu/)"
def iso(t):return t.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00","Z")
def parse(t):return dt.datetime.fromisoformat(t.replace("Z","+00:00"))
def get(url,limit=9_000_000,headers=None):
 req=urllib.request.Request(url,headers={"User-Agent":UA,**(headers or {})})
 with urllib.request.urlopen(req,timeout=18) as r:
  data=r.read(limit+1)
  if len(data)>limit:raise ValueError("Risposta troppo grande")
  return data
def rnd(x,n=1):return round(x,n) if x is not None and math.isfinite(x) else None
def valid_num(x,a,b):return isinstance(x,(int,float)) and math.isfinite(x) and a<=x<=b
def mf(x):return float(x) if x not in ("-","") else None
def forecast(data,now):
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  m=z.namelist()[0]
  if z.getinfo(m).file_size>8_000_000:raise ValueError("KMZ troppo grande")
  root=ET.fromstring(z.read(m))
 issue=root.findtext(".//d:IssueTime",namespaces=NS)
 if not issue or parse(issue)>now+dt.timedelta(minutes=5) or now-parse(issue)>dt.timedelta(hours=24):raise ValueError("Previsione scaduta/non valida")
 times=[parse(i.text) for i in root.findall(".//d:TimeStep",NS)]
 fields={f.attrib["{"+NS["d"]+"}elementName"]:f.find("d:value",NS).text.split() for f in root.findall(".//d:Forecast",NS)}
 def val(k,i):
  a=fields.get(k,[]);return mf(a[i]) if i<len(a) else None
 def frame(i):
  t=val("TTT",i);w=val("FF",i);p=val("RR1c",i);n=val("N",i);dd=val("DD",i);ww=val("ww",i);pr=val("R101",i)
  return {"at":iso(times[i]),"temp":rnd(t-273.15) if t is not None and valid_num(t,200,340) else None,"wind":rnd(w*3.6) if valid_num(w,0,100) else None,"dir":rnd(dd,0) if valid_num(dd,0,360) else None,"precip":rnd(p) if valid_num(p,0,500) else None,"prob":rnd(pr,0) if valid_num(pr,0,100) else None,"cloud":rnd(n,0) if valid_num(n,0,100) else None,"ww":int(ww) if valid_num(ww,0,99) else None}
 hs=[frame(i) for i,t in enumerate(times) if now-dt.timedelta(hours=1)<=t<=now+dt.timedelta(hours=150)]
 if not hs:raise ValueError("Orari mancanti")
 days=[]
 for n in range(6):
  day=(now.astimezone(ROME).date()+dt.timedelta(days=n)).isoformat()
  h=[v for v in hs if parse(v["at"]).astimezone(ROME).date().isoformat()==day]
  temps=[v["temp"] for v in h if v["temp"] is not None]
  if temps:
   # Min/max calcolate solo per le ore disponibili: oggi può essere parziale.
   # Cielo del giorno: media delle nuvole e fenomeno più intenso fra le 7 e le 20.
   luce=[v for v in h if 7<=parse(v["at"]).astimezone(ROME).hour<20] or h
   nubi=[v["cloud"] for v in luce if v["cloud"] is not None];ww=[v["ww"] for v in luce if v["ww"] is not None]
   vento=[v["wind"] for v in h if v["wind"] is not None];prob=[v["prob"] for v in h if v["prob"] is not None]
   days.append({"cloud":rnd(sum(nubi)/len(nubi),0) if nubi else None,"ww":max(ww) if ww else None,"wind":max(vento) if vento else None,"prob":max(prob) if prob else None,"date":day,"min":min(temps),"max":max(temps),"hours":len(temps),"precip":rnd(sum(v["precip"] for v in h if v["precip"] is not None)) if any(v["precip"] is not None for v in h) else None})
 return {"issued":iso(parse(issue)),"hours":[v for v in hs if parse(v["at"])<=now+dt.timedelta(hours=48)],"days":days}
def observations(now):
 ids=",".join(sorted(set(x[4] for x in STATIONS if x[4])))
 j=json.loads(get(AWC+"?"+urllib.parse.urlencode({"ids":ids,"format":"json"})))
 result={}
 for a in j:
  try:
   stamp=dt.datetime.fromtimestamp(a["obsTime"],UTC)
   if not now-dt.timedelta(hours=3)<=stamp<=now+dt.timedelta(minutes=5):continue
   if not valid_num(a.get("temp"),-70,60):continue
   x={"at":iso(stamp),"temp":a["temp"],"wind":rnd(a["wspd"]*1.852) if valid_num(a.get("wspd"),0,200) else None,"dir":a.get("wdir") if valid_num(a.get("wdir"),0,360) else None,"cover":a.get("cover",""),"wx":str(a.get("wxString",""))[:30]}
   if a["icaoId"] not in result or stamp>parse(result[a["icaoId"]]["at"]):result[a["icaoId"]]=x
  except (KeyError,ValueError,TypeError):continue
 return result
def station(s,now,obs):
 key,region,place,code,icao,group,lat,lon=s
 p={"id":key,"region":region,"place":place,"group":group,"lat":lat,"lon":lon}
 try:p.update(forecast(get(f"{DWD}{code}/kml/MOSMIX_L_LATEST_{code}.kmz",250000),now))
 except Exception as e:print("DWD",key,str(e),file=sys.stderr)
 if obs.get(icao):p["observation"]=obs[icao]
 return p
def official_alert(now):
 page=get(DPC,4_000_000).decode("utf-8","replace")
 matches=re.findall(r"https?://raw\.githubusercontent\.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/master/files/\d{8}_\d{4}\.json",urllib.parse.unquote(html.unescape(page)))
 if not matches:raise ValueError("Bollettino ufficiale non identificato")
 url=matches[0];j=json.loads(get(url,1_000_000))
 day=re.search(r"(\d{8})_\d{4}\.json$",url).group(1);date=dt.datetime.strptime(day,"%Y%m%d").date()
 today=now.astimezone(ROME).date()
 def plain(s):
  return " ".join(html.unescape(re.sub(r"<[^>]*>"," ",s)).split())[:2500]
 days={}
 for k,n in [("today",0),("tomorrow",1)]:
  target=date+dt.timedelta(days=n)
  if target>=today and target<=today+dt.timedelta(days=1):
   txt=plain(j.get(k,{}).get("html_descrition",""))
   if txt:days[target.isoformat()]=txt
 return {"date":date.isoformat(),"title":str(j.get("name","Bollettino DPC"))[:100],"url":DPC,"data":url,"days":days}
def wave(now):
 import eccodes as e
 for base in [now.replace(minute=0,second=0,microsecond=0)-dt.timedelta(hours=i) for i in range(4,17)]:
  if base.hour%6:continue
  # GFS cycle chosen only when a matching forecast file really exists.
  fh=math.floor((now-base).total_seconds()/3600)
  url=f"{NOAA}gfs.{base:%Y%m%d}/{base:%H}/wave/gridded/gfswave.t{base:%H}z.global.0p25.f{fh:03d}.grib2"
  try:
   lines=get(url+".idx",200000).decode().splitlines();i=next(i for i,s in enumerate(lines) if ":HTSGW:surface:" in s)
   start=int(lines[i].split(":")[1]);end=int(lines[i+1].split(":")[1])-1
   b=get(url,2_000_000,{"Range":f"bytes={start}-{end}"})
   if len(b)!=end-start+1 or not b.startswith(b"GRIB") or not b.endswith(b"7777"):raise ValueError("GRIB non integro")
   g=e.codes_new_from_message(b)
   try:
    stamp=dt.datetime.strptime(str(e.codes_get(g,"validityDate"))+f'{int(e.codes_get(g,"validityTime")):04d}',"%Y%m%d%H%M").replace(tzinfo=UTC)
    if abs((stamp-now).total_seconds())>5400:raise ValueError("Validità onda non attuale")
    result=[]
    for key,name,lat,lon in SEA:
     q=e.codes_grib_find_nearest(g,lat,lon)[0];v=q["value"]
     if valid_num(v,0,30) and q["distance"]<35:result.append({"id":key,"name":name,"lat":q["lat"],"lon":q["lon"],"height":rnd(v,2)})
    return {"at":iso(stamp),"model":iso(base),"points":result}
   finally:e.codes_release(g)
  except Exception as er:print("NOAA",str(er),file=sys.stderr)
 raise ValueError("Nessuna previsione marina disponibile")
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--out",type=Path,default=Path("media/meteo/latest.json"));a=ap.parse_args();now=dt.datetime.now(UTC)
 old={}
 try:old=json.loads(a.out.read_text())
 except Exception:pass
 try:obs=observations(now)
 except Exception as e:print("METAR",e,file=sys.stderr);obs={}
 # Conservare solo dati precedenti ancora identificati per timestamp, mai
 # aggiornare artificialmente l'orario di una fonte in errore.
 prev={p.get("id"):p for p in old.get("stations",[])}
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:stations=list(pool.map(lambda s:station(s,now,obs),STATIONS))
 for p in stations:
  q=prev.get(p["id"],{})
  if not p.get("issued") and q.get("issued"):
   for k in ("issued","hours","days"):p[k]=q.get(k)
  if not p.get("observation") and q.get("observation"):p["observation"]=q["observation"]
 try:alerts=official_alert(now)
 except Exception as e:print("DPC",e,file=sys.stderr);alerts=old.get("alerts")
 try:sea=wave(now)
 except Exception as e:print("Mare",e,file=sys.stderr);sea=old.get("sea")
 data={"version":1,"retrieved":iso(now),"stations":stations,"alerts":alerts,"sea":sea}
 # Se tutte le fonti falliscono, il sito conserva soltanto lo snapshot precedente.
 if not any(p.get("issued") or p.get("observation") for p in stations) and not alerts and not sea:raise SystemExit("Nessuna fonte disponibile")
 a.out.parent.mkdir(parents=True,exist_ok=True);tmp=a.out.with_suffix(".tmp")
 tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n");tmp.replace(a.out)
 print("Meteo:",len([p for p in stations if p.get("hours")]),"previsioni,",len(obs),"osservazioni,",len((sea or {}).get("points",[])),"punti mare")
if __name__=="__main__":main()
