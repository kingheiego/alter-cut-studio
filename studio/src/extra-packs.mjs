import os from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {dropClip,placement,placeSound} from './edit-geometry.mjs';
import {itemName,packName,catName} from './pack-language.mjs';
import {validReveal,validAtlas,cleanReveal} from './visual-seam.mjs';
import {validTitleSpec} from './title-templates.mjs';
import {packView,packTitles} from './collections.mjs';

const ident=/^[a-z0-9][a-z0-9_-]{1,49}$/,kindExt={atlas:['.webp'],overlay:['.mp4','.mov'],seam:['.mp4','.mov'],matte:['.mp4','.mov'],media:['.mp4','.mov'],sound:['.wav','.mp3'],lut:['.cube'],title:['.json']};
const short=(s,n=160)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const languageMap=(v,max=160)=>Object.fromEntries(Object.entries(v||{}).filter(([k,s])=>['zh-Hant','en','ko','ja'].includes(k)&&short(s,max)));
const smbTransient=e=>['ENXIO','EBADF','EAGAIN','EINTR'].includes(e?.code);
async function smbRetry(fn,tries=3){for(let i=0;;i++){try{return await fn()}catch(e){if(!smbTransient(e)||i>=tries-1)throw e;await new Promise(r=>setTimeout(r,80*(i+1)))}}}
const digest=async f=>{
 const st=await smbRetry(()=>fs.stat(f));
 if(st.size<=8*1024*1024){const buf=await smbRetry(()=>fs.readFile(f));return createHash('sha256').update(buf).digest('hex')}
 const h=createHash('sha256'),fh=await smbRetry(()=>fs.open(f,'r')),buf=Buffer.allocUnsafe(1024*1024);
 try{for(let pos=0;;){const {bytesRead}=await smbRetry(()=>fh.read(buf,0,buf.length,pos));if(!bytesRead)break;h.update(buf.subarray(0,bytesRead));pos+=bytesRead}}
 finally{await fh.close().catch(()=>{})}
 return h.digest('hex');
};
export async function openExtra(folder,verify=true){
 const dir=await smbRetry(()=>fs.realpath(folder));
 const directories=new Map();
 function entries(d){if(!directories.has(d))directories.set(d,smbRetry(()=>fs.readdir(d,{withFileTypes:true})).then(list=>new Map(list.map(e=>[e.name,e]))));return directories.get(d)}
 async function inside(rel,ext){
  if(typeof rel!=='string'||!rel.split('/').every(s=>/^[\p{L}\p{N} _.-]+$/u.test(s)&&s!=='.'&&s!=='..')||!ext.includes(path.extname(rel).toLowerCase()))throw Error('素材包檔案名稱或格式不符');
  let d=dir;const parts=rel.split('/');
  for(let i=0;i<parts.length;i++){const e=(await entries(d)).get(parts[i]);if(!e)throw Error('素材包缺少檔案：'+rel);
   d=path.join(d,parts[i]);const last=i===parts.length-1;
   if(e.isSymbolicLink()){d=await smbRetry(()=>fs.realpath(d));if(!d.startsWith(dir+path.sep))throw Error('檔案不在素材包內');const st=await smbRetry(()=>fs.stat(d));if(last?!st.isFile():!st.isDirectory())throw Error('素材包路徑類型不符')}
   else if(last?!e.isFile():!e.isDirectory())throw Error('素材包路徑類型不符');
  }
  return d;
 }
 const mf=await inside('altercut-pack.json',['.json']);if((await smbRetry(()=>fs.stat(mf))).size>8e6)throw Error('素材包目錄過大');
 const m=JSON.parse(await smbRetry(()=>fs.readFile(mf,'utf8')));
 if(m.format!=='altercut.assets/1'||!ident.test(m.id)||!short(m.name)||!short(m.version,32)||!Array.isArray(m.items)||!m.items.length||m.items.length>10000)throw Error('不是支援的素材包');
 const seen=new Set(),items=[],categories=new Map();
 for(const c of m.categories||[]){if(!short(c.name)||!Number.isInteger(c.expected)||c.expected<0||categories.has(c.name))throw Error('分類清單不符');categories.set(c.name,{name:c.name,names:languageMap(c.names),expected:c.expected,ready:0})}
 for(const e of m.items){
  if(!ident.test(e.key)||seen.has(e.key)||!Object.hasOwn(kindExt,e.kind)||!categories.has(e.category)||!short(e.name)||!short(e.prompt,12000)||!Number.isFinite(e.duration)||e.duration<=0||!(/^[a-f0-9]{64}$/.test(e.sha256)))throw Error('素材資料不完整');
  if(e.kind==='atlas'?!validAtlas(e.reveal):e.kind==='matte'?!validReveal(e.reveal):e.reveal!==undefined)throw Error('轉場遮罩資料不符');
  seen.add(e.key);const files={asset:await inside(e.file,kindExt[e.kind])};
  if(e.kind==='atlas'&&e.reveal.masked){
   files.mask=await inside(e.mask,['.webp']);
   if(!/^[a-f0-9]{64}$/.test(e.maskSha256)||(verify&&await digest(files.mask)!==e.maskSha256))throw Error('轉場遮罩校驗失敗：'+e.name);
  }
  for(const [key,ext] of [['preview',['.mp4']],['poster',['.jpg','.png']]]){if(e[key])files[key]=await inside(e[key],ext)}
  const identity=[m.id,m.version,e.key,e.sha256];
  if(files.mask)identity.push(e.maskSha256);
  const id='pack-'+createHash('sha256').update(identity.join('/')).digest('hex').slice(0,28);
  const strength=Number.isFinite(e.strength)&&e.strength>=0&&e.strength<=1?e.strength:1;
  const isTitle=e.kind==='title';
  const extraHint=isTitle?'\n支援以 MCP altercut_apply_pack_asset 傳入 texts: ["第一行", "第二行"] 直接填入中文／廣東話／英文內容，亦可於檢視面板即時修改。':'';
  const extraHintEn=isTitle?'\nPass texts: ["Line 1", "Line 2"] to altercut_apply_pack_asset or edit lines live in the Inspector.':'';
  const prompt=`素材包：${m.name} ${m.version}｜${e.category}｜${e.name}\n素材 ID：${id}。先搜尋並核對此 ID，未安裝不可換用同名素材。\n${e.prompt}${extraHint}`;
  items.push({id,key:e.key,name:e.name,names:languageMap(e.names),prompts:Object.fromEntries(Object.entries(languageMap(e.prompts,12000)).map(([k,s])=>[k,`${m.name} ${m.version} · ${e.category} · ${e.name}\nID: ${id}\n${s}${k==='zh-Hant'?extraHint:extraHintEn}`])),category:e.category,kind:e.kind,duration:e.duration,width:e.width||0,height:e.height||0,strength,prompt,files,_rel:e.file,_expectedSha:e.sha256});
  categories.get(e.category).ready++;
  if(e.reveal){items.at(-1).reveal=cleanReveal(e.reveal);items.at(-1).sourceSha=e.sha256}
  if(e.kind==='seam')items.at(-1).sourceSha=e.sha256;
 }
 const titleItems=items.filter(it=>it.kind==='title');
 if(titleItems.length){
  let bundle=null;
  try{
   const rawBundle=await smbRetry(()=>fs.readFile(path.join(dir,'altercut-templates.json'),'utf8'));
   const parsed=JSON.parse(rawBundle);
   if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))bundle=parsed;
  }catch{}
  const missing=[];
  for(const it of titleItems){
   const bStr=bundle&&typeof bundle[it._rel]==='string'?bundle[it._rel]:null;
   if(bStr!==null){
    const raw=Buffer.from(bStr,'utf8');
    const sha=createHash('sha256').update(raw).digest('hex');
    if(sha===it._expectedSha){
     const tpl=JSON.parse(bStr);
     if(!validTitleSpec(tpl))throw Error('標題範本規格無效：'+it.name);
     it.template=tpl;
     it._sha=sha;
     continue;
    }
   }
   missing.push(it);
  }
  for(const it of missing){
   const raw=await smbRetry(()=>fs.readFile(it.files.asset));
   const tpl=JSON.parse(raw.toString('utf8'));
   if(!validTitleSpec(tpl))throw Error('標題範本規格無效：'+it.name);
   it.template=tpl;
   it._sha=createHash('sha256').update(raw).digest('hex');
  }
 }
 for(const c of categories.values())if(c.ready>c.expected)throw Error('分類數量不足');
 if(verify){for(let i=0;i<items.length;i++){const got=items[i]._sha??await digest(items[i].files.asset);if(got!==m.items[i].sha256)throw Error('素材內容校驗失敗：'+items[i].name)}}
 for(const it of items){
  delete it._rel;delete it._expectedSha;delete it._sha;
  if(packTitles[m.id]&&it.kind!=='sound'){
   const {group,family,choice,dir}=packView(m.id,it);
   if(dir)it.template=dir.spec;
   Object.assign(it,{group,family,choice});
   if(it.kind==='title'&&dir){
    it.name=family;
    it.names['zh-Hant']=family;
    it.prompt=it.prompts['zh-Hant']=`套用「${family}」，${dir.spec.fields.map(t=>t.defaultText).join('／')}。使用自己的文字並保留對白。素材編號：${it.id}`;
   }
  }
 }
 return {id:m.id,version:m.version,name:m.name,names:languageMap(m.names),categories:[...categories.values()],items,dir};
}
export function createPackShelf(state){
 // 素材包係跟部機，唔係跟資料夾／專案：統一用機器層級清單，並合併舊有各資料夾清單。
 const machineDir=process.env.ALTER_PACKS_REGISTRY_DIR||(process.platform==='darwin'?path.join(os.homedir(),'Library','Application Support','Alter Cut'):state);
 const registry=path.join(machineDir,'extra-pack-folders.json'),legacy=path.join(state,'extra-pack-folders.json'),packs=new Map(),entries=new Map();let folders=[],warnings=[],tail=Promise.resolve();
 const add=p=>{packs.set(p.id+'@'+p.version,p);for(const e of p.items)entries.set(e.id,e)};
 async function restart(){
  const read=async f=>{try{const v=JSON.parse(await fs.readFile(f,'utf8'));return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch(e){if(e.code!=='ENOENT')throw e;return []}};
  const merged=[...new Set([...(await read(registry)),...(legacy!==registry?await read(legacy):[])])];
  folders=merged;
  if(merged.length&&JSON.stringify(merged)!==JSON.stringify(await read(registry))){await fs.mkdir(machineDir,{recursive:true});await fs.writeFile(registry+'.next',JSON.stringify(merged));await fs.rename(registry+'.next',registry)}
  for(const folder of folders){try{add(await openExtra(folder,false))}catch{warnings.push('部分素材包未能開啟，請連接儲存位置後重新加入。')}}}
 const install=folder=>{const task=tail.then(async()=>{if(typeof folder!=='string'||!path.isAbsolute(folder))throw Error('請選擇解壓後的完整素材包資料夾');
  const p=await openExtra(folder),key=p.id+'@'+p.version,existing=packs.get(key);
  if(existing&&existing.dir!==p.dir&&await fs.access(existing.dir).then(()=>true,()=>false))throw Error('同一版本已在其他位置加入，請先核對版本');
  const next=[...new Set([...folders,p.dir])];await fs.mkdir(machineDir,{recursive:true});await fs.writeFile(registry+'.next',JSON.stringify(next));await fs.rename(registry+'.next',registry);folders=next;add(p);warnings=[];return key});tail=task.catch(()=>{});return task};
 function list(q=''){q=q.trim().toLowerCase();return {warnings,packs:[...packs.values()].map(p=>({id:p.id,name:p.name,names:p.names,version:p.version,categories:p.categories,items:p.items.filter(e=>!q||[e.id,e.key,p.name,e.name,e.category,e.prompt,...[0,1,2,3].flatMap(l=>[packName(p,l),catName(p.categories.find(c=>c.name===e.category),l),itemName(e,l)])].join(' ').toLowerCase().includes(q)).map(({files,template,...e})=>({...e,hasPreview:!!files.preview,hasPoster:!!files.poster}))}))}}
 return {restart,install,list,entries,dirOf:key=>packs.get(key)?.dir||''};
}
export function placePackAsset(p,e,at,clipIndex,opts={}){
 if(!e||!Number.isFinite(at)||at<0)throw Error('請指定有效素材與成片秒數');
 const fps=p.fps||30,rows=placement(p),time=Math.round(at*fps)/fps;
 if(e.kind==='title'){
  const tpl=e.template;
  if(!validTitleSpec(tpl))throw Error('標題範本未就緒或格式無效');
  const defaults=tpl.fields.map(f=>f.defaultText);
  const custom=Array.isArray(opts.texts)?opts.texts:null;
  const items=tpl.fields.map((f,i)=>{
   const v=custom?.[i];
   return (v!==undefined&&String(v).trim().length)?String(v).slice(0,120):f.defaultText;
  });
  const dur=Math.max(1.8,Math.min(8,Number(e.duration)||Number(tpl.duration)||3.5));
  const layer={id:'title-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),track:'FX',kind:'fx',presetId:e.id,label:e.name,start:time,duration:Math.round(dur*100)/100,x:0,y:0,scale:1,rotate:0,opacity:1,locked:false,hidden:false,muted:false,behindPerson:false,props:{items,titleSpec:tpl,theme:tpl.theme||'dark',styleVariant:'signature',matchColor:false,motionBlur:false,grain:0,intensity:65}};
  return {...p,layers:[...(p.layers||[]),layer]};
 }
 if(e.reveal){
  const candidates=rows.filter(incoming=>!incoming.clip.hidden&&rows.some(a=>!a.clip.hidden&&a.idx!==incoming.idx&&a.track===incoming.track&&Math.abs(a.at+a.duration-incoming.at)<.017));
  const cuts=candidates.filter(r=>Math.abs(r.at-time)<=.5/fps+1e-6);
  const target=cuts.find(r=>r.idx===clipIndex)||(cuts.length===1?cuts[0]:null);
  if(!target)throw Error('請把播放頭拖到同一影像軌兩個相連片段的剪接點；多軌同時剪接時，請選後一段。');
  return {...p,clips:p.clips.map((c,i)=>i===target.idx?{...c,transition:'cut',packSeam:{id:e.id,label:e.name,reveal:e.reveal}}:c)};
 }
 if(e.kind==='lut')throw Error('此版本不支援素材包 LUT 套用，請勿以預覽代替。');
 if(e.kind==='sound')return placeSound(p,{id:'sfx-'+Date.now(),kind:'sfx',presetId:e.id,label:e.name,start:time,duration:e.duration,track:'A1'});
 const fx=e.kind!=='media',target=rows.filter(r=>r.at<=time&&time<r.at+r.duration);
 if(fx&&!target.length)throw Error('請先將播放頭放在有畫面的片段上');
 const track=fx?Math.max(...target.map(r=>r.track))+1:1;if(track>24)throw Error('影像軌已滿');
 const end=fx?Math.min(e.duration,Math.max(...target.map(r=>r.at+r.duration))-time):e.duration;
 if(end<1/fps)throw Error('可套用範圍不足一幀');
 return dropClip(p,{id:e.id,start:0,end,clipSpeed:1,...(fx?{blend:'screen',packStrength:e.strength,muted:true}:{})},track,time);
}
