import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { Icons } from './icons.jsx';
import { DEVICE_PRESETS, ATMO_PRESETS } from '../mockup-atmosphere.mjs';
import {BrandStar} from './BrandLibrary.jsx';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { searchList } from '../search.mjs';
import { Prompt, Tool, say, canHoverFine, FxDensityButton, FilterPillBar } from './CardTools.jsx';
import { displayOrder } from '../display-order.mjs';
import { LiveCardEyeButton, LiveCardStage, useCardLivePreview } from './CardLivePreview.jsx';
import { WaterfallGrid, aspectPaddingStyle } from './WaterfallGrid.jsx';

const DEVICE_NATURAL_ASPECT = {
  iphone: '9 / 16',
  macbook: '16 / 10',
  browser: '16 / 10',
  ipad: '4 / 3',
};

const ATMO_NATURAL_ASPECT = {
  sparkles: '9 / 16',
  bokeh: '16 / 9',
  embers: '9 / 16',
  snow: '4 / 5',
  confetti: '16 / 9',
};

import {ModalDialog} from './Modals.jsx';
import {createPortal} from 'react-dom';
function PresetLiveCard({ entry, lang = 0, liveFactory = null, onAdd, eager = false }) {
  const [open,setOpen]=useState(false);
  const [imgErr, setImgErr] = useState(false);
  const { payload, categoryLabel, naturalAspect, visualKind, device, color } = entry;
  const wrapRef = useRef(null);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const flashTimer = useRef(null);
  const clickTimer = useRef(null);
  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (clickTimer.current) clearTimeout(clickTimer.current);
  }, []);
  const hoverFine = canHoverFine();
  const liveKey = `preset:${payload.presetId}`;
  const liveCtx = liveFactory
    ? {
        liveKey,
        activeKey: liveFactory.activeKey,
        versionKey: `${liveFactory.versionKey}:${liveKey}`,
        buildPreview: () => liveFactory.buildForItem(payload),
      }
    : null;
  const liveState = useCardLivePreview(liveCtx);


  const activeAspect = naturalAspect;

  const DeviceIcon = device === 'iphone' || device === 'ipad'
    ? Icons.Smartphone
    : device === 'macbook'
      ? Icons.Laptop
      : Icons.Code2;

  return (
    <article ref={wrapRef} className={`ac-card-wrap ${appliedFlash ? 'is-applied' : ''} ${liveState.active ? 'is-live' : ''}`} data-preset-card={payload.presetId}>
      <button
        type="button"
        className="ac-fx-card"
        aria-label={`${categoryLabel} · ${payload.label}`}
        title={`${payload.label} · ${categoryLabel} · ${T('雙擊或拖曳加入時間軸')}`}
        draggable={hoverFine}
        onDragStart={(e) => startAlterDrag(e, payload)}
        onDragEnd={clearAlterDrag}
        onClick={()=>{
          if (clickTimer.current) clearTimeout(clickTimer.current);
          clickTimer.current = setTimeout(() => { clickTimer.current = null; setOpen(true); }, 180);
        }}
        onDoubleClick={(e)=>{
          e.stopPropagation();
          if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null; }
          setOpen(false);
          onAdd(payload);
        }}
      >
        <div
          className="ac-card-film"
          data-active-aspect={activeAspect}
          style={aspectPaddingStyle(activeAspect)}
        >
          {!imgErr && (
            <img
              alt=""
              loading={eager ? 'eager' : 'lazy'}
              src={`/card-preview/${payload.props.mockup?'device':'atmo'}-${payload.presetId}.jpg`}
              onError={() => setImgErr(true)}
            />
          )}
          {imgErr && (
            <div className="ac-mockup-schematic" aria-hidden="true">
              {visualKind === 'device' ? (
                <div className={`ac-mockup-schematic-frame is-${device}`} />
              ) : (
                <div className="ac-mockup-schematic-dots">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className="ac-mockup-schematic-dot" style={{ background: color }} />
                  ))}
                </div>
              )}
              <span className="ac-mockup-schematic-caption">{categoryLabel}</span>
            </div>
          )}
          {appliedFlash && <span className="ac-card-applied-badge" role="status">{T('已套用')}</span>}
        </div>
        <div className="ac-fx-meta">
          <strong title={payload.label}>{payload.label}</strong>
        </div>
      </button>

      <div className="ac-card-foot" role="group" aria-label={payload.label}>
        <BrandStar item={payload} foot />
        <Prompt item={payload} lang={lang} iconOnly />
        <Tool label={`${T('預覽')} · ${payload.label}`} className="ac-card-foot-btn" onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
          <Icons.Eye size={14} />
        </Tool>
      </div>
      {open&&createPortal(<ModalDialog title={payload.label} wide close={()=>{ if (liveState.active) liveFactory?.onToggleLive(liveKey); setOpen(false); }}>
        <div className="ac-demo-stage">
          {liveState.active
            ? <div className="ac-demo-live" style={(() => { const a = String(liveState.preview?.aspect || liveFactory?.targetAspect || '9 / 16'); const [w, h] = a.split('/').map((n) => Number(n) || 1); return { '--live-ar': `${w} / ${h}`, '--live-w': w / h }; })()}><LiveCardStage preview={liveState.preview} loading={liveState.loading} error={liveState.error} /></div>
            : <video className="ac-demo-large" src={`/card-preview/${payload.props.mockup?'device':'atmo'}-${payload.presetId}.mp4`} muted autoPlay controls playsInline loop/>}
        </div>
        {liveFactory && (
          <div className="ac-demo-mode" role="tablist" aria-label={T('預覽方式')}>
            <button type="button" role="tab" aria-pressed={!liveState.active} onClick={() => { if (liveState.active) liveFactory.onToggleLive(liveKey); }}>{T('示範影片')}</button>
            <button type="button" role="tab" aria-pressed={liveState.active} onClick={() => { if (!liveState.active) liveFactory.onToggleLive(liveKey); }}>{T('套在目前片段')}</button>
          </div>
        )}
        {payload.desc && <p className="ac-demo-desc">{payload.desc}</p>}
        <div className="ac-demo-actions"><BrandStar item={payload} full/><Prompt item={payload} lang={lang}/><button type="button" className="ac-primary-btn" onClick={()=>{ if (liveState.active) liveFactory?.onToggleLive(liveKey); onAdd(payload); setOpen(false); }}>{T('套用效果')}</button></div>
      </ModalDialog>,document.body)}
    </article>
  );
}

export function MockupAtmoPanel({ lang = 0, liveFactory = null, onAdd, onCollapse = null }) {
  const [group, setGroup] = useState('all');
  const [q, setQ] = useState('');

  const items = useMemo(
    () => [
      ...DEVICE_PRESETS.map((d) => ({
        group: 'device',
        categoryLabel: say(lang, '3D 實機外框', 'Device Frame', '디바이스', 'デバイス枠'),
        naturalAspect: d.device==='iphone'?'9 / 16':'16 / 9',
        visualKind: 'device',
        device: d.device,
        color: '#818cf8',
        payload: {
          kind: 'mofast',
          presetId: d.id,
          label: ({iphone:T('手機直屏框'),macbook:T('筆電展示框'),browser:T('桌面瀏覽器'),ipad:T('創作平板')})[d.device]||d.label,
          desc: d.desc,
          duration: 3.5,
          props: {
            mockup: { device: d.device, finish: 'titanium', camera: 'float-tilt', glare: 35, shadow: 55, url: 'altercut.studio' },
          },
        },
      })),
      ...ATMO_PRESETS.map((a) => ({
        group: 'atmo',
        categoryLabel: say(lang, '粒子氛圍', 'Atmosphere', '파티클', 'パーティクル'),
        naturalAspect: '9 / 16',
        visualKind: 'atmo',
        device: 'atmo',
        color: a.color,
        payload: {
          kind: 'mofast',
          presetId: a.id,
          label: T(a.label),
          desc: a.desc,
          duration: 4.0,
          props: {
            atmosphere: { kind: a.kind, density: 26, speed: 1, color: a.color },
          },
        },
      })),
    ],
    [lang]
  );

  const term = q.trim().toLowerCase();
  const visible = searchList(displayOrder(items,it=>it.payload.presetId), q, (it) => ({ title: it.payload.label, text: `${it.payload.desc} ${it.categoryLabel} ${it.payload.presetId}` })).filter((it) => {
    if (group !== 'all' && it.group !== group) return false;
    return true;
  });

  return (
    <section className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2>{T('3D 裝置與粒子氛圍')} ({items.length})</h2>
        {onCollapse && (
          <Tool label={T('收起側欄')} onClick={onCollapse}>
            <Icons.ChevronLeft size={14} />
          </Tool>
        )}
      </div>

      <div className="ac-fx-search-tools">
      <div className="ac-search-row">
        <Icons.Search size={13} />
        <input
          className="ac-search-input"
          type="search"
          aria-label={T('搜尋裝置或粒子效果')}
          placeholder={T('搜尋裝置或粒子名稱…')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <FxDensityButton lang={lang} />
      </div>

      <FilterPillBar lang={lang}>
        {[
          ['all', say(lang, '全部', 'All', '전체', 'すべて')],
          ['device', say(lang, '3D 實機外框', 'Devices', '디바이스', 'デバイス枠')],
          ['atmo', say(lang, '粒子氛圍', 'Atmosphere', '분위기', '粒子')],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            aria-pressed={group === id}
            className={`ac-filter-pill ${group === id ? 'active' : ''}`}
            onClick={() => setGroup(id)}
          >
            {lbl}
          </button>
        ))}
      </FilterPillBar>

      <WaterfallGrid className="ac-fx-grid is-waterfall">
        {visible.map((entry, idx) => (
          <PresetLiveCard
            key={entry.payload.presetId}
            entry={entry}
            lang={lang}
            eager={idx < 8}
            liveFactory={liveFactory}
            onAdd={onAdd}
          />
        ))}
      </WaterfallGrid>
    </section>
  );
}
