import React,{createContext,useContext,useEffect,useMemo,useRef,useState} from 'react';
import { T, uiLang } from './tr.mjs';
import {createPortal} from 'react-dom';
import {ModalDialog} from './Modals.jsx';
import {templates,isBrand,kitLayer,kitFonts,kitScene,cleanDesign,tones,colors} from '../brand-scenes.mjs';
import {creativeStack,typeLabels,typeCSS} from '../creative-fonts.mjs';
import {displayOrder} from '../display-order.mjs';
import {FilterPillBar} from './FxShelfTools.jsx';
import {Select} from './icons.jsx';

export function TypeSamples({value,text,onPick}){
 const [open,setOpen]=useState(false);
 const sample=Array.from((text||(uiLang()?'Sample Text':'手寫拼貼')).trim()).slice(0,7).join('');
 return <details className="bk-types" onToggle={ev=>setOpen(ev.currentTarget.open)}>
   <summary>{T('用這句試字')}</summary>
   {open&&<div><style>{typeCSS('/type/')}</style>
    {displayOrder(Object.entries(typeLabels),x=>x[0]).map(([k,label])=><button type="button" key={k} aria-pressed={value===k} onClick={()=>onPick(k)}>
      <span style={{fontFamily:creativeStack(k)}}>{sample} Ai</span><small>{label}</small>
    </button>)}
   </div>}
 </details>
}

const Ctx=createContext(null);
const kinds={logo:'標誌',caption:'字幕字體與位置',position:'畫面擺位',layout:'版式樣板',favorite:'收藏效果',palette:'主題配色',reference:'剪接參考／貼文元素',background:'背景材質',sticker:'透明元素'};
const fieldNames={title:'標題',sub:'副標題',body:'完整提示詞',top:'上格標籤',bottom:'下格標籤',left:'左欄名稱',right:'右欄名稱',badge:'步驟編號'};
const localKey='alter.brand.v1';
const isLoopbackHost = () => /^(127\.0\.0\.1|localhost|\[::1\])$/i.test(window.location.hostname || '');
async function request(body){
  if (!body && !isLoopbackHost()) return { brands: [], revision: 0, remoteUnavailable: true };
  const res=await fetch('/api/brand-library',body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  if (res.status === 403 && !body) return { brands: [], revision: 0, remoteUnavailable: true };
  const data=await res.json();if(!res.ok)throw Error(data.error||'無法讀取品牌庫');return data;
}
async function photo(file){
  if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('請選 PNG、JPEG 或 WebP');
  const im=await createImageBitmap(file),cv=document.createElement('canvas');
  const k=Math.min(1,1440/Math.max(im.width,im.height));
  cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.close();
  const url=cv.toDataURL('image/webp',.88);
  if(url.length>700000)throw Error('圖片過大，請先縮小');return url;
}
function Star({on=false,size=16}){
 return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" strokeWidth="1.8" stroke="currentColor" strokeLinejoin="round" fill={on?'currentColor':'none'}><path d="m12 2 3.05 6.38L22 9.4l-5 4.92L18.18 21 12 17.8 5.82 21 7 14.32 2 9.4l6.95-1.02Z"/></svg>
}
export function BrandProvider({children,notice,p,layer,clip,patchProject,patchClip,drop,adjust,openLibrary}){
 const [db,setDb]=useState({brands:[],revision:0}),[err,error]=useState(''),[busy,lock]=useState(false);
 const [current,select]=useState(()=>new URLSearchParams(location.search).get('brand')||localStorage.getItem(localKey)||''),[dialog,show]=useState(null),[section,tab]=useState('assets');
 const [series,setSeries]=useState('');
 const brand=db.brands.find(b=>b.id===current)||db.brands[0];
 const refresh=()=>request().then(v=>{setDb(old=>v.revision>=old.revision?v:old);error('')}).catch(e=>error(e.message));
 useEffect(()=>{refresh();window.addEventListener('alter-brands',refresh);return()=>window.removeEventListener('alter-brands',refresh)},[]);
 function choose(id){select(id);setSeries('');localStorage.setItem(localKey,id)}
 async function write(data){
  if(busy)return;
  lock(true);
  try{
   const next=await request({brandId:brand?.id,revision:db.revision,series,...data});
   setDb(next);if(data.op==='create')choose(next.brands.at(-1).id);
   error('');return next;
  }catch(e){notice(e.message);await refresh();error(e.message);return null}finally{lock(false)}
 }
 const save=(type,payload,name,category='')=>show({type,payload,name,category,series,brandId:brand?.id||'',newName:''});
 async function submit(ev){
  ev.preventDefault();let id=dialog.brandId,rev=db.revision;
  if(!id){
   const next=await write({op:'create',name:dialog.newName});if(!next)return;
   id=next.brands.at(-1).id;rev=next.revision;
   if(dialog.type==='create'){show(null);notice('已建立品牌');return}
   show({...dialog,brandId:id});
  }
  const {type,name,category,payload,series:group,itemId}=dialog;
  if(await write({op:itemId?'rename':'save',brandId:id,revision:rev,type,name,category,payload,series:group,itemId})){
   choose(id);setSeries(group);tab(type==='favorite'?'effects':'assets');show(null);notice('已儲存：'+name);
  }
 }
 const change=(k,v)=>show({...dialog,[k]:v});
 const value={db,brand,choose,err,busy,write,show,save,section,tab,series,setSeries,p,layer,clip,patchProject,patchClip,drop,adjust,notice,openLibrary};
 return <Ctx.Provider value={value}>{children}
 {dialog&&createPortal(<ModalDialog close={()=>show(null)} title={dialog.type==='create'?'新增品牌':dialog.itemId?'重新命名':'儲存至品牌庫'}>
  <form className="bk-form" onSubmit={submit}>
   {dialog.type!=='create'&&!dialog.itemId&&db.brands.length>0&&<label>目標品牌<Select ariaLabel="目標品牌" value={dialog.brandId} onChange={e=>{show({...dialog,brandId:e.target.value,series:''})}}>{db.brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}<option value="">新增品牌…</option></Select></label>}
   {!dialog.brandId&&<label>品牌名稱<input className="ac-text-input" autoFocus required maxLength={60} value={dialog.newName} onChange={e=>change('newName',e.target.value)}/></label>}
   {dialog.type!=='create'&&<>
    <label>名稱<input className="ac-text-input" required maxLength={80} value={dialog.name} onChange={e=>change('name',e.target.value)}/></label>
    {!dialog.itemId&&<><label>系列（選填）<input className="ac-text-input" list="bk-series" maxLength={50} value={dialog.series} onChange={e=>change('series',e.target.value)}/></label><datalist id="bk-series">{[...new Set(db.brands.find(b=>b.id===dialog.brandId)?.items.map(x=>x.series).filter(Boolean))].map(x=><option key={x} value={x}/>)}</datalist>
    <label>分類（選填）<input className="ac-text-input" maxLength={48} placeholder={kinds[dialog.type]} value={dialog.category} onChange={e=>change('category',e.target.value)}/></label></>}
    {dialog.type==='palette'&&!dialog.itemId&&<ColorFields value={dialog.payload.colors} set={v=>change('payload',{colors:v})}/>}
   </>}
   {err&&<p role="alert">{err}</p>}
   <button className="ac-primary-btn" disabled={busy} type="submit">{busy?'儲存中…':'儲存'}</button>
  </form>
 </ModalDialog>,document.body)}
 </Ctx.Provider>
}
export function BrandStar({item,full=false,foot=false}){
 const c=useContext(Ctx);if(!c||item.kind==='personal')return null;
 const hit=c.brand?.items.find(x=>!x.archived&&x.key===`${item.kind}:${item.studyId||item.presetId}`);
 const text=T(hit?`取消 ${c.brand.name} 收藏`:'收藏至品牌');
 return <button type="button" aria-pressed={!!hit} className={full?'ac-secondary-btn bk-inline':foot?'ac-card-foot-btn bk-foot':'bk-star'} aria-label={text+'：'+item.label} title={text} disabled={c.busy} onClick={async ev=>{
   ev.stopPropagation();if(hit){if(await c.write({op:'archive',itemId:hit.id}))c.notice('已取消收藏，可在已收起項目還原')}else c.save('favorite',item,item.label);
 }}>{foot?<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" strokeWidth="1.8" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" fill={hit?'currentColor':'none'}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>:<Star on={!!hit}/>}{full&&text}</button>;
}
export function SaveAsset({type}){
 const c=useContext(Ctx);if(!c)return null;
 const val=type==='caption'?c.p.captionStyle:type==='position'?c.clip:c.layer;
 if(!val||val.presetId==='kit-logo')return null;
 if(uiLang())return <button type="button" className="ac-secondary-btn sm full bk-inline" onClick={()=>c.save(type,val,val.label||kinds[type])}><Star size={13}/>{T('儲存此版式至品牌')}</button>;
 return <button type="button" className="ac-secondary-btn sm full bk-inline" onClick={()=>c.save(type,val,val.label||kinds[type])}><Star size={13}/>儲存{type==='layout'?'此版式':kinds[type]}至品牌</button>
}
export function BrandInspector({layer,media,onUpdateLayer}){
 const c=useContext(Ctx),id=layer.presetId,props=layer.props||{},d=cleanDesign(id,props.design);
 const fields=({'kit-logo':[],'kit-background':[],'kit-window':[],'kit-prompt':['title','sub','left','right','body'],'kit-compare':['title','top','bottom','sub'],'kit-step':['title','badge','sub'],'kit-paper':['title'],'kit-cutout':['title'],'kit-arc':['title'],'kit-tag':['title']})[id]||['title','sub'];
 const patch=(changes,extra={})=>onUpdateLayer(layer.id,{props:{...props,...extra,design:{...d,...changes}}});
 const bind=(i,key,img)=>{
   const pictures=[...d.pictures],slotMedia=[...(props.slotMedia||[])];
   while(slotMedia.length<=i)slotMedia.push('');
   pictures[i]=img;slotMedia[i]=key;patch({pictures},{slotMedia});
 };
 const range=(key,label,min,max,step=1)=><label className="bk-range" key={key}>{label}<input aria-label={label} type="range" min={min} max={max} step={step} value={d[key]} onChange={e=>patch({[key]:+e.target.value})}/><output>{d[key]}</output></label>;
 const slots=templates[id][1];
 const activeFont=d.followCaption?c.p.captionStyle?.font||'sans':d.font;
 const changeFont=font=>d.followCaption?c.patchProject({captionStyle:{...c.p.captionStyle,font}}):patch({font});
 return <div className="bk-form">
  {fields.map(k=><label key={k}>{fieldNames[k]}<textarea aria-label={fieldNames[k]} rows={k==='body'?6:1} className="ac-text-input" maxLength={k==='body'?4000:90} value={d[k]} onChange={e=>patch({[k]:e.target.value})}/></label>)}
  {slots.map((name,i)=><div className="bk-slot" key={i}>
    <label>{name}<Select ariaLabel={name} value={props.slotMedia?.[i]||''} onChange={e=>bind(i,e.target.value,'')}>
     <option value="">{d.pictures[i]?'已選圖片':'選取素材…'}</option>{media.filter(m=>m.duration).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
    </Select></label>
    <label className="bk-picture">{d.pictures[i]?'換圖':'加圖片'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(f)try{bind(i,'',await photo(f))}catch(err){c.notice(err.message)}}}/></label>
  </div>)}
  {slots.length>0&&<label>素材顯示<Select ariaLabel="素材顯示" value={d.fit} onChange={e=>patch({fit:e.target.value})}><option value="cover">填滿</option><option value="contain">完整顯示</option></Select></label>}
  {fields.length>0&&<>
   <label style={{display:'flex',alignItems:'center',minHeight:44,gap:8}}><input type="checkbox" checked={!!d.followCaption} onChange={e=>patch({followCaption:e.target.checked})}/>跟隨全片字幕字體</label>
   <label>{d.followCaption?'全片字幕與聯動文字':'此圖層字體'}<Select ariaLabel={d.followCaption?'全片字幕與聯動文字':'樣板字體'} value={activeFont} onChange={e=>changeFont(e.target.value)}>{Object.entries(d.followCaption?{...kitFonts,mono:'等寬 Mono'}:kitFonts).map(([k,n])=><option key={k} value={k}>{n}</option>)}</Select></label>
   <TypeSamples value={activeFont} text={d.title} onPick={changeFont}/>
   {id!=='kit-tag'&&range('size','標題大小',2,18,.1)}
   {range('weight','字重',300,950,50)}
   {fields.includes('sub')||id==='kit-tag'?range('bodySize','內文字級',1.4,7,.1):null}
   <ColorFields value={d.colors} set={v=>patch({colors:v})}/>
  </>}
  {id==='kit-prompt'&&range('travel','捲動幅度 %',0,200)}
  {id==='kit-window'&&<>{range('width','取景寬度',10,100)}{range('windowH','取景高度',10,100)}{range('focus','垂直焦點',0,100)}{range('tilt','傾斜',-18,18)}<ColorFields value={d.colors} set={v=>patch({colors:v})}/></>}
  {(id==='kit-prompt'||id==='kit-compare')&&range('height','畫面高度 %',10,id==='kit-compare'?43:52)}
  {(slots.length>0||['kit-ring','kit-script','kit-tag','kit-step'].includes(id))&&range('line','框線粗幼',0,16)}
  {slots.length>0&&range('radius','圓角',0,30)}
  {['kit-paper','kit-cutout'].includes(id)&&range('frame','紙邊厚度',0,20)}
  {['kit-title','kit-letters','kit-script','kit-ring','kit-paper','kit-stickers'].includes(id)&&range('tilt','傾斜',-18,18)}
  {['kit-background','kit-compare','kit-prompt'].includes(id)&&<>
   {id==='kit-background'&&<ColorFields value={d.colors} set={v=>patch({colors:v,image:''})}/>}
   <label>底紋<Select ariaLabel="底紋" value={d.texture} onChange={e=>patch({texture:e.target.value})}>{Object.entries({plain:'純色',fibre:'紙纖維',dots:'網點',grid:'方格紙',print:'印刷斜紋'}).map(([k,v])=><option value={k} key={k}>{v}</option>)}</Select></label>
   {range('grain','底紋強度',0,100)}
   {id!=='kit-background'&&<label><input type="checkbox" checked={d.transparent} onChange={e=>patch({transparent:e.target.checked})}/>顯示下方背景</label>}
  </>}
  {id==='kit-logo'?<>
   {range('logoWidth','標誌寬度 %',8,55)}
   <label>標誌色調<Select ariaLabel="標誌色調" value={d.logoTone} onChange={e=>patch({logoTone:e.target.value,logoBase:d.logoBase==='legacy'?'clear':d.logoBase,matte:false})}>
     <option value="original">原色</option><option value="white">暖白</option><option value="ink">墨黑</option><option value="accent">自訂色</option>
   </Select></label>
   {d.logoTone==='accent'&&<label>標誌顏色<input type="color" value={d.colors[3]} onChange={e=>patch({colors:d.colors.map((v,i)=>i===3?e.target.value:v)})}/></label>}
   <label>標誌襯底<Select ariaLabel="標誌襯底" value={d.logoBase} onChange={e=>patch({logoBase:e.target.value,matte:false})}>
    <option value="clear">透明無框</option><option value="paper">白色撕紙角</option>{d.logoBase==='legacy'&&<option value="legacy">舊版襯底</option>}
   </Select></label>
   <button type="button" className="ac-secondary-btn sm full bk-inline" onClick={()=>c.save('logo',d,layer.label||'標誌','標誌')}><Star size={13}/>另存標誌款式</button>
  </>:<SaveAsset type="layout"/>}
 </div>
}
function ColorFields({value,set}){
 return <div className="bk-colors">{tones.map((t,i)=><label key={t}>{t}<input aria-label={t} type="color" value={value[i]} onChange={e=>set(value.map((x,k)=>i===k?e.target.value:x))}/></label>)}</div>
}
const typeMeta=[
 ['layout','版式樣板','點擊加入時間軸，可再改字改圖'],
 ['logo','品牌標誌','點擊放到畫面角落'],
 ['caption','字幕樣式','點擊套用全片字幕字體與位置'],
 ['position','畫面擺位','點擊調整所選片段大小與位置'],
 ['palette','主題配色','點擊一鍵更換版式或字幕配色'],
 ['sticker','透明貼紙','點擊疊加透明裝飾到畫面'],
 ['background','背景材質','點擊套用底紙或背景畫面'],
 ['reference','剪接參考圖','只作構圖參考，點擊放大查看，不會插入影片'],
 ['favorite','收藏效果','已從效果庫星號收藏，點擊直接套用'],
];
const metaMap=Object.fromEntries(typeMeta.map(([t,label,hint],idx)=>[t,{label,hint,order:idx}]));
const escHtml=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

function BrandCardVisual({item,large=false}){
 const [imgErr,setImgErr]=useState(false);
 const pl=item.payload||{};
 const type=item.type;
 const scene=useMemo(()=>{
  if(type!=='layout'||!isBrand(pl.presetId))return null;
  const raw=cleanDesign(pl.presetId,pl.props?.design);
  const placeholder=/^(輸入標題|Enter title)?$/.test(raw.title.trim());
  const design=placeholder?{...raw,title:templates[pl.presetId]?.[0]||raw.title,size:Math.max(raw.size,9)}:raw;
  const safeId=String(item.id||'x').replace(/[^a-zA-Z0-9_-]/g,'');
  const sc=`bk-sc-${safeId}${large?'-lg':''}`;
  const rendered=kitScene(sc,{...pl,props:{...pl.props,design}},()=>'',escHtml,3);
  const full=['kit-prompt','kit-compare','kit-background'].includes(pl.presetId);
  return {sc,bg:full?design.colors[0]:'',html:rendered.html,css:rendered.css};
 },[type,pl,item.id,large]);

 if(type==='layout'&&scene){
  return <div id={scene.sc} className={`bk-stage-mini ${large?'is-large':''} ${scene.bg?'':'is-overlay'}`} style={scene.bg?{background:scene.bg}:undefined}>
   <style>{scene.css}</style>
   <div className="bk-stage-mini-inner" dangerouslySetInnerHTML={{__html:scene.html}}/>
  </div>;
 }
 if(type==='logo'||type==='sticker'){
  const isWhite=type==='logo'&&(pl.logoTone==='white'||/暖白|white/i.test(item.name||''));
  return <div className={`bk-checker ${isWhite?'is-dark-checker':''}`}>
   {pl.image&&!imgErr?<img loading="lazy" alt={large?item.name:''} src={pl.image} onError={()=>setImgErr(true)}/>:<Star size={20}/>}
  </div>;
 }
 if(type==='background'){
  return <div className="bk-cover-media">
   {pl.image&&!imgErr?<img loading="lazy" alt={large?item.name:''} src={pl.image} onError={()=>setImgErr(true)}/>:<Star size={20}/>}
  </div>;
 }
 if(type==='reference'){
  return <div className="bk-ref-media">
   {pl.image&&!imgErr?<img loading="lazy" alt={large?item.name:''} src={pl.image} onError={()=>setImgErr(true)}/>:<Star size={20}/>}
   {!large&&<span className="bk-ref-badge">{T('參考圖')}</span>}
  </div>;
 }
 if(type==='palette'){
  const cols=Array.isArray(pl.colors)&&pl.colors.length>=4?pl.colors:colors;
  return <div className="bk-pal-preview" style={{background:cols[0],color:cols[1]}}>
   <div className="bk-pal-sample">
    <span className="bk-pal-aa">Aa</span>
    <span className="bk-pal-chip" style={{background:cols[3],color:'#17171b'}}>{T('重點高亮色')}</span>
   </div>
   <div className="bk-pal-bar">{cols.map((co,i)=><i key={i} style={{background:co}}/>)}</div>
  </div>;
 }
 if(type==='caption'){
  const y=Math.min(82,Math.max(18,Number(pl.yPct??76)));
  const outline=pl.style!=='box';
  return <div className="bk-cap-preview">
   <span className="bk-cap-sample" style={{
    top:`${y}%`,
    color:pl.textColor||'#ffffff',
    fontFamily:creativeStack(pl.font)||'inherit',
    background:outline?'transparent':'rgba(15,16,22,0.72)',
    textShadow:outline?'0 1px 3px rgba(0,0,0,0.9), 0 0 1px rgba(0,0,0,0.95)':'none'
   }}>{T('示範字幕')}</span>
   <span className="bk-cap-accent" style={{background:pl.accentColor||'#818cf8'}}/>
  </div>;
 }
 if(type==='position'){
  const zoom=Math.min(1,Math.max(0.22,Number(pl.zoom??1)));
  const panX=Math.min(45,Math.max(-45,Number(pl.panX??0)));
  const panY=Math.min(45,Math.max(-45,Number(pl.panY??0)));
  const w=Math.round(zoom*86);
  const h=Math.round(zoom*86);
  return <div className="bk-pos-preview">
   <div className="bk-pos-canvas">
    <div className="bk-pos-box" style={{width:`${w}%`,height:`${h}%`,left:`${50+panX*0.65}%`,top:`${50+panY*0.65}%`}}>
     <span>{Math.round(zoom*100)}%</span>
    </div>
   </div>
  </div>;
 }
 if(type==='favorite'&&pl.kind&&pl.presetId&&!imgErr){
  return <div className="bk-cover-media">
   <img loading="lazy" alt={large?item.name:''} src={`/card-preview/${pl.kind}-${pl.presetId}.jpg`} onError={()=>setImgErr(true)}/>
  </div>;
 }
 return <div className="bk-fallback-media"><Star on={type==='favorite'} size={20}/></div>;
}

export function BrandPanel({collapse,personal,onPersonal}){
 const c=useContext(Ctx);const {brand,db,save,choose,write,tab,section,series,setSeries}=c;
 const [term,search]=useState(''),[filter,category]=useState(''),[viewer,view]=useState(null);
 const uploader=useRef(),kind=useRef();
 const items=brand?.items||[],groups=[...new Set(items.map(x=>x.series).filter(Boolean))];
 const filtered=items.filter(x=>section==='archive'?x.archived:!x.archived&&(section==='effects')===(x.type==='favorite')).filter(x=>!series||x.series===series);
 const availableTypes=typeMeta.filter(([t])=>filtered.some(x=>x.type===t));
 const list=filtered.filter(x=>(!filter||x.type===filter)&&[x.name,x.category,x.series,metaMap[x.type]?.label||kinds[x.type]].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
 const grouped=useMemo(()=>{
  if(filter||section!=='assets')return [{type:filter||(section==='effects'?'favorite':''),label:filter?metaMap[filter]?.label:'',hint:filter?metaMap[filter]?.hint:'',items:list}];
  const out=[];
  for(const [t,label,hint] of typeMeta){
   const sub=list.filter(x=>x.type===t);
   if(sub.length)out.push({type:t,label,hint,items:sub});
  }
  const rest=list.filter(x=>!metaMap[x.type]);
  if(rest.length)out.push({type:'other',label:'其他',hint:'',items:rest});
  return out;
 },[list,filter,section]);

 function startUpload(type){kind.current=type;uploader.current.click()}
 function addLayer(payload){
  const pl=structuredClone(payload);
  if(isBrand(pl.presetId)&&!pl.props.design?.colors)pl.props.design=cleanDesign(pl.presetId,pl.props.design);
  c.drop(pl);c.adjust();
 }
 function apply(item){
  const v=item.payload;
  switch(item.type){
   case 'reference':return view(item);
   case 'logo':return addLayer({...kitLayer('kit-logo',v),label:item.name});
   case 'background':return addLayer({...kitLayer('kit-background',{image:v.image}),label:item.name});
   case 'sticker':return addLayer({...kitLayer('kit-cutout',{title:'',pictures:[v.image],fit:'contain',frame:0}),label:item.name});
   case 'caption':c.patchProject({captionStyle:v});break;
   case 'position':if(!c.clip)return c.notice('請先選一段影片');c.patchClip(v);break;
   case 'palette':{
    const selected=c.layer&&isBrand(c.layer.presetId);
    if(selected)c.patchProject({layers:c.p.layers.map(l=>l.id===c.layer.id?{...l,props:{...l.props,design:{...l.props.design,colors:v.colors}}}:l)});
    else c.patchProject({backgroundColor:v.colors[0],captionStyle:{...c.p.captionStyle,textColor:v.colors[1],accentColor:v.colors[3]}});
    break;
   }
   default:
    if(['filter','transition'].includes(v.kind)){if(!c.clip)return c.notice('請先選一段影片');c.patchClip({[v.kind]:v.presetId});break}
    if(v.kind==='extra'){c.drop(v);return}
    return addLayer({...v,label:item.name});
  }
  c.notice('已套用：'+item.name);
 }
 return <section className="ac-drawer-pane bk-panel">
  <div className="ac-drawer-head"><h2>{T('品牌庫')}</h2><button type="button" className="ac-ghost-btn" onClick={()=>c.show({type:'create',newName:''})}>+ {T('新增品牌')}</button>{collapse&&<button type="button" className="ac-tool" aria-label={T('收起品牌庫')} title={T('收起品牌庫')} onClick={collapse}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m15 18-6-6 6-6"/></svg></button>}</div>
  {c.err&&<p role="alert">{c.err}</p>}
  {!brand?<div className="bk-empty">
   <p className="bk-empty-lead">{T('每個品牌一個資料夾，常用的東西存一次，之後一按就套用。')}</p>
   <ul className="bk-empty-grid">
    <li><span className="bk-empty-ico is-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 15 3-6 2 4 1.5-2L16 15"/></svg></span><b>{T('品牌標誌')}</b><small>{T('自動放到畫面角落')}</small></li>
    <li><span className="bk-empty-ico is-palette" aria-hidden="true"><i style={{background:'#202027'}}/><i style={{background:'#ffcc69'}}/><i style={{background:'#fffdf8'}}/></span><b>{T('主題配色')}</b><small>{T('一按換齊字幕與版式顏色')}</small></li>
    <li><span className="bk-empty-ico is-caption" aria-hidden="true">Aa</span><b>{T('字幕樣式')}</b><small>{T('字體、大小、位置一次套用')}</small></li>
    <li><span className="bk-empty-ico is-fx" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg></span><b>{T('常用效果')}</b><small>{T('在效果卡按書籤收入')}</small></li>
   </ul>
   <button type="button" className="ac-primary-btn bk-first" onClick={()=>c.show({type:'create',newName:''})}>{T('建立第一個品牌')}</button>
  </div>:<>
   <div className="bk-line"><Select ariaLabel={T('品牌庫')} value={brand.id} onChange={e=>{if(e.target.value==='new')return c.show({type:'create',newName:''});choose(e.target.value);category('');search('')}}>{db.brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}<option value="new">+ {T('新增品牌')}</option></Select>
   <Select ariaLabel={T('全部系列')} value={series} onChange={e=>{setSeries(e.target.value);category('')}}><option value="">{T('全部系列')}</option>{groups.map(g=><option key={g}>{g}</option>)}</Select></div>
   <div className="bk-line bk-tabs">{[['assets',T('品牌資產')],['effects',T('品牌效果')],['archive',T('已收起')]].map(([k,n])=><button key={k} type="button" aria-pressed={section===k} onClick={()=>{tab(k);category('');search('')}}>{n}</button>)}</div>
   <div className="bk-line"><input type="search" className="ac-text-input" placeholder={T('搜尋名稱或分類')} aria-label={T('搜尋名稱或分類')} value={term} onChange={e=>search(e.target.value)}/></div>
   {availableTypes.length>1&&(
    <FilterPillBar ariaLabel={T('品牌類別')} lang={uiLang()}>
     <button type="button" className={`ac-filter-pill ${!filter?'active':''}`} aria-pressed={!filter} onClick={()=>category('')}>{T('全部')}</button>
     {availableTypes.map(([t,label])=><button key={t} type="button" className={`ac-filter-pill ${filter===t?'active':''}`} aria-pressed={filter===t} onClick={()=>category(t)}>{T(label)}</button>)}
    </FilterPillBar>
   )}
   {section==='assets'&&<details className="bk-add"><summary>{T('加入資產與可編輯樣板')}</summary>
    <input ref={uploader} hidden type="file" accept="image/png,image/webp,image/jpeg" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{save(kind.current,{image:await photo(f)},f.name)}catch(err){c.notice(err.message)}}}/>
    <div className="bk-choices">{['logo','background','reference','sticker'].map(t=><button key={t} type="button" onClick={()=>startUpload(t)}>+ {T(kinds[t])}</button>)}<button type="button" onClick={()=>save('palette',{colors:c.layer?.props?.design?.colors||colors},T('主題配色'))}>+ {T('主題配色')}</button>
    {Object.entries(templates).filter(([id])=>id!=='kit-logo').map(([id,[title]])=><button key={id} type="button" onClick={()=>save('layout',kitLayer(id,{title:id==='kit-background'?'':'輸入標題',font:id==='kit-script'?'pen':'sans'}),title)}>{title}</button>)}</div>
    <SaveAsset type="caption"/><SaveAsset type="position"/><SaveAsset type="layout"/>
   </details>}
   {!list.length&&<p>{section==='archive'?T('未有收起項目。'):section==='effects'?T('此分類尚無收藏。在效果卡底列按書籤圖示即可收入品牌庫。'):T('此分類尚無項目。套用後會隨工程匯出。')}</p>}
   <div className="bk-groups">
    {grouped.map(g=>g.items.length>0&&(
     <div key={g.type||'all'} className="bk-group">
      {(g.label||g.hint)&&<div className="bk-group-head">
       {g.label&&<div className="bk-group-title" title={g.hint?T(g.hint):undefined}><strong>{T(g.label)}</strong><span className="ac-count-badge">{g.items.length}</span></div>}
      </div>}
      <div className="bk-grid">
       {g.items.map(it=>(
        <div className="bk-card" key={it.id}>
         <button type="button" className="bk-card-hit" disabled={c.busy} title={it.archived?T('還原'):it.type==='reference'?T('點擊放大查看參考'):T('點擊套用到目前工程')} onClick={()=>it.archived?write({op:'restore',itemId:it.id}):apply(it)}>
          <div className="bk-card-media"><BrandCardVisual item={it}/></div>
          <div className="bk-card-meta">
           <strong>{it.name}</strong>
           <small>{it.archived?T('還原'):(it.category&&it.category!==metaMap[it.type]?.label?it.category:T(metaMap[it.type]?.label||kinds[it.type]))}</small>
          </div>
         </button>
         {!it.archived&&<button type="button" className="bk-card-more" aria-label={T('重新命名')+' '+it.name} title={T('更多操作')} onClick={e=>{e.stopPropagation();view(it);}}><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>}
        </div>
       ))}
      </div>
     </div>
    ))}
   </div>
   {viewer&&createPortal(<ModalDialog close={()=>view(null)} title={viewer.name}>
    <div className="bk-viewer-preview"><BrandCardVisual item={viewer} large/></div>
    <p>{T(metaMap[viewer.type]?.label||kinds[viewer.type])}{viewer.category&&viewer.category!==metaMap[viewer.type]?.label?` · ${viewer.category}`:''}{viewer.series?` · ${viewer.series}`:''}</p>
    {metaMap[viewer.type]?.hint&&<p className="bk-viewer-hint">{T(metaMap[viewer.type].hint)}</p>}
    <div className="bk-choices">
     {viewer.type!=='reference'&&!viewer.archived&&<button type="button" onClick={()=>{apply(viewer);view(null)}}>{T('套用到目前工程')}</button>}
     <button type="button" onClick={()=>{c.show({...viewer,itemId:viewer.id,brandId:brand.id});view(null)}}>{T('重新命名')}</button>
     <button type="button" onClick={async()=>{if(await write({op:'archive',itemId:viewer.id}))view(null)}}>{T('移到已收起')}</button>
    </div>
   </ModalDialog>,document.body)}
  </>}
 </section>
}
