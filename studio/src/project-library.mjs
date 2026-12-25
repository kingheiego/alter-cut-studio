import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{3,80}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
function label(s,max=100){if(typeof s!=='string'||!s.trim()||s.trim().length>max||/[\u0000-\u001f]/.test(s))throw Error('請輸入有效名稱');return s.trim()}
export async function projectLibrary(root,projectsDir){
 const file=path.join(root,'project-library.json');
 let data={folders:[],membership:{},trash:{}};
 try{data=JSON.parse(await fs.readFile(file,'utf8'));if(!Array.isArray(data.folders)||!data.membership||!data.trash)throw Error('專案分類檔案格式不符')}catch(e){if(e.code!=='ENOENT')throw e}
 let tail=Promise.resolve();
 const queue=fn=>{const next=tail.then(fn);tail=next.catch(()=>{});return next};
 async function atomic(name,content){const tmp=name+'.'+randomUUID()+'.new';await fs.writeFile(tmp,JSON.stringify(content,null,2),{flag:'wx'});await fs.rename(tmp,name)}
 const docPath=id=>{if(!validId(id))throw Error('專案編號無效');return path.join(projectsDir,id+'.json')};
 const hidden=id=>Object.hasOwn(data.trash,id);
 async function visible(id){if(hidden(id))throw Error('專案已移至最近刪除，請先還原');return JSON.parse(await fs.readFile(docPath(id),'utf8'))}
 const verifyFolder=(id,d)=>{if(id!==''&&!d.folders.some(f=>f.id===id))throw Error('找不到這個資料夾')};
 const snapshot=()=>({folders:data.folders,membership:data.membership,trash:Object.entries(data.trash).map(([id,info])=>({id,...info})).sort((a,b)=>b.at-a.at),storage:{dataDir:root,projectsDir,libraryFile:file,mediaDir:path.join(root,'media'),exportsDir:path.join(root,'exports'),audioDir:path.join(root,'audio')}});
 const update=action=>queue(async()=>{
  const {op,id}=action,d=structuredClone(data);
  if(op==='createFolder'||op==='renameFolder'){
   const name=label(action.name,80),folder=op==='createFolder'?{id:'folder-'+randomUUID()}:d.folders.find(x=>x.id===id);
   if(!folder)throw Error('找不到這個資料夾');
   if(d.folders.some(x=>x.id!==folder.id&&x.name.normalize().toLowerCase()===name.normalize().toLowerCase()))throw Error('已有同名資料夾');
   folder.name=name;if(op==='createFolder')d.folders.push(folder);
   await atomic(file,d);data=d;return {id:folder.id};
  }
  if(op==='deleteFolder'){
   if(!id)throw Error('不能刪除未分類');verifyFolder(id,d);d.folders=d.folders.filter(f=>f.id!==id);
   for(const [pid,f] of Object.entries(d.membership))if(f===id)delete d.membership[pid];
  }else if(op==='restore'){
   if(!validId(id)||!hidden(id))throw Error('找不到可還原的專案');await fs.access(docPath(id));delete d.trash[id];
  }else{
   const doc=await visible(id);
   if(op==='move'){verifyFolder(action.folderId,d);if(action.folderId)d.membership[id]=action.folderId;else delete d.membership[id]}
   else if(op==='trash'){d.trash[id]={name:doc.p.name||'未命名專案',at:Date.now()}}
   else if(op==='rename'){doc.p.name=label(action.name);doc.updatedAt=Date.now();await atomic(docPath(id),doc);return {id,name:doc.p.name}}
   else throw Error('未知操作');
  }
  await atomic(file,d);data=d;return {id};
 });
 async function save(doc,folderId){
  return queue(async()=>{if(hidden(doc.id))throw Error('專案已移至最近刪除，請先還原');
   if(folderId)verifyFolder(folderId,data);
   await atomic(docPath(doc.id),doc);
   if(folderId){const d=structuredClone(data);d.membership[doc.id]=folderId;await atomic(file,d);data=d}
   return doc;
  });
 }
 return {hidden,visible,snapshot,update,save};
}
