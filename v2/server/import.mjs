import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDB,importCatalog} from './db.mjs';
import {catalogFromCSV} from '../assets/catalog.mjs';
const path=process.argv[2];if(!path)throw Error('Uso: node v2/server/import.mjs libreria.csv');
const items=catalogFromCSV(readFileSync(path,'utf8'));
const db=openDB(process.env.JHTV_DB||resolve(dirname(fileURLToPath(import.meta.url)),'../data/jhtv.sqlite'));
console.log('Contenuti autorizzati importati:',importCatalog(db,items));db.close();
