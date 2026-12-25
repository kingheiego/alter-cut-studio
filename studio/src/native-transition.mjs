import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
import {defaultOptionalMediaRoot} from './edition-runtime.mjs';
const root=defaultOptionalMediaRoot('ALTER_NATIVE_MEDIA','native-transitions');
export async function nativeSources(rootDir){
 const index=JSON.parse(await fs.readFile(path.join(rootDir,'private-previews/native-sources.json'),'utf8').catch(e=>{if(e.code==='ENOENT')return '{}';throw e}));
 async function verify(record){
  const folder=await fs.realpath(root);
  const file=await fs.realpath(path.resolve(folder,record.file));
  if(!file.startsWith(folder+path.sep)||!/\.(mov|mp4)$/.test(file))throw Error('4K 原件路徑無效');
  const hash=createHash('sha256');
  for await(const b of createReadStream(file))hash.update(b);
  if(hash.digest('hex')!==record.sha)throw Error('4K 原件內容已變更');
  return file;
 }
 return async item=>{
  const r=index[item?.sourceSha];
  if(!r)throw Error(`「${item?.name||'此轉場'}」未連接原生 4K 原件，請重新連接素材或改選 1080p。`);
  try{return {...r,src:await verify(r),maskSrc:r.mask&&await verify(r.mask)}}
  catch{throw Error(`請重新連接並核對「${item.name}」的 4K 原件。`)}
 };
}
export async function nativeFrames(record,seam,dir,index,portrait,maskOnly=false){
 const {first=0}=record,count=seam.reveal.count||seam.reveal.frames.length;
 if(!maskOnly&&(record.count!==count||!!record.mask!==seam.reveal.masked))throw Error('4K 轉場格數或遮罩不符');
 const prefix=`native-${index}-`,turn=portrait?',transpose=clock':'';
 async function raster(source,mask){
  const dest=prefix+(mask?'m-':'');
  const trim=`trim=start_frame=${first}:end_frame=${first+count},setpts=PTS-STARTPTS`;
  const graph=mask?`[0:v]${trim},format=gray,negate,split[a][b];[a][b]alphamerge,format=rgba${turn}`:`[0:v]${trim},format=gbrap,unpremultiply=inplace=1,format=rgba${turn}`;
  await run('ffmpeg',['-nostdin','-v','error','-y','-protocol_whitelist','file,pipe','-i',source,'-filter_complex',graph,'-fps_mode','passthrough','-threads','3','-compression_level','1','-start_number','0',path.join(dir,dest+'%03d.png')],{timeout:360000});
  await Promise.all(Array.from({length:count},(_,k)=>fs.access(path.join(dir,dest+String(k).padStart(3,'0')+'.png'))));
 }
 if(!maskOnly)await raster(record.src,false);
 if(maskOnly||record.maskSrc)await raster(maskOnly?record.src:record.maskSrc,true);
 return {prefix,maskOnly,count};
}
