import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
import {defaultUpdateChannel} from './edition-runtime.mjs';
const _ch=defaultUpdateChannel();
export const repo=_ch.repo, feed=_ch.feed;
const gh=promisify(execFile),valid=v=>typeof v==='string'&&/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/.test(v);
const studioRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// 認得係咪同一份安裝；只係代號，唔會透露資料夾位置
export const installId=createHash('sha256').update(studioRoot).digest('hex').slice(0,16);

export const publicRepo=()=>detectPublicRepo();
function detectPublicRepo(){
 if(process.env.ALTER_PUBLIC_REPO)return String(process.env.ALTER_PUBLIC_REPO).trim();
 for(const dir of [path.resolve(studioRoot,'..'), studioRoot]){
  const cfg=path.join(dir,'.git','config');
  if(!existsSync(cfg))continue;
  try{
   const txt=readFileSync(cfg,'utf8');
   const m=txt.match(/github\.com[:/]([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?)(?:\.git)?\s*$/m);
   if(m?.[1])return m[1];
  }catch{}
 }
 return 'kingheiego/alter-cut-studio';
}

export function compare(a,b){if(!valid(a)||!valid(b))throw Error('invalid version');const x=a.split('.'),y=b.split('.');return (+x[0]-y[0])||(+x[1]-y[1])||(+x[2]-y[2]);}
export function release(d){
 if(d?.product!=='alter-cut-studio'||d.schema!==1||!valid(d.version)||!/^[0-9a-f]{64}$/.test(d.sha256)||!/^[a-f0-9]{40}$/.test(d.commit))throw Error('invalid release');
 return {version:d.version,sha256:d.sha256,commit:d.commit};
}
let cached,until=0,flight;
async function tailnet(){if(!feed)throw Error('disabled');const r=await fetch(feed+'stable.json',{redirect:'error',signal:AbortSignal.timeout(3200)});if(!r.ok)throw Error();return {...release(await r.json()),source:'tailnet'};}
async function github(){if(!repo)throw Error('disabled');const {stdout}=await gh('gh',['api','--hostname','github.com','-H','Accept: application/vnd.github.raw+json',`repos/${repo}/contents/studio-updates/stable.json?ref=main`],{timeout:4500,maxBuffer:12000});return {...release(JSON.parse(stdout)),source:'github'};}
async function publicGithub(){
 if(repo||feed)throw Error('owner-channel');
 const pubRepo=detectPublicRepo();
 if(!pubRepo)throw Error('no-git-origin');
 const urls=[
  [`https://api.github.com/repos/${pubRepo}/contents/studio/package.json?ref=main`,{'Accept':'application/vnd.github.raw+json','User-Agent':`AlterCutStudio/${version}`}],
  [`https://raw.githubusercontent.com/${pubRepo}/main/studio/package.json`,{'User-Agent':`AlterCutStudio/${version}`}],
 ];
 for(const [u,headers] of urls){
  try{
   const r=await fetch(u,{headers,signal:AbortSignal.timeout(4500)});
   if(!r.ok)continue;
   const d=await r.json();
   if(d?.name==='alter-cut-studio'&&valid(d.version)){
    return {version:d.version,sha256:'',commit:'',source:'public-github',publicRepo:pubRepo};
   }
  }catch{}
 }
 throw Error('public-github-unreachable');
}
export async function updateState({force=false}={}){
 if(cached&&!force&&Date.now()<until)return cached;
 if(!flight)flight=(async()=>{
  const pubRepo=(!repo&&!feed)?detectPublicRepo():'';
  const all=(await Promise.allSettled([tailnet(),github(),publicGithub()])).flatMap(r=>r.status==='fulfilled'?[r.value]:[]).sort((a,b)=>compare(b.version,a.version));
  const best=all[0];
  const conflict=best&&best.source!=='public-github'&&all.some(x=>x.source!=='public-github'&&x.version===best.version&&(x.sha256!==best.sha256||x.commit!==best.commit));
  const status=conflict?'conflict':!best?(!repo&&!feed&&!pubRepo?'local':'unavailable'):compare(best.version,version)>0?'newer':compare(best.version,version)<0?'ahead':'current';
  cached={current:version,status,...(best&&!conflict?{latest:best.version,source:best.source}:{}),checkedAt:new Date().toISOString()};
  if(status==='newer'){
   const dir=path.dirname(studioRoot),easy=best.source==='public-github'?[
    `幫我更新 Alter Cut Studio。請在「${dir}」執行 npm run update，完成後告訴我新版本。我的工程和素材要原封不動。`,
    `Update Alter Cut Studio for me. Run npm run update in "${dir}", then tell me the new version. Keep my projects and media untouched.`,
    `Alter Cut Studio를 업데이트해 줘. "${dir}"에서 npm run update를 실행하고 새 버전을 알려 줘. 내 프로젝트와 미디어는 그대로 둬.`,
    `Alter Cut Studio を更新して。「${dir}」で npm run update を実行し、新しいバージョンを教えて。プロジェクトと素材はそのまま残して。`]:null;
   if(easy)cached.prompts=easy;
   cached.prompt=easy?easy[0]
    :`請只更新 Alter Cut Studio 工具，由 ${version} 升級至 ${best.version}。發行來源：${best.source==='github'?`GitHub ${repo}，以已登入 gh api 讀取 main 的 studio-updates/stable.json 及同目錄的版本包`:`私人發行站 ${feed}stable.json` }。核對版本、來源提交 ${best.commit}、工具包 ${best.version}.zip 的 SHA-256 ${best.sha256}。用現有安裝內的 bin/stage-update.py 將工具檔案驗證後分開暫存；若來源不可讀、檔案被改過或版本不合，停低並告知，不要強行覆蓋。先讓我儲存並完成匯入、輸出，關閉工作台後才切換啟動位置，保留舊版本作回退。沿用原本 port、媒體與資料目錄、瀏覽器 origin 和設定；不要刪除或寫入工程、媒體、時間軸、參數、草稿或匯出。更新後核對同一工程、媒體、參數和預覽，再回報版本。`;
  }
  until=Date.now()+(repo||feed?25000:best?1800000:300000);return cached;
 })().finally(()=>{flight=null});return flight;
}
