import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {defaultOptionalMediaRoot} from './edition-runtime.mjs';
export const personalRoot=defaultOptionalMediaRoot('ALTER_PERSONAL_MEDIA','personal-media');
export function readPersonal(){
 const f=path.join(personalRoot,'index.json');if(!fs.existsSync(f))return [];
 return parseIndex(fs.readFileSync(f,'utf8'));
}
function parseIndex(raw){
 return JSON.parse(raw).filter(a=>/^local-[a-f0-9]{16}$/.test(a.id)&&/^[\w-]+\.(mp4|mov|wav)$/i.test(a.file)).map(({alsoFrom,sha256,...a})=>a);
}
export async function readPersonalAsync(){
 try{return parseIndex(await fs.promises.readFile(path.join(personalRoot,'index.json'),'utf8'))}
 catch(e){if(e.code==='ENOENT')return [];throw e}
}
