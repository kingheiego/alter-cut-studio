import React,{useEffect,useRef,useState} from 'react';
import {Select} from './icons.jsx';
import {ModalDialog} from './Modals.jsx';

const groups=['新增轉場','現有素材包','原廠目錄參考'];
const srcFor=(pack,n)=>`/pack-proof/${encodeURIComponent(pack.code)}/${String(Math.floor(n/pack.perPage)+1).padStart(3,'0')}.jpg`;

// Crop a proof sheet in the browser. The same JPEG provides both the
// contact sheet and the full-resolution, three-frame detail.
function ProofFrame({pack,n}){
  const cols=pack.perPage/5,slot=n%pack.perPage,w=1520/cols-32;
  const x=49+(slot%cols)*1520/cols,y=134+Math.floor(slot/cols)*252;
  const [status,set]=useState('loading');
  return <span className="ac-proof-frame" style={{aspectRatio:`${w}/164`}}>
    <img src={srcFor(pack,n)} alt={pack.entries[n][0]} onLoad={()=>set('ready')} onError={()=>set('failed')}
      style={{width:`${160000/w}%`,left:`${-100*x/w}%`,top:`${-100*y/164}%`}}/>
    {status!=='ready'&&<span role="status">{status==='failed'?'截圖無法讀取，請重新整理':'讀取截圖中…'}</span>}
  </span>;
}
export function PackProof(){
  const [catalog,setCatalog]=useState([]),[error,fail]=useState(false);
  const [group,setGroup]=useState(0),[chosen,choose]=useState(()=>new URLSearchParams(location.search).get('pack-proof')||''),[query,search]=useState('');
  const [page,go]=useState(0),[focus,open]=useState(null),[dark,toggle]=useState(false);
  const scroll=useRef(null);
  useEffect(()=>{
    document.title='素材包截圖 · Alter Cut Studio';
    fetch('/pack-proof/index.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(setCatalog).catch(()=>fail(true));
  },[]);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark]);
  useEffect(()=>{if(scroll.current)scroll.current.scrollTop=0},[group,chosen,query,page]);
  const packs=catalog.filter(p=>p.code.startsWith(`0${group+1}-`));
  const pack=packs.find(p=>p.code===chosen)||packs[0];
  const hits=(pack?.entries||[]).map(([name,category],n)=>({name,category,n}))
    .filter(r=>`${r.name} ${r.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  const limit=pack?.perPage||10,pages=Math.ceil(hits.length/limit);
  const reset=code=>{choose(code);search('');go(0);open(null)};
  const row=hits[focus];
  return <main className="ac-proof">
    <div className="ac-proof-bar">
      <h1>素材包截圖</h1>
      <a href="/" className="ac-secondary-btn">剪輯工作台</a>
      <button className="ac-secondary-btn" onClick={()=>toggle(!dark)}>{dark?'淺色':'深色'}</button>
    </div>
    {!pack?<p role="status">{error?'未能開啟截圖目錄，請確認已安裝圖冊。':'正在載入圖冊…'}</p>:<>
      <div className="ac-proof-bar ac-proof-tabs">
        {groups.map((label,i)=><button key={i} aria-pressed={group===i} className={group===i?'ac-primary-btn':'ac-secondary-btn'}
          onClick={()=>{setGroup(i);reset('')}}>{label}</button>)}
      </div>
      <div className="ac-proof-bar ac-proof-filters">
        <Select ariaLabel="選擇素材包" value={pack.code} onChange={e=>reset(e.target.value)}>
          {packs.map(p=><option key={p.code} value={p.code}>{p.title}（{p.entries.length}）</option>)}
        </Select>
        <input className="ac-search-input" type="search" aria-label="搜尋截圖" placeholder="搜尋包內效果或分類" value={query}
          onChange={e=>{search(e.target.value);go(0)}}/>
      </div>
      <p className="ac-proof-note">{pack.note}</p>
      <section ref={scroll} className={'ac-proof-grid '+(group===0?'triple':'')}>
        {!hits.length&&<p role="status">找不到效果，請試其他名稱或編號。</p>}
        {hits.slice(page*limit,(page+1)*limit).map((item,i)=><button key={pack.code+item.n} onClick={()=>open(page*limit+i)}>
          <ProofFrame pack={pack} n={item.n}/>
          <strong>{item.name}</strong><small>{item.category}</small>
        </button>)}
      </section>
      <div className="ac-proof-bar ac-proof-pages">
        <button className="ac-secondary-btn" disabled={!page} onClick={()=>go(page-1)}>上一頁</button>
        <span aria-live="polite">{hits.length} 項{pages?` · ${page+1} / ${pages}`:''}</span>
        <button className="ac-secondary-btn" disabled={page+1>=pages} onClick={()=>go(page+1)}>下一頁</button>
      </div>
      {row&&<ModalDialog title={row.name} wide close={()=>open(null)}>
        <div className={`ac-proof-zoom ${group===0?'triple':''}`}><ProofFrame key={row.n} pack={pack} n={row.n}/></div>
        <strong>{row.category}</strong>
        <div className="ac-proof-bar ac-proof-pages">
          <button className="ac-secondary-btn" disabled={focus===0} onClick={()=>open(focus-1)}>上一款</button>
          <a href={srcFor(pack,row.n)} target="_blank" rel="noreferrer">查看整頁原圖</a>
          <button className="ac-secondary-btn" disabled={focus===hits.length-1} onClick={()=>open(focus+1)}>下一款</button>
        </div>
      </ModalDialog>}
    </>}
  </main>;
}
