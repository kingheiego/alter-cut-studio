import React,{useState} from 'react';
import {findSurface,surfaces} from '../surface-map.mjs';
import {quadOk} from '../corner-pin.mjs';
import {atlasIndex,shellGroups,fieldGroups,fieldName,shellTitle,fieldPath} from '../atlas-labels.mjs';

const groups=['手機|Phone|모바일|スマホ','電腦|PC|컴퓨터|パソコン','電視|TV|TV|テレビ','燈箱|Poster|포스터|ポスター','廣告牌|Outdoor|옥외|屋外','印花|Print|인쇄|プリント'];
const names=['直立手機','斜放手機','平板直式','平板橫式','石桌筆電','桌上螢幕','老式電腦','懸浮筆電','木殼電視','紅色電視','客廳電視','投影布幕','地鐵燈箱','航廈看板','街頭燈箱','畫廊掛畫','公路看板','月台廣告','戲院招牌','大型屏幕','棉質上衣','深藍上衣','帆布袋','長袖上衣','橡木托手機','橡木檯筆電','天線小電視','綠磚燈箱'];
const OWN={deskphone:['Phone on oak','원목 받침 휴대폰','木の台のスマホ'],oaklaptop:['Laptop on oak','원목 책상 노트북','木の机のノートPC'],cubetv:['TV with aerial','안테나 텔레비전','アンテナ付きテレビ'],tilebox:['Green tile lightbox','초록 타일 조명 간판','緑タイルの電飾看板']};
export function SmartSurface({clip,patch,lang,media,children}){
 const l=str=>str.split('|')[lang]||str.split('|')[0],mk=clip.mockup||{},plate=findSurface(mk.surface);
 const visibleGroups=groups.map((_,i)=>i).filter(i=>surfaces.some(s=>s.g===i));
 const [group,select]=useState(plate?.g??visibleGroups[0]);
 const [classic,setClassic]=useState(!atlasIndex.stock.length||!!plate&&!plate.scene)
 const [section,tab]=useState('frame')
 const [status,notify]=useState('')
 const [placeGroup,setPlaceGroup]=useState(8)
 const [busy,uploading]=useState(false)
 const change=props=>patch({mockup:{...mk,...props}});
 const q=mk.surfaceQuad||plate?.q;
 const [invalid,error]=useState(false);
 function corner(i,v){
   const next=q.slice();next[i]=Math.max(0,Math.min(100,Number(v)));
   if(!quadOk(next,1)){error(true);return}
   error(false);change({surfaceQuad:next});
 }
 const [copied,setCopied]=useState(false);
 return <div className="ac-set-picker ac-surface">
   <div className="ac-set-positions">{['frame','place','style'].map((v,j)=><button key={v} disabled={j>0&&!plate?.scene} aria-pressed={section===v} onClick={()=>tab(v)}>{l(['款式|Frames|종류|種類','環境|Scene|장소|背景','外觀|Style|모양|外観'][j])}</button>)}</div>
   {section==='frame'&&<>
   {!!atlasIndex.stock.length&&<button type="button" className="ac-set-clear" onClick={()=>{setClassic(!classic);select(0)}}>{classic?l('切換分層套版|Layered frames|레이어형|レイヤー型'):l('查看一體構圖|Photo scenes|사진 장면|写真シーン')}</button>}
   {classic?<><div className="ac-set-categories">{visibleGroups.map(i=><button key={i} type="button" aria-pressed={group===i} onClick={()=>select(i)}>{l(groups[i])}</button>)}</div>
   <div key={group} className="ac-set-list">
    {surfaces.filter(s=>s.g===group).map(s=><button type="button" key={s.id} data-surface={s.id} aria-pressed={plate===s} onClick={()=>{
     error(false);setCopied(false);
     change({surface:s.id,device:'macbook',presetId:'mockup-macbook',camera:'zoom-push',bgMode:'transparent',scale:94,screenFit:'cover',surfaceQuad:undefined,surfaceMode:'insert',screenBgMode:s.g===5?'color':'black',screenBgColor:s.id==='navy'?'#000000':'#ffffff'})
    }}><img src={'/showcase-media/surface-'+s.id+'.jpg'} alt="" loading="lazy"/><span>{lang===0?names[s.num]:OWN[s.id]?OWN[s.id][lang-1]:l(groups[group])+' '+(s.num%4+1)}</span></button>)}
   </div></>:<>
   <select aria-label={l('分類|Category|분류|分類')} value={group} onChange={e=>select(+e.target.value)}>{shellGroups.map((g,i)=><option key={i} value={i}>{g[lang]}</option>)}</select>
   <div className="ac-set-list ac-atlas-grid">{atlasIndex.stock.filter(s=>s.g===group).map(s=><button key={s.id} type="button" data-surface={s.id} aria-pressed={plate===s} onClick={()=>{error(false);change({surface:s.id,device:'macbook',presetId:'mockup-macbook',camera:'zoom-push',scale:94,bgMode:'transparent',surfaceQuad:undefined,surfaceMode:'insert',place:plate?.scene?mk.place:s.scene,screenFit:'contain',screenBgMode:'color',screenBgColor:s.print&&!s.light?'#ffffff':'#141415'})}}>
     <img alt="" loading="lazy" src={'/showcase-media/atlas/demo-'+s.id+'.jpg'}/><span>{shellTitle(s,lang)}</span></button>)}</div></>}
   </>}
   {plate?.scene&&section==='place'&&<>
    <select aria-label={l('佈景分類|Backdrop type|배경 유형|背景の種類')} value={placeGroup} onChange={e=>setPlaceGroup(+e.target.value)}>{fieldGroups.map((g,i)=><option key={i} value={i}>{g[lang]}</option>)}</select>
    <div className="ac-set-list ac-atlas-grid">{atlasIndex.fields.filter(f=>f.g===placeGroup).map(f=><button type="button" key={f.id} aria-pressed={(mk.place||plate.scene)===f.id} onClick={()=>change({place:f.id})}><img alt="" loading="lazy" src={fieldPath(f.id)}/><span>{fieldName(f)[lang]}</span></button>)}</div>
    <label className="ac-field">{l('匯入背景相片|Import backdrop|배경 사진|背景を読み込む')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{
     const file=e.target.files?.[0];if(!file)return
     uploading(true);notify(l('載入中|Loading|로딩 중|読み込み中'))
     try{const r=await fetch('/api/screen-kit/file',{method:'POST',headers:{'Content-Type':file.type},body:file});const j=await r.json();if(!r.ok||!j.url)throw Error();change({place:j.url});notify('')}catch{notify(l('未能載入，請重試|Import failed. Retry.|다시 시도하세요|再試行してください'))}finally{uploading(false)}
    }}/></label><small role="status">{status}</small>
    <button className="ac-set-clear" onClick={()=>change({place:plate.scene})}>{l('還原環境|Reset scene|기본 배경|背景を戻す')}</button>
   </>}
   {plate?.scene&&section==='style'&&<>
    {[['shellX','X',-40,40,0],['shellY','Y',-40,40,0],['scale',l('大小|Size|크기|サイズ'),50,125,100],['shellWidth',l('寬度|Width|너비|幅'),50,180,100],['shellSpin',l('角度|Angle|각도|角度'),-30,30,0]].map(([k,s,min,max,d])=><label className="ac-shell-row" key={k}>{s}<input type="range" min={min} max={max} value={mk[k]??d} onChange={e=>change({[k]:+e.target.value})}/><output>{mk[k]??d}{k==='shellSpin'?'°':'%'}</output></label>)}
    <label className="ac-shell-row">{l('外殼|Tint|색상|色')}<input type="color" value={mk.shellTint||'#c85522'} onChange={e=>change({shellTint:e.target.value})}/></label>
    <button className="ac-set-clear" onClick={()=>change({shellX:0,shellY:0,scale:100,shellWidth:100,shellSpin:0,shellTint:''})}>{l('還原外觀|Reset style|모양 재설정|外観を戻す')}</button>
   </>}
   {plate&&<>
    <div className="ac-set-positions">{['insert','green','blue'].map((m,i)=><button type="button" key={m} data-mode={m} aria-pressed={(mk.surfaceMode||'insert')===m} onClick={()=>change({surfaceMode:m})}>{l(['套入|Insert|삽입|挿入','綠幕|Green|녹색|緑幕','藍幕|Blue|파랑|青幕'][i])}</button>)}</div>
    <label className="ac-field"><span>{l('替換片段素材|Replace clip media|클립 교체|素材を変更')}</span>
     <select value={clip.id} onChange={e=>{
       const a=media.find(a=>a.id===e.target.value);
       if(a)patch({id:a.id,start:0,end:a.still?clip.end-clip.start:Math.min(clip.end-clip.start,a.duration),cutout:undefined,person:undefined,sheet:undefined,mockup:{...mk,surfaceMode:'insert'}})
     }}>{media.filter(a=>a.id===clip.id||((a.still||a.width>0)&&a.duration>0)).map(a=><option value={a.id} key={a.id}>{a.name||a.id}</option>)}</select>
    </label>
    {children}
    <details><summary>{l('貼圖四角|Media corners|모서리|四隅')}</summary>
      {['左上|Top left|왼쪽 위|左上','右上|Top right|오른쪽 위|右上','右下|Bottom right|오른쪽 아래|右下','左下|Bottom left|왼쪽 아래|左下'].map((label,i)=><div className="ac-set-quad" key={i}>
        <span>{l(label)}</span>{['X','Y'].map((axis,j)=><label key={axis}>{axis}<input type="number" min="0" max="100" step=".1" aria-label={l(label)+' '+axis} value={q[2*i+j]} onChange={e=>corner(2*i+j,e.target.value)}/></label>)}
      </div>)}
      {invalid&&<small role="alert">{l('四角不可交叉|Corners cannot cross|교차할 수 없습니다|四隅は交差できません')}</small>}
      <button type="button" className="ac-set-clear" onClick={()=>{error(false);change({surfaceQuad:undefined})}}>{l('重設四角|Reset corners|모서리 초기화|四隅をリセット')}</button>
    </details>
    <button type="button" className="ac-set-clear" onClick={async()=>{
      const msg=`Alter Cut Studio · ${plate.id}. Use my selected clip as the insert. Do not change the original. Copy the edit into a new project. Set clip.mockup = ${JSON.stringify({...mk,surfaceMode:'insert',surfaceQuad:q})}. The four pairs are TL, TR, BR, BL in percent of this plate. Keep the media inside the mapped plane; remeasure if the plate is replaced. Use ${(plate.scene?plate.print:plate.g===5)?'flat fabric print, retain weave and shadows':'the visible inside edges of the bezel'}. ${plate.scene?'Keep shell, background and incoming clip as separate layers. Change shell tint only; transform shell and mapped insert as one.':''} Preserve the media aspect; keep labels editable in the quiet area outside the screen. If the template or its image is missing, report it and stop. Preview first, never publish.`;
      try{await navigator.clipboard.writeText(msg);setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{window.prompt('AI',msg)}
    }}>{copied?l('已複製|Copied|복사됨|コピー済み'):l('複製 AI 套版指令|Copy AI settings|AI 지시 복사|AI 指示をコピー')}</button>
    <button type="button" className="ac-set-clear" onClick={()=>{tab('frame');patch({mockup:undefined})}}>{l('移除套版|Remove scene|장면 삭제|シーンを外す')}</button>
   </>}
 </div>
}
