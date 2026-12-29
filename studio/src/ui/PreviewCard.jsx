import React, { useEffect, useRef, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { Prompt, canHoverFine, isTouchPrimary } from './CardTools.jsx';
import { previewAspect, previewRelease } from '../preview-direction.mjs';
import { LiveCardEyeButton, LiveCardStage, useCardLivePreview } from './CardLivePreview.jsx';
import { aspectPaddingStyle, detectMediaNaturalAspect } from './WaterfallGrid.jsx';

import { ModalDialog } from './Modals.jsx';
import { Icons, Select } from './icons.jsx';
import { createPortal } from 'react-dom';
import { zhLabel } from '../collections.mjs';
import { BrandStar } from './BrandLibrary.jsx';
const FAMILY_TITLE = {
  '腰間環繞': ['腰間環繞', 'Orbit Around Subject', '피사체 궤도 회전', '被写体オービット'],
  '背後大字': ['背後大字', 'Headline Behind Subject', '인물 뒤 대형 자막', '人物の裏見出し'],
};
const previewQ = () => previewRelease + ['', '&lang=en', '&lang=ko', '&lang=ja'][uiLang()];
// 款式名：兩截式名稱喺同一張卡入面，前半截有重複就出後半截（彈出・香檳金 → 香檳金），否則出前半截（漫畫重擊・示範字 → 漫畫重擊）
const splitName=(v,lang)=>String(lang===0?zhLabel(v.label):v.label).split(/・| · /);
const styleNames=(list,lang)=>{const parts=list.map((v)=>splitName(v,lang)),n={};for(const q of parts)n[q[0]]=(n[q[0]]||0)+1;return parts.map((q)=>q.length>1&&n[q[0]]>1?q.slice(1).join(' · '):q[0]);};
export function PreviewCard({ attrs, button, source, item, lang, apply, liveFactory = null, variants = [], family = '', familyTitle = '', isFav = false, onToggleFav = null, eager = false, auto = false }) {
  const [choice,choose]=useState(null);
  const options=[item,...variants],selected=options[choice]||item;
  const selectedBase='/card-preview/'+(selected===item?source:`${selected.kind}-${selected.presetId}`);
  const title=item.source?item.label:familyTitle||(lang===0
    ?(['腰間環繞','背後大字'].includes(family)?family:zhLabel(item.label))
    :(FAMILY_TITLE[family]?.[lang]||item.label));
  const base = '/card-preview/' + source, names = choice===null ? [] : styleNames(options,lang);
  const wrapRef = useRef(null);
  const ref = useRef(null);
  const [active, set] = useState(false);
  const [seen, setSeen] = useState(false);
  const [error, fail] = useState(false);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const flashTimer = useRef(null);
  const clickTimer = useRef(null);
  const [naturalAspect, setNaturalAspect] = useState(() => previewAspect(source));

  useEffect(() => {
    setNaturalAspect(previewAspect(source));
  }, [source]);

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (clickTimer.current) clearTimeout(clickTimer.current);
  }, []);

  // 口播類：字點樣彈出嚟先係重點，入到畫面就自己播，唔使等滑鼠
  useEffect(() => {
    if (!auto || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const io = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio >= 0.4), { threshold: [0, 0.4] });
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, [auto]);

  const touchMode = isTouchPrimary();
  const hoverFine = canHoverFine();

  const liveCtx = liveFactory
    ? {
        liveKey: `card:${source}`,
        activeKey: liveFactory.activeKey,
        versionKey: `${liveFactory.versionKey}:${source}`,
        buildPreview: () => liveFactory.buildForItem(item),
      }
    : null;
  const liveState = useCardLivePreview(liveCtx);


  const activeAspect = naturalAspect;

  function start() {
    if (!hoverFine) return;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fail(false);
      set(true);
    }
  }
  function stop() {
    if (!seen) ref.current?.pause();
    set(false);
  }
  async function handleTapApply() {
    const result=apply?.(selected);
    if((result?.then?await result:result)===false){choose(null);return;}
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setAppliedFlash(true);
    flashTimer.current = setTimeout(() => setAppliedFlash(false), 1400);
    if (liveState.active) liveFactory?.onToggleLive(`card:${source}`);
    choose(null);
  }

  return (
    <article ref={wrapRef} className={`ac-card-wrap ${appliedFlash ? 'is-applied' : ''} ${liveState.active ? 'is-live' : ''}`} {...attrs}>
      <button
        type="button"
        className="ac-fx-card"
        {...button}
        aria-label={button?.['aria-label'] || title}
        draggable={hoverFine && !touchMode ? Boolean(button?.draggable) : false}
        onMouseEnter={start}
        onMouseLeave={stop}
        onFocus={(e) => { if (hoverFine && e.target.matches(':focus-visible')) start(); }}
        onBlur={stop}
        title={T('點擊預覽 · 雙擊直接套用 · 可拖曳至時間軸')}
        onClick={()=>{
          stop();
          if (clickTimer.current) clearTimeout(clickTimer.current);
          clickTimer.current = setTimeout(() => { clickTimer.current = null; choose(0); }, 180);
        }}
        onDoubleClick={(e)=>{
          e.stopPropagation();
          if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null; }
          stop();
          handleTapApply();
        }}
      >
        <div
          className="ac-card-film"
          data-active-aspect={activeAspect}
          style={aspectPaddingStyle(activeAspect)}
        >
          {!error && (
            <img
              loading={eager ? 'eager' : 'lazy'}
              src={base + '.jpg?v=' + previewQ()}
              alt=""
              draggable={false}
              
              onLoad={(e) => {
                const detected = detectMediaNaturalAspect(e.currentTarget);
                if (detected) setNaturalAspect(detected);
              }}
              onError={() => fail(true)}
            />
          )}
          {(active || seen) && choice === null && (
            <video
              ref={ref}
              src={base + '.mp4?v=' + previewQ()}
              poster={base + '.jpg?v=' + previewQ()}
              autoPlay
              playsInline
              muted
              loop
              draggable={false}
              onLoadedMetadata={(e) => {
                const detected = detectMediaNaturalAspect(e.currentTarget);
                if (detected) setNaturalAspect(detected);
              }}
              onError={() => (seen ? setSeen(false) : fail(true))}
            />
          )}

          {appliedFlash && <span className="ac-card-applied-badge" role="status">{T('已套用')}</span>}
          {error && <span role="status" className="ac-card-skeleton">{T('未能載入示範')}</span>}
        </div>
        <div className="ac-fx-meta">
          {(item?.code || item?.isNew || item?.releaseWeek) && <small className="ac-fx-tags">{item?.code && <span>{item.code}</span>}{(item?.isNew || item?.releaseWeek) && <b>NEW</b>}</small>}
          <strong title={title}>{title}{variants.length>0&&<span className="ac-variant-count">{['{n} 款','{n} styles','{n}종','{n} 種'][lang].replace('{n}',options.length)}</span>}</strong>
        </div>
      </button>
      <div className="ac-card-foot" role="group" aria-label={title}>
        {onToggleFav && (
          <button
            type="button"
            className={`ac-card-foot-btn ${isFav ? 'is-fav' : ''}`}
            aria-label={`${isFav ? T('取消收藏') : T('收藏效果')}：${title}`}
            aria-pressed={isFav}
            title={isFav ? T('取消收藏') : T('收藏效果')}
            onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
          >
            {isFav ? <Icons.StarFilled size={14} /> : <Icons.Star size={14} />}
          </button>
        )}
        <BrandStar item={item} foot />
        <Prompt item={item} lang={lang} preview={base + '.mp4'} iconOnly />
        {liveFactory && (
          <LiveCardEyeButton
            active={liveState.active}
            loading={liveState.loading}
            label={item.label}
            lang={lang}
            onToggle={() => { if (!liveState.active) liveFactory.onToggleLive(`card:${source}`); choose(0); }}
          />
        )}
      </div>
      {choice!==null&&createPortal(<ModalDialog title={title} wide close={()=>{ if (liveState.active) liveFactory?.onToggleLive(`card:${source}`); choose(null); }}>
        <div className="ac-demo-stage">
          {liveState.active
            ? <div className="ac-demo-live" style={(() => { const a = String(liveState.preview?.aspect || liveFactory?.targetAspect || "9 / 16"); const [w, h] = a.split("/").map((n) => Number(n) || 1); return { "--live-ar": `${w} / ${h}`, "--live-w": w / h }; })()}><LiveCardStage preview={liveState.preview} loading={liveState.loading} error={liveState.error} /></div>
            : <video className="ac-demo-large" key={selectedBase} src={selectedBase+'.mp4?v='+previewQ()} poster={selectedBase+'.jpg?v='+previewQ()} autoPlay muted playsInline controls loop/>}
        </div>
        {liveFactory && (
          <div className="ac-demo-mode" role="tablist" aria-label={T('預覽方式')}>
            <button type="button" role="tab" aria-pressed={!liveState.active} onClick={() => { if (liveState.active) liveFactory.onToggleLive(`card:${source}`); }}>{T('示範影片')}</button>
            <button type="button" role="tab" aria-pressed={liveState.active} onClick={() => { if (!liveState.active) liveFactory.onToggleLive(`card:${source}`); }}>{T('套在目前片段')}</button>
          </div>
        )}
        {variants.length>0&&<div className="ac-variant-strip" role="radiogroup" aria-label={T('選擇款式')}>{options.map((v,i)=>(
          <button key={v.studyId||v.presetId} type="button" role="radio" data-style={v.presetId} aria-checked={i===choice} className={`ac-variant-chip ${i===choice?'active':''}`} onClick={()=>choose(i)}>
            <img loading="lazy" alt="" src={`/card-preview/${i===0?source:`${v.kind}-${v.presetId}`}.jpg?v=${previewQ()}`} onError={(ev)=>{ev.currentTarget.style.visibility='hidden';}}/>
            <span>{names[i]}</span>
          </button>))}</div>}
        <div className="ac-demo-actions"><BrandStar item={selected} full/><Prompt item={selected} lang={lang}/><button className="ac-primary-btn" onClick={handleTapApply}>{T('套用效果')}</button></div>
      </ModalDialog>,document.body)}
    </article>
  );
}
