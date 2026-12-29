import React from 'react';
import {displayOrder} from '../display-order.mjs';
import {activeSet,sets,portraitFrame,groupOf} from '../presenter-sets.mjs';
import {fieldGroups,fieldPath,atlasIndex} from '../atlas-labels.mjs';
import {families as baseFamilies} from '../material-sets.mjs';
const hasAtlas=atlasIndex.fields.length>0
const families=hasAtlas?[...fieldGroups,['更多','More','기타','その他']]:baseFamilies
import {liveCutout} from '../cutout-clip.mjs';
import {canvasSize} from '../model.mjs';
import {CutoutButton} from './CutoutControls.jsx';

export function PresenterSets({clip,p,media,lang,cutoutMode,patch}){
  const L=(...v)=>v[lang]||v[0],on=!!liveCutout(clip),sel=activeSet(clip);
  const source=media.find(a=>a.id===clip.id);
  const [w,h]=canvasSize(p);
  const canFrame=on&&!clip.hidden&&!clip.pin?.on&&!clip.keyframes?.enabled&&source?.width>0&&source?.height>0;
  const position=side=>portraitFrame(source.width/source.height,w/h,side);
  const framed=clip.zoom!==undefined&&clip.zoom!==1||clip.panX||clip.panY||clip.rotate||clip.crop||clip.scaleX>1||clip.scaleY>1;
  const name=sets.find(row=>row[0]===sel);
  const [family,setFamily]=React.useState(()=>sel?groupOf(sel):0);
  const [plain,setPlain]=React.useState(false)
  const list=React.useRef(null);
  return <details className="ac-set-picker">
    <summary>{L('人像背景','Presenter backdrop','인물 배경','人物の背景')}<span>{name?L(...name.slice(1)):sets.length}</span></summary>
    {!on?<CutoutButton clip={clip} cutoutMode={cutoutMode} disabled={clip.hidden}/>:<>
      <div className="ac-set-positions">
        {[-1,0,1].map((side,i)=><button type="button" key={side} disabled={!canFrame} onClick={()=>patch(position(side))}>
          {L(['靠左','置中','靠右'],['Left','Center','Right'],['왼쪽','중앙','오른쪽'],['左','中央','右'])[i]}
        </button>)}
      </div>
      <small>{canFrame?L('半身預設 · 檢查髮邊和手持物件','Half frame · Check hair and held objects','반신 · 머리카락과 소품 확인','上半身 · 髪と手持ちの物を確認'):L('請用現有變形或關鍵幀調整位置','Use the current transform or keyframes','변형 또는 키프레임으로 이동','変形またはキーフレームで移動')}</small>
    </>}
    <div className="ac-shell-fields"><select aria-label={L('背景分類','Backdrop type','배경 유형','背景の種類')} value={family} onChange={e=>{setFamily(+e.target.value);list.current?.scrollTo(0,0)}}>
      {families.map((labels,k)=><option key={k} value={k}>{L(...labels)}</option>)}
    </select>{hasAtlas&&<button type="button" aria-pressed={plain} onClick={()=>setPlain(!plain)}>{plain?L('看示範','Example','예시','使用例'):L('看原圖','Original','원본','原画')}</button>}</div>
    <div className="ac-set-list ac-atlas-grid" ref={list}>
      {displayOrder(sets.filter(row=>groupOf(row[0])===family),row=>row[0]).map(([id,...names])=><button type="button" disabled={!on||clip.hidden} key={id} aria-pressed={sel===id}
        onClick={()=>patch({presenterSet:id,...(!sel&&!framed&&canFrame?position(0):{})})}>
        <img loading="lazy" decoding="async" src={plain||!hasAtlas?fieldPath(id):atlasIndex.fields.some(f=>f.free&&f.id===id)?`/card-preview/builtin-${id}.jpg`:atlasIndex.fields.some(f=>f.id===id)?`/showcase-media/atlas/demo-${id}.jpg`:fieldPath(id)} alt=""/><span>{L(...names)}</span>
      </button>)}
    </div>
    {sel&&<><div className="ac-set-positions">{['','paper','ink'].map((tone,i)=><button type="button" key={tone} aria-pressed={(clip.setWash||'').split('-')[0]===tone} onClick={()=>patch({setWash:tone?tone+(w>h?'-left':'-top'):undefined})}>{L(['原光','提亮','壓暗'],['Natural','Lighten','Darken'],['원본','밝게','어둡게'],['元の光','明るく','暗く'])[i]}</button>)}</div>
    <button type="button" className="ac-set-clear" disabled={clip.hidden} onClick={()=>patch({presenterSet:'',setWash:undefined})}>{L('移除佈景','Clear backdrop','배경 지우기','背景を外す')}</button></>}
  </details>;
}
