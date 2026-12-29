import { PrimInspector } from './PrimInspector.jsx';
import { displayOrder } from '../display-order.mjs';
import { isPrimPreset } from '../ac-primitives.mjs';
import React, { useEffect, useState } from 'react';
import {BrandInspector,SaveAsset,TypeSamples} from './BrandLibrary.jsx';
import {typeLabels} from '../creative-fonts.mjs';
import { isV7 } from '../v7/index.mjs';
import { V7Inspector } from './V7Inspector.jsx';
import {isBrand} from '../brand-scenes.mjs';
import { T } from './tr.mjs';
import { say } from './CardTools.jsx';
import { FilterToneSweep, BetweenTracks } from './LayerDepth.jsx';
import { lengthOf, choices, defaultCaptionStyle, normalizeCaptionStyle } from '../model.mjs';
import { igFilters, igTransitions, mediaSlotSpec, fieldsFor, layerName } from '../presets-taxonomy.mjs';
import { Icons, Select } from './icons.jsx';
import { ValueField } from './ValueField.jsx';
import { PhoneInspector, PhoneOnlySection, PhoneSection, PhoneSections } from './phone-fields.jsx';
import { AcInspector } from './AcInspector.jsx';
import { SpeedCurveEditor } from './SpeedCurveEditor.jsx';
import { VolumeCurveEditor } from './VolumeCurveEditor.jsx';
import { KeyframeCurveGraph } from './KeyframeCurveGraph.jsx';
import { COLOR_ADJUST_FIELDS, defaultColorAdjust, isIdentityAdjust, normalizeColorAdjust } from '../color-adjust.mjs';
import { useLT } from './LiveTheatreStore.mjs';
import { liveIsVisible } from './LiveTheatrePanel.jsx';
import { isAcComponent, normalizeAc, AC_FONTS, AC_TEXT_FX, AC_COMBOS } from '../ac-components.mjs';
import { recenterLayerPatch } from '../canvas-geometry.mjs';
import { PinButton, PinPanel } from './PinControls.jsx';
import { CropButton, CropPanel } from './CropOverlay.jsx';
import { cx as cropText } from './crop-kit.mjs';
import { CutoutButton, CutoutShadow } from './CutoutControls.jsx';
import { PresenterSets } from './PresenterSets.jsx';
import { SmartSurface } from './SmartSurface.jsx';
import {atlasMask} from '../atlas-masks.mjs';
import { canPinLayer, withFlat, tx } from './pin-kit.mjs';
import { normalizeKeyframeTrack, baseValuesForLayer, baseValuesForClip, sampleKeyframes, findKeyframeAt, adjacentKeyframeTime } from '../keyframes.mjs';
import { placement } from '../edit-geometry.mjs';
import { isLayerEffectAvailable, layerUnavailableHint } from '../unavailable-effects.mjs';

function stageRectAndDoc() {
  if (typeof document === 'undefined') return {};
  const frame = document.querySelector('iframe.ac-stage-iframe');
  const surf = document.querySelector('.ac-canvas-surface');
  return { doc: frame?.contentDocument || null, stageRect: surf?.getBoundingClientRect() || null };
}

// 量度前暫時攤平變形平面，置中計算先會啱
const recenter = (opts) => withFlat(opts.doc, () => recenterLayerPatch(opts));
const sectionMemory = new Map();
function CollapsibleSection(props) { return React.useContext(PhoneSections) ? <PhoneSection {...props} /> : <FoldSection {...props} />; }
function FoldSection({ title, defaultOpen, children }) {
  // 預設只展開最常用的第一組，其餘收起，減少右欄密度；用家展開過的組別會記住。
  const folded = ['畫面取景與縮放', '調色、轉場與標題', '位置、縮放與關鍵幀', '時間與進出場節奏', '字體與排版', '全片字幕與聯動文字', '配色組合', '配色與材質', '色彩細調', '音量曲線與關鍵幀', '速度倍率'].map(T).includes(String(title));
  const [open, setOpenRaw] = useState(() => sectionMemory.has(title) ? sectionMemory.get(title) : folded ? false : (defaultOpen ?? true));
  const setOpen = (fn) => setOpenRaw((v) => { const n = typeof fn === 'function' ? fn(v) : fn; sectionMemory.set(title, n); return n; });
  return (
    <section className={`ac-insp-section ${open ? 'is-open' : ''}`}>
      <button type="button" className="ac-insp-section-head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{title}</span>
        <span className="ac-insp-chevron" aria-hidden="true">
          <Icons.ChevronDown size={13} />
        </span>
      </button>
      <div className="ac-insp-section-collapse" aria-hidden={!open}>
        <div className="ac-insp-section-inner">
          <div className="ac-insp-section-body">{children}</div>
        </div>
      </div>
    </section>
  );
}

function easeLabel(lang, id) {
  switch (id) {
    case 'apple-out': return say(lang, '順滑停駐', 'Smooth ease out', '부드러운 정지', '滑らか停止');
    case 'smooth': return say(lang, '柔和漸變', 'Gentle in-out', '완만한 가감속', '穏やか');
    case 'punch': return say(lang, '彈性衝擊', 'Punch overshoot', '탄성 반동', 'バウンス');
    case 'spring': return say(lang, '物理彈簧', 'Spring physics', '물리 스프링', 'スプリング');
    case 'expo-out': return say(lang, '快速減速', 'Fast snap stop', '빠른 감속', '急速減速');
    case 'linear': return say(lang, '線性等速', 'Linear', '일정 속도', '等速');
    default: return id;
  }
}

const EASE_IDS = ['apple-out', 'smooth', 'punch', 'spring', 'expo-out', 'linear'];

function KfInlineWidget({ norm, localT, dur, clipAt = 0, enabled = false, targetKind, target, onKeyframeAction, onSeekSec }) {
  const hit = enabled ? findKeyframeAt(norm, localT) : null;
  const pts = enabled ? (norm?.points || []) : [];
  const prevT = enabled ? adjacentKeyframeTime(norm, localT, -1) : null;
  const nextT = enabled ? adjacentKeyframeTime(norm, localT, 1) : null;
  const jump = (lt) => {
    if (lt === null || lt === undefined) return;
    onSeekSec?.(clipAt + Math.max(0, Math.min(dur, lt)));
  };
  return (
    <span className="ac-kf-inline" role="group" aria-label={T('關鍵幀切換與跳轉')}>
      <button type="button" className="ac-kf-inline-btn" disabled={!pts.length || prevT === null} title={T('上一個關鍵幀')} onClick={() => jump(prevT)}>
        <Icons.ChevronLeft size={10} />
      </button>
      <button
        type="button"
        className={`ac-kf-inline-btn is-diamond ${hit ? 'is-hit' : enabled ? 'is-armed' : ''}`}
        title={hit ? T('移除此關鍵幀') : T('在目前位置新增關鍵幀')}
        onClick={() => onKeyframeAction?.(targetKind, target, 'toggleAt', localT)}
      >
        {hit ? <Icons.DiamondFilled size={10} /> : <Icons.Diamond size={10} />}
      </button>
      <button type="button" className="ac-kf-inline-btn" disabled={!pts.length || nextT === null} title={T('下一個關鍵幀')} onClick={() => jump(nextT)}>
        <Icons.ChevronRight size={10} />
      </button>
    </span>
  );
}

function MockupControlsFields({ mk, media = [], onChangeMockup,ui=0 }) {
  const [uploading, setUploading] = useState(false);
  const bgMode = mk.screenBgMode || 'black';
  const posters = (media || []).filter((m) => m.poster).slice(0, 6);
  const uploadBgFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const r = await fetch('/api/screen-kit/file', {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'image/png' },
        body: file,
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res.url) onChangeMockup({ screenBgMode: 'image', screenBgImage: res.url });
    } finally {
      setUploading(false);
    }
  };
  return (
    <>
      <div className="ac-field-row">
        <label className="ac-field">
          {!mk.surface&&<><span>{T('外框比例')}</span>
          <Select ariaLabel={T('外框比例')} value={mk.aspect === 'source' ? 'auto' : (mk.aspect || 'auto')} onChange={(e) => onChangeMockup({ aspect: e.target.value })}>
            <option value="auto">{T('器材物理比例 (鎖定不變形)')}</option>
            {mk.device === 'iphone' && <option value="9:19.5">9:19.5 (iPhone)</option>}
            {mk.device === 'iphone' && <option value="9:16">{T('9:16 (直屏)')}</option>}
            {mk.device === 'ipad' && <option value="3:4">{T('3:4 (平板直向)')}</option>}
            {mk.device === 'ipad' && <option value="4:3">{T('4:3 (平板橫向)')}</option>}
            {(mk.device === 'macbook' || mk.device === 'browser') && <option value="16:10">{T('16:10 (筆電)')}</option>}
            {(mk.device === 'macbook' || mk.device === 'browser') && <option value="16:9">{T('16:9 (寬屏)')}</option>}
            <option value="custom">{T('自訂比例')}</option>
          </Select></>}
        </label>
        <label className="ac-field">
          <span>{T('畫面填滿方式')}</span>
          <Select ariaLabel={T('畫面填滿方式')} value={mk.screenFit || 'contain'} onChange={(e) => onChangeMockup({ screenFit: e.target.value })}>
            <option value="contain">{T('完整比例顯示 (推薦)')}</option>
            <option value="cover">{T('填滿裁切 (Cover)')}</option>
          </Select>
        </label>
      </div>
      {!mk.surface&&mk.aspect === 'custom' && (
        <label className="ac-field">
          <span>{T('自訂寬高比')}：{Number(mk.customAspect ?? (mk.device === 'iphone' ? 0.46 : 1.6)).toFixed(2)}</span>
          <input
            type="range"
            aria-label={T('自訂寬高比')}
            min={mk.device === 'macbook' || mk.device === 'browser' ? '1.15' : '0.40'}
            max={mk.device === 'iphone' ? '0.90' : '2.40'}
            step="0.02"
            value={Number(mk.customAspect ?? (mk.device === 'iphone' ? 0.46 : 1.6))}
            onChange={(e) => onChangeMockup({ customAspect: +e.target.value })}
          />
        </label>
      )}
      <label className="ac-field">
        <span>{T('外框大小')}：{Math.round(mk.scale ?? 100)}%</span>
        <input type="range" aria-label={T('外框大小')} min="50" max="125" step="1" value={Math.round(mk.scale ?? 100)} onChange={(e) => onChangeMockup({ scale: +e.target.value })} />
      </label>
      <div className="ac-param-grid-2">
        <ValueField label={T('螢幕內縮放')} symbol="Z" unit="%" min={30} max={300} step={2} reset={100} value={Math.round(mk.screenScale ?? 100)} onCommit={(v) => onChangeMockup({ screenScale: v })} />
        <ValueField label={T('螢幕水平位移')} symbol="X" unit="%" min={-100} max={100} step={1} reset={0} value={Math.round(mk.screenX ?? 0)} onCommit={(v) => onChangeMockup({ screenX: v })} />
      </div>
      <ValueField label={T('螢幕垂直位移')} symbol="Y" unit="%" min={-100} max={100} step={1} reset={0} withSlider value={Math.round(mk.screenY ?? 0)} onCommit={(v) => onChangeMockup({ screenY: v })} />
      <div className="ac-param-grid-2">
        <ValueField label={say(ui,'內容寬度','Inner width','내용 너비','内容の幅')} symbol="W" unit="%" min={30} max={300} step={1} reset={100} value={mk.screenWidth??100} onCommit={v=>onChangeMockup({screenWidth:v})}/>
        <ValueField label={say(ui,'內容高度','Inner height','내용 높이','内容の高さ')} symbol="H" unit="%" min={30} max={300} step={1} reset={100} value={mk.screenHeight??100} onCommit={v=>onChangeMockup({screenHeight:v})}/>
      </div>
      <button type="button" style={{minHeight:44}} className="ac-secondary-btn sm" onClick={()=>onChangeMockup({screenWidth:100,screenHeight:100,screenScale:100,screenX:0,screenY:0,screenFit:'contain'})}>{say(ui,'完整顯示並置中','Fit and center','화면에 맞춰 가운데로','全体を中央に表示')}</button>
      <label className="ac-field">
        <span>{T('螢幕留白底背景')}</span>
        <Select ariaLabel={T('螢幕留白底背景')} value={bgMode} onChange={(e) => onChangeMockup({ screenBgMode: e.target.value })}>
          <option value="black">{T('純黑留白 (推薦)')}</option>
          <option value="color">{T('自選純色背景')}</option>
          <option value="image">{T('自訂圖片／專案圖層')}</option>
          <option value="blur">{T('原片模糊延伸')}</option>
        </Select>
      </label>
      {bgMode === 'color' && (
        <label className="ac-field ac-color-field">
          <span>{T('螢幕底色')}</span>
          <span className="ac-color-row">
            <input type="color" aria-label={T('螢幕底色')} value={mk.screenBgColor || '#000000'} onChange={(e) => onChangeMockup({ screenBgColor: e.target.value })} />
            {['#000000', '#0f172a', '#1e293b', '#f8fafc', '#eef2ff'].map((c) => (
              <button key={c} type="button" className="ac-swatch-dot" style={{ background: c }} onClick={() => onChangeMockup({ screenBgColor: c })} />
            ))}
          </span>
        </label>
      )}
      {bgMode === 'image' && (
        <div className="ac-field">
          <span>{T('螢幕背景圖片')}</span>
          <div className="ac-mk-bg-upload">
            {mk.screenBgImage && (
              <img className="ac-mk-bg-thumb" src={mk.screenBgImage.startsWith('/') ? mk.screenBgImage : `/media/${mk.screenBgImage}.jpg`} alt="" />
            )}
            <label className="ac-secondary-btn xs" style={{ cursor: 'pointer' }}>
              <span>{uploading ? T('上傳中…') : T('上傳背景圖')}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => void uploadBgFile(e.target.files?.[0])} />
            </label>
            {posters.map((m) => (
              <button
                key={m.id}
                type="button"
                className="ac-ghost-btn xs"
                title={m.name}
                onClick={() => onChangeMockup({ screenBgImage: m.poster })}
              >
                <img className="ac-mk-bg-thumb" style={{ width: 22, height: 22 }} src={m.poster} alt={m.name} />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function AudioExtraFields({ fadeIn = 0, fadeOut = 0, audioDenoise = false, voiceEq = 'none', onChange }) {
  return (
    <>
      <div className="ac-param-grid-2">
        <ValueField label={T('聲音淡入')} symbol="FI" unit="s" min={0} max={5} step={0.05} reset={0} value={Number(fadeIn || 0)} onCommit={(v) => onChange({ fadeIn: v })} />
        <ValueField label={T('聲音淡出')} symbol="FO" unit="s" min={0} max={5} step={0.05} reset={0} value={Number(fadeOut || 0)} onCommit={(v) => onChange({ fadeOut: v })} />
      </div>
      <div className="ac-field-row">
        <label className="ac-field">
          <span>{T('人聲 EQ 風格')}</span>
          <Select ariaLabel={T('人聲 EQ 風格')} value={voiceEq || 'none'} onChange={(e) => onChange({ voiceEq: e.target.value })}>
            <option value="none">{T('原聲')}</option>
            <option value="clarity">{T('清晰口播')}</option>
            <option value="warm">{T('溫暖男/女聲')}</option>
            <option value="radio">{T('廣播磁性壓縮')}</option>
          </Select>
        </label>
        <label className="ac-toggle-row">
          <span>{T('AI 降噪')}</span>
          <input type="checkbox" role="switch" checked={Boolean(audioDenoise)} onChange={(e) => onChange({ audioDenoise: e.target.checked })} />
        </label>
      </div>
    </>
  );
}

function KeyframePanel({
  lang,
  targetKind,
  target,
  kfRaw,
  duration = 3,
  localT = 0,
  base,
  clipAt = 0,
  onKeyframeAction,
  onSeekSec,
}) {
  const dur = Math.max(0.2, Number(duration) || 3);
  const norm = normalizeKeyframeTrack(kfRaw, base, dur);
  const enabled = Boolean(norm?.enabled);
  const pts = enabled ? (norm?.points || []) : [];
  const hit = findKeyframeAt(norm, localT);

  const jumpTo = (lt) => {
    if (lt === null || lt === undefined) return;
    onSeekSec?.(clipAt + Math.max(0, Math.min(dur, lt)));
  };

  return (
    <div className="ac-kf-panel" data-find-at="keyframe">
      <div className="ac-kf-head">
        <span className="ac-kf-title">
          {T('關鍵幀動畫')}
          {enabled && pts.length > 0 && <small className="ac-kf-cnt">{pts.length}</small>}
        </span>
        <div className="ac-kf-head-btns">
          <button
            type="button"
            className="ac-kf-toggle"
            aria-pressed={enabled}
            onClick={() => onKeyframeAction?.(targetKind, target, 'toggleEnable')}
          >
            {enabled ? <Icons.DiamondFilled size={11} /> : <Icons.Diamond size={11} />}
            <span>{enabled ? T('已啟用關鍵幀') : T('啟用關鍵幀')}</span>
          </button>
        </div>
      </div>

      {enabled && (
        <>
          <div className="ac-kf-nav-row">
            <button
              type="button"
              className="ac-ghost-btn xs"
              title={T('上一個關鍵幀')}
              disabled={!pts.length}
              onClick={() => jumpTo(adjacentKeyframeTime(norm, localT, -1))}
            >
              <Icons.ChevronLeft size={12} />
            </button>
            <button
              type="button"
              className={`ac-kf-pin-btn ${hit ? 'is-hit' : ''}`}
              title={T('在播放頭新增／移除關鍵幀')}
              onClick={() => onKeyframeAction?.(targetKind, target, 'toggleAt', localT)}
            >
              {hit ? <Icons.DiamondFilled size={11} /> : <Icons.Diamond size={11} />}
              <span>{localT.toFixed(2)}s</span>
            </button>
            <button
              type="button"
              className="ac-ghost-btn xs"
              title={T('下一個關鍵幀')}
              disabled={!pts.length}
              onClick={() => jumpTo(adjacentKeyframeTime(norm, localT, 1))}
            >
              <Icons.ChevronRight size={12} />
            </button>
            {hit && (
              <Select
                ariaLabel={T('緩動曲線')}
                className="ac-kf-ease-sel"
                value={hit.ease || 'apple-out'}
                onChange={(e) => onKeyframeAction?.(targetKind, target, 'setEase', hit.id, e.target.value)}
              >
                {EASE_IDS.map((eid) => <option key={eid} value={eid}>{easeLabel(lang, eid)}</option>)}
              </Select>
            )}
          </div>

          <div
            className="ac-kf-mini-track"
            title={T('拖曳關鍵幀調整時間；右鍵可刪除')}
            onClick={(e) => {
              if (e.target.closest('button')) return;
              const r = e.currentTarget.getBoundingClientRect();
              if (!r.width) return;
              const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
              jumpTo(frac * dur);
            }}
          >
            <div className="ac-kf-mini-line" />
            <div className="ac-kf-mini-head" style={{ left: `${Math.min(100, Math.max(0, (localT / dur) * 100))}%` }} />
            {pts.map((pt) => {
              const pct = Math.min(100, Math.max(0, (pt.t / dur) * 100));
              const isCur = hit?.id === pt.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  className={`ac-kf-mini-dot ${isCur ? 'is-active' : ''}`}
                  style={{ left: `${pct}%` }}
                  title={`${pt.t.toFixed(2)}s`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    jumpTo(pt.t);
                  }}
                />
              );
            })}
          </div>

          <div className="ac-kf-preset-row">
            {[
              ['push', T('慢推放大')],
              ['slideUp', T('底部滑入')],
              ['fadeLift', T('淡入上浮')],
              ['pop', T('脈衝縮放')],
            ].map(([pid, plbl]) => (
              <button
                key={pid}
                type="button"
                className="ac-filter-pill"
                onClick={() => onKeyframeAction?.(targetKind, target, 'preset', pid)}
              >
                {plbl}
              </button>
            ))}
          </div>

          <div className="ac-kf-foot">
            <label className="ac-kf-auto-lbl" title={T('開啟後移動播放頭並調整位置、縮放、旋轉、透明度或圓角會自動寫入關鍵幀。')}>
              <input
                type="checkbox"
                checked={norm.auto !== false}
                onChange={(e) => onKeyframeAction?.(targetKind, target, 'setAuto', e.target.checked)}
              />
              <span>{T('自動記錄')}</span>
            </label>
            <button
              type="button"
              className="ac-ghost-btn xs"
              onClick={() => onKeyframeAction?.(targetKind, target, 'clear')}
            >
              {T('清除關鍵幀')}
            </button>
          </div>

          {pts.length >= 1 && (
            <KeyframeCurveGraph
              points={pts}
              duration={dur}
              localT={localT}
              clipAt={clipAt}
              onSeekSec={onSeekSec}
              onUpdatePoint={(id, patch) => onKeyframeAction?.(targetKind, target, 'updatePoint', id, patch)}
              onDeletePoint={(id) => onKeyframeAction?.(targetKind, target, 'delete', id)}
            />
          )}
        </>
      )}
    </div>
  );
}

export function InspectorPanel({
  onListen,
  pid = '',
  t,
  lang,
  p,
  enabledEffects = null,
  curClip,
  curIndex,
  curTime = 0,
  asset,
  media = [],
  audioCatalog = [],
  selectedLayerId = '',
  selectedCueId = '',
  multiSel = [],
  selectedSeam = null,
  onSelectLayer,
  onSelectCue,
  onSelectSeam,
  onApplySeamTransition,
  onSeekSec,
  onKeyframeAction,
  onUpdateAudioSpeed,
  onAutoDuckLayer,
  onFreezeClip,
  onReverseClip,
  onBatchTransform,
  onBatchKeyframe,
  onBatchToggle,
  onBatchDelete,
  onClearSelection,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onUpdateCue,
  onDeleteCue,
  onPrepareBehindLayer,
  onOpenSlotModal,
  onAutoFillSlots,
  busyBehind,
  onPatchClip,
  onPatchProject,
  onSmartReframe = null,
  reframeBusy = false,
  onLinkSound,
  onDetachClipMockup,
  previewParam,
  onAskAiTarget,
  hiddenByLive = false,
  phone = false,
  pinMode = null,
  cropMode = null,
  cutoutMode = null,
  transparentClip = false,
  onPreviewClip = null,
}) {
  const lt = useLT();
  const [layerAspectFree, setLayerAspectFree] = useState(false);
  const [clipAspectFree, setClipAspectFree] = useState(false);
  const [clipTab, setClipTab] = useState('basic');
  useEffect(() => { const on = (e) => { setClipTab(e.detail); if (e.detail === 'basic') setLayerTab('motion'); }; window.addEventListener('ac-insp-tab', on); return () => window.removeEventListener('ac-insp-tab', on); }, []);
  const [layerTab, setLayerTab] = useState('content');
  const [batchRad, setBatchRad] = useState(0);
  const [batchOp, setBatchOp] = useState(1);
  const audioById = React.useMemo(() => Object.fromEntries((audioCatalog || []).map((a) => [a.id, a])), [audioCatalog]);

  const isBatchMode = Array.isArray(multiSel) && multiSel.length > 1;
  const seamClip = !isBatchMode && selectedSeam && p.clips?.[selectedSeam.clipIdx] ? p.clips[selectedSeam.clipIdx] : null;
  const selectedLayer = !isBatchMode && !seamClip ? (p.layers || []).find((l) => l.id === selectedLayerId) || null : null;
  const selectedCue = !isBatchMode && !seamClip && !selectedLayer && selectedCueId ? (p.captionCues || []).find((c) => c.id === selectedCueId) || null : null;
  const maxDur = asset?.duration || 30;
  const capStyle = normalizeCaptionStyle(p.captionStyle || defaultCaptionStyle());
  const updateCapStyle = (patch) => onPatchProject({ captionStyle: { ...capStyle, ...patch } });

  const headerTitle = isBatchMode
    ? `${T('批量調整')} (${multiSel.length})`
    : seamClip
      ? `${T('轉場效果調整')} · ${T('片段')} #${selectedSeam.prevIdx + 1} → #${selectedSeam.clipIdx + 1}`
      : selectedLayer
        ? (selectedLayer.kind === 'sfx' ? T('音訊與音效參數') : t('layerTransform'))
        : selectedCue
          ? T('字幕樣式與時碼')
          : curClip
            ? `${T('片段')} #${curIndex + 1} · ${t('tools')}`
            : t('tools');

  if (hiddenByLive && liveIsVisible(lt.live) && lt.ui.panelOpen !== false && !lt.ui.rightParams) return null;
  if (cropMode?.session) {
    return (
      <aside className="ac-inspector" aria-label={t('tools')}>
        <div className="ac-inspector-head">
          <h2>{cropText('crop')}</h2>
          <button type="button" className="ac-primary-btn xs" onClick={cropMode.done}>{cropText('done')}</button>
        </div>
        <div className="ac-inspector-scroll"><div className="ac-inspector-group"><CropPanel cropMode={cropMode} /></div></div>
      </aside>
    );
  }
  // 四角變形開緊：面板只放呢件事要用嘅嘢
  if (pinMode?.session) {
    return (
      <aside className="ac-inspector" aria-label={t('tools')}>
        <div className="ac-inspector-head">
          <h2>{tx('distort')}</h2>
          <button type="button" className="ac-primary-btn xs" onClick={pinMode.done}>{tx('done')}</button>
        </div>
        <div className="ac-inspector-scroll"><div className="ac-inspector-group"><PinPanel pinMode={pinMode} /></div></div>
      </aside>
    );
  }

  const Shell = phone ? PhoneInspector : React.Fragment;
  return (
    <aside className={`ac-inspector ${phone ? 'is-phone' : ''}`} aria-label={t('tools')}>
      <Shell>
      {!phone && <div className="ac-inspector-head">
        <h2>{headerTitle}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {!isBatchMode && !seamClip && onAskAiTarget && (
            <button type="button" className="ac-secondary-btn xs" onClick={onAskAiTarget}>
              <Icons.Crosshair size={12} />
              <span>{T('加入修改標註')}</span>
            </button>
          )}
          {(isBatchMode || seamClip || selectedLayer || selectedCue) && (
            <button
              type="button"
              className="ac-ghost-btn xs"
              onClick={() => {
                if (isBatchMode) onClearSelection?.();
                else if (seamClip) onSelectSeam?.(null);
                else {
                  onSelectLayer('');
                  onSelectCue?.('');
                }
              }}
            >
              {isBatchMode ? T('取消選取') : T('返回片段')}
            </button>
          )}
        </div>
      </div>}

      <div className="ac-inspector-scroll">
        {isBatchMode ? (
          <div className="ac-inspector-group ac-batch-inspector">
            <div className="ac-prop-badge">
              <Icons.Layers size={14} />
              <span>{say(lang, `已同時選取 ${multiSel.length} 個時間軸／畫布項目`, `${multiSel.length} items selected`, `${multiSel.length}개 항목 선택됨`, `${multiSel.length}件を選択中`)}</span>
            </div>

            <CollapsibleSection title={T('整體對齊')} defaultOpen={true}>
              <div className="ac-align-bar" role="group" aria-label={T('整體對齊')}>
                <button type="button" title={T('水平置中')} onClick={() => onBatchTransform?.({ align: 'centerH' })}><Icons.AlignCenterH size={13} /></button>
                <button type="button" title={T('垂直置中')} onClick={() => onBatchTransform?.({ align: 'centerV' })}><Icons.AlignCenterV size={13} /></button>
                <button type="button" title={T('置頂')} onClick={() => onBatchTransform?.({ align: 'top' })}><Icons.AlignTop size={13} /></button>
                <button type="button" title={T('貼底安全區')} onClick={() => onBatchTransform?.({ align: 'bottom' })}><Icons.AlignBottom size={13} /></button>
              </div>
              <div className="ac-field">
                <span>{T('位置微調 (ΔX / ΔY)')}</span>
                <div className="ac-batch-btn-grid">
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dx: -5 })}>X -5%</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dx: 5 })}>X +5%</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dy: -5 })}>Y -5%</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dy: 5 })}>Y +5%</button>
                </div>
              </div>
              <div className="ac-field">
                <span>{T('批量縮放與旋轉')}</span>
                <div className="ac-batch-btn-grid">
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ scaleFactor: 0.9 })}>-10%</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ scaleFactor: 1.1 })}>+10%</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dRotate: -15 })}>-15°</button>
                  <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dRotate: 15 })}>+15°</button>
                </div>
              </div>
            </CollapsibleSection>

            <CollapsibleSection title={T('批量圓角與透明度')} defaultOpen={true}>
              <ValueField
                label={T('圓角')}
                symbol="R"
                unit="px"
                min={0}
                max={80}
                step={1}
                reset={0}
                withSlider
                value={batchRad}
                onCommit={(v) => { setBatchRad(v); onBatchTransform?.({ borderRadius: v }); }}
              />
              <ValueField
                label={T('不透明度')}
                symbol="α"
                min={0}
                max={1}
                step={0.02}
                reset={1}
                withSlider
                value={batchOp}
                onCommit={(v) => { setBatchOp(v); onBatchTransform?.({ opacity: v }); }}
              />
            </CollapsibleSection>

            <CollapsibleSection title={T('時間軸整體平移')} defaultOpen={true}>
              <div className="ac-batch-btn-grid">
                <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dt: -0.5 })}>-0.5s</button>
                <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dt: -0.1 })}>-0.1s</button>
                <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dt: 0.1 })}>+0.1s</button>
                <button type="button" className="ac-seg-btn" onClick={() => onBatchTransform?.({ dt: 0.5 })}>+0.5s</button>
              </div>
              <button type="button" className="ac-secondary-btn sm full" onClick={() => onBatchKeyframe?.()}>
                <Icons.DiamondFilled size={12} />
                <span>{T('在播放頭同步加關鍵幀')}</span>
              </button>
            </CollapsibleSection>

            <div className="ac-batch-actions-footer">
              <button type="button" className="ac-secondary-btn xs" onClick={() => onBatchToggle?.('locked')}>
                <Icons.Lock size={12} />
                <span>{T('切換鎖定')}</span>
              </button>
              <button type="button" className="ac-secondary-btn xs" onClick={() => onBatchToggle?.('hidden')}>
                <Icons.EyeOff size={12} />
                <span>{T('切換顯示')}</span>
              </button>
              <button type="button" className="ac-danger-btn xs" onClick={() => onBatchDelete?.()}>
                <Icons.Trash size={12} />
                <span>{T('刪除所選')}</span>
              </button>
            </div>
          </div>
        ) : seamClip ? (
          <div className="ac-inspector-group ac-seam-inspector">
            <div className="ac-prop-badge">
              <Icons.Transition size={14} />
              <span>{igTransitions.find((x) => x.id === seamClip.transition)?.labels?.[lang] || seamClip.transition}</span>
            </div>

            <CollapsibleSection title={T('轉場效果調整')} defaultOpen={true}>
              <label className="ac-field">
                <span>{T('轉場類型')}</span>
                <Select
                  ariaLabel={T('轉場類型')}
                  value={seamClip.transition || 'cross-fade'}
                  onChange={(e) => onApplySeamTransition?.(selectedSeam.clipIdx, e.target.value, seamClip.transitionDuration ?? 0.45)}
                >
                  {displayOrder(igTransitions).filter((x) => x.id !== 'cut').map((tr) => (
                    <option key={tr.id} value={tr.id}>{tr.labels[lang] || tr.labels[0]}</option>
                  ))}
                </Select>
              </label>

              {atlasMask(seamClip.transition)&&<label className="ac-field">
                <span>{say(lang,'遮罩邊色','Edge colour','테두리 색','縁の色')}</span>
                <input type="color" style={{minWidth:44,minHeight:44}} value={seamClip.veilInk||atlasMask(seamClip.transition).accent} onChange={e=>onApplySeamTransition(selectedSeam.clipIdx,seamClip.transition,seamClip.transitionDuration,e.target.value)}/>
              </label>}
              <div className="ac-seam-dur-box">
                <div className="ac-seam-dur-head">
                  <span>{T('轉場時長（快 ↔ 慢）')}</span>
                  <strong>{Number(seamClip.transitionDuration ?? 0.45).toFixed(2)}s</strong>
                </div>
                <div className="ac-seam-slider-row">
                  <small>{T('偏快')}</small>
                  <input
                    type="range"
                    className="ac-range"
                    aria-label={T('轉場時長（快 ↔ 慢）')}
                    min="0.15"
                    max="2.0"
                    step="0.05"
                    value={Number(seamClip.transitionDuration ?? 0.45)}
                    onChange={(e) => onApplySeamTransition?.(selectedSeam.clipIdx, seamClip.transition || 'cross-fade', Number(e.target.value))}
                  />
                  <small>{T('偏慢')}</small>
                </div>
                <div className="ac-speed-presets">
                  {[0.25, 0.45, 0.8, 1.2, 1.8].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`ac-seg-btn ${Math.abs((seamClip.transitionDuration ?? 0.45) - d) < 0.03 ? 'active' : ''}`}
                      onClick={() => onApplySeamTransition?.(selectedSeam.clipIdx, seamClip.transition || 'cross-fade', d)}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="ac-secondary-btn sm full"
                onClick={() => {
                  const ent = placement(p).find((e) => e.idx === selectedSeam.clipIdx);
                  if (ent) onSeekSec?.(Math.max(0, ent.at + Math.min(0.15, (seamClip.transitionDuration ?? 0.45) * 0.35)));
                }}
              >
                <Icons.Play size={12} />
                <span>{T('跳轉預覽轉場')}</span>
              </button>
            </CollapsibleSection>

            <button
              type="button"
              className="ac-danger-btn sm full"
              onClick={() => onApplySeamTransition?.(selectedSeam.clipIdx, 'cut')}
            >
              <Icons.Trash size={13} />
              <span>{T('移除轉場 (硬切)')}</span>
            </button>
          </div>
        ) : selectedLayer && selectedLayer.kind === 'sfx' ? (() => {
          const sfxRate = Math.max(0.1, Math.min(8, Number(selectedLayer.sourceRate) || 1));
          const rawSrcDur = Number(selectedLayer.baseDuration) || Number(audioById[selectedLayer.presetId]?.duration) || (Number(selectedLayer.duration || 1) * sfxRate);
          const sfxSrcIn = Math.max(0, Number(selectedLayer.sourceIn) || 0);
          const sfxMaxDur = Math.max(0.15, Math.round(((Math.max(0.15, rawSrcDur - sfxSrcIn)) / sfxRate) * 100) / 100);
          return (
          <div className="ac-inspector-group">
            <div className="ac-prop-badge">
              <Icons.Music size={14} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedLayer.filename || selectedLayer.label}</span>
            </div>

            <CollapsibleSection title={T('音效時間與電平')} defaultOpen={true}>
              <div className="ac-param-grid-2">
                <ValueField label={T('起點')} symbol="IN" unit="s" min={0} max={180} step={0.05} reset={0} value={selectedLayer.start ?? 0} onPreview={(v) => previewParam('layer', selectedLayer.id, 'start', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { start: v })} />
                <ValueField label={T('長度')} symbol="DUR" unit="s" min={0.15} max={sfxMaxDur} step={0.05} reset={sfxMaxDur} value={Math.min(sfxMaxDur, selectedLayer.duration ?? 0.6)} onPreview={(v) => previewParam('layer', selectedLayer.id, 'duration', Math.min(sfxMaxDur, v))} onCommit={(v) => onUpdateLayer(selectedLayer.id, { duration: Math.min(sfxMaxDur, v), baseDuration: Math.round(rawSrcDur * 100) / 100 })} />
              </div>
              <div className="ac-audio-cap-note">
                {T('原音長')} {rawSrcDur.toFixed(2)}s · {T('上限')} {sfxMaxDur.toFixed(2)}s（{T('不可空白拉伸，若要變慢／變快請用下方「速度」參數')}）
              </div>
              <ValueField
                label={T('音量增益')}
                symbol="dB"
                unit="dB"
                min={-24}
                max={6}
                step={0.25}
                reset={0}
                withSlider
                value={selectedLayer.gainDb ?? 0}
                onPreview={(v) => previewParam('layer', selectedLayer.id, 'gainDb', v)}
                onCommit={(v) => onUpdateLayer(selectedLayer.id, { gainDb: v })}
              />
              <AudioExtraFields
                fadeIn={selectedLayer.fadeIn}
                fadeOut={selectedLayer.fadeOut}
                audioDenoise={selectedLayer.audioDenoise}
                voiceEq={selectedLayer.voiceEq}
                onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
              />
              <ValueField label={T('點擊提前量')} symbol="MS" unit="ms" min={0} max={150} step={1} reset={0} value={selectedLayer.syncLeadMs ?? 0} onPreview={(v) => previewParam('layer', selectedLayer.id, 'syncLeadMs', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { syncLeadMs: v })} />
            </CollapsibleSection>

            <CollapsibleSection title={T('音量曲線與關鍵幀')}>
              <VolumeCurveEditor
                volumeCurve={selectedLayer.volumeCurve}
                duration={Math.max(0.15, Number(selectedLayer.duration) || 1)}
                localTime={Math.max(0, curTime - (Number(selectedLayer.start) || 0))}
                onChangeCurve={(vc) => onUpdateLayer(selectedLayer.id, { volumeCurve: vc })}
              />
              {onAutoDuckLayer && (
                <button type="button" className="ac-secondary-btn sm full" style={{ marginTop: 6 }} onClick={() => onAutoDuckLayer(selectedLayer.id)}>
                  <Icons.Sparkles size={12} />
                  <span>{T('依口播／字幕自動閃避 BGM')}</span>
                </button>
              )}
            </CollapsibleSection>

            <CollapsibleSection title={T('速度倍率')}>
              <SpeedCurveEditor
                speed={selectedLayer.sourceRate ?? 1}
                speedCurve={selectedLayer.speedCurve}
                baseDuration={rawSrcDur}
                localTime={Math.max(0, curTime - (Number(selectedLayer.start) || 0))}
                onChangeSpeed={(r) => onUpdateAudioSpeed?.(selectedLayer.id, { sourceRate: r })}
                onChangeCurve={(sc) => onUpdateAudioSpeed?.(selectedLayer.id, { speedCurve: sc })}
              />
            </CollapsibleSection>

            <button type="button" className="ac-danger-btn sm full" onClick={() => onDeleteLayer(selectedLayer.id)}>
              <Icons.Trash size={13} />
              <span>{T('移除此音效軌')}</span>
            </button>
          </div>
          );
        })() : selectedLayer && selectedLayer.kind === 'filter' ? (() => {
          const adj = normalizeColorAdjust(selectedLayer.props?.adjust) || defaultColorAdjust();
          const patchAdj = (k, v) => onUpdateLayer(selectedLayer.id, { props: { ...(selectedLayer.props || {}), adjust: { ...adj, [k]: v } } });
          return (
            <div className="ac-inspector-group">
              <div className="ac-prop-badge">
                <Icons.Sliders size={14} />
                <span>{selectedLayer.label || T('濾鏡調色層')}</span>
              </div>
              <CollapsibleSection title={T('濾鏡與時間')} defaultOpen={true}>
                <label className="ac-field">
                  <span>{T('圖層名稱')}</span>
                  <input
                    type="text"
                    className="ac-text-input"
                    value={selectedLayer.label || ''}
                    onChange={(e) => onUpdateLayer(selectedLayer.id, { label: e.target.value })}
                  />
                </label>
                <div className="ac-param-grid-2">
                  <ValueField label={T('起點')} symbol="IN" unit="s" min={0} max={3600} step={0.05} reset={0} value={selectedLayer.start ?? 0} onCommit={(v) => onUpdateLayer(selectedLayer.id, { start: v })} />
                  <ValueField label={T('持續時間')} symbol="DUR" unit="s" min={0.2} max={600} step={0.05} reset={4} value={selectedLayer.duration ?? 4} onCommit={(v) => onUpdateLayer(selectedLayer.id, { duration: v })} />
                </div>
                <label className="ac-field">
                  <span>{T('調色風格')}</span>
                  <Select
                    ariaLabel={T('調色風格')}
                    value={selectedLayer.props?.look || 'warm'}
                    onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...(selectedLayer.props || {}), look: e.target.value } })}
                  >
                    <option value="none">{T('原色無濾鏡')}</option>
                    <option value="warm">{T('暖金電影')}</option>
                    <option value="mono">{T('黑白銀鹽')}</option>
                    <option value="noir">{T('高對比黑片')}</option>
                    {displayOrder(igFilters).filter((f) => f.id !== 'none').map((f) => (
                      <option key={f.id} value={f.id}>{f.labels[lang] || f.labels[0]}</option>
                    ))}
                  </Select>
                </label>
                <ValueField label={T('強度')} symbol="α" min={0} max={1} step={0.05} reset={1} withSlider value={selectedLayer.opacity ?? 1} onCommit={(v) => onUpdateLayer(selectedLayer.id, { opacity: v })} />
              </CollapsibleSection>
              <CollapsibleSection title={T('色彩細調')}>
                {[
                  ['exposure', T('曝光'), -50, 50],
                  ['contrast', T('對比度'), -50, 50],
                  ['saturation', T('飽和度'), -100, 100],
                  ['temp', T('色溫'), -100, 100],
                  ['tint', T('色調'), -100, 100],
                  ['highlights', T('高光'), -50, 50],
                  ['shadows', T('陰影'), -50, 50],
                  ['vignette', T('暗角'), 0, 100],
                ].map(([k, lbl, lo, hi]) => (
                  <ValueField key={k} label={lbl} min={lo} max={hi} step={1} reset={0} withSlider value={Number(adj[k] || 0)} onCommit={(v) => patchAdj(k, v)} />
                ))}
              </CollapsibleSection>
              <FilterToneSweep layer={selectedLayer} lang={lang} onUpdateLayer={onUpdateLayer} Section={CollapsibleSection} />
              <button type="button" className="ac-danger-btn sm full" onClick={() => onDeleteLayer(selectedLayer.id)}>
                <Icons.Trash size={13} />
                <span>{T('移除此濾鏡層')}</span>
              </button>
            </div>
          );
        })() : selectedLayer ? (
          <div className="ac-inspector-group">
            <div className="ac-insp-summary-card">
              <div className="ac-insp-summary-top">
                <Icons.Layers size={14} />
                <strong title={layerName(selectedLayer, lang)}>{layerName(selectedLayer, lang)}</strong>
              </div>
              {selectedLayer.componentId && (
                <div className="ac-insp-comp-row">
                  <span className="ac-meta-chip">組合：{selectedLayer.componentName || selectedLayer.componentId}</span>
                  <button type="button" className="ac-ghost-btn xs" onClick={() => window.dispatchEvent(new CustomEvent('alter-set-open-component', { detail: { componentId: selectedLayer.componentId, expanded: true, selectLayerId: selectedLayer.id } }))}>
                    展開組合
                  </button>
                </div>
              )}
              <div className="ac-insp-quick-bar" role="group" aria-label="圖層快捷操作">
                <button type="button" className={`ac-insp-qbtn ${selectedLayer.hidden ? 'is-active' : ''}`} title={selectedLayer.hidden ? '顯示圖層' : '隱藏圖層'} aria-label={selectedLayer.hidden ? '顯示圖層' : '隱藏圖層'} onClick={() => onUpdateLayer(selectedLayer.id, { hidden: !selectedLayer.hidden })}>
                  {selectedLayer.hidden ? <Icons.EyeOff size={13} /> : <Icons.Eye size={13} />}
                </button>
                <button type="button" className={`ac-insp-qbtn ${selectedLayer.locked ? 'is-active' : ''}`} title={selectedLayer.locked ? '解鎖圖層' : '鎖定圖層'} aria-label={selectedLayer.locked ? '解鎖圖層' : '鎖定圖層'} onClick={() => onUpdateLayer(selectedLayer.id, { locked: !selectedLayer.locked })}>
                  {selectedLayer.locked ? <Icons.Lock size={13} /> : <Icons.Unlock size={13} />}
                </button>
                {onDuplicateLayer && (
                  <button type="button" className="ac-insp-qbtn" title="複製圖層" aria-label="複製圖層" onClick={() => onDuplicateLayer(selectedLayer.id)}>
                    <Icons.Copy size={13} />
                  </button>
                )}
                <button type="button" className="ac-insp-qbtn is-danger" title="刪除圖層" aria-label="刪除圖層" onClick={() => onDeleteLayer(selectedLayer.id)}>
                  <Icons.Trash size={13} />
                </button>
              </div>
            </div>
            {!isLayerEffectAvailable(selectedLayer, { enabledFx: enabledEffects }) && (
              <p className="ac-hint" data-unavailable-effect={selectedLayer.presetId || ''}>{layerUnavailableHint(lang)}</p>
            )}
            {pinMode && canPinLayer(selectedLayer) && (
              <div className="ac-pin-entry-mobile"><PinButton pinMode={pinMode} target={{ kind: 'layer', id: selectedLayer.id }} pinned={Boolean(selectedLayer.pin?.on)} disabled={Boolean(selectedLayer.locked || selectedLayer.hidden)} /></div>
            )}
            {isPrimPreset(selectedLayer.presetId) && (
              <PhoneOnlySection title={T('文字與風格')}>
                <div className="ac-seg-group ac-insp-tabs" role="tablist" aria-label="圖層屬性分頁">
                  {[['content', '內容'], ['style', '樣式'], ['motion', '動態與位置']].map(([k, lbl]) => (
                    <button key={k} type="button" role="tab" aria-selected={layerTab === k} className={`ac-seg-btn ${layerTab === k ? 'active' : ''}`} onClick={() => setLayerTab(k)}>
                      {lbl}
                    </button>
                  ))}
                </div>
                {layerTab !== 'motion' && (
                  <PrimInspector layer={selectedLayer} media={media} tab={layerTab} onUpdateLayer={onUpdateLayer} />
                )}
              </PhoneOnlySection>
            )}

            {!isPrimPreset(selectedLayer.presetId) && !isV7(selectedLayer.presetId) && (() => {
              const isAc = isAcComponent(selectedLayer.presetId);
              const defRad = isAc ? 18 : 0;
              const lDur = Math.max(0.2, Number(selectedLayer.duration) || 3);
              const lLocalT = Math.max(0, Math.min(lDur, curTime - (Number(selectedLayer.start) || 0)));
              const lBase = baseValuesForLayer(selectedLayer);
              const lKf = normalizeKeyframeTrack(selectedLayer.props?.keyframes, lBase, lDur);
              const lLive = lKf?.enabled ? sampleKeyframes(lKf, lLocalT, lBase) : lBase;
              const curRad = lKf?.enabled ? lLive.borderRadius : (isAc
                ? Number(selectedLayer.props?.borderRadius ?? selectedLayer.props?.ac?.radius ?? 18)
                : Number(selectedLayer.props?.borderRadius ?? 0));
              const applyRadius = (v) => {
                const nextRad = Math.max(0, Math.min(80, Math.round(Number(v) || 0)));
                const nextProps = { ...(selectedLayer.props || {}), borderRadius: nextRad };
                if (isAc) {
                  nextProps.ac = { ...normalizeAc(selectedLayer.presetId, selectedLayer.props?.ac), radius: nextRad };
                }
                onUpdateLayer(selectedLayer.id, { props: nextProps });
              };
              return (
                <PhoneOnlySection title={T('圓角')}><div className="ac-layer-quick-radius">
                  <ValueField
                    label={T('圓角')}
                    symbol="R"
                    unit="px"
                    min={0}
                    max={80}
                    step={1}
                    reset={defRad}
                    withSlider
                    headerRight={<><KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} /></>}
                    value={curRad}
                    onPreview={(v) => previewParam('layer', selectedLayer.id, 'borderRadius', v)}
                    onCommit={applyRadius}
                  />
                </div></PhoneOnlySection>
              );
            })()}

            {isAcComponent(selectedLayer.presetId) && !isPrimPreset(selectedLayer.presetId) && <AcInspector layer={selectedLayer} onUpdateLayer={onUpdateLayer} Section={CollapsibleSection} />}

            {isPrimPreset(selectedLayer.presetId) ? null : isV7(selectedLayer.presetId) ? (
              <V7Inspector layer={selectedLayer} lang={lang} onUpdateLayer={onUpdateLayer} Section={CollapsibleSection} cues={p.captionCues} playSec={curTime} room={Math.max(1, lengthOf(p) - (Number(selectedLayer.start) || 0))} onSeek={onSeekSec} onListen={onListen} pid={pid}>
                <label data-find-at="behind" className="ac-toggle-row">
                  <span>{t('behindPerson')}</span>
                  <input type="checkbox" role="switch" checked={Boolean(selectedLayer.behindPerson)} disabled={busyBehind} onChange={(e) => onPrepareBehindLayer(selectedLayer.id, e.target.checked)} />
                </label>
              </V7Inspector>
            ) : isBrand(selectedLayer.presetId)?<PhoneOnlySection title={T('文字與風格')}><BrandInspector layer={selectedLayer} media={media} onUpdateLayer={onUpdateLayer}/></PhoneOnlySection>:<CollapsibleSection title={T('文字與風格')}>
              <SaveAsset type="layout"/>
              {!selectedLayer.props?.mockup&&!selectedLayer.props?.atmosphere&&!isAcComponent(selectedLayer.presetId)&&
                (selectedLayer.props?.titleSpec||fieldsFor(selectedLayer.presetId,selectedLayer.label,selectedLayer.props?.items).length>0)&&<>
                <label className="ac-field"><span>{T('標題字體')}</span><Select ariaLabel={T('標題字體')} value={selectedLayer.props?.typeface||''} onChange={e=>onUpdateLayer(selectedLayer.id,{props:{...selectedLayer.props,typeface:e.target.value}})}>
                 <option value="">{T('保留原版式')}</option>{displayOrder(Object.entries(typeLabels),x=>x[0]).map(([k,n])=><option key={k} value={k}>{n}</option>)}
                </Select></label>
                <TypeSamples text={selectedLayer.props?.items?.find(Boolean)||selectedLayer.props?.titleSpec?.fields?.[0]?.defaultText} value={selectedLayer.props?.typeface} onPick={typeface=>onUpdateLayer(selectedLayer.id,{props:{...selectedLayer.props,typeface}})}/>
              </>}
              {(mediaSlotSpec[selectedLayer.presetId] || selectedLayer.props?.mockup) && (
                <div className="ac-slot-box">
                  <div className="ac-slot-box-head">
                    <span>{T('多格素材')} ({selectedLayer.props?.slotMedia?.length || 0} / {mediaSlotSpec[selectedLayer.presetId]?.defaultCount || 1})</span>
                    <button type="button" className="ac-ghost-btn xs" onClick={() => onAutoFillSlots(selectedLayer.id)}>
                      {T('自動填入')}
                    </button>
                  </div>
                  <button type="button" className="ac-primary-btn sm full" onClick={() => onOpenSlotModal(selectedLayer.id)}>
                    <Icons.Grid size={13} />
                    <span>{t('selectMedia')}</span>
                  </button>
                </div>
              )}

              {(selectedLayer.props?.titleSpec?.fields?.length
                ? selectedLayer.props.titleSpec.fields.map((f, idx) => ({
                    label: f.label || (lang === 0 ? `文字 ${idx + 1}` : `Line ${idx + 1}`),
                    val: selectedLayer.props.items?.[idx] ?? f.defaultText,
                  }))
                : (!selectedLayer.props?.mockup && !selectedLayer.props?.atmosphere && !isAcComponent(selectedLayer.presetId)
                    ? fieldsFor(selectedLayer.presetId, selectedLayer.label, selectedLayer.props?.items, selectedLayer.props?.lang ?? lang).map((txt, idx, arr) => ({
                        label: selectedLayer.presetId==='A046' ? [T('小標題'),T('主要文字'),say(lang,'標記水平位置 %','Marker X %','표시 가로 %','マーカー横位置 %'),say(lang,'標記垂直位置 %','Marker Y %','표시 세로 %','マーカー縦位置 %'),say(lang,'標記寬度 %','Marker width %','표시 너비 %','マーカー幅 %')][idx] : selectedLayer.presetId==='A027' ? `${say(lang,'帳號','Account','계정','アカウント')} ${idx+1}` : arr.length === 2 ? (idx === 0 ? T('小標題') : T('主要文字')) : (lang === 0 ? `文字 ${idx + 1}` : `Line ${idx + 1}`),
                        val: txt,
                      }))
                    : [])
              ).map((entry, idx, rows) => (
                <label key={idx} className="ac-field">
                  <span>{entry.label}</span>
                  <input
                    type="text"
                    className="ac-text-input"
                    value={entry.val}
                    onChange={(e) => {
                      const nextItems = rows.map((r, j) => (j === idx ? e.target.value : r.val));
                      onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, items: nextItems } });
                    }}
                  />
                </label>
              ))}

              {selectedLayer.props?.mockup && (
                <>
                  <div className="ac-field-row">
                    <label className="ac-field">
                      <span>{T('裝置機種')}</span>
                      <Select
                        ariaLabel={T('裝置機種')}
                        value={selectedLayer.props.mockup.device}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, mockup: { ...selectedLayer.props.mockup, device: e.target.value } } })}
                      >
                        <option value="iphone">iPhone Pro</option>
                        <option value="macbook">MacBook Pro</option>
                        <option value="browser">{T('桌面瀏覽器')}</option>
                        <option value="ipad">iPad Pro</option>
                      </Select>
                    </label>
                    <label className="ac-field">
                      <span>{T('機身質感')}</span>
                      <Select
                        ariaLabel={T('機身質感')}
                        value={selectedLayer.props.mockup.finish}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, mockup: { ...selectedLayer.props.mockup, finish: e.target.value } } })}
                      >
                        <option value="titanium">{T('原色鈦金屬')}</option>
                        <option value="obsidian">{T('曜石黑')}</option>
                        <option value="silver">{T('極簡銀')}</option>
                      </Select>
                    </label>
                  </div>
                  <label className="ac-field">
                    <span>{T('運鏡動畫')}</span>
                    <Select
                      ariaLabel={T('運鏡動畫')}
                      value={selectedLayer.props.mockup.camera}
                      onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, mockup: { ...selectedLayer.props.mockup, camera: e.target.value } } })}
                    >
                      <option value="float-tilt">{T('懸浮傾斜漂移')}</option>
                      <option value="zoom-push">{T('緩慢推進聚焦')}</option>
                      <option value="hero-turn">{T('側角度轉身登場')}</option>
                      <option value="static">{T('靜態展示')}</option>
                    </Select>
                  </label>
                  <MockupControlsFields
                    ui={lang}
                    mk={selectedLayer.props.mockup}
                    media={media}
                    onChangeMockup={(patch) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, mockup: { ...selectedLayer.props.mockup, ...patch } } })}
                  />
                  {selectedLayer.props.mockup.device === 'browser' && (
                    <label className="ac-field">
                      <span>{T('瀏覽器網址列')}</span>
                      <input
                        type="text"
                        className="ac-text-input"
                        value={selectedLayer.props.mockup.url || ''}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, mockup: { ...selectedLayer.props.mockup, url: e.target.value } } })}
                      />
                    </label>
                  )}
                </>
              )}

              {selectedLayer.props?.atmosphere && (
                <>
                  <div className="ac-param-grid-2">
                    <ValueField
                      label={T('粒子密度')}
                      symbol="N"
                      min={8}
                      max={72}
                      step={1}
                      reset={26}
                      value={selectedLayer.props.atmosphere.density ?? 26}
                      onCommit={(v) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, atmosphere: { ...selectedLayer.props.atmosphere, density: v } } })}
                    />
                    <ValueField
                      label={T('流動速度')}
                      symbol="×"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      reset={1}
                      value={selectedLayer.props.atmosphere.speed ?? 1}
                      onCommit={(v) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, atmosphere: { ...selectedLayer.props.atmosphere, speed: v } } })}
                    />
                  </div>
                </>
              )}

              <div className="ac-field">
                <span>{T('效果風格')}</span>
                <div className="ac-seg-group">
                  {[
                    ['signature', T('質感')],
                    ['clean', T('極簡')],
                    ['depth', T('景深')],
                  ].map(([sv, slbl]) => (
                    <button
                      key={sv}
                      type="button"
                      className={`ac-seg-btn ${selectedLayer.props?.styleVariant === sv ? 'active' : ''}`}
                      onClick={() => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, styleVariant: sv } })}
                    >
                      {slbl}
                    </button>
                  ))}
                </div>
              </div>
              {!isAcComponent(selectedLayer.presetId) && selectedLayer.kind !== 'sfx' && (
                <div className="ac-field">
                  <span>{T('配色組合')}</span>
                  <div className="ac-combo-grid" role="radiogroup" aria-label={T('配色組合')}>
                    {displayOrder(Object.entries(AC_COMBOS),x=>x[0]).filter(([k]) => k !== 'auto').map(([k, c]) => (
                      <button key={k} type="button" role="radio" aria-checked={selectedLayer.props?.accent === c.acc && selectedLayer.props?.lookCombo === k} className={`ac-combo ${selectedLayer.props?.lookCombo === k ? 'active' : ''}`} title={T(c.name)}
                        onClick={() => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, accent: c.acc, lookCombo: k, lookFxColor: selectedLayer.props?.lookTextFx && selectedLayer.props.lookTextFx !== 'none' ? c.acc2 : selectedLayer.props?.lookFxColor } })}>
                        <i className="ac-combo-chip" style={{ background: c.paper }}><b style={{ background: c.card, borderColor: c.ink }} /><em style={{ background: c.acc }} /><u style={{ background: c.acc2 }} /></i>
                        <span>{T(c.name)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!isAcComponent(selectedLayer.presetId) && selectedLayer.kind !== 'sfx' && (
                <div className="ac-param-grid-2">
                  <label className="ac-field">
                    <span>{T('字體')}</span>
                    <Select ariaLabel={T('效果字體')} value={selectedLayer.props?.lookFont || ''} onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, lookFont: e.target.value } })}>
                      <option value="">{T('沿用效果預設')}</option>
                      {displayOrder(Object.entries(AC_FONTS),x=>x[0]).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
                    </Select>
                  </label>
                  <label className="ac-field">
                    <span>{T('文字加工')}</span>
                    <Select ariaLabel={T('效果文字加工')} value={selectedLayer.props?.lookTextFx || 'none'} onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, lookTextFx: e.target.value } })}>
                      {displayOrder(Object.entries(AC_TEXT_FX),x=>x[0]).map(([k, n]) => <option key={k} value={k}>{T(n)}</option>)}
                    </Select>
                  </label>
                </div>
              )}
              {!isAcComponent(selectedLayer.presetId) && selectedLayer.kind !== 'sfx' && selectedLayer.props?.lookTextFx && selectedLayer.props.lookTextFx !== 'none' && (
                <label className="ac-field ac-color-field">
                  <span>{T('加工顏色')}</span>
                  <span className="ac-color-row">
                    <input type="color" aria-label={T('加工顏色')} value={selectedLayer.props?.lookFxColor || '#111111'} onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, lookFxColor: e.target.value } })} />
                    <code>{selectedLayer.props?.lookFxColor || T('預設')}</code>
                  </span>
                </label>
              )}
              {!isAcComponent(selectedLayer.presetId) && selectedLayer.kind !== 'sfx' && (
                <ValueField label={T('字距')} symbol="Tr" unit="em" min={-0.08} max={0.4} step={0.01} reset={0} value={Number(selectedLayer.props?.lookTracking ?? 0)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, lookTracking: v } })} />
              )}
              {!isAcComponent(selectedLayer.presetId) && selectedLayer.kind !== 'sfx' && (
                <label className="ac-field ac-color-field">
                  <span>{T('效果主色')}</span>
                  <span className="ac-color-row">
                    <input type="color" aria-label={T('效果主色')} value={selectedLayer.props?.accent || '#8b5cf6'} onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, accent: e.target.value } })} />
                    {['#8b5cf6', '#ef4444', '#f59e0b', '#10b981', '#0ea5e9', '#111111', '#f5f5f4'].map((c) => (
                      <button key={c} type="button" className="ac-swatch-dot" aria-label={`${T('效果主色')} ${c}`} style={{ background: c }} onClick={() => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, accent: c } })} />
                    ))}
                    {selectedLayer.props?.accent && (
                      <button type="button" className="ac-ghost-btn xs" onClick={() => { const { accent, ...rest } = selectedLayer.props; onUpdateLayer(selectedLayer.id, { props: rest }); }}>{T('還原')}</button>
                    )}
                  </span>
                </label>
              )}
              <div className="ac-field">
                <span>{T('配色主題')}</span>
                <div className="ac-seg-group">
                  {[
                    ['dark', T('深色')],
                    ['light', T('淺色')],
                  ].map(([tm, tlbl]) => (
                    <button
                      key={tm}
                      type="button"
                      className={`ac-seg-btn ${selectedLayer.props?.theme === tm ? 'active' : ''}`}
                      onClick={() => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, theme: tm } })}
                    >
                      {tlbl}
                    </button>
                  ))}
                </div>
              </div>

              <label className="ac-toggle-row" data-find-at="behind">
                <span>{t('behindPerson')}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={Boolean(selectedLayer.behindPerson)}
                  disabled={busyBehind}
                  onChange={(e) => onPrepareBehindLayer(selectedLayer.id, e.target.checked)}
                />
              </label>
            </CollapsibleSection>}

            <BetweenTracks layer={selectedLayer} lang={lang} tracks={Math.max(p.videoTracks || 1, ...(p.clips || []).map((c) => c.track || 1))} onUpdateLayer={onUpdateLayer} />
            <CollapsibleSection title={T('時間與進出場節奏')}>
              <div className="ac-param-grid-2">
                <ValueField label={T('起點')} symbol="IN" unit="s" min={0} max={180} step={0.05} reset={0} value={selectedLayer.start ?? 0} onPreview={(v) => previewParam('layer', selectedLayer.id, 'start', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { start: v })} />
                <ValueField label={T('持續時間')} symbol="DUR" unit="s" min={0.2} max={60} step={0.05} reset={3.2} value={selectedLayer.duration ?? 3.2} onPreview={(v) => previewParam('layer', selectedLayer.id, 'duration', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { duration: v })} />
                <ValueField label={T('進場時長')} symbol="IN" unit="s" min={0} max={3} step={0.05} reset={0.45} value={selectedLayer.props?.inDur ?? 0.45} onCommit={(v) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, inDur: v } })} />
                <ValueField label={T('離場淡出')} symbol="OUT" unit="s" min={0} max={3} step={0.05} reset={0.30} value={selectedLayer.props?.outDur ?? 0.30} onCommit={(v) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, outDur: v } })} />
              </div>
              <label className="ac-field">
                <span>{T('緩動曲線')}</span>
                <Select
                  ariaLabel={T('緩動曲線')}
                  value={selectedLayer.props?.ease || 'apple-out'}
                  onChange={(e) => onUpdateLayer(selectedLayer.id, { props: { ...selectedLayer.props, ease: e.target.value } })}
                >
                  {EASE_IDS.map((eid) => <option key={eid} value={eid}>{easeLabel(lang, eid)}</option>)}
                </Select>
              </label>
            </CollapsibleSection>

            <CollapsibleSection title={T('位置、縮放與關鍵幀')}>
              {(() => {
                const lDur = Math.max(0.2, Number(selectedLayer.duration) || 3);
                const lLocalT = Math.max(0, Math.min(lDur, curTime - (Number(selectedLayer.start) || 0)));
                const lBase = baseValuesForLayer(selectedLayer);
                const lKf = normalizeKeyframeTrack(selectedLayer.props?.keyframes, lBase, lDur);
                const lLive = lKf?.enabled ? sampleKeyframes(lKf, lLocalT, lBase) : lBase;
                const sx = Number.isFinite(Number(selectedLayer.scaleX)) ? (lKf?.enabled ? lLive.scaleX : selectedLayer.scaleX) : lLive.scale;
                const sy = Number.isFinite(Number(selectedLayer.scaleY)) ? (lKf?.enabled ? lLive.scaleY : selectedLayer.scaleY) : lLive.scale;
                const hasFree = Math.abs(sx - sy) >= 0.01;
                const unlocked = layerAspectFree || hasFree;
                return (
                  <>
                    {pinMode && canPinLayer(selectedLayer) && <PinButton pinMode={pinMode} target={{ kind: 'layer', id: selectedLayer.id }} pinned={Boolean(selectedLayer.pin?.on)} disabled={Boolean(selectedLayer.locked || selectedLayer.hidden)} />}
                    <div className="ac-align-bar" role="group" aria-label={T('快捷對齊')}>
                      <button type="button" title={T('靠左')} onClick={() => onUpdateLayer(selectedLayer.id, { x: -24 })}><Icons.AlignLeft size={13} /></button>
                      <button type="button" title={T('水平置中')} onClick={() => onUpdateLayer(selectedLayer.id, { x: 0 })}><Icons.AlignCenterH size={13} /></button>
                      <button type="button" title={T('靠右')} onClick={() => onUpdateLayer(selectedLayer.id, { x: 24 })}><Icons.AlignRight size={13} /></button>
                      <button type="button" title={T('置頂')} onClick={() => onUpdateLayer(selectedLayer.id, { y: -28 })}><Icons.AlignTop size={13} /></button>
                      <button type="button" title={T('垂直置中')} onClick={() => onUpdateLayer(selectedLayer.id, { y: 0 })}><Icons.AlignCenterV size={13} /></button>
                      <button type="button" title={T('貼底安全區')} onClick={() => onUpdateLayer(selectedLayer.id, { y: 26 })}><Icons.AlignBottom size={13} /></button>
                    </div>

                    <div className="ac-param-grid-2">
                      <ValueField label={T('水平 X')} symbol="X" unit="%" min={-250} max={250} step={0.5} reset={0} headerRight={<KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={lLive.x} onPreview={(v) => previewParam('layer', selectedLayer.id, 'x', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { x: v })} />
                      <ValueField label={T('垂直 Y')} symbol="Y" unit="%" min={-250} max={250} step={0.5} reset={0} headerRight={<KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={lLive.y} onPreview={(v) => previewParam('layer', selectedLayer.id, 'y', v)} onCommit={(v) => onUpdateLayer(selectedLayer.id, { y: v })} />
                      <ValueField
                        label={T('縮放')}
                        symbol="S"
                        unit="×"
                        min={0.1}
                        max={6}
                        step={0.01}
                        reset={1}
                        headerRight={<KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />}
                        value={lLive.scale}
                        onPreview={(v) => previewParam('layer', selectedLayer.id, 'scale', v)}
                        onCommit={(v) => {
                          const prevS = lLive.scale || 1;
                          const free = layerAspectFree || hasFree;
                          const { doc, stageRect } = stageRectAndDoc();
                          if (free && Number.isFinite(Number(selectedLayer.scaleX)) && Number.isFinite(Number(selectedLayer.scaleY))) {
                            const ratio = v / prevS;
                            const nsx = Math.min(6, Math.max(0.1, Math.round(selectedLayer.scaleX * ratio * 100) / 100));
                            const nsy = Math.min(6, Math.max(0.1, Math.round(selectedLayer.scaleY * ratio * 100) / 100));
                            const rec = recenter({ doc, stageRect, layer: selectedLayer, nextScale: v, nextScaleX: nsx, nextScaleY: nsy });
                            onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, scale: v, scaleX: nsx, scaleY: nsy });
                          } else {
                            const rec = recenter({ doc, stageRect, layer: selectedLayer, nextScale: v, nextScaleX: undefined, nextScaleY: undefined });
                            onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, scale: v, scaleX: undefined, scaleY: undefined });
                          }
                        }}
                      />
                      <ValueField
                        find="rotate" label={T('旋轉')}
                        symbol="R"
                        unit="°"
                        min={-180}
                        max={180}
                        step={1}
                        reset={0}
                        headerRight={<KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />}
                        value={lLive.rotate}
                        onPreview={(v) => previewParam('layer', selectedLayer.id, 'rotate', v)}
                        onCommit={(v) => {
                          const { doc, stageRect } = stageRectAndDoc();
                          const rec = recenter({ doc, stageRect, layer: selectedLayer, nextRotate: v });
                          onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, rotate: v });
                        }}
                      />
                    </div>

                    <div className="ac-aspect-row">
                      <button
                        type="button"
                        className={`ac-icon-btn sm ${unlocked ? 'active' : ''}`}
                        aria-pressed={unlocked}
                        aria-label={unlocked ? T('自由比例中（點擊鎖定）') : T('鎖定比例（解鎖可單邊拉闊拉高）')}
                        title={unlocked ? T('自由比例中（點擊鎖定）') : T('鎖定比例（解鎖可單邊拉闊拉高）')}
                        onClick={() => {
                          if (unlocked) {
                            const avg = Math.min(6, Math.max(0.1, Math.round(((sx + sy) / 2) * 100) / 100));
                            setLayerAspectFree(false);
                            const { doc, stageRect } = stageRectAndDoc();
                            const rec = recenter({ doc, stageRect, layer: selectedLayer, nextScale: avg, nextScaleX: undefined, nextScaleY: undefined });
                            onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, scale: avg, scaleX: undefined, scaleY: undefined });
                          } else {
                            setLayerAspectFree(true);
                          }
                        }}
                      >
                        {unlocked ? <Icons.Unlock size={13} /> : <Icons.Lock size={13} />}
                      </button>
                      {(selectedLayer.x || selectedLayer.y || (selectedLayer.scale ?? 1) !== 1 || selectedLayer.rotate || hasFree) && (
                        <button
                          type="button"
                          className="ac-ghost-btn xs"
                          onClick={() => {
                            setLayerAspectFree(false);
                            onUpdateLayer(selectedLayer.id, { x: 0, y: 0, scale: 1, scaleX: undefined, scaleY: undefined, rotate: 0 });
                          }}
                        >
                          {T('重設變形')}
                        </button>
                      )}
                    </div>
                    {unlocked && (
                      <div className="ac-param-grid-2">
                        <ValueField
                          label={T('寬度縮放')}
                          symbol="W"
                          unit="×"
                          min={0.1}
                          max={6}
                          step={0.01}
                          reset={1}
                          value={sx}
                          onPreview={(v) => previewParam('layer', selectedLayer.id, 'scaleX', v)}
                          onCommit={(v) => {
                            const { doc, stageRect } = stageRectAndDoc();
                            const rec = recenter({ doc, stageRect, layer: selectedLayer, nextScale: Math.round(((v + sy) / 2) * 100) / 100, nextScaleX: v, nextScaleY: sy });
                            onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, scaleX: v, scaleY: sy, scale: rec.scale });
                          }}
                        />
                        <ValueField
                          label={T('高度縮放')}
                          symbol="H"
                          unit="×"
                          min={0.1}
                          max={6}
                          step={0.01}
                          reset={1}
                          value={sy}
                          onPreview={(v) => previewParam('layer', selectedLayer.id, 'scaleY', v)}
                          onCommit={(v) => {
                            const { doc, stageRect } = stageRectAndDoc();
                            const rec = recenter({ doc, stageRect, layer: selectedLayer, nextScale: Math.round(((sx + v) / 2) * 100) / 100, nextScaleX: sx, nextScaleY: v });
                            onUpdateLayer(selectedLayer.id, { x: rec.x, y: rec.y, scaleX: sx, scaleY: v, scale: rec.scale });
                          }}
                        />
                      </div>
                    )}

                    <ValueField
                      find="opacity" label={T('不透明度')}
                      symbol="α"
                      unit="%"
                      min={0}
                      max={100}
                      step={1}
                      reset={100}
                      withSlider
                      headerRight={<KfInlineWidget norm={lKf} enabled={Boolean(lKf?.enabled)} localT={lLocalT} dur={lDur} clipAt={Number(selectedLayer.start) || 0} targetKind="layer" target={selectedLayer.id} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />}
                      value={Math.round((lLive.opacity ?? 1) * 100)}
                      onPreview={(v) => previewParam('layer', selectedLayer.id, 'opacity', v === null ? null : Math.round(v) / 100)}
                      onCommit={(v) => onUpdateLayer(selectedLayer.id, { opacity: Math.round(v) / 100 })}
                    />

                    <KeyframePanel
                      lang={lang}
                      targetKind="layer"
                      target={selectedLayer.id}
                      kfRaw={selectedLayer.props?.keyframes}
                      duration={lDur}
                      localT={lLocalT}
                      base={lBase}
                      clipAt={Number(selectedLayer.start) || 0}
                      onKeyframeAction={onKeyframeAction}
                      onSeekSec={onSeekSec}
                    />
                  </>
                );
              })()}
            </CollapsibleSection>

            <button type="button" className="ac-danger-btn sm full" onClick={() => onDeleteLayer(selectedLayer.id)}>
              <Icons.Trash size={13} />
              <span>{t('remove')}</span>
            </button>
          </div>
        ) : selectedCue ? (
          <div className="ac-inspector-group">
            <CollapsibleSection title={T('字幕句內容與時間')}>
              <label className="ac-field">
                <span>{T('字幕文字（用 *星號* 包住重點詞可上色）')}</span>
                <textarea
                  rows={2}
                  value={selectedCue.text}
                  onChange={(e) => onUpdateCue?.(selectedCue.id, { text: e.target.value })}
                />
              </label>
              <label className="ac-field">
                <span>{T('自動高亮重點詞')}</span>
                <input
                  type="text"
                  className="ac-text-input"
                  placeholder={T('輸入要突出顯示的詞彙…')}
                  value={selectedCue.highlightWord || ''}
                  onChange={(e) => onUpdateCue?.(selectedCue.id, { highlightWord: e.target.value })}
                />
              </label>
              <div className="ac-param-grid-2">
                <ValueField label={T('起點')} symbol="IN" unit="s" min={0} max={180} step={0.05} value={selectedCue.start} onCommit={(v) => onUpdateCue?.(selectedCue.id, { start: Math.min(v, selectedCue.end - 0.15) })} />
                <ValueField label={T('終點')} symbol="OUT" unit="s" min={0.2} max={180} step={0.05} value={selectedCue.end} onCommit={(v) => onUpdateCue?.(selectedCue.id, { end: Math.max(v, selectedCue.start + 0.15) })} />
              </div>
            </CollapsibleSection>

            <CollapsibleSection title={T('全片字幕與聯動文字')}>
              <SaveAsset type="caption"/>
              <TypeSamples value={capStyle.font} text={selectedCue.text} onPick={font=>updateCapStyle({font})}/>
              <div className="ac-field-row">
                <label className="ac-field">
                  <span>{T('字體')}</span>
                  <Select ariaLabel={T('字幕字體')} value={capStyle.font} onChange={(e) => updateCapStyle({ font: e.target.value })}>
                    <option value="sans">{T('現代無襯線 Inter')}</option>
                    <option value="serif">{T('電影襯線 Lora')}</option>
                    <option value="mono">{T('科技等寬 Mono')}</option>
                    {displayOrder(Object.entries(typeLabels),x=>x[0]).map(([k,n])=><option key={k} value={k}>{n}</option>)}
                  </Select>
                </label>
                <label className="ac-field">
                  <span>{T('底框外觀')}</span>
                  <Select ariaLabel={T('字幕外觀')} value={capStyle.style} onChange={(e) => updateCapStyle({ style: e.target.value })}>
                    <option value="pill">{T('深色膠囊 Pill')}</option>
                    <option value="karaoke">{T('底部強調線')}</option>
                    <option value="glass">{T('磨砂毛玻璃')}</option>
                    <option value="outline">{T('無底描邊大字')}</option>
                    <option value="editorial">{T('雜誌白底卡片')}</option>
                  </Select>
                </label>
              </div>
              <div className="ac-param-grid-2">
                <ValueField label={T('字級比例')} symbol="SZ" unit="%" min={60} max={180} step={2} reset={100} value={capStyle.sizePct} onCommit={(v) => updateCapStyle({ sizePct: v })} />
                <ValueField label={T('垂直高度')} symbol="Y" unit="%" min={8} max={92} step={1} reset={86} value={capStyle.yPct} onCommit={(v) => updateCapStyle({ yPct: v })} />
              </div>
              <ValueField label={T('底框不透明度')} symbol="BG" unit="%" min={0} max={100} step={2} reset={84} withSlider value={capStyle.bgOpacity} onCommit={(v) => updateCapStyle({ bgOpacity: v })} />
              <div className="ac-param-grid-2">
                <ValueField label={T('底框圓角')} symbol="R" unit="px" min={0} max={32} step={1} reset={12} value={capStyle.bgRadius ?? 12} onCommit={(v) => updateCapStyle({ bgRadius: v })} />
                <ValueField label={T('描邊粗細')} symbol="W" unit="px" min={0} max={12} step={0.5} reset={0} value={capStyle.strokeWidth ?? 0} onCommit={(v) => updateCapStyle({ strokeWidth: v })} />
              </div>
              <div className="ac-cap-color-row">
                <label>
                  <span>{T('文字主色')}</span>
                  <span className="ac-color-pill">
                    <input type="color" aria-label={T('文字主色')} value={capStyle.textColor || '#ffffff'} onChange={(e) => updateCapStyle({ textColor: e.target.value })} />
                    <code>{(capStyle.textColor || '#ffffff').toUpperCase()}</code>
                  </span>
                </label>
                <label>
                  <span>{T('描邊顏色')}</span>
                  <span className="ac-color-pill">
                    <input type="color" aria-label={T('描邊顏色')} value={capStyle.strokeColor || '#000000'} onChange={(e) => updateCapStyle({ strokeColor: e.target.value })} />
                    <code>{(capStyle.strokeColor || '#000000').toUpperCase()}</code>
                  </span>
                </label>
                <label>
                  <span>{T('重點高亮色')}</span>
                  <span className="ac-color-pill">
                    <input type="color" aria-label={T('重點高亮色')} value={capStyle.accentColor || '#818cf8'} onChange={(e) => updateCapStyle({ accentColor: e.target.value })} />
                    <code>{(capStyle.accentColor || '#818cf8').toUpperCase()}</code>
                  </span>
                </label>
              </div>
              <div className="ac-param-grid-2">
                <ValueField label={T('陰影模糊')} symbol="B" unit="px" min={0} max={32} step={1} reset={8} value={capStyle.shadowBlur ?? 8} onCommit={(v) => updateCapStyle({ shadowBlur: v })} />
                <ValueField label={T('陰影距離')} symbol="D" unit="px" min={0} max={20} step={1} reset={2} value={capStyle.shadowDist ?? 2} onCommit={(v) => updateCapStyle({ shadowDist: v })} />
                <ValueField label={T('字距')} symbol="Tr" unit="px" min={-4} max={24} step={0.5} reset={0} value={capStyle.letterSpacing ?? 0} onCommit={(v) => updateCapStyle({ letterSpacing: v })} />
                <ValueField label={T('行距')} symbol="LH" unit="×" min={1.0} max={2.2} step={0.05} reset={1.32} value={capStyle.lineHeight ?? 1.32} onCommit={(v) => updateCapStyle({ lineHeight: v })} />
              </div>
              <div className="ac-field">
                <span>{T('排版與字體樣式')}</span>
                <div className="ac-batch-btn-grid">
                  <button type="button" className={`ac-seg-btn ${capStyle.bold !== false ? 'active' : ''}`} onClick={() => updateCapStyle({ bold: capStyle.bold === false })}>{T('粗體 B')}</button>
                  <button type="button" className={`ac-seg-btn ${capStyle.italic ? 'active' : ''}`} onClick={() => updateCapStyle({ italic: !capStyle.italic })}>{T('斜體 I')}</button>
                  <button type="button" className={`ac-seg-btn ${capStyle.underline ? 'active' : ''}`} onClick={() => updateCapStyle({ underline: !capStyle.underline })}>{T('底線 U')}</button>
                  <button type="button" className={`ac-seg-btn ${capStyle.direction === 'vertical' ? 'active' : ''}`} onClick={() => updateCapStyle({ direction: capStyle.direction === 'vertical' ? 'horizontal' : 'vertical' })}>{capStyle.direction === 'vertical' ? T('直排') : T('橫排')}</button>
                </div>
              </div>
              {(p.captionCues || []).length > 1 && (
                <div className="ac-field">
                  <span>{T('逐字稿快速跳轉（點擊直達時間點）')}</span>
                  <div className="ac-transcript-list">
                    {(p.captionCues || []).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`ac-transcript-row ${c.id === selectedCue.id ? 'is-active' : ''}`}
                        onClick={() => { onSelectCue?.(c.id); onSeekSec?.(c.start); }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.text}</span>
                        <span className="ac-transcript-time">{c.start.toFixed(1)}s</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CollapsibleSection>

            <button type="button" className="ac-danger-btn sm full" onClick={() => { onDeleteCue?.(selectedCue.id); onSelectCue?.(''); }}>
              <Icons.Trash size={13} />
              <span>{T('刪除此句字幕')}</span>
            </button>
          </div>
        ) : curClip ? (() => {
          const clipEnt = placement(p).find((e) => e.idx === curIndex);
          const clipAt = clipEnt?.at || 0;
          const clipDur = clipEnt?.duration || Math.max(0.2, (curClip.end - curClip.start) / (curClip.clipSpeed || p.speed || 1));
          const clipLocalT = Math.max(0, Math.min(clipDur, curTime - clipAt));
          const clipBase = baseValuesForClip(curClip);
          const clipKf = normalizeKeyframeTrack(curClip.keyframes, clipBase, clipDur);
          const liveClip = clipKf?.enabled ? sampleKeyframes(clipKf, clipLocalT, clipBase) : clipBase;
          const csx = Number.isFinite(Number(curClip.scaleX)) ? curClip.scaleX : 1;
          const csy = Number.isFinite(Number(curClip.scaleY)) ? curClip.scaleY : 1;
          const hasFree = Math.abs(csx - 1) >= 0.01 || Math.abs(csy - 1) >= 0.01;
          const unlocked = clipAspectFree || hasFree;
          const clipAdj = { ...defaultColorAdjust(), ...(curClip.adjust || {}) };
          const patchAdj = (patch) => {
            const next = { ...clipAdj, ...patch };
            onPatchClip({ adjust: next });
          };
          const showTab = (id) => phone || clipTab === 'all' || clipTab === id;
          return (
          <div className="ac-inspector-group">
            {!phone && <div className="ac-insp-tabs" role="tablist" aria-label={T('片段參數分類')}>
              {[
                ['basic', T('基礎')],
                ['adjust', T('調色')],
                ['device', say(lang, '裝置', 'Device', '기기', '端末')],
                ['speed', T('速度')],
                ['audio', say(lang, '音訊', 'Audio', '오디오', '音声')],
                ['all', T('全部')],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={clipTab === id}
                  className={`ac-insp-tab ${clipTab === id ? 'active' : ''}`}
                  onClick={() => setClipTab(id)}
                >
                  {lbl}
                </button>
              ))}
            </div>}

            {showTab('speed') && (
              <CollapsibleSection title={T('剪裁、節奏與速度')} defaultOpen={true}>
                <div className="ac-param-grid-2">
                  <ValueField label={t('in')} symbol="IN" unit="s" min={0} max={curClip.end - 1 / (p.fps || 30)} step={1 / (p.fps || 30)} reset={0} value={curClip.start} onPreview={(v) => previewParam('clip', curIndex, 'start', v)} onCommit={(v) => onPatchClip({ start: v })} />
                  <ValueField label={t('out')} symbol="OUT" unit="s" min={curClip.start + 1 / (p.fps || 30)} max={maxDur} step={1 / (p.fps || 30)} reset={maxDur} value={curClip.end} onPreview={(v) => previewParam('clip', curIndex, 'end', v)} onCommit={(v) => onPatchClip({ end: v })} />
                </div>
                <div className="ac-field-row">
                  <button type="button" className="ac-secondary-btn sm" onClick={() => onFreezeClip?.(curIndex)}>
                    <Icons.Pause size={12} />
                    <span>{T('定格幀 2s (F)')}</span>
                  </button>
                  <button type="button" className="ac-secondary-btn sm" onClick={() => onReverseClip?.(curIndex)}>
                    <Icons.RotateCcw size={12} />
                    <span>{curClip.reversedFrom ? T('已倒放（再切換）') : T('倒放片段')}</span>
                  </button>
                </div>
                <SpeedCurveEditor
                  speed={curClip.clipSpeed ?? p.speed ?? 1}
                  speedCurve={curClip.speedCurve}
                  baseDuration={Math.max(0.1, Number(curClip.end) - Number(curClip.start))}
                  localTime={clipLocalT}
                  onChangeSpeed={(r) => onPatchClip({ clipSpeed: r })}
                  onChangeCurve={(sc) => onPatchClip({ speedCurve: sc })}
                />
              </CollapsibleSection>
            )}

            {showTab('device')&&<CollapsibleSection title={say(lang,'影片置入','Video frames','영상 삽입','映像はめ込み')} defaultOpen={true}>
              <SmartSurface key={curClip.uid||curIndex} clip={curClip} media={media} lang={lang} patch={onPatchClip}>
                {curClip.mockup?.surface&&<MockupControlsFields ui={lang} mk={curClip.mockup} media={media} onChangeMockup={patch=>onPatchClip({mockup:{...curClip.mockup,...patch}})}/>}
              </SmartSurface>
            </CollapsibleSection>}
            {showTab('device') && curClip.mockup && !curClip.mockup.surface && (
              <CollapsibleSection title={T('3D 裝置外框（已合併）')} defaultOpen={true}>
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('裝置機種')}</span>
                    <Select
                      ariaLabel={T('片段裝置機種')}
                      value={curClip.mockup.device}
                      onChange={(e) => onPatchClip({ mockup: { ...curClip.mockup, device: e.target.value, presetId: `mockup-${e.target.value}` } })}
                    >
                      <option value="iphone">iPhone Pro</option>
                      <option value="macbook">MacBook Pro</option>
                      <option value="browser">{T('桌面瀏覽器')}</option>
                      <option value="ipad">iPad Pro</option>
                    </Select>
                  </label>
                  <label className="ac-field">
                    <span>{T('機身質感')}</span>
                    <Select
                      ariaLabel={T('片段機身質感')}
                      value={curClip.mockup.finish || 'titanium'}
                      onChange={(e) => onPatchClip({ mockup: { ...curClip.mockup, finish: e.target.value } })}
                    >
                      <option value="titanium">{T('原色鈦金屬')}</option>
                      <option value="obsidian">{T('曜石黑')}</option>
                      <option value="silver">{T('極簡銀')}</option>
                    </Select>
                  </label>
                </div>
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('運鏡動畫')}</span>
                    <Select
                      ariaLabel={T('片段運鏡動畫')}
                      value={curClip.mockup.camera || 'float-tilt'}
                      onChange={(e) => onPatchClip({ mockup: { ...curClip.mockup, camera: e.target.value } })}
                    >
                      <option value="float-tilt">{T('懸浮傾斜漂移')}</option>
                      <option value="zoom-push">{T('緩慢推進聚焦')}</option>
                      <option value="hero-turn">{T('側角度轉身登場')}</option>
                      <option value="static">{T('靜態展示')}</option>
                    </Select>
                  </label>
                  <label className="ac-field">
                    <span>{T('裝置外圍背景')}</span>
                    <Select
                      ariaLabel={T('裝置背景')}
                      value={curClip.mockup.bgMode || 'blur'}
                      onChange={(e) => onPatchClip({ mockup: { ...curClip.mockup, bgMode: e.target.value } })}
                    >
                      <option value="blur">{T('柔焦底片背景')}</option>
                      <option value="solid">{T('純色背景')}</option>
                      <option value="transparent">{T('透明背景')}</option>
                    </Select>
                  </label>
                </div>
                <MockupControlsFields
                  ui={lang}
                  mk={curClip.mockup}
                  media={media}
                  onChangeMockup={(patch) => onPatchClip({ mockup: { ...curClip.mockup, ...patch } })}
                />
                {curClip.mockup.device === 'browser' && (
                  <label className="ac-field">
                    <span>{T('瀏覽器網址列')}</span>
                    <input
                      type="text"
                      className="ac-text-input"
                      value={curClip.mockup.url || ''}
                      onChange={(e) => onPatchClip({ mockup: { ...curClip.mockup, url: e.target.value } })}
                    />
                  </label>
                )}
                <div className="ac-field-row">
                  <button type="button" className="ac-secondary-btn xs" onClick={() => onDetachClipMockup?.(curIndex)}>
                    <span>{T('分離至獨立 FX 軌')}</span>
                  </button>
                  <button type="button" className="ac-danger-btn xs" onClick={() => onPatchClip({ mockup: undefined })}>
                    <span>{T('移除裝置外框')}</span>
                  </button>
                </div>
              </CollapsibleSection>
            )}

            {showTab('device') && !curClip.mockup && (
              <CollapsibleSection title={T('一鍵套用 3D 裝置展示框')} defaultOpen={true}>
                <div className="ac-batch-btn-grid">
                  {[
                    ['iphone', 'iPhone Pro'],
                    ['macbook', 'MacBook Pro'],
                    ['browser', T('瀏覽器')],
                    ['ipad', 'iPad Pro'],
                  ].map(([dev, dlbl]) => (
                    <button
                      key={dev}
                      type="button"
                      className="ac-seg-btn"
                      onClick={() => onPatchClip({ mockup: { presetId: `mockup-${dev}`, device: dev, finish: 'titanium', camera: 'float-tilt', bgMode: 'blur', aspect: 'auto', screenFit: 'contain', screenScale: 100, screenX: 0, screenY: 0, screenBgMode: 'black', screenBgColor: '#000000' } })}
                    >
                      {dlbl}
                    </button>
                  ))}
                </div>
              </CollapsibleSection>
            )}

            {pinMode && <div className="ac-pin-entry-mobile">{cutoutMode && <CutoutButton cutoutMode={cutoutMode} clip={curClip} disabled={Boolean(curClip.hidden)} />}{cropMode && !curClip.mockup && <CropButton cropMode={cropMode} idx={curIndex} cropped={Boolean(curClip.crop)} disabled={Boolean(curClip.hidden)} />}<PinButton pinMode={pinMode} target={{ kind: 'clip', idx: curIndex }} pinned={Boolean(curClip.pin?.on)} disabled={Boolean(curClip.hidden)} /></div>}
            {showTab('basic') && (
              <CollapsibleSection title={T('畫面取景、翻轉與混合')} defaultOpen={true}>
                <SaveAsset type="position"/>
                {pinMode && <div className="ac-frame-tools">{cropMode && !curClip.mockup && <CropButton cropMode={cropMode} idx={curIndex} cropped={Boolean(curClip.crop)} disabled={Boolean(curClip.hidden)} />}<PinButton pinMode={pinMode} target={{ kind: 'clip', idx: curIndex }} pinned={Boolean(curClip.pin?.on)} disabled={Boolean(curClip.hidden)} />{cutoutMode && <CutoutButton cutoutMode={cutoutMode} clip={curClip} disabled={Boolean(curClip.hidden)} />}</div>}
                {cutoutMode && !curClip.mockup && <PresenterSets key={curClip.uid||curIndex} clip={curClip} p={p} media={media} lang={lang} cutoutMode={cutoutMode} patch={onPatchClip}/>}
                {cutoutMode && <CutoutShadow clip={curClip} transparent={transparentClip} onPreview={(shadow) => onPreviewClip?.({ shadow })} onCommit={(shadow) => onPatchClip({ shadow })} />}
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('顯示方式')}</span>
                    <Select ariaLabel={T('顯示方式')} value={curClip.fit || 'cover'} onChange={(e) => onPatchClip({ fit: e.target.value })}>
                      <option value="cover">{T('填滿畫布')}</option>
                      <option value="contain">{T('顯示全片')}</option>
                    </Select>
                  </label>
                  <label className="ac-field" data-find-at="blend">
                    <span>{T('混合模式')}</span>
                    <Select ariaLabel={T('混合模式')} value={curClip.blendMode || (curClip.blend === 'screen' ? 'screen' : 'normal')} onChange={(e) => onPatchClip({ blendMode: e.target.value, blend: e.target.value === 'screen' ? 'screen' : undefined })}>
                      <option value="normal">{T('正常')}</option>
                      <option value="screen">{T('濾色 (Screen)')}</option>
                      <option value="multiply">{T('正片疊底')}</option>
                      <option value="overlay">{T('疊加 (Overlay)')}</option>
                      <option value="lighten">{T('變亮')}</option>
                    </Select>
                  </label>
                </div>
                <div className="ac-seg-pills" role="group" aria-label={T('翻轉方向')}>
                  <button
                    type="button"
                    className={`ac-seg-pill ${curClip.flipH ? 'is-active' : ''}`}
                    aria-pressed={Boolean(curClip.flipH)}
                    aria-label={T('水平鏡像翻轉 (H)')}
                    title={T('水平鏡像翻轉 (H)')}
                    onClick={() => onPatchClip({ flipH: !curClip.flipH })}
                  >
                    <Icons.FlipH size={12} />
                    <span>{T('水平')}</span>
                  </button>
                  <button
                    type="button"
                    className={`ac-seg-pill ${curClip.flipV ? 'is-active' : ''}`}
                    aria-pressed={Boolean(curClip.flipV)}
                    aria-label={T('垂直翻轉')}
                    title={T('垂直翻轉')}
                    onClick={() => onPatchClip({ flipV: !curClip.flipV })}
                  >
                    <Icons.FlipV size={12} />
                    <span>{T('垂直')}</span>
                  </button>
                </div>
                {onSmartReframe && (
                  <button
                    type="button"
                    className="ac-secondary-btn sm full"
                    disabled={reframeBusy}
                    onClick={() => void onSmartReframe('tall')}
                  >
                    <Icons.Crosshair size={13} />
                    <span>{reframeBusy ? say(lang, '追蹤主體中…', 'Tracking…', '추적 중…', '追跡中…') : say(lang, '一鍵轉 9:16 並追蹤主體', 'Auto-Reframe 9:16 + Track', '9:16 자동 인물 추적', '9:16 被写体自動追跡')}</span>
                  </button>
                )}
                <div className="ac-param-grid-2">
                  <ValueField label={T('水平 X')} symbol="X" unit="%" min={-200} max={200} step={0.5} reset={0} headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={liveClip.x} onPreview={(v) => previewParam('clip', curIndex, 'panX', v)} onCommit={(v) => onPatchClip({ panX: v })} />
                  <ValueField label={T('垂直 Y')} symbol="Y" unit="%" min={-200} max={200} step={0.5} reset={0} headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={liveClip.y} onPreview={(v) => previewParam('clip', curIndex, 'panY', v)} onCommit={(v) => onPatchClip({ panY: v })} />
                </div>
                <div className="ac-param-grid-2">
                  <ValueField label={T('畫面縮放')} symbol="×" min={0.1} max={5} step={0.01} reset={1} headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={liveClip.scale} onPreview={(v) => previewParam('clip', curIndex, 'zoom', v)} onCommit={(v) => onPatchClip({ zoom: v })} />
                  <ValueField find="rotate" label={T('旋轉')} symbol="R" unit="°" min={-180} max={180} step={1} reset={0} headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />} value={liveClip.rotate} onPreview={(v) => previewParam('clip', curIndex, 'rotate', v)} onCommit={(v) => onPatchClip({ rotate: v })} />
                </div>
                <ValueField
                  label={T('圓角')}
                  symbol="R"
                  unit="px"
                  min={0}
                  max={80}
                  step={1}
                  reset={0}
                  withSlider
                  headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />}
                  value={liveClip.borderRadius}
                  onPreview={(v) => previewParam('clip', curIndex, 'borderRadius', v)}
                  onCommit={(v) => onPatchClip({ borderRadius: v })}
                />
                <ValueField
                  find="opacity" label={T('不透明度')}
                  symbol="α"
                  unit="%"
                  min={0}
                  max={100}
                  step={1}
                  reset={100}
                  withSlider
                  headerRight={<KfInlineWidget norm={clipKf} enabled={Boolean(clipKf?.enabled)} localT={clipLocalT} dur={clipDur} clipAt={clipAt} targetKind="clip" target={curIndex} onKeyframeAction={onKeyframeAction} onSeekSec={onSeekSec} />}
                  value={Math.round((liveClip.opacity ?? 1) * 100)}
                  onPreview={(v) => previewParam('clip', curIndex, 'opacity', v === null ? null : Math.round(v) / 100)}
                  onCommit={(v) => onPatchClip({ opacity: Math.round(v) / 100 })}
                />
                <div className="ac-aspect-row">
                  <button
                    type="button"
                    className={`ac-icon-btn sm ${unlocked ? 'active' : ''}`}
                    aria-pressed={unlocked}
                    aria-label={unlocked ? T('自由比例中（點擊鎖定）') : T('鎖定比例（解鎖可單邊拉闊拉高）')}
                    title={unlocked ? T('自由比例中（點擊鎖定）') : T('鎖定比例（解鎖可單邊拉闊拉高）')}
                    onClick={() => {
                      if (unlocked) {
                        const avg = Math.min(5, Math.max(0.1, Math.round((curClip.zoom ?? 1) * ((csx + csy) / 2) * 100) / 100));
                        setClipAspectFree(false);
                        onPatchClip({ zoom: avg, scaleX: 1, scaleY: 1 });
                      } else {
                        setClipAspectFree(true);
                      }
                    }}
                  >
                    {unlocked ? <Icons.Unlock size={13} /> : <Icons.Lock size={13} />}
                  </button>
                  {(curClip.panX || curClip.panY || (curClip.zoom ?? 1) !== 1 || curClip.rotate || hasFree || curClip.flipH || curClip.flipV) && (
                    <button
                      type="button"
                      className="ac-ghost-btn xs"
                      onClick={() => {
                        setClipAspectFree(false);
                        onPatchClip({ panX: 0, panY: 0, zoom: 1, scaleX: 1, scaleY: 1, rotate: 0, flipH: false, flipV: false });
                      }}
                    >
                      {T('重設畫面')}
                    </button>
                  )}
                </div>
                {unlocked && (
                  <div className="ac-param-grid-2">
                    <ValueField label={T('寬度比例')} symbol="W" unit="×" min={0.1} max={5} step={0.01} reset={1} value={csx} onPreview={(v) => previewParam('clip', curIndex, 'scaleX', v)} onCommit={(v) => onPatchClip({ scaleX: v })} />
                    <ValueField label={T('高度比例')} symbol="H" unit="×" min={0.1} max={5} step={0.01} reset={1} value={csy} onPreview={(v) => previewParam('clip', curIndex, 'scaleY', v)} onCommit={(v) => onPatchClip({ scaleY: v })} />
                  </div>
                )}

                <KeyframePanel
                  lang={lang}
                  targetKind="clip"
                  target={curIndex}
                  kfRaw={curClip.keyframes}
                  duration={clipDur}
                  localT={clipLocalT}
                  base={clipBase}
                  clipAt={clipAt}
                  onKeyframeAction={onKeyframeAction}
                  onSeekSec={onSeekSec}
                />
              </CollapsibleSection>
            )}

            {showTab('adjust') && (
              <CollapsibleSection title={T('濾鏡與 12 項專業調色')} defaultOpen={true}>
                <label className="ac-field">
                  <span>{T('IG 調色・光效')}</span>
                  <Select ariaLabel={T('IG 調色光效')} value={curClip.filter || 'none'} onChange={(e) => onPatchClip({ filter: e.target.value })}>
                    {displayOrder(igFilters).map((f) => <option key={f.id} value={f.id}>{f.labels[lang] || f.labels[0]}</option>)}
                  </Select>
                </label>
                {curClip.filter && curClip.filter !== 'none' && (
                  <ValueField label={T('濾鏡強度')} unit="%" min={0} max={100} step={2} reset={100} withSlider value={clipAdj.filterIntensity ?? 100} onPreview={(v) => previewParam('clip', curIndex, v === null ? null : 'adjust.filterIntensity', v)} onCommit={(v) => patchAdj({ filterIntensity: v })} />
                )}
                {COLOR_ADJUST_FIELDS.map((f) => (
                  <ValueField
                    key={f.key}
                    label={say(lang, ...f.label)}
                    min={f.min}
                    max={f.max}
                    step={1}
                    reset={f.def}
                    withSlider
                    value={clipAdj[f.key] ?? f.def}
                    onPreview={(v) => previewParam('clip', curIndex, v === null ? null : `adjust.${f.key}`, v)}
                    onCommit={(v) => patchAdj({ [f.key]: v })}
                  />
                ))}
                {!isIdentityAdjust(curClip.adjust) && (
                  <button type="button" className="ac-secondary-btn sm full" onClick={() => onPatchClip({ adjust: undefined })}>
                    <Icons.RotateCcw size={12} />
                    <span>{T('重設全部調色')}</span>
                  </button>
                )}
              </CollapsibleSection>
            )}

            {showTab('device') && (
              <CollapsibleSection title={T('轉場與全片置頂文字')} defaultOpen={true}>
                <label className="ac-field">
                  <span>{t('transition')}</span>
                  <Select
                    ariaLabel={t('transition')}
                    value={curClip.packSeam?.id || curClip.transition || p.transition || 'cut'}
                    onChange={(e) => {
                      const tid = e.target.value;
                      if (!onApplySeamTransition?.(curIndex, tid)) {
                        onPatchClip({ transition: tid });
                      }
                    }}
                  >
                    {curClip.packSeam && <option value={curClip.packSeam.id}>{curClip.packSeam.label}</option>}
                    {displayOrder(igTransitions).map((tr) => <option key={tr.id} value={tr.id}>{tr.labels[lang] || tr.labels[0]}</option>)}
                  </Select>
                </label>
                <label className="ac-field">
                  <span>{t('text')}</span>
                  <input type="text" className="ac-text-input" value={p.text || ''} onChange={(e) => onPatchProject({ text: e.target.value })} />
                </label>
              </CollapsibleSection>
            )}

            {showTab('audio') && (
              <CollapsibleSection title={T('音訊設定')} defaultOpen={true}>
                <label className="ac-toggle-row">
                  <span>{t('mute')}</span>
                  <input type="checkbox" role="switch" checked={Boolean(curClip.muted ?? p.muted)} onChange={(e) => onPatchClip({ muted: e.target.checked })} />
                </label>
                {asset?.audio && !curClip.detached ? (
                  <>
                    <ValueField
                      label={T('音量增益')}
                      symbol="dB"
                      unit="dB"
                      min={-24}
                      max={6}
                      step={0.25}
                      reset={0}
                      withSlider
                      value={curClip.gainDb ?? 0}
                      onPreview={(v) => previewParam('clip', curIndex, 'gainDb', v)}
                      onCommit={(v) => onPatchClip({ gainDb: v })}
                    />
                    <AudioExtraFields
                      fadeIn={curClip.fadeIn}
                      fadeOut={curClip.fadeOut}
                      audioDenoise={curClip.audioDenoise}
                      voiceEq={curClip.voiceEq}
                      onChange={(patch) => onPatchClip(patch)}
                    />
                    <VolumeCurveEditor
                      volumeCurve={curClip.volumeCurve}
                      duration={clipDur}
                      localTime={clipLocalT}
                      onChangeCurve={(vc) => onPatchClip({ volumeCurve: vc })}
                    />
                  </>
                ) : (
                  <p className="ac-meta-chip">
                    {curClip.detached ? T('原聲已分離至音軌，請直接點選音軌調整音量曲線。') : T('此片段不含音訊軌。')}
                  </p>
                )}
                {asset?.audio && (
                  <button type="button" className="ac-secondary-btn sm full" onClick={onLinkSound}>
                    {curClip.detached ? <Icons.Link size={13} /> : <Icons.Unlink size={13} />}
                    <span>{curClip.detached ? T('重新連結原聲') : T('解除聲畫連結')}</span>
                  </button>
                )}
              </CollapsibleSection>
            )}
          </div>
          );
        })() : (
          <p className="ac-meta-chip">{T('點擊時間軸或畫布項目即可調整參數。')}</p>
        )}
      </div>
      </Shell>
    </aside>
  );
}
