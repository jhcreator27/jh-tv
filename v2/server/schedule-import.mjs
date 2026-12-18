import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDB} from './db.mjs';
const path=process.argv[2];if(!path)throw Error('Uso: node v2/server/schedule-import.mjs palinsesto.json');
const rows=JSON.parse(readFileSync(path,'utf8'));if(!Array.isArray(rows)||!rows.length)throw Error('Serve un array non vuoto di programmi.');
const db=openDB(process.env.JHTV_DB||resolve(dirname(fileURLToPath(import.meta.url)),'../data/jhtv.sqlite'));
const format=s=>{if(typeof s!=='string'||!/(Z|[+-]\d{2}:\d{2})$/i.test(s)||!Number.isFinite(Date.parse(s)))throw Error('Data ISO 8601 con fuso orario obbligatoria.');return new Date(s).toISOString()};
db.exec('BEGIN IMMEDIATE');try{
 const check=db.prepare('SELECT id FROM videos WHERE id=? AND active=1');
 const overlap=db.prepare('SELECT id FROM schedules WHERE channel_id=? AND starts_at<? AND ends_at>? AND starts_at<>?');
 const put=db.prepare('INSERT INTO schedules(channel_id,video_id,starts_at,ends_at) VALUES(?,?,?,?) ON CONFLICT(channel_id,starts_at) DO UPDATE SET video_id=excluded.video_id,ends_at=excluded.ends_at');
 for(const r of rows){const a=format(r.starts_at),b=format(r.ends_at);if(a>=b||!check.get(r.video_id))throw Error('Intervallo o video non valido.');if(overlap.get(r.channel_id,b,a,a))throw Error('Sovrapposizione sul canale '+r.channel_id+' alle '+a);put.run(r.channel_id,r.video_id,a,b)}
 db.exec('COMMIT');console.log('Programmi importati:',rows.length)
}catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
