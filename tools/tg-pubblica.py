#!/usr/bin/env python3
"""Prepara una edizione JH NEWS originale, già revisionata e autorizzata.
Uso: python3 tools/tg-pubblica.py --video /path/export.mp4 --slot mattina
      --date 2026-12-27 --title "TG Mattina · 27 dicembre" [--verified-at ISO]
Non contatta servizi né pubblica: genera la sola cartella media/tg pronta per
un commit atomico. Non cancella articoli, file personali o storia Git.
"""
import argparse,json,re,subprocess,datetime,pathlib,os,tempfile
from zoneinfo import ZoneInfo
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/"media"/"tg"; MAN=OUT/"editions.json"
SLOTS={"mattina":180,"giorno":180,"sera":180,"riepilogo":300,"news":180,"straordinaria":180}
NAME=re.compile(r"^\d{4}-\d{2}-\d{2}-(?:mattina|giorno|sera|riepilogo|news|straordinaria)-\d{6}\.mp4$")
def probe(p):
 data=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration:stream=codec_type,width,height","-of","json",str(p)]))
 streams=data["streams"];duration=float(data["format"]["duration"])
 if not any(x["codec_type"]=="audio" for x in streams):raise ValueError("Manca la voce/audio")
 if not any(x["codec_type"]=="video" for x in streams):raise ValueError("Manca la traccia video")
 return duration
def main():
 a=argparse.ArgumentParser();a.add_argument("--video",required=True);a.add_argument("--slot",required=True,choices=SLOTS);a.add_argument("--date",required=True);a.add_argument("--title",required=True);a.add_argument("--verified-at");args=a.parse_args()
 now=datetime.datetime.now(ZoneInfo("Europe/Rome")); day=datetime.date.fromisoformat(args.date)
 if day!=now.date():raise ValueError("Si pubblicano solo edizioni del giorno italiano corrente")
 ts=datetime.datetime.fromisoformat(args.verified_at) if args.verified_at else now
 if ts.tzinfo is None or ts>now+datetime.timedelta(minutes=1):raise ValueError("Data verifica non valida")
 src=pathlib.Path(args.video).resolve(); dur=probe(src)
 if not 5<=dur<=SLOTS[args.slot]:raise ValueError("Durata incompatibile con la fascia: non troncare un servizio")
 OUT.mkdir(parents=True,exist_ok=True)
 name=f"{day}-{args.slot}-{now:%H%M%S}.mp4";dest=OUT/name
 if dest.exists():raise ValueError("File già presente: non sovrascrivere")
 with tempfile.NamedTemporaryFile(suffix=".mp4",dir=OUT,delete=False) as t:tmp=pathlib.Path(t.name)
 try:
  subprocess.run(["ffmpeg","-v","error","-y","-i",str(src),"-vf","scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,setsar=1","-c:v","libx264","-preset","veryfast","-b:v","230k","-maxrate","280k","-bufsize","560k","-r","24","-pix_fmt","yuv420p","-c:a","aac","-b:a","48k","-ac","1","-movflags","+faststart",str(tmp)],check=True)
  outdur=probe(tmp)
  if abs(outdur-dur)>0.25 or tmp.stat().st_size>13_000_000:raise ValueError("Esportazione non conforme")
  existing=json.loads(MAN.read_text()) if MAN.exists() else {"version":1,"editions":[]}
  if existing.get("version")!=1 or not isinstance(existing.get("editions"),list):raise ValueError("Manifesto non valido")
  keep=[e for e in existing["editions"] if e.get("date")==str(day) and e.get("slot")!=args.slot]
  # Pubblicazione atomica: dal momento del commit tutte le risorse sono allineate.
  keep.append(dict(date=str(day),slot=args.slot,file=name,duration=round(outdur,3),verifiedAt=ts.isoformat(),title=args.title[:120]))
  os.replace(tmp,dest)
  manifest_tmp=MAN.with_suffix(".json.tmp");manifest_tmp.write_text(json.dumps({"version":1,"editions":keep},ensure_ascii=False,indent=2)+"\n");os.replace(manifest_tmp,MAN)
  keep_names={e["file"] for e in keep};removed=[]
  # Solo i file automatici con il nome previsto, mai altri media o articoli.
  for f in OUT.iterdir():
   if f.is_file() and NAME.fullmatch(f.name) and f.name not in keep_names:
    removed.append(f.name);f.unlink()
  print(json.dumps({"file":name,"duration":outdur,"bytes":dest.stat().st_size,"removed":removed,"manifest":"media/tg/editions.json"},ensure_ascii=False))
 finally:
  if tmp.exists():tmp.unlink()
if __name__=="__main__":main()
