import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {randomUUID} from 'node:crypto';
import {normalizeLayers,normalizeCaptionStyle} from './model.mjs';
import {clipTransform} from './edit-geometry.mjs';
import {isBrand,imageOK,cleanDesign,colorList} from './brand-scenes.mjs';

const fail=message=>{throw new Error(message)};
function label(value){
  const s=typeof value==='string'?value.trim().normalize('NFC'):'';
  if(!s||s.length>80||/[\x00-\x1f]/.test(s))fail('請輸入 1 至 80 字的名稱');
  return s;
}

export function brandStore(state,validPreset){
  // 品牌庫跟部機，唔跟專案資料夾：所有 Alter Cut（無論用邊個資料夾開）都讀同一份。
  // 第一次讀取時，自動將舊資料夾內嘅品牌合併入機器共用檔（同 id 只保留一份），原檔保留不刪。
  const machineDir=process.env.ALTER_BRANDS_DIR||(process.platform==='darwin'?path.join(os.homedir(),'Library','Application Support','Alter Cut'):state);
  const file=path.join(machineDir,'brand-library.v1.json'),legacy=path.join(state,'brand-library.v1.json');
  let queue=Promise.resolve(),merged=false;
  async function readFile(f){
    try{
      const db=JSON.parse(await fs.readFile(f,'utf8'));
      if(db.schema!==1||!Array.isArray(db.brands)||!Number.isInteger(db.revision))fail('品牌資料格式不正確，已保留原檔');
      return db;
    }catch(e){if(e.code==='ENOENT')return {schema:1,revision:0,brands:[]};throw e}
  }
  async function read(){
    const db=await readFile(file);
    if(merged||legacy===file)return db;
    merged=true;
    const old=await readFile(legacy).catch(()=>({brands:[]}));
    const have=new Set(db.brands.map(b=>b.id));
    const add=old.brands.filter(b=>!have.has(b.id));
    if(!add.length)return db;
    const next={...db,revision:db.revision+1,brands:[...db.brands,...add]};
    await fs.mkdir(machineDir,{recursive:true});
    await fs.writeFile(file+'.next',JSON.stringify(next));await fs.rename(file+'.next',file);
    return next;
  }
  function entry(input){
    const {type,payload:p}=input;
    const name=label(input.name);
    if(!p||typeof p!=='object')fail('缺少資產內容');
    let payload,key='';
    if(type==='caption')payload=normalizeCaptionStyle(p);
    else if(type==='position')payload=clipTransform(p);
    else if(type==='palette')payload={colors:colorList(p.colors)};
    else if(['logo','background','reference','sticker'].includes(type)){
      if(!imageOK(p.image))fail('請選用小於 512 KB 的 PNG、JPEG 或 WebP');
      payload={image:p.image};
      if(type==='logo'){
        const {logoWidth,logoTone,logoBase,colors}=cleanDesign('kit-logo',p);
        payload={...payload,logoWidth,logoTone,logoBase,colors};
      }
    }else if(type==='favorite'||type==='layout'){
      if(!validPreset(p)&&!(isBrand(p.presetId)&&p.kind==='mofast'))fail('找不到此效果');
      const normalized=normalizeLayers([p])[0];
      const {presetId,duration,x,y,scale,rotate,opacity,behindPerson,props}=normalized;
      // Templates keep typography, not the previous project's footage.
      delete props.mediaId;props.slotMedia=[];
      if(props.mockup)props.mockup={...props.mockup,mediaId:''};
      if(props.ac)props.ac={...props.ac,pipSrc:''};
      if(isBrand(presetId)){
        props.design=cleanDesign(presetId,props.design);
        if(presetId!=='kit-background')delete props.design.image;
        delete props.design.pictures;
      }
      payload={kind:p.kind,presetId,label:name,duration,x,y,scale,rotate,opacity,behindPerson,props};
      if(p.studyId)payload.studyId=label(p.studyId);
      if(type==='favorite')key=`${p.kind}:${p.studyId||presetId}`;
    }else fail('不支援此類別');
    return {id:randomUUID(),type,key,name,series:String(input.series||'').trim().slice(0,50),category:String(input.category||'').trim().slice(0,48),payload};
  }
  async function run(input){
    const db=await read();
    if(input.revision!==db.revision)fail('品牌庫有更新，請重新選取後再試');
    const brand=db.brands.find(b=>b.id===input.brandId);
    if(input.op==='create'){
      const name=label(input.name);
      if(db.brands.some(b=>b.name.toLowerCase()===name.toLowerCase()))fail('品牌已存在');
      db.brands.push({id:randomUUID(),name,items:[]});
    }else{
      if(!brand)fail('請先選擇品牌');
      const existing=brand.items.find(x=>x.id===input.itemId);
      if(input.op==='save'){
        const item=entry(input);
        const old=item.key&&brand.items.find(x=>x.key===item.key);
        if(old&&!old.archived)return db;
        if(old)old.archived=false;
        else brand.items.push(item);
      }else if(existing&&input.op==='archive')existing.archived=true;
      else if(existing&&input.op==='restore')existing.archived=false;
      else if(existing&&input.op==='rename')existing.name=label(input.name);
      else fail('找不到此品牌下的項目');
    }
    db.revision++;
    const json=JSON.stringify(db);
    if(Buffer.byteLength(json)>32*1024*1024)fail('品牌庫已超出 32 MB，請縮小標誌');
    const tmp=file+'.'+randomUUID()+'.tmp';
    await fs.mkdir(machineDir,{recursive:true});
    await fs.writeFile(tmp,json,{flag:'wx',mode:0o600});
    await fs.rename(tmp,file);
    return db;
  }
  return {read,write(input){const result=queue.then(()=>run(input));queue=result.catch(()=>{});return result}};
}
