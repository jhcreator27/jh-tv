import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export function openDB(path=':memory:'){
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true,mode:0o700});
 const db=new DatabaseSync(path);db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS channels(id TEXT PRIMARY KEY,name TEXT NOT NULL,number INTEGER NOT NULL UNIQUE,genre TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS videos(id TEXT PRIMARY KEY,title TEXT NOT NULL,subtitle TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',creator TEXT NOT NULL DEFAULT '',categories TEXT NOT NULL DEFAULT '[]',duration INTEGER NOT NULL DEFAULT 0 CHECK(duration>=0),original INTEGER NOT NULL DEFAULT 0,rights TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS favorites(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,video_id));
 CREATE TABLE IF NOT EXISTS schedules(id INTEGER PRIMARY KEY,channel_id TEXT NOT NULL REFERENCES channels(id),video_id TEXT NOT NULL REFERENCES videos(id),starts_at TEXT NOT NULL,ends_at TEXT NOT NULL,CHECK(ends_at>starts_at),UNIQUE(channel_id,starts_at));
 CREATE INDEX IF NOT EXISTS schedules_time ON schedules(channel_id,starts_at,ends_at);
 `);const channel=db.prepare('INSERT INTO channels(id,name,number,genre) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,number=excluded.number,genre=excluded.genre');
 for(const c of [['jhtv','JH TV',1,'Intrattenimento'],['azione','JH AZIONE',2,'Film d’azione'],['news','JH NEWS',3,'Informazione'],['avventura','JH AVVENTURA',4,'Film d’avventura']])channel.run(...c);return db
}
export function importCatalog(db,items){if(!items.length)throw Error('Importazione annullata: nessun contenuto autorizzato nel file.');const put=db.prepare(`INSERT INTO videos(id,title,subtitle,description,creator,categories,duration,original,rights,active) VALUES(?,?,?,?,?,?,?,?,?,1)
 ON CONFLICT(id) DO UPDATE SET title=excluded.title,subtitle=excluded.subtitle,description=excluded.description,creator=excluded.creator,categories=excluded.categories,duration=excluded.duration,original=excluded.original,rights=excluded.rights,active=1`);
 db.exec('BEGIN IMMEDIATE');try{db.exec('UPDATE videos SET active=0');for(const v of items)put.run(v.id,v.title,v.subtitle||'',v.description||'',v.creator||'',JSON.stringify(v.categories||[]),v.duration||0,v.original?1:0,v.rights);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}return items.length}
export function listCatalog(db){return db.prepare('SELECT id,title,subtitle,description,creator,categories,duration,original FROM videos WHERE active=1 ORDER BY original DESC,title COLLATE NOCASE').all().map(v=>({...v,categories:JSON.parse(v.categories),original:!!v.original}))}
