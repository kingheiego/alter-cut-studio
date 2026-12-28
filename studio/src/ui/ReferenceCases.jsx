import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {AC_CATEGORIES} from '../ac-components.mjs';
import {ModalDialog} from './Modals.jsx';
import {say} from './CardTools.jsx';
import {Select} from './icons.jsx';

const groups={...AC_CATEGORIES,special:['品牌與特殊場景','Special scenes','특수 장면','特殊シーン']};
const perPage=18;
const zoneNames=['左上','上方','右上','左側','中央','右側','左下','下方','右下'];
const kind={absorb:'原創重建',dup:'類似手法',skip:'僅供參考'};
const base='/case-preview/';

export function ReferenceCases({fx,lang,onAdd}){
  const [count,setCount]=useState(0),[open,setOpen]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    fetch('/api/case-count',{signal:c.signal}).then(r=>r.json()).then(r=>setCount(r.count))
      .catch(e=>{if(!c.signal.aborted)console.warn('案例目錄暫時無法連線',e.message)});
    return ()=>c.abort();
  },[]);
  if(!count)return null;
  return <>
    <button type="button" className="ac-secondary-btn ac-case-open" onClick={()=>setOpen(true)}>
      {say(lang,'案例','Cases','사례','事例')} {count}
    </button>
    {open&&createPortal(<CaseBrowser fx={fx} lang={lang} close={()=>setOpen(false)} onAdd={onAdd}/>,document.body)}
  </>;
}

function CaseBrowser({fx,lang,close,onAdd}){
  const [rows,setRows]=useState(null),[attempt,retry]=useState(0);
  const [q,search]=useState(''),[cat,filter]=useState(''),[page,go]=useState(0);
  const [selected,select]=useState(null),[native,compare]=useState(false);
  const [error,fail]=useState(false), video=useRef(null), origin=useRef(null), scroll=useRef(0), grid=useRef(null);
  useEffect(()=>{
    const c=new AbortController();
    fetch(base+'index.json',{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(setRows).catch(()=>{if(!c.signal.aborted)setRows(false)});
    return ()=>c.abort();
  },[attempt]);
  useEffect(()=>{
    if(!selected&&origin.current&&grid.current){
      grid.current.scrollTop=scroll.current;
      grid.current.querySelector(`[data-slug="${origin.current}"]`)?.focus({preventScroll:true});
      origin.current=null;
    }
  },[selected]);
  const tools=new Map(fx.map(x=>[x.presetId,x]));
  const hits=(rows||[]).filter(r=>(!cat||cat===r.cat)&&
    [r.name,r.slug,tools.get(r.link)?.label,...groups[r.cat],kind[r.decision]].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  const pages=Math.ceil(hits.length/perPage), item=tools.get(selected?.link);
  const url=native&&item?`/card-preview/${item.kind}-${item.presetId}`:base+selected?.slug;
  const back=()=>{select(null);compare(false);fail(false)};
  return <ModalDialog title={say(lang,'影片案例','Video cases','영상 사례','動画事例')} wide close={close}>
    {!rows ? <div role="status">{rows===false?<button onClick={()=>{setRows(null);retry(attempt+1)}}>讀取失敗，重新載入</button>:'讀取案例中…'}</div> :
      selected?<div className="ac-case-detail">
        <div className="ac-case-controls">
          <button className="ac-secondary-btn" onClick={back}>返回列表</button>
          <strong>{selected.name}</strong>
        </div>
        <video ref={video} key={url} src={url+'.mp4'} poster={url+'.jpg'} muted controls playsInline
          autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches} onError={()=>fail(true)} onLoadedData={()=>fail(false)}/>
        {error&&<button className="ac-secondary-btn" onClick={()=>video.current.load()}>影片無法播放，按此重試</button>}
        {!native&&<div className="ac-case-controls">
          <span>畫面變化 · {selected.duration.toFixed(1)} 秒</span>
          {selected.peaks.map(([t,z])=><button key={t} className="ac-secondary-btn" onClick={()=>{video.current.pause();video.current.currentTime=t}}>
            {t}s · {zoneNames[z]}
          </button>)}
        </div>}
        <div>{groups[selected.cat][lang]} · {kind[selected.decision]}{item?` · ${item.label}`:' · 暫無直接對應的內建效果'}</div>
        {item&&<div className="ac-case-controls">
          <button className="ac-secondary-btn" onClick={()=>{fail(false);compare(!native)}}>{native?'看原案例':'看內建示範'}</button>
          <button className="ac-primary-btn" onClick={()=>{close();onAdd(item)}}>套用內建效果</button>
        </div>}
      </div>:<>
        <div className="ac-case-controls">
          <input type="search" className="ac-search-input" aria-label="搜尋案例" placeholder="搜尋案例或效果" value={q} onChange={e=>{search(e.target.value);go(0)}}/>
          <Select ariaLabel="案例分類" value={cat} onChange={e=>{filter(e.target.value);go(0)}}>
            <option value="">全部分類</option>
            {Object.entries(groups).map(([id,n])=><option value={id} key={id}>{n[lang]} ({rows.filter(r=>r.cat===id).length})</option>)}
          </Select>
        </div>
        <div className="ac-case-grid" key={`${page}-${cat}-${q}`} ref={grid}>
          {!hits.length&&<p role="status">找不到案例，請試其他關鍵字或分類。</p>}
          {hits.slice(page*perPage,(page+1)*perPage).map(r=><button key={r.slug} data-slug={r.slug} onClick={()=>{
            origin.current=r.slug;scroll.current=grid.current.scrollTop;select(r);
          }}>
            <img loading="lazy" src={base+r.slug+'.jpg'} alt="" onError={e=>{e.currentTarget.alt='封面載入失敗，點按看片'}}/>
            <strong>{r.name}</strong><small>{groups[r.cat][lang]} · {r.duration.toFixed(1)}s</small>
          </button>)}
        </div>
        <div className="ac-case-controls ac-case-pages">
          <button className="ac-secondary-btn" disabled={!page} onClick={()=>go(page-1)}>上一頁</button>
          <span aria-live="polite">{hits.length} 項{pages?` · ${page+1} / ${pages}`:''}</span>
          <button className="ac-secondary-btn" disabled={page+1>=pages} onClick={()=>go(page+1)}>下一頁</button>
        </div>
      </>}
  </ModalDialog>;
}
