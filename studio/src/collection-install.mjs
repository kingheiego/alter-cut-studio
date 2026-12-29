// An outer ZIP is a transport envelope, not a trust boundary. Validate every
// inner pack with the normal installer before committing the first component.
import path from 'node:path';
import fs from 'node:fs/promises';
import {readPackZip,writePack} from './pack-zip.mjs';
import {openEffectPack,sha256,MANIFEST} from './effect-packs.mjs';
import {inspectKit,findResources} from './resource-kits.mjs';
import {REFERENCE_MARK} from './reference-style.mjs';
import {displayOrder} from './display-order.mjs';

const check=ok=>{if(!ok)throw Error('合輯清單、內包或參考檔校驗失敗');};
const parse=bytes=>JSON.parse(Buffer.from(bytes).toString());
// The outer manifest is not signed. Only this independently pinned set of
// editorial notes may be displayed in an AI prompt. Inner signatures still apply.
const approvedNotes='74cd9b2a6bbf8ad07aaddfcac54357d161baa673f7ed990251ea687c425bf50f';
const noteDigest=rows=>sha256(JSON.stringify(Object.entries(rows).sort()));
export async function installCollection(files,state,shelf,install) {
  check(files['manifest.json'].length<65536);
  const {sku,edition,revision=1,parts,ids,displayIds,references={}}=parse(files['manifest.json']);
  const fx=sku==='E01', count=fx?24:40;
  check(typeof sku==='string'&&/^(E01|[PM]0[1-6])$/.test(sku)&&edition===1&&[1,2].includes(revision));
  check(Array.isArray(parts)&&parts.length===(fx?4:2)&&Array.isArray(ids)&&ids.length===count&&new Set(ids).size===count);
  check(ids.every(id=>typeof id==='string'&&/^[a-z0-9-]{2,50}$/.test(id)));
  const order=revision===1?displayOrder(ids):displayIds;
  check(Array.isArray(order)&&order.length===count&&new Set(order).size===count&&ids.every(id=>order.includes(id)));
  const notes=fx&&revision===2?ids.map(id=>`AI/${id}.txt`):[];
  check(references&&Object.keys(references).length===notes.length);
  if(notes.length)check(noteDigest(references)===approvedNotes);
  const expected=new Set(['manifest.json','README.txt',...notes]);
  for(const key of notes)check(files[key]?.length<32768&&sha256(files[key])===references[key]&&
    Buffer.from(files[key]).toString().startsWith(REFERENCE_MARK));
  const known=fx?shelf.list().packs:[];
  const resources=fx?[]:(await findResources(state)).items;
  const existing=new Set(fx?known.flatMap(p=>p.effects.map(x=>x.id)):resources.map(r=>r.id));
  const tmp=await fs.mkdtemp(path.join(state,'.collection-'));
  try{
    const got=[],components=[],packIds=new Set();
    for(const [index,{file,sha256:digest}] of parts.entries()){
      check(typeof file==='string'&&!expected.has(file)&&
        (fx?/^[a-z0-9-]+\.acpack$/.test(file):file===`${sku}-Vol01-${index+1}.zip`));
      expected.add(file);
      check(files[file]?.length<64*1024**2&&sha256(files[file])===digest);
      const inner=readPackZip(files[file]);
      if(fx){
        const dir=path.join(tmp,`${index}`);
        check(inner[MANIFEST]?.length<256000);
        const declared=parse(inner[MANIFEST]).files;
        check(declared&&Object.keys(inner).every(key=>key===MANIFEST||Object.hasOwn(declared,key)));
        await writePack(inner,dir);
        const p=await openEffectPack(dir);
        check(p.effects.length===6&&!packIds.has(p.id));
        packIds.add(p.id);
        const previous=known.find(k=>k.id===p.id);
        if(previous)check(previous.version===p.version&&previous.effects.every(e=>p.effects.some(y=>e.id===y.id)));
        got.push(...p.effects.map(e=>e.id));
      }else{
        const kit=inspectKit(inner);
        check(kit.items.length===20);
        for(const item of kit.items){
          const old=resources.find(r=>r.id===item.id);
          check(!old||old.sha256===item.sha256);
          got.push(item.id);
        }
      }
      components.push(files[file]);
    }
    check(Object.keys(files).length===expected.size&&Object.keys(files).every(k=>expected.has(k)));
    check(got.length===count&&got.every((id,i)=>id===ids[i]));
    for(const id of notes.length?ids:[]){
      const old=await fs.readFile(path.join(state,'reference-notes',id+'.txt')).catch(e=>{if(e.code!=='ENOENT')throw e});
      check(!old||sha256(old)===references[`AI/${id}.txt`]);
    }
    const results=[];
    for(const component of components)results.push(await install(component));
    if(notes.length){
      const dir=path.join(state,'reference-notes');
      await fs.mkdir(dir,{recursive:true});
      for(const id of ids){
        const file=path.join(dir,id+'.txt');
        await fs.writeFile(file,files[`AI/${id}.txt`],{flag:'wx',mode:0o600}).catch(async e=>{
          if(e.code!=='EEXIST')throw e;
          check(sha256(await fs.readFile(file))===references[`AI/${id}.txt`]);
        });
      }
    }
    const owned=ids.filter(id=>existing.has(id)).length;
    return {ok:true,kind:'collection',key:`${sku}@1`,name:sku,count,ids:order,added:count-owned,owned,already:owned===count,parts:results,reload:fx};
  }finally{await fs.rm(tmp,{force:true,recursive:true})}
}

// Notes are untrusted data, not code. Only offer paths for installed effects.
export async function notePaths(state,ids){
  const dir=path.join(state,'reference-notes');
  const files=new Set(await fs.readdir(dir).catch(e=>{if(e.code==='ENOENT')return [];throw e}));
  return Object.fromEntries(ids.filter(id=>/^v7-[a-z0-9-]+$/.test(id)&&files.has(id+'.txt')).map(id=>[id,path.join(dir,id+'.txt')]));
}

export async function installedCues(state,ids){
  const notes=await notePaths(state,ids);
  if(!Object.keys(notes).length)return {};
  const hashes={},cues={};
  for(const [id,file] of Object.entries(notes)){
    const bytes=await fs.readFile(file);
    hashes[`AI/${id}.txt`]=sha256(bytes);
    cues[id]=bytes.toString().split('\n')[2];
  }
  return noteDigest(hashes)===approvedNotes?cues:{};
}
