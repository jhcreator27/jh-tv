/* Explicit local release generator. It never uploads or writes to production. */
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function runtimeValidators(){
 const info=await fs.readFile(path.join(ROOT,'js/main/01-informazione.js'),'utf8'),fp=await fs.readFile(path.join(ROOT,'js/main/04-format-pages.js'),'utf8');
 const block=info.slice(info.indexOf('/* Speciale 2026:'),info.indexOf('/* Redazione JH NEWS.'));const fpBlock=fp.slice(0,fp.indexOf('let FP_DATA='));
 const c=vm.createContext({Date,URL,Math,console});vm.runInContext(block+'\nthis.validateSpecial=sp2026Validate;\n'+fpBlock+'\nthis.validatePresepe=fpValidate;',c);
 return{special:c.validateSpecial,presepe:c.validatePresepe};
}
function ensure(condition,reason){if(!condition)throw Error(reason)}
export async function inspectLocal(file){
 const st=await fs.stat(file),h=createHash('sha256');for await(const b of createReadStream(file))h.update(b);
 const p=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8'})),v=p.streams.find(x=>x.codec_type==='video'),a=p.streams.find(x=>x.codec_type==='audio');
 ensure(p.format.format_name.includes('mp4')&&v?.codec_name==='h264'&&v.width===1280&&v.height===720&&v.r_frame_rate==='25/1'&&a?.codec_name==='aac'&&Number(a.sample_rate)===48000&&a.channels===2,'Codec/formato non conforme: '+path.basename(file));
 const f=await fs.open(file,'r');try{const first=Buffer.alloc(64),{bytesRead}=await f.read(first,0,64,0);ensure(bytesRead===64,'MP4 troppo breve');return{bytes:st.size,sha256:h.digest('hex'),durationMs:Math.round(Number(p.format.duration)*1000),first}}finally{await f.close()}
}
export async function prepareBootstrap({draft,formats,assetsDir,base='https://jhtv.eu/',fetcher=fetch,localInspector=inspectLocal,clock=()=>new Date()}){
 const dest=new URL(base);ensure(dest.protocol==='https:'&&!dest.username&&!dest.password&&!dest.search&&!dest.hash&&dest.pathname.endsWith('/'),'Base HTTPS esplicita e terminante / richiesta');
 const v=await runtimeValidators(),start=clock().toISOString();
 const snapshot=s=>({...draft,status:'published',updatedAt:s,publishedAt:s,assetPreflight:{method:'HEAD+Range',checkedAt:s,count:draft.chapters?.length}});
 const plan=snapshot(start);ensure(v.special(plan,Date.parse(start)),'Draft Speciale non valido per orario, budget, diritti o file');
 const docId='sotto-la-stessa-stella-2026-12-31',doc=formats?.episodes?.find(x=>x.id===docId);ensure(doc,'Presepe reale non presente nel manifest esistente');
 const presepe={version:formats.version,updatedAt:formats.updatedAt,episodes:[doc]};ensure(v.presepe(presepe,Date.parse(start))?.episodes?.some(x=>x.id===docId),'Presepe esistente non supera il suo validatore');
 // All assets must have genuine local QC metadata and matching remote HEAD/Range.
 // Do not fetch the full remote file on a server that ignores Range.
 for(const c of plan.chapters){
  const local=await localInspector(path.join(assetsDir,c.id+'.mp4'));ensure(local.bytes===c.bytes&&local.sha256===c.sha256&&local.durationMs===c.durationMs,'Metadata locale divergente: '+c.id);
  const u=new URL('media/speciale2026/'+c.id+'.mp4',dest).href;
  const head=await fetcher(u,{method:'HEAD',cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)});
  ensure(head.ok&&/^video\/mp4(?:;|$)/i.test(head.headers.get('content-type')||'')&&Number(head.headers.get('content-length'))===c.bytes,'HEAD remoto 200/mp4/bytes fallito: '+c.id);
  const range=await fetcher(u,{headers:{Range:'bytes=0-63'},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(range.status!==206||range.headers.get('content-range')!=='bytes 0-63/'+c.bytes||Number(range.headers.get('content-length'))!==64){await range.body?.cancel?.();throw Error('Range 206 non valido: '+c.id)}
  const actual=Buffer.from(await range.arrayBuffer());ensure(actual.length===64&&actual.equals(local.first),'Byte iniziali remoti divergenti: '+c.id);
 }
 const final=clock().toISOString(),manifest=snapshot(final);ensure(v.special(manifest,Date.parse(final)),'Manifest finale non valido (orario o timestamp cambiati)');
 const data={special:manifest,presepe};const js='/* Verified static Speciale snapshot; generated only after complete release preflight. */\nwindow.JHSpeciale2026Bootstrap=Object.freeze('+JSON.stringify(data).replace(/</g,'\\u003c')+');\n';
 return{manifest,presepe,js};
}
async function cli(){
 const args=Object.fromEntries(process.argv.slice(2).reduce((a,v,i,arr)=>i%2?a:[...a,[v,arr[i+1]]],[]));
 ensure(args['--draft']&&args['--formats']&&args['--assets-dir']&&args['--manifest-out']&&args['--bootstrap-out'],'Uso --draft <json> --formats <manifest> --assets-dir <path> --manifest-out <path> --bootstrap-out <path> [--base https://.../]');
 const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
 const result=await prepareBootstrap({draft:await read(args['--draft']),formats:await read(args['--formats']),assetsDir:args['--assets-dir'],base:args['--base']||'https://jhtv.eu/'});
 await fs.mkdir(path.dirname(args['--manifest-out']),{recursive:true});await fs.writeFile(args['--manifest-out'],JSON.stringify(result.manifest,null,2)+'\n');await fs.writeFile(args['--bootstrap-out'],result.js);
 console.log('Preflight completo: '+result.manifest.chapters.length+' MP4 HEAD/Range e QC metadata concordanti. Snapshot e manifest scritti in locale; nessun upload. Rigenerare cache e testare prima di pubblicare.');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)cli().catch(e=>{console.error(e.message);process.exitCode=1});
