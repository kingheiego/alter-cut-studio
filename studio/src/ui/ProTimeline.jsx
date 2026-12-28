import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TimelineLines } from './TimelineLines.jsx';
import { createPortal } from 'react-dom';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { placement, frameTime, dropPlan } from '../edit-geometry.mjs';
import { layerName, igTransitions, igFilters } from '../presets-taxonomy.mjs';
import { Tool, say } from './CardTools.jsx';
import { TIMELINE_TRACK_HEIGHTS_PX as H, TIMELINE_TRACK_LABELS_COLUMN_WIDTH_PX as COLUMN, TIMELINE_RULER_HEIGHT_PX as RULER } from '../timeline/layout.mjs';
import { snapToNearestPoint } from '../timeline/snap.mjs';
import { readDropPayload, clearAlterDrag } from '../drag-bus.mjs';
import { ScreenKitLane, hasScreenKitLane, SK_LANE_HEIGHT } from './ScreenKitLane.jsx';
import { LiveTimelineOverlay } from './LiveTheatreTimeline.jsx';
import { ContextMenu } from './ContextMenu.jsx';
import { normalizeKeyframeTrack, baseValuesForLayer, baseValuesForClip } from '../keyframes.mjs';
import { normalizeVolumeCurve, sampleVolumeCurve } from '../volume-curve.mjs';
import { srtToCues } from '../srt.mjs';
import { estimateBpmFromBeats } from '../beat-cut.mjs';
import { FxItemPreview, FilterItemPreview, CaptionItemPreview, layerPreviewText } from './TimelineItemPreview.jsx';
import { effectiveCaptionTrackStyle } from '../model.mjs';
import { independentTracks, effectRows, family, isEffect, setComponent, organizeTracks } from '../timeline/effects.mjs';

function ToolbarPopover({ open, anchorEl, onClose, className = '', role = 'dialog', ariaLabel, children }) {
  const popRef = useRef(null);
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setPos(null);
      return undefined;
    }
    const update = () => {
      if (!anchorEl) return;
      const r = anchorEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const pw = popRef.current?.offsetWidth || 240;
      const left = Math.max(8, Math.min(r.left, vw - pw - 8));
      const bottom = Math.max(8, window.innerHeight - r.top + 8);
      setPos({ left, bottom });
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, anchorEl]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (anchorEl?.contains(e.target) || popRef.current?.contains(e.target)) return;
      onClose?.();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, anchorEl, onClose]);

  if (!open || !anchorEl || typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={popRef}
      role={role}
      aria-label={ariaLabel}
      className={`ac-tl-popover is-portal ${className}`}
      style={pos ? { left: `${pos.left}px`, bottom: `${pos.bottom}px` } : { left: '-9999px', bottom: '8px' }}
    >
      {children}
    </div>,
    document.body
  );
}

function WaveformSvg({ peaks, startFrac = 0, endFrac = 1 }) {
  if (!Array.isArray(peaks) || !peaks.length) return null;
  const i0 = Math.max(0, Math.floor(startFrac * peaks.length));
  const i1 = Math.min(peaks.length, Math.max(i0 + 2, Math.ceil(endFrac * peaks.length)));
  const slice = peaks.slice(i0, i1);
  const count = Math.min(48, Math.max(8, slice.length));
  const step = slice.length / count;
  const bars = [];
  for (let i = 0; i < count; i++) {
    const val = Math.max(0.08, Math.min(1, slice[Math.min(slice.length - 1, Math.floor(i * step))] || 0.1));
    const h = Math.round(val * 100);
    const x = (i / count) * 100;
    const w = (100 / count) * 0.62;
    bars.push(<rect key={i} x={x.toFixed(2)} y={((100 - h) / 2).toFixed(1)} width={w.toFixed(2)} height={h} rx="0.8" fill="var(--wave-bar)" />);
  }
  return (
    <svg className="ac-wave-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {bars}
    </svg>
  );
}

function VolumeEnvelopeSvg({ curve }) {
  const norm = curve?.enabled ? normalizeVolumeCurve(curve) : null;
  if (!norm?.enabled || !norm.points?.length) return null;
  const pts = norm.points;
  const samples = Array.from({ length: 33 }, (_, idx) => {
    const u = idx / 32;
    const v = sampleVolumeCurve(pts, u);
    return `${(u * 100).toFixed(1)},${((1 - Math.min(2, Math.max(0, v)) / 2) * 100).toFixed(1)}`;
  });
  return (
    <svg className="ac-vol-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={samples.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
      {pts.map((pt, i) => (
        <circle
          key={pt.id || i}
          cx={(pt.t * 100).toFixed(1)}
          cy={((1 - Math.min(2, Math.max(0, pt.vol)) / 2) * 100).toFixed(1)}
          r="2.4"
          fill="#fff"
          stroke="var(--accent)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function FadeEnvelopeSvg({ fadeIn = 0, fadeOut = 0, durSec = 1 }) {
  const dur = Math.max(0.15, Number(durSec) || 1);
  const fi = Math.max(0, Math.min(dur * 0.48, Number(fadeIn) || 0));
  const fo = Math.max(0, Math.min(dur * 0.48, Number(fadeOut) || 0));
  if (fi <= 0.01 && fo <= 0.01) return null;
  const xIn = ((fi / dur) * 100).toFixed(1);
  const xOut = ((1 - fo / dur) * 100).toFixed(1);
  return (
    <svg className="ac-fade-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {fi > 0.01 && (
        <>
          <polygon points={`0,0 ${xIn},0 0,100`} fill="rgba(15, 23, 42, 0.24)" />
          <line x1="0" y1="100" x2={xIn} y2="0" stroke="var(--accent)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        </>
      )}
      {fo > 0.01 && (
        <>
          <polygon points={`${xOut},0 100,0 100,100`} fill="rgba(15, 23, 42, 0.24)" />
          <line x1={xOut} y1="0" x2="100" y2="100" stroke="var(--accent)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  );
}

function gainToPct(gainDb = 0, muted = false) {
  if (muted) return 0;
  const db = Number(gainDb) || 0;
  return Math.round(Math.max(0, Math.min(200, Math.pow(10, db / 20) * 100)));
}

function pctToGainPatch(pct) {
  const clamped = Math.max(0, Math.min(200, Math.round(Number(pct) || 0)));
  if (clamped <= 2) return { muted: true, gainDb: -24 };
  const db = Math.max(-24, Math.min(6, Math.round((20 * Math.log10(clamped / 100)) * 4) / 4));
  return { muted: false, gainDb: db };
}

function formatVolLabel(pct) {
  if (pct <= 2) return '靜音';
  const db = 20 * Math.log10(pct / 100);
  return `${pct}% (${db >= 0 ? '+' : ''}${db.toFixed(1)}dB)`;
}

function fmtDropSec(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}:${rem.toFixed(1).padStart(4, '0')}` : `${rem.toFixed(1)}s`;
}

function formatRulerSec(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

export function ProTimeline({
  lang = 0,
  projectId = '',
  t,
  p,
  media,
  audioCatalog = [],
  curIndex,
  selectedLayerId = '',
  selectedCueId = '',
  multiSel: extMultiSel = null,
  onMultiSelChange = null,
  selectedSeam = null,
  onSelectSeam = null,
  onApplySeamTransition = null,
  onKeyframeAction = null,
  onClearSelection = null,
  onSelectLayer,
  currentFrame = 0,
  onSelectClip,
  onSeekFrame,
  onSelectCue,
  onUpdateCue,
  onTrimClip,
  onSplit,
  onSplitSide,
  onRemoveClip,
  onDropLayerAtTime,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateClip,
  onDuplicateLayer,
  onDuplicateCue,
  onDeleteCue,
  onDetachClipMockup,
  onMergeMockupLayerToClip,
  onBatchShiftTimeline,
  onBatchDeleteTimeline,
  onDetectBeats,
  onAutoBeatCut = null,
  onClearBeats = null,
  onAiSoundDesign,
  onToggleTrackState,
  onToggleBookmark,
  onRemoveBookmark,
  onFreezeClip,
  onReverseClip,
  onFlipHorizontal,
  onToggleClipAudio = null,
  onSelectAnnotation,
  patchAt,
  addTrack,
  selectAll,
  snapping,
  setSnapping,
  onShowKeys,
  zoom = 1,
  setZoom,
  aiHighlight = null,
  isMobile = false,
  onCommitProject,
  tlTool: extTool = null,
  onToolChange = null,
  onToggleSafeGuides = null,
  onImportSrtCues = null,
  onNotice = null,
}) {
  const [waveforms, setWaveforms] = useState({});
  const [rhythmDrag, setRhythmDrag] = useState(null);
  const [rhythmShown, setRhythmShown] = useState('');
  useEffect(() => {
    if (!rhythmShown) return undefined;
    const t = setTimeout(() => setRhythmShown(''), 2200);
    return () => clearTimeout(t);
  }, [rhythmShown]);
  const wfTriesRef = useRef({});
  const [vZoom, setVZoom] = useState(() => {
    try { const v = Number(localStorage.getItem('alter.tlVZoom')); return Number.isFinite(v) && v >= 0.75 && v <= 2.2 ? v : 1; } catch { return 1; }
  });
  const [trackHeights, setTrackHeights] = useState(() => {
    try { const r = JSON.parse(localStorage.getItem('alter.tlTrackHeights') || '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; }
  });
  const updateTrackHeight = (key, nextH) => {
    setTrackHeights((prev) => {
      const next = { ...prev };
      if (nextH === null) delete next[key];
      else next[key] = Math.max(28, Math.min(220, Math.round(nextH)));
      try { localStorage.setItem('alter.tlTrackHeights', JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const updateVZoom = (next) => {
    const val = Math.max(0.75, Math.min(2.2, Number(Number(next).toFixed(2))));
    setVZoom(val);
    try { localStorage.setItem('alter.tlVZoom', String(val)); } catch {}
  };
  const startRowResize = (e, trKey, curH) => {
    e.stopPropagation();
    e.preventDefault();
    const y0 = e.clientY;
    const onMv = (mv) => updateTrackHeight(trKey, curH + (mv.clientY - y0));
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };
  const [dropPreview, setDropPreview] = useState(null);
  const [seamHoverIdx, setSeamHoverIdx] = useState(null);
  const [seamDragPreview, setSeamDragPreview] = useState(null);
  const [seamResizeState, setSeamResizeState] = useState(null);
  const [dragKind, setDragKind] = useState(null);
  const [beatEvery, setBeatEvery] = useState(2);
  const [beatCutMode, setBeatCutMode] = useState('cut');
  const beatCount = (p?.beatMarkers || []).length;
  const estBpm = useMemo(() => estimateBpmFromBeats(p?.beatMarkers || []), [p?.beatMarkers]);
  const [ghost, setGhost] = useState(null);
  const [trimTip, setTrimTip] = useState(null);
  const [volPreview, setVolPreview] = useState(null);
  const [localTool, setLocalTool] = useState('select');
  const tlTool = extTool ?? localTool;
  const setTlTool = onToolChange ?? setLocalTool;
  const [bladeX, setBladeX] = useState(null);
  const [ghostX, setGhostX] = useState(null);
  const [openPop, setOpenPop] = useState(null);
  const [localMultiSel, setLocalMultiSel] = useState([]);
  const multiSel = extMultiSel ?? localMultiSel;
  const setMultiSel = onMultiSelChange ?? setLocalMultiSel;
  const [ctxMenu, setCtxMenu] = useState(null);
  const trackWrapRef = useRef(null);
  const bodyRef = useRef(null);
  const popAnchorRefs = useRef({});
  const pendingZoomAnchorRef = useRef(null);

  useEffect(() => {
    const clearDragState = () => {
      setDragKind(null);
      setSeamHoverIdx(null);
      setSeamDragPreview(null);
      setDropPreview(null);
      setGhost(null);
    };
    window.addEventListener('dragend', clearDragState);
    window.addEventListener('drop', clearDragState);
    return () => {
      window.removeEventListener('dragend', clearDragState);
      window.removeEventListener('drop', clearDragState);
    };
  }, []);

  const FPS = p.fps || 30;
  const trackStates = p.trackStates || {};
  const lookLabel = (list, id) => {
    const item = list.find((x) => x.id === id);
    return item?.labels[lang] || item?.labels[0] || id;
  };
  const badges = (c) =>
    [
      c.mockup && (c.mockup.surface || `${T('3D 裝置')}: ${c.mockup.label || c.mockup.device}`),
      c.filter && c.filter !== 'none' && `${T('濾鏡')}: ${lookLabel(igFilters, c.filter)}`,
      (c.look || p.look) && (c.look || p.look) !== 'clean' && `${T('調色')}: ${({ warm: T('暖金'), mono: T('黑白'), noir: T('高對比黑') })[c.look || p.look] || (c.look || p.look)}${c.look ? '' : ` (${T('全片')})`}`,
      c.gradeLabel && c.gradeLabel,
      c.speedCurve?.enabled ? T('曲線變速') : (Number(c.clipSpeed) && Number(c.clipSpeed) !== 1 ? `${Number(c.clipSpeed).toFixed(2).replace(/\.?0+$/, '')}×` : ''),
      c.hidden && T('切換顯示'),
      c.muted && T('靜音'),
    ].filter(Boolean);

  const totalFrames = Math.max(1, p.clips?.length || p.layers?.length || p.captionCues?.length ? Math.max(...placement(p).map((e) => Math.round((e.at + e.duration) * FPS)), ...(p.layers || []).filter((l) => !l.hidden).map((l) => Math.round(((l.start || 0) + (l.duration || 0)) * FPS)), ...(p.captionCues || []).map((c) => Math.ceil(c.end * FPS)), 1) : 1);
  const totalSecs = totalFrames / FPS;
  const pxPerSec = 104 * zoom;
  const timelineWidth = Math.max(640, Math.ceil(totalSecs * pxPerSec) + 120);
  const playheadPx = (currentFrame / FPS) * pxPerSec;

  // Edits.app 風格游標鎖定滾輪縮放（⌘/Ctrl + 滾輪或雙指縮放）＋ Shift 橫向捲動
  useEffect(() => {
    const box = bodyRef.current;
    if (!box) return undefined;
    const onWheel = (e) => {
      if (e.altKey && e.shiftKey && Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        updateVZoom(vZoom * Math.exp(-e.deltaY * 0.003));
        return;
      }
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        const wrapRect = trackWrapRef.current?.getBoundingClientRect();
        const boxRect = box.getBoundingClientRect();
        const pointerOffsetInBox = e.clientX - boxRect.left;
        const cursorTime = wrapRect ? Math.max(0, (e.clientX - wrapRect.left) / pxPerSec) : 0;
        const factor = Math.exp(-e.deltaY * 0.0045);
        const nextZoom = Math.max(0.4, Math.min(2.4, Number((zoom * factor).toFixed(3))));
        if (nextZoom !== zoom) {
          pendingZoomAnchorRef.current = { cursorTime, pointerOffsetInBox };
          setZoom?.(nextZoom);
        }
        return;
      }
      if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        box.scrollLeft += e.deltaY;
      }
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [zoom, vZoom, pxPerSec, setZoom]);

  useEffect(() => {
    const anchor = pendingZoomAnchorRef.current;
    const box = bodyRef.current;
    if (!anchor || !box) return;
    pendingZoomAnchorRef.current = null;
    const headerW = isMobile ? 44 : COLUMN;
    const nextScroll = Math.max(0, anchor.cursorTime * pxPerSec - (anchor.pointerOffsetInBox - headerW));
    box.scrollLeft = nextScroll;
  }, [pxPerSec, isMobile]);

  useEffect(() => {
    const onScroll = (ev) => {
      const sec = Number(ev.detail?.timeSec);
      const box = bodyRef.current;
      if (!box || !Number.isFinite(sec)) return;
      const targetX = Math.max(0, sec * pxPerSec - box.clientWidth * 0.35);
      box.scrollTo({ left: targetX, behavior: 'smooth' });
    };
    window.addEventListener('alter-scroll-timeline', onScroll);
    return () => window.removeEventListener('alter-scroll-timeline', onScroll);
  }, [pxPerSec]);

  useEffect(() => {
    const ids = new Set([
      ...p.clips.map((c) => c.id),
      ...(p.layers || [])
        .filter((l) => l.kind === 'sfx')
        .map((l) => l.sourceMedia || l.presetId || l.filename)
        .filter(Boolean),
    ]);
    for (const id of ids) {
      if (waveforms[id]) continue;
      const tries = wfTriesRef.current[id] || 0;
      if (tries >= 2) continue;
      wfTriesRef.current[id] = tries + 1;
      fetch(`/api/waveform/${encodeURIComponent(id)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.peaks) setWaveforms((prev) => ({ ...prev, [id]: data }));
        })
        .catch(() => {});
    }
  }, [p.clips, p.layers, waveforms]);

  const mediaName = (id) => {
    const found = media.find((m) => m.id === id);
    if (!found) return id;
    return ['talk', 'food'].includes(found.id) ? t(found.id) : found.name;
  };

  const handleRulerPointer = (e) => {
    const el = trackWrapRef.current;
    if (!el) return;
    const seekAtClientX = (clientX) => {
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, clientX - rect.left);
      const sec = x / pxPerSec;
      onSeekFrame(Math.max(0, Math.min(totalFrames - 1, Math.round(sec * FPS))));
    };
    seekAtClientX(e.clientX);
    const onMv = (mv) => seekAtClientX(mv.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const positionedClips = placement(p).map(({ clip, idx, at, duration, track }) => ({ clip, idx, startSec: at, durSec: duration, track }));

  const findNearestSeam = (laneKey, mouseX, maxDistPx = 220) => {
    if (!/^V\d+$/.test(laneKey)) return null;
    const trNum = Number(laneKey.slice(1));
    const laneClips = positionedClips.filter((c) => c.track === trNum).sort((a, b) => a.startSec - b.startSec);
    let best = null;
    let bestDist = Infinity;
    for (let k = 0; k < laneClips.length - 1; k++) {
      const prev = laneClips[k];
      const next = laneClips[k + 1];
      if (Math.abs((prev.startSec + prev.durSec) - next.startSec) >= 0.06) continue;
      const cutX = next.startSec * pxPerSec;
      const dist = Math.abs(mouseX - cutX);
      if (dist <= maxDistPx && dist < bestDist) {
        bestDist = dist;
        best = { prev, next, cutX, dist };
      }
    }
    return best;
  };

  const startSeamResize = (ev, { clipIdx, trId, prevDur, nextDur, origDur, label }, side) => {
    ev.stopPropagation();
    ev.preventDefault();
    const startX = ev.clientX;
    const maxAllowed = Math.max(0.25, Math.min(2.0, Math.min(prevDur || 2, nextDur || 2) * 0.92));
    let curDur = origDur;
    const updateFromClient = (clientX, clientY) => {
      const dx = clientX - startX;
      const delta = ((side === 'right' ? dx : -dx) * 2) / pxPerSec;
      curDur = Math.max(0.15, Math.min(maxAllowed, Math.round((origDur + delta) * 20) / 20));
      setSeamResizeState({ clipIdx, dur: curDur });
      setTrimTip({ x: clientX, y: Math.max(24, clientY - 36), text: `${label} · ${curDur.toFixed(2)}s` });
    };
    setSeamResizeState({ clipIdx, dur: origDur });
    const onMv = (mv) => updateFromClient(mv.clientX, mv.clientY);
    const onUp = (up) => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setSeamResizeState(null);
      setTrimTip(null);
      if (Math.abs(up.clientX - startX) >= 2 && Number.isFinite(curDur)) {
        onApplySeamTransition?.(clipIdx, trId || 'cross-fade', Number(curDur.toFixed(2)));
      }
    };
    const onCancel = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setSeamResizeState(null);
      setTrimTip(null);
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };
  const videoCount = Math.max(1, p.videoTracks || 1, ...positionedClips.map((c) => c.track));
  const audioCount = Math.max(
    videoCount,
    p.audioTracks || 1,
    ...(p.layers || []).filter((l) => l.kind === 'sfx').map((l) => Number(String(l.track || '').replace(/^A/, '')) || 1)
  );

  const parseMultiSel = (keysList) => {
    const clips = [];
    const layers = [];
    const cues = [];
    for (const k of keysList || []) {
      if (k.startsWith('clip:')) {
        const idx = Number(k.slice(5));
        if (Number.isInteger(idx) && p.clips?.[idx]) clips.push(idx);
      } else if (k.startsWith('layer:')) {
        const lid = k.slice(6);
        if ((p.layers || []).some((l) => l.id === lid)) layers.push(lid);
      } else if (k.startsWith('cue:')) {
        const cid = k.slice(4);
        if ((p.captionCues || []).some((c) => c.id === cid)) cues.push(cid);
      }
    }
    return { clips, layers, cues };
  };

  useEffect(() => {
    setMultiSel((prev) => {
      if (!prev.length) return prev;
      const valid = prev.filter((k) => {
        if (k.startsWith('clip:')) return Boolean(p.clips?.[Number(k.slice(5))]);
        if (k.startsWith('layer:')) return (p.layers || []).some((l) => l.id === k.slice(6));
        if (k.startsWith('cue:')) return (p.captionCues || []).some((c) => c.id === k.slice(4));
        return false;
      });
      return valid.length === prev.length ? prev : valid;
    });
  }, [p.clips?.length, p.layers?.length, p.captionCues?.length]);

  useEffect(() => {
    if (!selectedSeam && multiSel.length <= 1) return undefined;
    const onKey = (ev) => {
      if (ev.target.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      if (ev.key === 'Escape') {
        setMultiSel([]);
        onSelectSeam?.(null);
        return;
      }
      if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (selectedSeam && multiSel.length <= 1) {
          ev.preventDefault();
          ev.stopPropagation();
          onApplySeamTransition?.(selectedSeam.clipIdx, 'cut');
          onSelectSeam?.(null);
          return;
        }
        ev.preventDefault();
        ev.stopPropagation();
        onBatchDeleteTimeline?.(parseMultiSel(multiSel));
        setMultiSel([]);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [multiSel, selectedSeam, p.clips, p.layers, p.captionCues, onBatchDeleteTimeline, onApplySeamTransition, onSelectSeam]);

  const primaryKey = selectedLayerId
    ? `layer:${selectedLayerId}`
    : selectedCueId
      ? `cue:${selectedCueId}`
      : Number.isInteger(curIndex) && curIndex >= 0 && p.clips?.[curIndex]
        ? `clip:${curIndex}`
        : '';

  const updateMultiForPointer = (itemKey, e) => {
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      const seed = multiSel.length ? multiSel : (primaryKey ? [primaryKey] : []);
      if (!seed.length) return [];
      let next;
      if (e.metaKey || e.ctrlKey) {
        next = seed.includes(itemKey) ? seed.filter((x) => x !== itemKey) : [...seed, itemKey];
      } else {
        next = seed.includes(itemKey) ? (seed.length > 1 ? seed : [itemKey]) : [...seed, itemKey];
      }
      setMultiSel(next);
      return next;
    }
    if (multiSel.length > 1 && multiSel.includes(itemKey)) {
      return multiSel;
    }
    if (multiSel.length) setMultiSel([]);
    return [];
  };

  const applyGroupPreview = (keysList, deltaPx) => {
    const root = trackWrapRef.current;
    if (!root) return;
    for (const k of keysList) {
      root.querySelectorAll(`[data-tl-key="${CSS.escape(k)}"]`).forEach((el) => {
        el.style.transform = `translateX(${deltaPx}px)`;
      });
    }
  };

  const clearGroupPreview = (keysList) => {
    const root = trackWrapRef.current;
    if (!root) return;
    for (const k of keysList) {
      root.querySelectorAll(`[data-tl-key="${CSS.escape(k)}"]`).forEach((el) => {
        el.style.transform = '';
      });
    }
  };

  const minGroupDelta = (keysList, rawDelta) => {
    const parsed = parseMultiSel(keysList);
    let floor = -Infinity;
    for (const idx of parsed.clips) {
      const pc = positionedClips.find((x) => x.idx === idx);
      if (pc) floor = Math.max(floor, -pc.startSec);
    }
    for (const lid of parsed.layers) {
      const l = (p.layers || []).find((x) => x.id === lid);
      if (l) floor = Math.max(floor, -(Number(l.start) || 0));
    }
    for (const cid of parsed.cues) {
      const c = (p.captionCues || []).find((x) => x.id === cid);
      if (c) floor = Math.max(floor, -(Number(c.start) || 0));
    }
    return floor === -Infinity ? rawDelta : Math.max(floor, rawDelta);
  };

  const snap = (time, skip, off) =>
    frameTime(
      !snapping || off
        ? time
        : snapToNearestPoint({
            targetTime: time,
            pixelsPerSecond: pxPerSec,
            snapPoints: [
              { time: currentFrame / FPS },
              ...(p.beatMarkers || []).map((bt) => ({ time: bt })),
              ...positionedClips.filter((c) => c.idx !== skip).flatMap((c) => [{ time: c.startSec }, { time: c.startSec + c.durSec }]),
            ],
          }).snappedTime,
      FPS
    );

  const startVolumeAdjust = (e, { itemKey, startPct, onCommit }) => {
    const y0 = e.clientY;
    let curPct = startPct;
    const onMv = (mv) => {
      const rawPct = Math.round(startPct + (y0 - mv.clientY) * 1.8);
      const clamped = Math.max(0, Math.min(200, rawPct));
      curPct = !mv.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
      setVolPreview({ key: itemKey, pct: curPct });
      setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
    };
    const cleanup = (commit) => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setVolPreview(null);
      setTrimTip(null);
      if (commit) onCommit(pctToGainPatch(curPct));
    };
    const onUp = () => cleanup(true);
    const onCancel = () => cleanup(false);
    setVolPreview({ key: itemKey, pct: curPct });
    setTrimTip({ x: e.clientX, y: Math.max(24, e.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const startLayerDrag = (e, layer) => {
    if (e.button !== 0 || tlTool === 'hand') return;
    if (e.target.closest('[data-trim], [data-vol-line], .ac-kf-diamond, .ac-tl-seam-block, button') || layer.locked || trackStates[layer.track || 'FX']?.locked) return;
    if(picking && isEffect(layer)){e.stopPropagation();togglePick(layer);return;}
    if (tlTool === 'blade') {
      e.stopPropagation();
      const rect = trackWrapRef.current?.getBoundingClientRect();
      if (rect) onSplit?.(snap(Math.max(0, (e.clientX - rect.left) / pxPerSec), -1, e.altKey));
      return;
    }
    const isTouch = isMobile || e.pointerType === 'touch';
    const isAudioLayer = layer.kind === 'sfx' || /^A\d+$/.test(layer.track || '');
    const itemKey = `layer:${layer.id}`;
    const activeGroup = updateMultiForPointer(itemKey, e);
    const wasSelected = selectedLayerId === layer.id;
    e.stopPropagation();
    if (!(e.shiftKey || e.metaKey || e.ctrlKey) && activeGroup.length <= 1) {
      onSelectCue?.('');
      onSelectLayer(layer.id);
    } else if (!primaryKey && !activeGroup.length) {
      onSelectCue?.('');
      onSelectLayer(layer.id);
    }
    if (isTouch) {
      if (!wasSelected) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origStart = Number(layer.start) || 0;
      const startPct = gainToPct(layer.gainDb, layer.muted);
      const node = e.currentTarget;
      let dragging = false;
      let volMode = false;
      let curPct = startPct;
      const timer = setTimeout(() => {
        dragging = true;
        node.classList.add('is-touch-dragging');
      }, 180);
      const onMv = (mv) => {
        const dx = mv.clientX - startX;
        const dy = mv.clientY - startY;
        if (!dragging && !volMode) {
          if (isAudioLayer && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.4) {
            clearTimeout(timer);
            volMode = true;
          } else if (Math.hypot(dx, dy) > 10) {
            cleanup(mv, false);
          }
          return;
        }
        if (volMode) {
          const raw = Math.round(startPct + (startY - mv.clientY) * 1.8);
          const clamped = Math.max(0, Math.min(200, raw));
          curPct = !mv.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
          setVolPreview({ key: itemKey, pct: curPct });
          setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
          return;
        }
        const next = Math.max(0, snap(origStart + dx / pxPerSec, -1, mv.altKey));
        node.style.left = next * pxPerSec + 'px';
      };
      const cleanup = (up, commit) => {
        clearTimeout(timer);
        node.classList.remove('is-touch-dragging');
        setVolPreview(null);
        setTrimTip(null);
        window.removeEventListener('pointermove', onMv);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        if (commit && volMode) {
          onUpdateLayer(layer.id, pctToGainPatch(curPct));
          return;
        }
        if (commit && dragging && up) {
          const lane = document.elementFromPoint(up.clientX, up.clientY)?.closest('[data-lane]')?.dataset.lane;
          const nextStart = Math.max(0, snap(origStart + (up.clientX - startX) / pxPerSec, -1, up.altKey));
          // 拖去另一條同類效果行：嗰行冇撞時間先換行，並標記為手動（一鍵整理唔會再郁佢）。
          const fxLane = isEffect(layer) && !layer.componentId && /^F[XL]\d+$/.test(lane || '') && lane !== layer.track && lane.startsWith(family(layer)) ? lane : '';
          const laneFree = fxLane && !layers.some((o) => o.id !== layer.id && o.track === fxLane && nextStart < o.start + o.duration && nextStart + layer.duration > o.start);
          onUpdateLayer(layer.id, { start: nextStart, ...(layer.kind === 'sfx' && /^A\d+$/.test(lane) ? { track: lane } : {}), ...(laneFree ? { track: fxLane, trackManual: true } : {}) });
        }
      };
      const onUp = (up) => cleanup(up, true);
      const onCancel = (up) => cleanup(up, false);
      window.addEventListener('pointermove', onMv);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      return;
    }
    if (e.shiftKey || e.metaKey || e.ctrlKey) return;
    const isGroup = activeGroup.length > 1 && activeGroup.includes(itemKey);
    if (tlTool === 'trim' && layer.kind === 'sfx' && !isGroup) {
      const startX = e.clientX;
      const rate = Math.max(0.1, Math.min(8, Number(layer.sourceRate) || 1));
      const catMatch = (audioCatalog || []).find((a) => a.id === layer.presetId);
      const rawMaxDur = Math.max(0.15, Number(layer.baseDuration) || Number(catMatch?.duration) || (Number(layer.duration) || 3) * rate + Math.max(0, Number(layer.sourceIn) || 0));
      const origIn = Math.max(0, Number(layer.sourceIn) || 0);
      const maxIn = Math.max(0, rawMaxDur - (Number(layer.duration) || 1) * rate);
      let curIn = origIn;
      const onMv = (mv) => {
        const dt = -((mv.clientX - startX) / pxPerSec) * rate;
        curIn = Math.max(0, Math.min(maxIn, Math.round((origIn + dt) * 100) / 100));
        setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('滑移音訊起點')} ${curIn.toFixed(2)}s` });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMv);
        window.removeEventListener('pointerup', onUp);
        setTrimTip(null);
        if (Math.abs(curIn - origIn) > 0.005) onUpdateLayer(layer.id, { sourceIn: curIn, baseDuration: Math.round(rawMaxDur * 100) / 100 });
      };
      window.addEventListener('pointermove', onMv);
      window.addEventListener('pointerup', onUp);
      return;
    }
    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = Number(layer.start) || 0;
    const startPct = gainToPct(layer.gainDb, layer.muted);
    const node = e.currentTarget;
    let movedHoriz = false;
    let volMode = false;
    let curPct = startPct;
    const volTimer = isAudioLayer && !isGroup ? setTimeout(() => {
      if (movedHoriz) return;
      volMode = true;
      node.style.left = origStart * pxPerSec + 'px';
      setVolPreview({ key: itemKey, pct: curPct });
      setTrimTip({ x: startX, y: Math.max(24, startY - 34), text: `${T('長按上下拖曳調整音量')} · ${formatVolLabel(curPct)}` });
    }, 200) : null;
    const onMv = (mv) => {
      const dx = mv.clientX - startX;
      const dy = mv.clientY - startY;
      if (volMode) {
        const raw = Math.round(startPct + (startY - mv.clientY) * 1.8);
        const clamped = Math.max(0, Math.min(200, raw));
        curPct = !mv.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
        setVolPreview({ key: itemKey, pct: curPct });
        setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
        return;
      }
      if (!movedHoriz && Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) {
        movedHoriz = true;
        clearTimeout(volTimer);
      } else if (isAudioLayer && !isGroup && !movedHoriz && Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        clearTimeout(volTimer);
        volMode = true;
        node.style.left = origStart * pxPerSec + 'px';
        const raw = Math.round(startPct + (startY - mv.clientY) * 1.8);
        const clamped = Math.max(0, Math.min(200, raw));
        curPct = !mv.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
        setVolPreview({ key: itemKey, pct: curPct });
        setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
        return;
      }
      if (isGroup) {
        const dSec = minGroupDelta(activeGroup, snap(origStart + dx / pxPerSec, -1, mv.altKey) - origStart);
        applyGroupPreview(activeGroup, dSec * pxPerSec);
      } else {
        const next = Math.max(0, snap(origStart + dx / pxPerSec, -1, mv.altKey));
        node.style.left = next * pxPerSec + 'px';
      }
    };
    const onUp = (up) => {
      clearTimeout(volTimer);
      setVolPreview(null);
      setTrimTip(null);
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      if (volMode) {
        node.style.left = origStart * pxPerSec + 'px';
        onUpdateLayer(layer.id, pctToGainPatch(curPct));
        return;
      }
      if (isGroup) {
        clearGroupPreview(activeGroup);
        if (Math.abs(up.clientX - startX) > 3) {
          const dSec = minGroupDelta(activeGroup, snap(origStart + (up.clientX - startX) / pxPerSec, -1, up.altKey) - origStart);
          onBatchShiftTimeline?.(parseMultiSel(activeGroup), dSec);
        }
        return;
      }
      if (Math.abs(up.clientX - startX) > 2 || Math.abs(up.clientY - startY) > 4) {
        const lane = document.elementFromPoint(up.clientX, up.clientY)?.closest('[data-lane]')?.dataset.lane;
        const nextStart = Math.max(0, snap(origStart + (up.clientX - startX) / pxPerSec, -1, up.altKey));
        // 拖去另一條同類效果行：嗰行冇撞時間先換行，並標記為手動（一鍵整理唔會再郁佢）。
          const fxLane = isEffect(layer) && !layer.componentId && /^F[XL]\d+$/.test(lane || '') && lane !== layer.track && lane.startsWith(family(layer)) ? lane : '';
          const laneFree = fxLane && !layers.some((o) => o.id !== layer.id && o.track === fxLane && nextStart < o.start + o.duration && nextStart + layer.duration > o.start);
          onUpdateLayer(layer.id, { start: nextStart, ...(layer.kind === 'sfx' && /^A\d+$/.test(lane) ? { track: lane } : {}), ...(laneFree ? { track: fxLane, trackManual: true } : {}) });
      }
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const startLayerTrim = (e, layer, side) => {
    e.stopPropagation();
    e.preventDefault();
    if (layer.locked || trackStates[layer.track || 'FX']?.locked) return;
    onSelectLayer(layer.id);
    const x0 = e.clientX;
    const origStart = Number(layer.start) || 0;
    const origDur = Number(layer.duration) || 3;
    const origEnd = origStart + origDur;
    const isSfx = layer.kind === 'sfx';
    const rate = isSfx ? Math.max(0.1, Math.min(8, Number(layer.sourceRate) || 1)) : 1;
    const catMatch = isSfx ? (audioCatalog || []).find((a) => a.id === layer.presetId) : null;
    const rawMaxDur = isSfx
      ? Math.max(0.15, Number(layer.baseDuration) || Number(catMatch?.duration) || (origDur * rate + Math.max(0, Number(layer.sourceIn) || 0)))
      : 180;
    const origSrcIn = isSfx ? Math.max(0, Number(layer.sourceIn) || 0) : 0;
    let curStart = origStart;
    let curDur = origDur;
    let curSrcIn = origSrcIn;
    const itemNode = e.currentTarget.closest('.ac-tl-item');

    const onMv = (mv) => {
      const dt = (mv.clientX - x0) / pxPerSec;
      let hitCap = false;
      if (isSfx) {
        if (side === 'left') {
          const minDelta = -(origSrcIn / rate);
          const maxDelta = origDur - 0.15;
          const clampedDt = Math.max(minDelta, Math.min(maxDelta, dt));
          const snappedStart = Math.max(0, origStart + clampedDt);
          const actualDt = snappedStart - origStart;
          curStart = Math.round(snappedStart * 100) / 100;
          curSrcIn = Math.max(0, Math.round((origSrcIn + actualDt * rate) * 100) / 100);
          curDur = Math.max(0.15, Math.round((origEnd - curStart) * 100) / 100);
        } else {
          const maxOutDur = Math.max(0.15, (rawMaxDur - origSrcIn) / rate);
          const rawNextDur = snap(origEnd + dt, -1, mv.altKey) - origStart;
          if (rawNextDur > maxOutDur + 0.01) hitCap = true;
          curDur = Math.max(0.15, Math.min(maxOutDur, Math.round(rawNextDur * 100) / 100));
        }
      } else {
        if (side === 'left') {
          const nextSt = Math.max(0, Math.min(origEnd - 0.2, snap(origStart + dt, -1, mv.altKey)));
          curStart = nextSt;
          curDur = Math.max(0.2, frameTime(origEnd - nextSt, FPS));
        } else {
          const nextEnd = Math.max(origStart + 0.2, snap(origEnd + dt, -1, mv.altKey));
          curDur = Math.max(0.2, frameTime(nextEnd - origStart, FPS));
        }
      }
      if (itemNode) {
        itemNode.style.left = curStart * pxPerSec + 'px';
        itemNode.style.width = Math.max(24, curDur * pxPerSec) + 'px';
      }
      setTrimTip({
        x: mv.clientX,
        y: mv.clientY - 28,
        text: `${curStart.toFixed(2)}s · ${curDur.toFixed(2)}s${hitCap ? ` (${T('已達音訊原長')})` : ''}`,
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      setTrimTip(null);
      if (curStart !== origStart || curDur !== origDur || curSrcIn !== origSrcIn) {
        onUpdateLayer(layer.id, {
          start: curStart,
          duration: curDur,
          ...(isSfx ? { sourceIn: curSrcIn, baseDuration: Math.round(rawMaxDur * 100) / 100 } : {}),
        });
      }
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const startClipTrim = (e, c, side) => {
    e.stopPropagation();
    e.preventDefault();
    if (trackStates['V' + c.track]?.locked) return;
    onSelectLayer('');
    onSelectClip(c.idx);
    const asset = media.find((m) => m.id === c.clip.id);
    const maxMediaEnd = asset?.duration || 60;
    const rate = c.clip.clipSpeed || p.speed || 1;
    const x0 = e.clientX;
    const origStart = c.clip.start;
    const origEnd = c.clip.end;
    const origAt = c.startSec;
    let nextClip = { ...c.clip, at: origAt, track: c.track };
    let nextLeftPx = origAt * pxPerSec;
    let nextWidthPx = c.durSec * pxPerSec;
    const itemNode = e.currentTarget.closest('.ac-tl-item');

    const onMv = (mv) => {
      const dtTimeline = (mv.clientX - x0) / pxPerSec;
      const dtMedia = dtTimeline * rate;
      if (side === 'left') {
        const clampedStart = Math.max(0, Math.min(origEnd - 1 / FPS, frameTime(origStart + dtMedia, FPS)));
        const deltaAppliedTimeline = (clampedStart - origStart) / rate;
        nextClip = { ...nextClip, start: clampedStart, at: Math.max(0, frameTime(origAt + deltaAppliedTimeline, FPS)) };
        nextLeftPx = nextClip.at * pxPerSec;
        nextWidthPx = ((origEnd - clampedStart) / rate) * pxPerSec;
      } else {
        const clampedEnd = Math.max(origStart + 1 / FPS, Math.min(maxMediaEnd, frameTime(origEnd + dtMedia, FPS)));
        nextClip = { ...nextClip, end: clampedEnd };
        nextWidthPx = ((clampedEnd - origStart) / rate) * pxPerSec;
      }
      if (itemNode) {
        itemNode.style.left = nextLeftPx + 'px';
        itemNode.style.width = Math.max(24, nextWidthPx) + 'px';
      }
      const d = (nextClip.end - nextClip.start) / rate;
      setTrimTip({ x: mv.clientX, y: mv.clientY - 28, text: `片段 ${d.toFixed(2)}s (${nextClip.start.toFixed(2)}–${nextClip.end.toFixed(2)}s)` });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      setTrimTip(null);
      if (nextClip.start !== origStart || nextClip.end !== origEnd) {
        onTrimClip?.(c.idx, nextClip);
      }
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const startCueTrim = (e, cue, side) => {
    e.stopPropagation();
    e.preventDefault();
    if (trackStates.T?.locked) return;
    onSelectLayer('');
    onSelectCue?.(cue.id);
    const x0 = e.clientX;
    const origSt = Number(cue.start) || 0;
    const origEnd = Number(cue.end) || 2;
    let curSt = origSt;
    let curEnd = origEnd;
    const itemNode = e.currentTarget.closest('.ac-tl-item');

    const onMv = (mv) => {
      const dt = (mv.clientX - x0) / pxPerSec;
      if (side === 'left') curSt = Math.max(0, Math.min(origEnd - 0.2, frameTime(origSt + dt, FPS)));
      else curEnd = Math.max(origSt + 0.2, frameTime(origEnd + dt, FPS));
      if (itemNode) {
        itemNode.style.left = curSt * pxPerSec + 'px';
        itemNode.style.width = Math.max(24, (curEnd - curSt) * pxPerSec) + 'px';
      }
      setTrimTip({ x: mv.clientX, y: mv.clientY - 28, text: `字幕 ${curSt.toFixed(2)}s – ${curEnd.toFixed(2)}s` });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      setTrimTip(null);
      if (curSt !== origSt || curEnd !== origEnd) {
        onUpdateCue?.(cue.id, { start: curSt, end: curEnd });
      }
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const startCueDrag = (e, cue) => {
    if (e.button !== 0 || e.target.closest('[data-trim]') || e.target.closest('button') || trackStates.T?.locked) return;
    const itemKey = `cue:${cue.id}`;
    const activeGroup = updateMultiForPointer(itemKey, e);
    e.stopPropagation();
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      if (!primaryKey && !activeGroup.length) onSelectCue?.(cue.id);
      return;
    }
    if (activeGroup.length <= 1) {
      onSelectLayer('');
      onSelectCue?.(cue.id);
    }
    if (isMobile || e.pointerType === 'touch') return;
    const isGroup = activeGroup.length > 1 && activeGroup.includes(itemKey);
    const startX = e.clientX;
    const origStart = Number(cue.start) || 0;
    const origEnd = Number(cue.end) || (origStart + 1.5);
    const dur = Math.max(0.2, origEnd - origStart);
    const node = e.currentTarget;
    const onMv = (mv) => {
      if (isGroup) {
        const dSec = minGroupDelta(activeGroup, snap(origStart + (mv.clientX - startX) / pxPerSec, -1, mv.altKey) - origStart);
        applyGroupPreview(activeGroup, dSec * pxPerSec);
      } else {
        const next = Math.max(0, snap(origStart + (mv.clientX - startX) / pxPerSec, -1, mv.altKey));
        node.style.left = next * pxPerSec + 'px';
      }
    };
    const onUp = (up) => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      if (isGroup) {
        clearGroupPreview(activeGroup);
        if (Math.abs(up.clientX - startX) > 3) {
          const dSec = minGroupDelta(activeGroup, snap(origStart + (up.clientX - startX) / pxPerSec, -1, up.altKey) - origStart);
          onBatchShiftTimeline?.(parseMultiSel(activeGroup), dSec);
        }
        return;
      }
      if (Math.abs(up.clientX - startX) > 3) {
        const nextStart = Math.max(0, snap(origStart + (up.clientX - startX) / pxPerSec, -1, up.altKey));
        onUpdateCue?.(cue.id, { start: nextStart, end: Number((nextStart + dur).toFixed(2)) });
      }
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const dragClip = (e, c) => {
    if (e.target.closest('button, [data-trim], [data-vol-line], .ac-kf-diamond, .ac-tl-seam-block') || e.button !== 0 || tlTool === 'hand') return;
    if (trackStates['V' + c.track]?.locked) return;
    if (tlTool === 'blade') {
      e.stopPropagation();
      const rect = trackWrapRef.current?.getBoundingClientRect();
      if (rect) onSplit?.(snap(Math.max(0, (e.clientX - rect.left) / pxPerSec), -1, e.altKey));
      return;
    }
    const isTouch = isMobile || e.pointerType === 'touch';
    const isAudioItem = e.currentTarget.classList.contains('audio');
    const itemKey = `clip:${c.idx}`;
    const audioVolKey = `clip-vol:${c.idx}`;
    const activeGroup = updateMultiForPointer(itemKey, e);
    const wasSelected = curIndex === c.idx && !selectedLayerId && !selectedCueId;
    if (!(e.shiftKey || e.metaKey || e.ctrlKey) && activeGroup.length <= 1) {
      onSelectCue?.('');
      onSelectLayer('');
      onSelectClip(c.idx);
    } else if (!primaryKey && !activeGroup.length) {
      onSelectClip(c.idx);
    }
    if (isTouch) {
      if (!wasSelected) return;
      const el = e.currentTarget;
      const x = e.clientX;
      const y = e.clientY;
      const startPct = gainToPct(c.clip.gainDb, c.clip.muted);
      let dragging = false;
      let volMode = false;
      let curPct = startPct;
      const timer = setTimeout(() => { dragging = true; el.classList.add('is-touch-dragging'); }, 180);
      function cleanup(ev, commit) {
        clearTimeout(timer);
        el.classList.remove('is-touch-dragging');
        setVolPreview(null);
        setTrimTip(null);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', cancel);
        setGhost(null);
        if (commit && volMode) {
          patchAt?.(c.idx, pctToGainPatch(curPct));
          return;
        }
        if (commit && dragging && ev) {
          const lane = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-lane]')?.dataset.lane;
          if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) > 3) {
            patchAt(c.idx, { at: snap(c.startSec + (ev.clientX - x) / pxPerSec, c.idx, ev.altKey), track: /^V\d+$/.test(lane) ? Number(lane.slice(1)) : c.track });
          } else el.style.left = c.startSec * pxPerSec + 'px';
        } else {
          el.style.left = c.startSec * pxPerSec + 'px';
        }
      }
      function move(ev) {
        if (volMode) {
          const raw = Math.round(startPct + (y - ev.clientY) * 1.8);
          const clamped = Math.max(0, Math.min(200, raw));
          curPct = !ev.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
          setVolPreview({ key: audioVolKey, pct: curPct });
          setTrimTip({ x: ev.clientX, y: Math.max(24, ev.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
          return;
        }
        if (!dragging) {
          if (isAudioItem && Math.abs(ev.clientY - y) > 10 && Math.abs(ev.clientY - y) > Math.abs(ev.clientX - x) * 1.4) {
            clearTimeout(timer);
            volMode = true;
            return;
          }
          if (Math.hypot(ev.clientX - x, ev.clientY - y) > 10) cleanup(ev, false);
          return;
        }
        const at = snap(c.startSec + (ev.clientX - x) / pxPerSec, c.idx, ev.altKey);
        el.style.left = at * pxPerSec + 'px';
        const lane = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-lane]')?.dataset.lane;
        if (/^V\d+$/.test(lane)) setGhost({ ...dropPlan(p, Number(lane.slice(1)), at, c.durSec, c.idx), lane, dur: c.durSec });
      }
      function up(ev) { cleanup(ev, true); }
      function cancel(ev) { cleanup(ev, false); }
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
      return;
    }
    if (e.shiftKey || e.metaKey || e.ctrlKey) return;
    const isGroup = activeGroup.length > 1 && activeGroup.includes(itemKey);
    if (tlTool === 'trim' && !isAudioItem && !isGroup) {
      const asset = media.find((m) => m.id === c.clip.id);
      const maxMediaEnd = asset?.duration || Math.max(60, c.clip.end || 10);
      const rate = c.clip.clipSpeed || p.speed || 1;
      const span = Math.max(1 / FPS, c.clip.end - c.clip.start);
      const origStart = c.clip.start;
      const x0 = e.clientX;
      let curStart = origStart;
      let curEnd = c.clip.end;
      const onMv = (mv) => {
        const dtMedia = -((mv.clientX - x0) / pxPerSec) * rate;
        curStart = Math.max(0, Math.min(Math.max(0, maxMediaEnd - span), frameTime(origStart + dtMedia, FPS)));
        curEnd = frameTime(curStart + span, FPS);
        setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${T('滑移原片')} ${curStart.toFixed(2)}s – ${curEnd.toFixed(2)}s` });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMv);
        window.removeEventListener('pointerup', onUp);
        setTrimTip(null);
        if (Math.abs(curStart - origStart) > 1e-4) {
          onTrimClip?.(c.idx, { ...c.clip, start: curStart, end: curEnd });
        }
      };
      window.addEventListener('pointermove', onMv);
      window.addEventListener('pointerup', onUp);
      return;
    }
    const el = e.currentTarget;
    const x = e.clientX;
    const y = e.clientY;
    const startPct = gainToPct(c.clip.gainDb, c.clip.muted);
    let movedHoriz = false;
    let volMode = false;
    let curPct = startPct;
    const volTimer = isAudioItem && !isGroup ? setTimeout(() => {
      if (movedHoriz) return;
      volMode = true;
      el.style.left = c.startSec * pxPerSec + 'px';
      setVolPreview({ key: audioVolKey, pct: curPct });
      setTrimTip({ x, y: Math.max(24, y - 34), text: `${T('長按上下拖曳調整音量')} · ${formatVolLabel(curPct)}` });
    }, 200) : null;
    function move(ev) {
      const dx = ev.clientX - x;
      const dy = ev.clientY - y;
      if (volMode) {
        const raw = Math.round(startPct + (y - ev.clientY) * 1.8);
        const clamped = Math.max(0, Math.min(200, raw));
        curPct = !ev.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
        setVolPreview({ key: audioVolKey, pct: curPct });
        setTrimTip({ x: ev.clientX, y: Math.max(24, ev.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
        return;
      }
      if (!movedHoriz && Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) {
        movedHoriz = true;
        clearTimeout(volTimer);
      } else if (isAudioItem && !isGroup && !movedHoriz && Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        clearTimeout(volTimer);
        volMode = true;
        el.style.left = c.startSec * pxPerSec + 'px';
        const raw = Math.round(startPct + (y - ev.clientY) * 1.8);
        const clamped = Math.max(0, Math.min(200, raw));
        curPct = !ev.altKey && Math.abs(clamped - 100) <= 3 ? 100 : clamped;
        setVolPreview({ key: audioVolKey, pct: curPct });
        setTrimTip({ x: ev.clientX, y: Math.max(24, ev.clientY - 34), text: `${T('音量')} ${formatVolLabel(curPct)}` });
        return;
      }
      if (isGroup) {
        const dSec = minGroupDelta(activeGroup, snap(c.startSec + dx / pxPerSec, c.idx, ev.altKey) - c.startSec);
        applyGroupPreview(activeGroup, dSec * pxPerSec);
        return;
      }
      const at = snap(c.startSec + dx / pxPerSec, c.idx, ev.altKey);
      el.style.left = at * pxPerSec + 'px';
      const lane = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-lane]')?.dataset.lane;
      if (/^V\d+$/.test(lane)) setGhost({ ...dropPlan(p, Number(lane.slice(1)), at, c.durSec, c.idx), lane, dur: c.durSec });
    }
    function up(ev) {
      clearTimeout(volTimer);
      setVolPreview(null);
      setTrimTip(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setGhost(null);
      if (volMode) {
        el.style.left = c.startSec * pxPerSec + 'px';
        patchAt?.(c.idx, pctToGainPatch(curPct));
        return;
      }
      if (isGroup) {
        clearGroupPreview(activeGroup);
        if (Math.abs(ev.clientX - x) > 3) {
          const dSec = minGroupDelta(activeGroup, snap(c.startSec + (ev.clientX - x) / pxPerSec, c.idx, ev.altKey) - c.startSec);
          onBatchShiftTimeline?.(parseMultiSel(activeGroup), dSec);
        }
        return;
      }
      const lane = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-lane]')?.dataset.lane;
      if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) > 3) {
        patchAt(c.idx, { at: snap(c.startSec + (ev.clientX - x) / pxPerSec, c.idx, ev.altKey), track: /^V\d+$/.test(lane) ? Number(lane.slice(1)) : c.track });
      } else el.style.left = c.startSec * pxPerSec + 'px';
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const openClipMenu = (e, c) => {
    e.preventDefault();
    e.stopPropagation();
    const { clip, idx } = c;
    const itemKey = `clip:${idx}`;
    const inMulti = multiSel.length > 1 && multiSel.includes(itemKey);
    if (!inMulti) {
      onSelectCue?.('');
      onSelectLayer('');
      onSelectClip(idx);
    }
    const playSec = currentFrame / FPS;
    const canSplit = playSec > c.startSec + 0.05 && playSec < c.startSec + c.durSec - 0.05;
    const hasTransition = Boolean((clip.transition && clip.transition !== 'cut') || clip.packSeam);
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        ...(canSplit ? [{ label: T('在播放頭分割'), shortcut: 'S', onClick: () => onSplit(playSec) }] : []),
        { label: T('複製片段'), onClick: () => onDuplicateClip?.(idx) },
        { label: T('定格幀 2s'), shortcut: 'F', onClick: () => onFreezeClip?.(idx) },
        { label: T('倒放片段'), onClick: () => onReverseClip?.(idx) },
        { label: T('水平鏡像翻轉'), shortcut: 'H', onClick: () => onFlipHorizontal?.(idx) },
        ...(media.find((m) => m.id === clip.id)?.audio
          ? [{ label: clip.detached ? T('重新連結原聲') : T('解除聲畫連結'), onClick: () => onToggleClipAudio?.(idx) }]
          : []),
        { label: clip.muted ? T('取消靜音') : T('靜音'), onClick: () => patchAt(idx, { muted: !clip.muted }) },
        { label: clip.hidden ? T('顯示片段') : T('隱藏片段'), onClick: () => patchAt(idx, { hidden: !clip.hidden }) },
        ...(hasTransition ? [
          { type: 'sep' },
          { label: T('移除轉場 (硬切)'), onClick: () => onApplySeamTransition?.(idx, 'cut') },
        ] : []),
        ...(clip.mockup
          ? [
              { type: 'sep' },
              { label: T('分離 3D 裝置至 FX 軌'), onClick: () => onDetachClipMockup?.(idx) },
              { label: T('移除 3D 裝置外框'), onClick: () => patchAt(idx, { mockup: undefined }) },
            ]
          : []),
        { type: 'sep' },
        ...(inMulti ? [{
          label: uiLang() ? `Delete ${multiSel.length} selected` : `刪除已選 ${multiSel.length} 項`,
          danger: true,
          onClick: () => { onBatchDeleteTimeline?.(parseMultiSel(multiSel)); setMultiSel([]); },
        }] : []),
        { label: T('刪除片段'), danger: true, onClick: () => onRemoveClip(idx) },
      ],
    });
  };

  const openLayerMenu = (e, l) => {
    e.preventDefault();
    e.stopPropagation();
    const itemKey = `layer:${l.id}`;
    const inMulti = multiSel.length > 1 && multiSel.includes(itemKey);
    if (!inMulti) {
      onSelectCue?.('');
      onSelectLayer(l.id);
    }
    const isAudioLayer = l.kind === 'sfx' || /^A\d+$/.test(l.track || '');
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        ...(canPack ? [{label:packLabel,onClick:pack}] : []),
        ...(l.componentId ? [{label:unpackLabel,onClick:()=>unpack(l.componentId)}] : []),
        { label: T('複製圖層'), onClick: () => onDuplicateLayer?.(l.id) },
        { label: l.locked ? T('解鎖圖層') : T('鎖定圖層'), onClick: () => onUpdateLayer(l.id, { locked: !l.locked }) },
        isAudioLayer
          ? { label: l.muted ? T('取消靜音') : T('靜音'), onClick: () => onUpdateLayer(l.id, { muted: !l.muted }) }
          : { label: l.hidden ? T('顯示圖層') : T('隱藏圖層'), onClick: () => onUpdateLayer(l.id, { hidden: !l.hidden }) },
        ...(l.props?.mockup ? [{ type: 'sep' }, { label: T('合併 3D 裝置至下方片段'), onClick: () => onMergeMockupLayerToClip?.(l.id) }] : []),
        { type: 'sep' },
        ...(inMulti ? [{
          label: uiLang() ? `Delete ${multiSel.length} selected` : `刪除已選 ${multiSel.length} 項`,
          danger: true,
          onClick: () => { onBatchDeleteTimeline?.(parseMultiSel(multiSel)); setMultiSel([]); },
        }] : []),
        { label: T('刪除圖層'), danger: true, onClick: () => onDeleteLayer(l.id) },
      ],
    });
  };

  const openCueMenu = (e, cue) => {
    e.preventDefault();
    e.stopPropagation();
    const itemKey = `cue:${cue.id}`;
    const inMulti = multiSel.length > 1 && multiSel.includes(itemKey);
    if (!inMulti) {
      onSelectLayer('');
      onSelectCue?.(cue.id);
    }
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: T('複製字幕'), onClick: () => onDuplicateCue?.(cue.id) },
        { type: 'sep' },
        ...(inMulti ? [{
          label: uiLang() ? `Delete ${multiSel.length} selected` : `刪除已選 ${multiSel.length} 項`,
          danger: true,
          onClick: () => { onBatchDeleteTimeline?.(parseMultiSel(multiSel)); setMultiSel([]); },
        }] : []),
        { label: T('刪除字幕'), danger: true, onClick: () => onDeleteCue?.(cue.id) },
      ],
    });
  };

  const startFadeDrag = (e, targetKind, targetIdOrIdx, side, durSec, curFade = 0) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const orig = Math.max(0, Number(curFade) || 0);
    const maxFade = Math.max(0.05, Math.min(5, durSec * 0.48));
    let val = orig;
    const key = side === 'left' ? 'fadeIn' : 'fadeOut';
    const onMv = (mv) => {
      const dx = mv.clientX - startX;
      const deltaSec = (side === 'left' ? dx : -dx) / Math.max(24, pxPerSec);
      val = Math.round(Math.max(0, Math.min(maxFade, orig + deltaSec)) * 20) / 20;
      setTrimTip({ x: mv.clientX, y: Math.max(24, mv.clientY - 34), text: `${side === 'left' ? T('淡入') : T('淡出')} ${val.toFixed(2)}s` });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setTrimTip(null);
      if (targetKind === 'clip') patchAt?.(targetIdOrIdx, { [key]: val });
      else onUpdateLayer?.(targetIdOrIdx, { [key]: val });
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const renderKfDiamonds = (targetKind, target, kfRaw, base, barDur, barStartSec) => {
    const norm = normalizeKeyframeTrack(kfRaw, base, barDur);
    if (!norm?.enabled || !norm.points?.length || barDur <= 0.05) return null;
    const isSelItem = targetKind === 'layer' ? selectedLayerId === target : curIndex === target;
    return norm.points.map((pt) => {
      const pct = Math.min(100, Math.max(0, (pt.t / barDur) * 100));
      const isCurTime = Math.abs(currentFrame / FPS - (barStartSec + pt.t)) < 0.08;
      return (
        <button
          key={pt.id}
          type="button"
          className={`ac-kf-diamond ${isSelItem && isCurTime ? 'is-active' : ''}`}
          style={{ left: `clamp(3px, calc(${pct.toFixed(2)}% - 5px), calc(100% - 11px))` }}
          title={`${pt.t.toFixed(2)}s`}
          aria-label={`${T('關鍵幀動畫')} ${pt.t.toFixed(2)}s`}
          onPointerDown={(ev) => {
            ev.stopPropagation();
            ev.preventDefault();
            if (ev.button !== 0) return;
            if (targetKind === 'layer') {
              onSelectCue?.('');
              onSelectLayer(target);
            } else {
              onSelectLayer('');
              onSelectCue?.('');
              onSelectClip(target);
            }
            const x0 = ev.clientX;
            const origT = pt.t;
            let moved = false;
            onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((barStartSec + origT) * FPS))));
            const onMv = (mv) => {
              const dx = mv.clientX - x0;
              if (!moved && Math.abs(dx) < 3) return;
              moved = true;
              const nextT = Math.max(0, Math.min(barDur, origT + dx / pxPerSec));
              setTrimTip({ x: mv.clientX, y: mv.clientY - 26, text: `${nextT.toFixed(2)}s` });
              onKeyframeAction?.(targetKind, target, 'move', pt.id, nextT);
              onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((barStartSec + nextT) * FPS))));
            };
            const onUp = () => {
              window.removeEventListener('pointermove', onMv);
              window.removeEventListener('pointerup', onUp);
              setTrimTip(null);
            };
            window.addEventListener('pointermove', onMv);
            window.addEventListener('pointerup', onUp);
          }}
          onContextMenu={(ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            setCtxMenu({
              x: ev.clientX,
              y: ev.clientY,
              items: [
                {
                  label: T('跳轉至此關鍵幀'),
                  onClick: () => onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((barStartSec + pt.t) * FPS)))),
                },
                {
                  label: T('刪除此關鍵幀'),
                  danger: true,
                  onClick: () => onKeyframeAction?.(targetKind, target, 'delete', pt.id),
                },
              ],
            });
          }}
        />
      );
    });
  };

  const handleTrackDrop = async (e, laneKey) => {
    e.preventDefault();
    setDropPreview(null);
    setDragKind(null);
    setSeamHoverIdx(null);
    const snappedIdx = seamDragPreview?.track === laneKey ? seamDragPreview.clipIdx : undefined;
    setSeamDragPreview(null);
    setGhost(null);
    const targetAudioLane = /^A\d+$/.test(laneKey) ? laneKey : 'A1';
    const el = trackWrapRef.current;
    const rect = el?.getBoundingClientRect();
    const x = rect ? Math.max(0, e.clientX - rect.left) : 0;
    const targetSec = snap(x / pxPerSec, -1, e.altKey);

    if (e.dataTransfer?.types?.includes('Files') && e.dataTransfer?.files?.length) {
      const files = Array.from(e.dataTransfer.files);
      const srtFiles = files.filter((f) => /\.(srt|vtt)$/i.test(f.name || ''));
      if (srtFiles.length) {
        if (trackStates.T?.locked) return;
        for (const f of srtFiles) {
          try {
            const offset = laneKey === 'T' && targetSec > 0.2 ? targetSec : 0;
            const parsed = srtToCues(await f.text(), p.captionStyle?.style || 'pill', offset);
            if (parsed.length) {
              onImportSrtCues?.(parsed, { replace: !(p.captionCues?.length) && offset === 0, filename: f.name });
            } else {
              onNotice?.(T('讀不到 .SRT / .VTT 字幕時間碼'));
            }
          } catch {
            onNotice?.(T('SRT 匯入失敗'));
          }
        }
        return;
      }
      const audioFiles = files.filter((f) => /\.(wav|mp3|ogg|m4a|aac|flac)$/i.test(f.name || '') || String(f.type || '').startsWith('audio/'));
      if (audioFiles.length) {
        if (trackStates[targetAudioLane]?.locked) return;
        for (const f of audioFiles) {
          try {
            const resp = await fetch('/api/audio/import', {
              method: 'POST',
              headers: { 'x-file-name': encodeURIComponent(f.name || 'audio.mp3') },
              body: f,
            });
            const j = await resp.json();
            if (j?.ok && j.item) {
              onDropLayerAtTime({
                kind: 'sfx',
                presetId: j.item.id,
                label: j.item.name || j.item.filename,
                audioUrl: j.item.url,
                filename: j.item.filename,
                duration: j.item.duration || 2.5,
                syncLeadMs: 0,
              }, targetSec, { track: targetAudioLane });
            } else {
              onNotice?.(j?.error || T('音訊匯入失敗'));
            }
          } catch {
            onNotice?.(T('音訊匯入失敗'));
          }
        }
        return;
      }
    }

    if (trackStates[laneKey]?.locked) return;
    const payload = readDropPayload(e);
    clearAlterDrag();
    if (!payload) return;
    if (payload.kind === 'transition' || payload.kind === 'transition-personal') {
      const seamHit = e.target.closest?.('[data-seam-idx]')?.dataset?.seamIdx;
      const near = seamHit !== undefined ? Number(seamHit) : (snappedIdx ?? findNearestSeam(laneKey, x, 260)?.next?.idx);
      onDropLayerAtTime(payload, targetSec, { track: laneKey, ...(Number.isInteger(near) ? { seamClipIdx: near } : {}) });
      return;
    }
    if (payload.kind === 'media' && !/^V\d+$/.test(laneKey)) return;
    if (payload.kind === 'sfx') {
      if (trackStates[targetAudioLane]?.locked) return;
      onDropLayerAtTime(payload, targetSec, { track: targetAudioLane });
      return;
    }
    onDropLayerAtTime(payload, targetSec, { track: laneKey });
  };

  const [openGroup,setOpenGroup]=useState('');
  const [picking,setPicking]=useState(false);
  const revealAfterCommit=useRef('');
  const layers=useMemo(()=>independentTracks(p.layers,trackStates),[p.layers,p.trackStates]);
  const effects=layers.filter(isEffect);
  const selectedFx=effects.find(l=>l.id===selectedLayerId);
  const groupName=say(lang,'組件','Component','컴포넌트','コンポーネント');
  const packLabel=say(lang,'建立組件','Group effects','컴포넌트 만들기','グループ化');
  const unpackLabel=say(lang,'解除組件','Ungroup','그룹 해제','グループ解除');
  const backLabel=say(lang,'返回時間軸','Back to timeline','타임라인으로','タイムラインに戻る');
  const currentGroup=effects.find(l=>openGroup&&l.componentId===openGroup);
  const picked=effects.filter(l=>multiSel.includes('layer:'+l.id));
  const canPack=picked.length>=2 && picked.length===multiSel.length && picked.every(l=>!l.componentId&&!l.locked);
  const togglePick=l=>{
    if(l.componentId||l.locked)return;
    const key='layer:'+l.id;
    setMultiSel(multiSel.includes(key)?multiSel.filter(k=>k!==key):[...multiSel,key]);
  };
  const resetPick=()=>{setPicking(false);setMultiSel([]);};
  const pack=()=>{
    if(!canPack)return;
    const name=window.prompt(groupName,groupName+' '+(new Set(effects.map(l=>l.componentId).filter(Boolean)).size+1));
    if(name==null)return;
    const id=crypto.randomUUID?.()||`group-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    revealAfterCommit.current='group:'+id;
    onCommitProject({...p,layers:setComponent(layers,new Set(picked.map(l=>l.id)),id,name.trim().slice(0,64)||groupName)});
    resetPick();onClearSelection?.();setOpenGroup('');
  };
  const unpack=id=>{
    revealAfterCommit.current='layer:'+effects.find(l=>l.componentId===id)?.id;
    onCommitProject({...p,layers:setComponent(layers,new Set(effects.filter(l=>l.componentId===id).map(l=>l.id)))});
    resetPick();setOpenGroup('');
  };
  const enterGroup=row=>{
    revealAfterCommit.current='layer:'+row.members[0].id;
    resetPick();onClearSelection?.();setOpenGroup(row.componentId);
  };
  const exitGroup=()=>{
    revealAfterCommit.current='group:'+openGroup;
    resetPick();onClearSelection?.();setOpenGroup('');
  };
  useLayoutEffect(()=>{
    if(!revealAfterCommit.current)return;
    const node=trackWrapRef.current?.querySelector(`[data-tl-key="${CSS.escape(revealAfterCommit.current)}"]`);
    if(node){
      revealAfterCommit.current='';
      node.scrollIntoView({block:'center',inline:'nearest'});
    }
  },[layers,openGroup]);
  useEffect(()=>{
    if(selectedFx)setOpenGroup(selectedFx.componentId||'');
  },[selectedLayerId,selectedFx?.componentId]);
  useEffect(()=>{
    const reveal=e=>setOpenGroup(effects.find(l=>'layer:'+l.id===e.detail)?.componentId||'');
    const fold=e=>{
      if(openGroup===e.detail)exitGroup();
    };
    const setOpenComp=e=>{
      const {componentId='',expanded=true,selectLayerId=''}=e.detail||{};
      if(expanded&&componentId){
        setOpenGroup(componentId);
        if(selectLayerId){revealAfterCommit.current='layer:'+selectLayerId;onSelectLayer?.(selectLayerId);}
      }else if(!expanded&&(!componentId||openGroup===componentId)){
        setOpenGroup('');
      }
    };
    window.addEventListener('alter-reveal-component',reveal);
    window.addEventListener('alter-fold-ai-component',fold);
    window.addEventListener('alter-set-open-component',setOpenComp);
    return ()=>{
      window.removeEventListener('alter-reveal-component',reveal);
      window.removeEventListener('alter-fold-ai-component',fold);
      window.removeEventListener('alter-set-open-component',setOpenComp);
    };
  },[layers,openGroup]);
  useEffect(()=>{
    const key=e=>{
      if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='g'){
        if(e.shiftKey&&currentGroup){e.preventDefault();unpack(openGroup)}
        else if(canPack){e.preventDefault();pack()}
      }
      if(e.key==='Escape'){setPicking(false);if(currentGroup)exitGroup();}
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  const tidyTracks=()=>{
    const r=organizeTracks(p.layers||[],trackStates);
    if(!r.moved){onNotice?.(say(lang,'軌道已經排得最緊湊，冇需要整理。','Tracks are already compact.','이미 정리됨','整理済みです'));return;}
    onCommitProject({...p,layers:r.layers});
    onNotice?.(say(lang,`已整理軌道：${r.before} 行 → ${r.after} 行，畫面同時間不變（⌘Z 可還原）。`,`Tracks tidied: ${r.before} → ${r.after} rows; picture and timing unchanged (⌘Z to undo).`,`${r.before} → ${r.after}`,`${r.before} → ${r.after}`));
  };
  const toggleRow=(row,prop)=>{
    if(!row.members)return onToggleTrackState?.(row.key,prop);
    const ids=new Set(row.members.map(l=>l.id)),value=!row.members.every(l=>l[prop]);
    onCommitProject({...p,layers:layers.map(l=>ids.has(l.id)?{...l,[prop]:value}:l)});
  };
  const moveGroup=(e,row,start)=>{
    if(e.button!==0||row.members.some(l=>l.locked))return;
    e.stopPropagation();
    const node=e.currentTarget,x=e.clientX;
    const delta=ev=>Math.max(-start,Math.round((ev.clientX-x)/pxPerSec*FPS)/FPS);
    const move=ev=>{node.style.transform=`translateX(${delta(ev)*pxPerSec}px)`};
    const done=ev=>{
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',done);window.removeEventListener('pointercancel',done);
      node.style.transform='';
      if(ev.type==='pointercancel'||Math.abs(ev.clientX-x)<4)return;
      const d=delta(ev);
      onCommitProject({...p,layers:layers.map(l=>l.componentId===row.componentId?{...l,start:Math.round((l.start+d)*1000)/1000}:l)});
    };
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',done);window.addEventListener('pointercancel',done);
  };
  const sfxLayers = (p.layers || []).filter((l) => l.kind === 'sfx');
  const captionCues = p.captionCues || [];
  const captionTracks = useMemo(() => {
    const base = Array.isArray(p.captionTracks) && p.captionTracks.length
      ? p.captionTracks
      : [{ id: 'T', label: '主字幕 T1' }];
    const ids = new Set(base.map((x) => x.id));
    const extras = [];
    for (const c of captionCues) {
      const tid = typeof c?.track === 'string' && /^T([2-6])?$/.test(c.track.trim().toUpperCase()) ? c.track.trim().toUpperCase() : 'T';
      if (!ids.has(tid)) { ids.add(tid); extras.push({ id: tid, label: tid === 'T' ? '主字幕 T1' : `字幕軌 ${tid}` }); }
    }
    return [...base, ...extras];
  }, [p.captionTracks, captionCues]);

  const captionStyleById = useMemo(() => {
    const m = {};
    for (const tr of captionTracks) m[tr.id] = effectiveCaptionTrackStyle(tr.id, p);
    return m;
  }, [captionTracks, p.captionTracks, p.captionStyle, p.syncSubtitleTracks]);

  const rowH = (key, base) => Math.max(28, Math.min(220, Math.round(trackHeights[key] ?? (base * vZoom))));
  const visualRows=effectRows(layers,openGroup).map(row=>{
    const l=row.members[0],filter=family(l)==='FL'&&!row.componentId;
    return {...row,filter,fx:!filter&&!row.componentId,
      label:row.componentId?row.name||groupName:row.members.length>1?`${row.key} · ${say(lang,`${row.members.length} 個效果`,`${row.members.length} effects`,`효과 ${row.members.length}개`,`エフェクト ${row.members.length}`)}`:`${row.key} ${layerName(l,lang)}`,
      kindClass:filter?'lane-filter':'lane-fx',
      height:Math.max(isMobile?50:28,rowH(row.key,H.effect)),
      state:{locked:row.members.every(l=>l.locked),hidden:row.members.every(l=>l.hidden)}};
  });

  const tracks = [
    ...(hasScreenKitLane(p) && onCommitProject ? [{ key: 'SK', label: say(lang, '放大 / 速度', 'Zoom / speed', '줌 / 속도', 'ズーム / 速度'), kindClass: 'lane-sk', height: rowH('SK', SK_LANE_HEIGHT) }] : []),
    ...visualRows,
    ...(!visualRows.length?[{key:'FX',label:T('FX 動態圖層'),kindClass:'lane-fx',height:rowH('FX',H.effect)}]:[]),
    ...captionTracks.map((tr) => ({
      key: tr.id,
      label: T(tr.label || (tr.id === 'T' ? '主字幕 T1' : `字幕軌 ${tr.id}`)),
      kindClass: 'lane-text',
      height: rowH(tr.id, H.text),
      isSubTrack: true,
    })),
    ...Array.from({ length: videoCount }, (_, i) => {
      const k = 'V' + (videoCount - i);
      return { key: k, label: `V${videoCount - i} ${say(lang, '影像', 'Video', '영상', '映像')}`, kindClass: 'lane-video', height: rowH(k, H.video) };
    }),
    ...Array.from({ length: audioCount }, (_, i) => {
      const k = 'A' + (i + 1);
      return { key: k, label: `A${i + 1} ${say(lang, '聲音', 'Audio', '오디오', '音声')}`, kindClass: 'lane-audio', height: rowH(k, H.audio) };
    }),
  ];
  const totalHeight = RULER + tracks.reduce((sum, tr) => sum + tr.height, 0);

  const fitZoom = () => {
    const viewW = Math.max(320, (bodyRef.current?.clientWidth || 720) - COLUMN - 48);
    const ideal = Math.max(0.1, Math.min(2.4, viewW / (Math.max(2, totalSecs) * 104)));
    setZoom?.(Number(ideal.toFixed(2)));
  };
  const fitZoomRef = useRef(fitZoom);
  fitZoomRef.current = fitZoom;

  useEffect(() => {
    const onFit = () => fitZoomRef.current?.();
    window.addEventListener('alter-timeline-fit', onFit);
    return () => window.removeEventListener('alter-timeline-fit', onFit);
  }, []);

  const autoFittedPidRef = useRef('');
  useEffect(() => {
    if (!projectId || autoFittedPidRef.current === projectId) return;
    const hasItems = (p.clips?.length || 0) > 0 || (p.layers?.length || 0) > 0;
    if (!hasItems) return;
    autoFittedPidRef.current = projectId;
    const raf = requestAnimationFrame(() => fitZoomRef.current?.());
    return () => cancelAnimationFrame(raf);
  }, [projectId, p.clips?.length, p.layers?.length]);

  const tickStepSec = zoom < 0.22 ? 10 : zoom < 0.4 ? 5 : zoom < 0.65 ? 2 : 1;

  const startHandPan = (e) => {
    const box = bodyRef.current;
    if (!box) return;
    e.preventDefault();
    const x0 = e.clientX;
    const s0 = box.scrollLeft;
    const onMv = (mv) => { box.scrollLeft = Math.max(0, s0 - (mv.clientX - x0)); };
    const onUp = () => {
      window.removeEventListener('pointermove', onMv);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMv);
    window.addEventListener('pointerup', onUp);
  };

  const hasSelectedClip = curIndex >= 0 && !selectedLayerId && !selectedCueId && Boolean(p.clips?.[curIndex]);

  return (
    <section className={`ac-timeline ${selectAll ? 'ac-all-selected' : ''} ${isMobile ? 'is-mobile-tl' : ''} ${tlTool === 'blade' ? 'is-blade-mode' : tlTool === 'hand' ? 'is-hand-mode' : tlTool === 'trim' ? 'is-trim-mode' : ''}`} aria-label={t('timeline')}>
      {!isMobile && (
        <div className="ac-tl-toolbar">
          {/* Zone 1: Edits.app Tool Palette + Core Cuts + Contextual Clip Actions */}
          <div className="ac-tl-actions">
            <div className="ac-tl-tool-group" role="group" aria-label={T('時間軸工具 (Edits)')}>
              <Tool label={T('選取工具')} kbd="A" aria-pressed={tlTool === 'select'} onClick={() => setTlTool('select')}><Icons.Crosshair size={13} /></Tool>
              <Tool label={T('滑移原片視窗 (Slip)')} kbd="T" aria-pressed={tlTool === 'trim'} onClick={() => setTlTool((v) => (v === 'trim' ? 'select' : 'trim'))}><Icons.Sliders size={13} /></Tool>
              <Tool label={T('刀片點擊分割')} kbd="B" aria-pressed={tlTool === 'blade'} onClick={() => setTlTool((v) => (v === 'blade' ? 'select' : 'blade'))}><Icons.Scissors size={13} /></Tool>
              <Tool label={T('抓手拖曳平移時間軸')} kbd="⌥H" aria-pressed={tlTool === 'hand'} onClick={() => setTlTool((v) => (v === 'hand' ? 'select' : 'hand'))}><Icons.Move size={13} /></Tool>
            </div>

            <div className="ac-tl-popover-wrap">
              <button
                ref={(el) => { popAnchorRefs.current.tips = el; }}
                type="button"
                className={`ac-tl-info-btn ${openPop === 'tips' ? 'is-open' : ''}`}
                aria-label={T('剪接操作提示')}
                aria-expanded={openPop === 'tips'}
                title={T('Edits 剪接手勢與快捷說明')}
                onClick={() => setOpenPop((v) => (v === 'tips' ? null : 'tips'))}
              >
                <Icons.Info size={12} />
              </button>
              <ToolbarPopover
                open={openPop === 'tips'}
                anchorEl={popAnchorRefs.current.tips}
                onClose={() => setOpenPop(null)}
                className="is-tips"
                ariaLabel={T('剪接操作提示')}
              >
                <div className="ac-tl-pop-head">
                  <b>{T('Edits 剪輯手勢速覽')}</b>
                  <button type="button" className="ac-tl-pop-close" aria-label={T('關閉')} onClick={() => setOpenPop(null)}><Icons.Close size={11} /></button>
                </div>
                <ul className="ac-tl-tips-list">
                  <li><b>{T('聲音上下調')}</b>：{T('長按音軌上下拉調音量 · 雙擊重設 100%')}</li>
                  <li><b>{T('滑移修剪 (T)')}</b>：{T('原地橫拉片段微調原片起訖畫面，不改時間位置')}</li>
                  <li><b>{T('秒跳剪接點 (↑ / ↓)')}</b>：{T('一鍵跳到前後相鄰片段接縫')}</li>
                  <li><b>{T('游標縮放 (⌘+滾輪)')}</b>：{T('以滑鼠位置為中心放大／縮小時間軸')}</li>
                </ul>
              </ToolbarPopover>
            </div>

            <div className="ac-tl-sep" />
            <Tool label={t('split')} kbd="S / ⌘B" onClick={() => onSplit(currentFrame / FPS)}><Icons.SplitLeft size={14} /></Tool>
            <Tool label={T('剪走播放頭左段')} kbd="Q" onClick={() => onSplitSide?.('right')}><Icons.SplitLeft size={14} /></Tool>
            <Tool label={T('剪走播放頭右段')} kbd="W" onClick={() => onSplitSide?.('left')}><Icons.SplitRight size={14} /></Tool>

            <div className="ac-tl-popover-wrap">
              <button
                ref={(el) => { popAnchorRefs.current.clip = el; }}
                type="button"
                className={`ac-tl-pill-btn ${openPop === 'clip' ? 'is-open' : ''} ${hasSelectedClip ? 'has-sel' : ''}`}
                aria-expanded={openPop === 'clip'}
                onClick={() => setOpenPop((v) => (v === 'clip' ? null : 'clip'))}
              >
                <Icons.Film size={12} />
                <span>{T('片段')}</span>
                <Icons.ChevronDown size={11} />
              </button>
              <ToolbarPopover
                open={openPop === 'clip'}
                anchorEl={popAnchorRefs.current.clip}
                onClose={() => setOpenPop(null)}
                role="menu"
                ariaLabel={T('片段動作')}
              >
                {onFreezeClip && (
                  <button type="button" className="ac-tl-menu-item" onClick={() => { setOpenPop(null); onFreezeClip(); }}>
                    <Icons.Pause size={12} /><span>{T('定格幀 2s')}</span><kbd>F</kbd>
                  </button>
                )}
                {onReverseClip && (
                  <button type="button" className="ac-tl-menu-item" onClick={() => { setOpenPop(null); onReverseClip(); }}>
                    <Icons.RotateCcw size={12} /><span>{T('倒放片段')}</span>
                  </button>
                )}
                {onFlipHorizontal && (
                  <button type="button" className="ac-tl-menu-item" onClick={() => { setOpenPop(null); onFlipHorizontal(); }}>
                    <Icons.Layers size={12} /><span>{T('水平鏡像翻轉')}</span><kbd>H</kbd>
                  </button>
                )}
                {onToggleClipAudio && (
                  <button type="button" className="ac-tl-menu-item" onClick={() => { setOpenPop(null); onToggleClipAudio(); }}>
                    <Icons.Unlink size={12} /><span>{T('抽離／重連原聲')}</span><kbd>D</kbd>
                  </button>
                )}
                <button type="button" className="ac-tl-menu-item" onClick={() => { setOpenPop(null); onToggleBookmark?.(); }}>
                  <Icons.Bookmark size={12} /><span>{(selectedLayerId || selectedCueId || hasSelectedClip) ? T('為所選加書籤') : T('在播放頭加書籤')}</span><kbd>M</kbd>
                </button>
              </ToolbarPopover>
            </div>

            {multiSel.length > 1 && (
              <div className="ac-tl-batch-pill">
                <span>{uiLang() ? `${multiSel.length} selected` : `已選 ${multiSel.length} 項`}</span>
                <button
                  type="button"
                  className="ac-danger-btn xs"
                  onClick={() => {
                    onBatchDeleteTimeline?.(parseMultiSel(multiSel));
                    setMultiSel([]);
                  }}
                >
                  {T('刪除')}
                </button>
                <button type="button" className="ac-ghost-btn xs" onClick={() => setMultiSel([])}>
                  {T('取消')}
                </button>
              </div>
            )}
          </div>

          {/* Zone 2: Edits.app Timeline Settings Popover + Track & Audio Triggers */}
          <div className="ac-tl-actions">
            <div className="ac-tl-popover-wrap">
              <button
                ref={(el) => { popAnchorRefs.current.settings = el; }}
                type="button"
                className={`ac-tl-pill-btn ${openPop === 'settings' ? 'is-open' : ''}`}
                aria-expanded={openPop === 'settings'}
                aria-label={T('時間軸設定')}
                title={T('時間軸設定')}
                onClick={() => setOpenPop((v) => (v === 'settings' ? null : 'settings'))}
              >
                <Icons.Sliders size={13} />
                {(p.magnetic || p.ripple || snapping) && <i className="ac-tl-status-dot" aria-hidden="true" />}
                <Icons.ChevronDown size={11} />
              </button>
              <ToolbarPopover
                open={openPop === 'settings'}
                anchorEl={popAnchorRefs.current.settings}
                onClose={() => setOpenPop(null)}
                className="is-settings"
                ariaLabel={T('時間軸設定')}
              >
                <div className="ac-tl-pop-head">
                  <b>{T('時間軸行為 (Edits)')}</b>
                  <button type="button" className="ac-tl-pop-close" aria-label={T('關閉')} onClick={() => setOpenPop(null)}><Icons.Close size={11} /></button>
                </div>
                <label className="ac-tl-switch-row">
                  <div>
                    <b>{T('主軌磁吸緊貼 (Magnetic)')}</b>
                    <span>{T('V1 剪短或刪除時自動緊貼補位')}</span>
                  </div>
                  <input type="checkbox" role="switch" checked={Boolean(p.magnetic)} onChange={() => onToggleTrackState?.('__magnetic__')} />
                </label>
                <label className="ac-tl-switch-row">
                  <div>
                    <b>{T('連動刪剪 (Ripple · R)')}</b>
                    <span>{T('刪除任何軌道片段時後面同步前移')}</span>
                  </div>
                  <input type="checkbox" role="switch" checked={Boolean(p.ripple)} onChange={() => onToggleTrackState?.('__ripple__')} />
                </label>
                <label className="ac-tl-switch-row">
                  <div>
                    <b>{say(lang, '保留配樂樂句 (鎖定音軌)', 'Lock music phrases', '음악 구절 고정', '音楽フレーズを固定')}</b>
                    <span>{say(lang, '剪短 V1 畫面時不挪動 A1–A4 配樂位置', 'Keep A1–A4 music fixed during V1 ripple edits', 'V1 컷 시 A1-A4 고정', 'V1編集時も音楽位置を保持')}</span>
                  </div>
                  <input type="checkbox" role="switch" checked={Boolean(p.musicLock)} onChange={() => onCommitProject?.({ ...p, musicLock: !p.musicLock })} />
                </label>
                <label className="ac-tl-switch-row">
                  <div>
                    <b>{say(lang, '時間吸附 (Snapping · N)', 'Time snapping (N)', '시간 스냅', '時間スナップ')}</b>
                    <span>{T('拖曳靠近剪接點與節拍時自動對齊')}</span>
                  </div>
                  <input type="checkbox" role="switch" checked={Boolean(snapping)} onChange={() => setSnapping((v) => !v)} />
                </label>
                {onToggleSafeGuides && (
                  <button type="button" className="ac-tl-menu-item" onClick={() => { onToggleSafeGuides(); setOpenPop(null); }}>
                    <Icons.SafeFrame size={12} /><span>{T('切換 9:16 社群安全區線')}</span><kbd>G</kbd>
                  </button>
                )}
              </ToolbarPopover>
            </div>

            <div className="ac-tl-popover-wrap">
              <button
                ref={(el) => { popAnchorRefs.current.tracks = el; }}
                type="button"
                className={`ac-tl-pill-btn ${openPop === 'tracks' ? 'is-open' : ''}`}
                aria-expanded={openPop === 'tracks'}
                onClick={() => setOpenPop((v) => (v === 'tracks' ? null : 'tracks'))}
              >
                <Icons.Plus size={12} />
                <span>{T('軌道')}</span>
                <Icons.ChevronDown size={11} />
              </button>
              <ToolbarPopover
                open={openPop === 'tracks'}
                anchorEl={popAnchorRefs.current.tracks}
                onClose={() => setOpenPop(null)}
                role="menu"
                ariaLabel={T('新增軌道')}
              >
                <button type="button" className="ac-tl-menu-item" disabled={videoCount >= 24} onClick={() => { addTrack('V'); setOpenPop(null); }}>
                  <Icons.FilmPlus size={13} /><span>{say(lang, '新增影像軌', 'Add video track', '영상 트랙 추가', '映像トラック追加')}</span>
                </button>
                <button type="button" className="ac-tl-menu-item" disabled={audioCount >= 24} onClick={() => { addTrack('A'); setOpenPop(null); }}>
                  <Icons.MusicPlus size={13} /><span>{say(lang, '新增聲音軌', 'Add audio track', '음성 트랙 추가', '音声トラック追加')}</span>
                </button>
                <button
                  type="button"
                  className="ac-tl-menu-item"
                  disabled={!onCommitProject || captionTracks.length >= 6}
                  onClick={() => {
                    const nextNum = captionTracks.length + 1;
                    const newId = `T${nextNum}`;
                    const baseStyle = { ...(p.captionStyle || {}), yPct: Math.max(14, Math.min(86, (p.captionStyle?.yPct ?? 86) - 10 * (nextNum - 1))) };
                    onCommitProject?.({ ...p, captionTracks: [...captionTracks, { id: newId, label: `字幕軌 ${newId}`, style: baseStyle }] });
                    setOpenPop(null);
                  }}
                >
                  <Icons.Captions size={13} /><span>{say(lang, '新增字幕軌 (雙語)', 'Add subtitle track', '자막 트랙 추가', '字幕トラック追加')}</span>
                </button>
                <button
                  type="button"
                  className="ac-tl-menu-item"
                  disabled={!onCommitProject}
                  onClick={() => {
                    const curS = Math.max(0, Number((currentFrame / FPS).toFixed(2)));
                    const nl = {
                      id: `fl-${Date.now().toString(36)}`,
                      track: 'FL',
                      kind: 'filter',
                      presetId: 'fl-grade',
                      label: say(lang, '調色濾鏡層', 'Color Grade', '색보정 레이어', 'カラー調整'),
                      start: curS,
                      duration: 4,
                      opacity: 1,
                      props: { look: 'warm', intensity: 100, adjust: { exposure: 0, contrast: 8, saturation: 6, temp: 10, tint: 0, highlights: 0, shadows: 0, vignette: 0, sharpen: 0, grain: 0 } },
                    };
                    onCommitProject?.({ ...p, layers: [...(p.layers || []), nl] });
                    onSelectLayer?.(nl.id);
                    setOpenPop(null);
                  }}
                >
                  <Icons.Sliders size={13} /><span>{say(lang, '新增濾鏡調色層', 'Add filter grade layer', '필터 레이어 추가', 'フィルター調整層を追加')}</span>
                </button>
                <button
                  type="button"
                  className="ac-tl-menu-item"
                  disabled={!onCommitProject}
                  onClick={() => {
                    const at = Math.round((currentFrame / FPS) * 1000) / 1000;
                    const existing = Array.isArray(p.rhythmMarkers) ? p.rhythmMarkers : [];
                    const nm = { id: `rh-${Date.now().toString(36)}`, at, label: `節奏 ${existing.length + 1}`, color: '#6366f1', kind: 'cadence' };
                    onCommitProject?.({ ...p, rhythmMarkers: [...existing, nm].sort((a, b) => a.at - b.at) });
                    setOpenPop(null);
                  }}
                >
                  <Icons.Music size={13} /><span>{say(lang, '在播放頭標記節奏點', 'Mark rhythm cue here', '현재 위치 리듬 마커', '再生ヘッドにリズム印')}</span>
                </button>
              </ToolbarPopover>
            </div>

            <div className="ac-tl-sep" />
            {onCommitProject && <Tool label={say(lang,'整理軌道：唔重疊嘅效果擺返同一行（畫面不變，可 ⌘Z 還原）','Tidy tracks: pack non-overlapping effects into shared rows (picture unchanged, ⌘Z to undo)','트랙 정리','トラックを整理')} onClick={tidyTracks}><Icons.AlignTop size={14} /></Tool>}
            <Tool label={t('detectBeats')} onClick={onDetectBeats}><Icons.Music size={14} /></Tool>
            {onAutoBeatCut && (
              <div className="ac-tl-popover-wrap">
                <button
                  ref={(el) => { popAnchorRefs.current.beats = el; }}
                  type="button"
                  className={`ac-tl-pill-btn ${openPop === 'beats' ? 'is-open' : ''} ${beatCount > 0 ? 'has-sel' : ''}`}
                  aria-expanded={openPop === 'beats'}
                  onClick={() => setOpenPop((cur) => (cur === 'beats' ? null : 'beats'))}
                >
                  <Icons.Scissors size={12} />
                  <span>{say(lang, '跟拍快剪', 'Beat Cut', '비트 컷', 'ビートカット')}</span>
                  {beatCount > 0 && <span className="ac-tl-beat-badge">{estBpm ? `${estBpm} BPM` : `${beatCount}`}</span>}
                  <Icons.ChevronDown size={11} />
                </button>
                <ToolbarPopover
                  open={openPop === 'beats'}
                  anchorEl={popAnchorRefs.current.beats}
                  onClose={() => setOpenPop(null)}
                  className="ac-tl-beat-pop"
                  ariaLabel={say(lang, '跟音樂節拍自動剪', 'Auto-cut to music beats', '비트 자동 컷', 'ビート自動カット')}
                >
                  <div className="ac-tl-beat-status">
                    <strong>{beatCount > 0 ? `${beatCount} ${say(lang, '個拍點', 'beats', '비트', 'ビート')}${estBpm ? ` · ~${estBpm} BPM` : ''}` : say(lang, '尚未偵測鼓點', 'No beat markers yet', '비트 마커 없음', 'ビート未検出')}</strong>
                  </div>
                  <div className="ac-tl-beat-opts">
                    {[
                      ['cut', 1, say(lang, '每 1 拍（快節奏）', 'Every 1 beat (Fast)', '매 1비트 (빠름)', '1ビートごと')],
                      ['cut', 2, say(lang, '每 2 拍（推薦）', 'Every 2 beats (Balanced)', '매 2비트 (추천)', '2ビートごと（推奨）')],
                      ['cut', 4, say(lang, '每 4 拍（敘事）', 'Every 4 beats (Steady)', '매 4비트 (안정)', '4ビートごと')],
                      ['snap', 2, say(lang, '僅吸附現有剪接點', 'Snap existing cuts only', '기존 컷만 비트 맞춤', '既存カットを拍に吸着')],
                    ].map(([mode, ev, lbl]) => {
                      const active = beatCutMode === mode && (mode === 'snap' || beatEvery === ev);
                      return (
                        <button
                          key={`${mode}-${ev}`}
                          type="button"
                          className={`ac-tl-menu-item ${active ? 'is-active' : ''}`}
                          onClick={() => { setBeatCutMode(mode); setBeatEvery(ev); }}
                        >
                          <span>{lbl}</span>
                          {active && <Icons.Check size={12} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="ac-tl-beat-actions">
                    <button
                      type="button"
                      className="ac-primary-btn sm full"
                      onClick={() => { onAutoBeatCut({ everyBeat: beatEvery, mode: beatCutMode }); setOpenPop(null); }}
                    >
                      <Icons.Scissors size={13} />
                      <span>{say(lang, '一鍵跟拍剪輯', 'Apply Beat Cut', '비트 컷 적용', 'ビートカット適用')}</span>
                    </button>
                    <div className="ac-tl-beat-subactions">
                      <button type="button" className="ac-secondary-btn sm" onClick={() => { onDetectBeats?.(); }}>
                        {say(lang, '偵測鼓點', 'Detect', '감지', '検出')}
                      </button>
                      {beatCount > 0 && onClearBeats && (
                        <button type="button" className="ac-ghost-btn sm" onClick={() => { onClearBeats(); setOpenPop(null); }}>
                          {say(lang, '清除鼓點', 'Clear', '지우기', 'クリア')}
                        </button>
                      )}
                    </div>
                  </div>
                </ToolbarPopover>
              </div>
            )}
            <Tool label={t('audioAutoMatch')} onClick={onAiSoundDesign}><Icons.Sparkles size={14} /></Tool>
          </div>

          {/* Zone 3: Shortcuts & Zoom */}
          <div className="ac-tl-zoom">
            <Tool label={T('鍵盤快捷鍵')} kbd="?" onClick={onShowKeys}><Icons.Keyboard size={14} /></Tool>
            <div className="ac-tl-sep" />
            <Tool label={T('縮小時間軸')} kbd="-" onClick={() => setZoom?.((z) => Math.max(0.1, Number((z - 0.2).toFixed(2))))}><Icons.ZoomOut size={13} /></Tool>
            <input type="range" aria-label="Timeline zoom" min="0.1" max="2.4" step="0.05" value={zoom} onChange={(e) => setZoom?.(Number(e.target.value))} />
            <Tool label={T('放大時間軸')} kbd="=" onClick={() => setZoom?.((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}><Icons.ZoomIn size={13} /></Tool>
            <Tool label={T('縮放至全片寬度 (⇧Z)')} onClick={fitZoom}><Icons.Timeline size={13} /></Tool>
            <div className="ac-tl-sep" />
            <button
              type="button"
              className="ac-ghost-btn xs ac-tl-vzoom-btn"
              title={say(lang, '軌道高低（緊湊 / 標準 / 加高）· 拖軌道底邊自由調整', 'Track height · drag a lane edge to resize', '트랙 높이 조절', 'トラック高さ')}
              aria-label={say(lang, '軌道高低', 'Track height', '트랙 높이', 'トラック高さ')}
              onClick={() => {
                const next = vZoom < 1.05 ? 1.35 : vZoom < 1.55 ? 1.85 : 0.85;
                setTrackHeights({});
                try { localStorage.removeItem('alter.tlTrackHeights'); } catch {}
                updateVZoom(next);
              }}
            >
              <Icons.AlignCenterV size={13} />
              <span className="ac-tl-vzoom-num">{Math.round(vZoom * 100)}%</span>
            </button>
          </div>
        </div>
      )}

      {(currentGroup||canPack||picking)&&(
        <div className="ac-component-bar">
          {currentGroup?<><button type="button" onClick={exitGroup}>{say(lang,'收起組合','Collapse group','그룹 접기','グループを折りたたむ')}</button>
            <strong>{currentGroup.componentName||groupName}</strong>
            <button onClick={()=>unpack(openGroup)}>{unpackLabel}</button>
            {isMobile&&selectedFx?.componentId===openGroup&&<button disabled={selectedFx.locked} onClick={()=>onDeleteLayer(selectedFx.id)}>{T('刪除圖層')}</button>}
          </>:<>
            {(picking||canPack)&&<button disabled={!canPack} onClick={pack}>{packLabel} · {picked.length}</button>}
            {picking&&<button onClick={resetPick}>{T('取消')}</button>}
          </>}
        </div>
      )}
      <div className="ac-tl-body" ref={bodyRef}>
        <div className="ac-tl-headers" style={{ height: totalHeight, width: isMobile ? 44 : COLUMN }}>
          <div className="ac-tl-ruler-corner" style={{ height: RULER }}>
            <span>{isMobile ? `${totalSecs.toFixed(0)}s` : T('時間軸')}</span>
            {!isMobile && <span>{totalSecs.toFixed(1)}s</span>}
          </div>
          {tracks.map((tr) => {
            const st = tr.state||trackStates[tr.key] || {};
            const isVideoOrAudio = tr.key.startsWith('V') || tr.key.startsWith('A');
            return (
              <div
                key={tr.key}
                className={`ac-tl-row-head ${tr.kindClass} ${st.hidden ? 'is-hidden' : ''} ${tr.inGroup ? 'is-in-group' : ''} ${tr.componentId ? 'is-group-head' : ''}`}
                style={{ flex: `0 0 ${tr.height}px` }}
              >
                {tr.componentId && !isMobile && (
                  <button
                    type="button"
                    className="ac-tl-head-btn ac-comp-toggle"
                    aria-expanded={false}
                    aria-label={say(lang,'展開組合','Expand group','그룹 펼치기','グループを展開')}
                    title={say(lang,'展開組合','Expand group','그룹 펼치기','グループを展開')}
                    onClick={() => enterGroup(tr)}
                  >
                    <Icons.ChevronRight size={11} />
                  </button>
                )}
                {tr.inGroup && !isMobile && (
                  <span className="ac-tl-ingroup-dot" title={tr.groupName || groupName} />
                )}
                <span className="ac-tl-row-title" title={tr.label}>{isMobile ? (tr.componentId?groupName:tr.key) : tr.label}</span>
                {!isMobile && tr.key !== 'SK' && (
                  <div className="ac-tl-row-toggles">
                    <button
                      type="button"
                      className="ac-tl-head-btn"
                      aria-label={`${tr.label} ${st.hidden ? T('顯示軌道') : T('隱藏軌道')}`}
                      aria-pressed={Boolean(st.hidden)}
                      title={st.hidden ? T('顯示軌道') : T('隱藏軌道')}
                      onClick={() => toggleRow(tr, 'hidden')}
                    >
                      {st.hidden ? <Icons.EyeOff size={11} /> : <Icons.Eye size={11} />}
                    </button>
                    {isVideoOrAudio && (
                      <button
                        type="button"
                        className="ac-tl-head-btn"
                        aria-label={`${tr.label} ${st.muted ? T('取消靜音') : T('靜音軌道')}`}
                        aria-pressed={Boolean(st.muted)}
                        title={st.muted ? T('取消靜音') : T('靜音軌道')}
                        onClick={() => onToggleTrackState?.(tr.key, 'muted')}
                      >
                        {st.muted ? <Icons.VolumeMute size={11} /> : <Icons.Volume size={11} />}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ac-tl-head-btn"
                      aria-label={`${tr.label} ${st.locked ? T('解鎖軌道') : T('鎖定軌道')}`}
                      aria-pressed={Boolean(st.locked)}
                      title={st.locked ? T('解鎖軌道') : T('鎖定軌道')}
                      onClick={() => toggleRow(tr, 'locked')}
                    >
                      {st.locked ? <Icons.Lock size={11} /> : <Icons.Unlock size={11} />}
                    </button>
                  </div>
                )}
                <div
                  className="ac-tl-row-resizer"
                  role="separator"
                  aria-orientation="horizontal"
                  title={say(lang, '上下拖曳調整軌道高度 · 雙擊重設', 'Drag vertically to resize track · Double-click to reset', '드래그하여 높이 조절', 'ドラッグして高さ調整')}
                  onPointerDown={(e) => startRowResize(e, tr.key, tr.height)}
                  onDoubleClick={() => updateTrackHeight(tr.key, null)}
                />
              </div>
            );
          })}
        </div>

        <div
          className="ac-tl-scroll"
          ref={trackWrapRef}
          style={{ height: totalHeight, minWidth: timelineWidth }}
          onPointerMove={(e) => {
            const rect = trackWrapRef.current?.getBoundingClientRect();
            if (!rect) return;
            const rawSec = Math.max(0, (e.clientX - rect.left) / pxPerSec);
            if (tlTool === 'blade') {
              if (ghostX !== null) setGhostX(null);
              setBladeX(snap(rawSec, -1, e.altKey));
              return;
            }
            if (bladeX !== null) setBladeX(null);
            setGhostX(rawSec);
          }}
          onPointerLeave={() => { if (bladeX !== null) setBladeX(null); if (ghostX !== null) setGhostX(null); }}
          onPointerDown={(e) => {
            if (e.button === 1 || (tlTool === 'hand' && e.button === 0)) {
              startHandPan(e);
              return;
            }
            if (tlTool === 'blade' && e.button === 0 && !e.target.closest('button')) {
              e.stopPropagation();
              const rect = trackWrapRef.current?.getBoundingClientRect();
              if (rect) {
                const sec = snap(Math.max(0, (e.clientX - rect.left) / pxPerSec), -1, e.altKey);
                onSplit?.(sec);
              }
            }
          }}
        >
          <div className="ac-tl-canvas" style={{ width: timelineWidth, minWidth: '100%', height: totalHeight }}>
            <div className="ac-tl-ruler" style={{ height: RULER }} onPointerDown={handleRulerPointer}>
              {Array.from({ length: Math.ceil(totalSecs) + 3 }, (_, idx) => {
                const s = idx * tickStepSec;
                return (
                  <React.Fragment key={s}>
                    <div className="ac-ruler-tick" style={{ left: s * pxPerSec }}>
                      <span>{formatRulerSec(s)}</span>
                    </div>
                    {zoom >= 0.9 && <div className="ac-ruler-subtick" style={{ left: (s + 0.5) * pxPerSec }} />}
                  </React.Fragment>
                );
              })}
              {(p.beatMarkers || []).map((bt, idx) => (
                <div key={idx} className="ac-beat-pin" style={{ left: bt * pxPerSec }} title={`Beat ${bt}s`} />
              ))}
              {(p.rhythmMarkers || []).map((rm) => {
                const liveAt = rhythmDrag?.id === rm.id ? rhythmDrag.at : rm.at;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    className={`ac-rhythm-flag ${rhythmDrag?.id === rm.id ? 'is-dragging' : ''} ${rhythmShown === rm.id ? 'is-shown' : ''}`}
                    style={{ left: liveAt * pxPerSec, '--rm-color': rm.color || '#6366f1' }}
                    title={`${rm.label} (${Number(liveAt).toFixed(2)}s) · ${isMobile ? T('點擊顯示 · 長按改名 · 拖動移位') : T('拖動移位 · 雙擊改名 · 右鍵刪除')}`}
                    aria-label={rm.label}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (e.button !== 0 || !onCommitProject) return;
                      const x0 = e.clientX;
                      const at0 = rm.at;
                      let moved = false;
                      let lpFired = false;
                      const el = e.currentTarget;
                      el.setPointerCapture?.(e.pointerId);
                      const mv = (ev) => {
                        if (lpFired) return;
                        const dx = ev.clientX - x0;
                        if (!moved && Math.abs(dx) < 3) return;
                        moved = true;
                        setRhythmDrag({ id: rm.id, at: Math.max(0, Math.round((at0 + dx / pxPerSec) * 1000) / 1000) });
                      };
                      const upFn = (ev) => {
                        clearLp();
                        el.removeEventListener('pointermove', clearLpOnMove);
                        if (lpFired) { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', upFn); el.removeEventListener('pointercancel', upFn); setRhythmDrag(null); return; }
                        el.removeEventListener('pointermove', mv);
                        el.removeEventListener('pointerup', upFn);
                        el.removeEventListener('pointercancel', upFn);
                        if (moved) {
                          const at = Math.max(0, Math.round((at0 + (ev.clientX - x0) / pxPerSec) * 1000) / 1000);
                          onCommitProject({ ...p, rhythmMarkers: (p.rhythmMarkers || []).map((x) => (x.id === rm.id ? { ...x, at } : x)).sort((a, b) => a.at - b.at) });
                        } else {
                          onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round(rm.at * FPS))));
                          setRhythmShown(rm.id);
                        }
                        setRhythmDrag(null);
                      };
                      const lp = e.pointerType === 'touch' ? setTimeout(() => {
                        if (moved) return;
                        lpFired = true; // swallow the tap
                        const name = window.prompt(T('節奏點名稱'), rm.label || '');
                        if (name != null) {
                          const label = name.trim().slice(0, 48) || rm.label;
                          onCommitProject({ ...p, rhythmMarkers: (p.rhythmMarkers || []).map((x) => (x.id === rm.id ? { ...x, label } : x)) });
                        }
                      }, 600) : null;
                      const clearLp = () => { if (lp) clearTimeout(lp); };
                      el.addEventListener('pointermove', clearLpOnMove);
                      function clearLpOnMove(ev2) { if (Math.abs(ev2.clientX - x0) > 3) clearLp(); }
                      el.addEventListener('pointermove', mv);
                      el.addEventListener('pointerup', upFn);
                      el.addEventListener('pointercancel', upFn);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (!onCommitProject) return;
                      const name = window.prompt(T('節奏點名稱'), rm.label || '');
                      if (name == null) return;
                      const label = name.trim().slice(0, 48) || rm.label;
                      onCommitProject({ ...p, rhythmMarkers: (p.rhythmMarkers || []).map((x) => (x.id === rm.id ? { ...x, label } : x)) });
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (onCommitProject) {
                        onCommitProject({ ...p, rhythmMarkers: (p.rhythmMarkers || []).filter((x) => x.id !== rm.id) });
                      }
                    }}
                  >
                    <span className="ac-rhythm-name">{rm.label}</span>
                  </button>
                );
              })}
              {(p.bookmarks || []).map((bt) => (
                <button
                  key={bt}
                  type="button"
                  className="ac-bookmark"
                  style={{ left: bt * pxPerSec }}
                  title={`${T('時間軸書籤')} ${bt}s（${T('點擊跳轉 · 右鍵移除')}）`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.altKey) onRemoveBookmark?.('global', 'ruler', bt);
                    else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round(bt * FPS))));
                  }}
                  onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('global', 'ruler', bt); }}
                />
              ))}
              {(p.aiAnnotations || []).map((ann, idx) => (
                <button
                  key={ann.id}
                  type="button"
                  className={`ac-tl-ann-pin ${ann.status === 'resolved' ? 'is-resolved' : ''}`}
                  style={{ left: (ann.atSec || 0) * pxPerSec }}
                  title={`#${idx + 1} (${Number(ann.atSec || 0).toFixed(1)}s): ${ann.comment}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeekFrame(Math.max(0, Math.min(totalFrames - 1, Math.round((ann.atSec || 0) * FPS))));
                    onSelectAnnotation?.(ann);
                  }}
                >
                  {idx + 1}
                </button>
              ))}
              <div className="ac-ruler-head" style={{ left: playheadPx }} />
            </div>

            {tracks.map((tr) => {
              const st = tr.state||trackStates[tr.key] || {};
              return (
                <div
                  key={tr.key}
                  data-lane={tr.key}
                  data-pps={pxPerSec}
                  style={{ flex: `0 0 ${tr.height}px` }}
                  className={`ac-tl-lane ${tr.kindClass} ${dropPreview === tr.key ? 'drop-over' : ''} ${st.locked ? 'is-locked' : ''}`}
                  onPointerDown={(e) => {
                    if (!e.target.closest('.ac-tl-item, .ac-tl-seam-block, .ac-tl-seam-drop, .ac-kf-diamond, button')) {
                      onClearSelection?.();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropPreview(tr.key);
                    const pl = readDropPayload(e);
                    const kind = pl?.kind || null;
                    setDragKind(kind);
                    const sc = trackWrapRef.current;
                    const mouseX = sc ? Math.max(0, e.clientX - sc.getBoundingClientRect().left) : 0;
                    if ((kind === 'transition' || kind === 'transition-personal') && /^V\d+$/.test(tr.key)) {
                      setGhost(null);
                      const near = findNearestSeam(tr.key, mouseX, 240);
                      if (near) {
                        setSeamHoverIdx(near.next.idx);
                        const lbl = lookLabel(igTransitions, pl?.presetId) || pl?.label || T('轉場');
                        setSeamDragPreview({ clipIdx: near.next.idx, track: tr.key, cutX: near.cutX, presetId: pl?.presetId || '', label: lbl });
                      } else {
                        setSeamHoverIdx(null);
                        setSeamDragPreview(null);
                      }
                      return;
                    }
                    const at = Math.max(0, snap(mouseX / pxPerSec, -1, e.altKey));
                    const asset = media.find((m) => m.id === pl?.presetId);
                    if (kind === 'media' && asset && /^V\d+$/.test(tr.key)) {
                      const dur = (asset.still ? 4 : asset.duration) / (p.speed || 1);
                      setGhost({ ...dropPlan(p, Number(tr.key.slice(1)), at, dur), lane: tr.key, dur, label: asset.name || pl?.label || T('影片'), kind: 'media' });
                    } else if (kind === 'sfx') {
                      const targetAudioLane = /^A\d+$/.test(tr.key) ? tr.key : 'A1';
                      const dur = Math.max(0.4, Number(pl?.duration) || 3);
                      setGhost({ lane: targetAudioLane, at, dur, label: pl?.label || T('音訊'), kind: 'sfx', track: targetAudioLane, floating: true });
                    } else if (!pl && e.dataTransfer?.types?.includes('Files')) {
                      if (tr.key === 'T') {
                        setGhost({ lane: 'T', at: at > 0.2 ? at : 0, dur: 4, label: T('放開匯入 .SRT 字幕'), kind: 'caption' });
                      } else {
                        const targetAudioLane = /^A\d+$/.test(tr.key) ? tr.key : 'A1';
                        setGhost({ lane: targetAudioLane, at, dur: 2.5, label: T('放開匯入音訊至 ') + targetAudioLane, kind: 'sfx', track: targetAudioLane, floating: true });
                      }
                    } else if (pl && ['fx', 'mofast', 'extra', 'brand', 'caption'].includes(kind) && (tr.members || tr.key === 'FX' || tr.key === 'T' || /^V\d+$/.test(tr.key))) {
                      const dur = Math.max(0.5, Number(pl?.duration) || 3);
                      const targetLane = kind === 'caption' ? 'T' : tr.key;
                      setGhost({ lane: targetLane, at, dur, label: pl?.label || T('效果'), kind });
                    } else {
                      setGhost(null);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) {
                      setDropPreview(null);
                      setSeamHoverIdx(null);
                      setSeamDragPreview(null);
                      setGhost(null);
                    }
                  }}
                  onDrop={(e) => handleTrackDrop(e, tr.members?'FX':tr.key)}
                >
                  {ghost?.lane === tr.key && (
                    <div
                      className={`ac-drop-ghost ${ghost.kind === 'sfx' ? 'is-sfx' : ''} ${ghost.blocked ? 'is-blocked' : ''}`}
                      style={{ left: ghost.at * pxPerSec, width: Math.max(54, ghost.dur * pxPerSec) }}
                    >
                      <span className="ac-ghost-edge is-start">{fmtDropSec(ghost.at)}</span>
                      <span className="ac-ghost-lbl">
                        {ghost.blocked ? T('軌道已滿') : ghost.insert ? `V${ghost.track} · ${ghost.label || ''}` : (ghost.label || tr.key)}
                      </span>
                      <span className="ac-ghost-edge is-end">{fmtDropSec(ghost.at + ghost.dur)}</span>
                    </div>
                  )}

                  {tr.key === 'SK' && <ScreenKitLane p={p} pxPerSec={pxPerSec} commit={onCommitProject} isMobile={isMobile} onSeek={(sec) => onSeekFrame(Math.max(0, Math.min(totalFrames - 1, Math.round(sec * FPS))))} />}

                  {tr.componentId && (()=>{
                    const start=Math.min(...tr.members.map(l=>l.start)),end=Math.max(...tr.members.map(l=>l.start+l.duration));
                    return <button type="button" data-tl-key={tr.key} className="ac-tl-item fx ac-component-item"
                      style={{left:start*pxPerSec,width:Math.max(44,(end-start)*pxPerSec),top:3,height:tr.height-6}}
                      title={`${tr.label} · ${tr.members.length}`}
                      onPointerDown={e=>moveGroup(e,tr,start)}
                      onClick={e=>{if(isMobile||e.detail===0)enterGroup(tr)}}
                      onDoubleClick={()=>enterGroup(tr)}
                      onContextMenu={e=>{e.preventDefault();e.stopPropagation();setCtxMenu({x:e.clientX,y:e.clientY,items:[
                        {label:say(lang,'編輯組件','Edit component','컴포넌트 편집','コンポーネントを編集'),onClick:()=>enterGroup(tr)},
                        {label:unpackLabel,onClick:()=>unpack(tr.componentId)}
                      ]})}}>
                      <Icons.ChevronRight size={12}/><span>{tr.label}</span><b>{tr.members.length}</b>
                    </button>
                  })()}
                  {tr.filter &&
                    tr.members.map((l) => {
                      const subRow = 0;
                      const unitH = tr.height;
                      const topPx = subRow * unitH + 3;
                      const itemH = unitH - 6;
                      return (
                        <div
                          key={l.id}
                          data-subrow={subRow}
                          data-tl-key={`layer:${l.id}`}
                          title={l.label || T('濾鏡調色層')}
                          className={`ac-tl-item filter-adj ${multiSel.includes('layer:'+l.id)?'is-multi-selected':''} ${selectedLayerId === l.id ? 'selected' : ''} ${aiHighlight?.layerId === l.id ? 'ac-ai-touched' : ''}`}
                          style={{ left: l.start * pxPerSec, width: Math.max(44, l.duration * pxPerSec), top: topPx, bottom: 'auto', height: itemH }}
                          onPointerDown={(e) => startLayerDrag(e, l)}
                          onContextMenu={(e) => openLayerMenu(e, l)}
                        >
                          <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startLayerTrim(e, l, 'left')} />
                          <FilterItemPreview layer={l} />
                          <span className="ac-item-label">{l.hidden ? `${T('隱藏')} · ` : ''}{l.label || l.props?.look || T('濾鏡')}</span>
                          <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startLayerTrim(e, l, 'right')} />
                        </div>
                      );
                    })}

                  {tr.fx &&
                    tr.members.map((l) => {
                      const subRow = 0;
                      const topPx = 3;
                      const itemH = tr.height - 6;
                      return (
                        <div
                          key={l.id}
                          data-subrow={subRow}
                          data-tl-key={`layer:${l.id}`}
                          title={`${layerName(l, lang)} · ${layerPreviewText(l)}`}
                          className={`ac-tl-item fx ${l.hidden ? 'is-hidden-layer' : ''} ${selectedLayerId === l.id ? 'selected' : ''} ${multiSel.includes(`layer:${l.id}`) ? 'is-multi-selected' : ''} ${aiHighlight?.layerId === l.id ? 'ac-ai-touched' : ''}`}
                          style={{ left: l.start * pxPerSec, width: Math.max(44, l.duration * pxPerSec), top: topPx, bottom: 'auto', height: itemH }}
                          onPointerDown={(e) => startLayerDrag(e, l)}
                          onContextMenu={(e) => openLayerMenu(e, l)}
                        >
                          <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startLayerTrim(e, l, 'left')} />
                          {l.props?.v7?.lines?.length ? <TimelineLines layer={l} pxPerSec={pxPerSec} selected={selectedLayerId === l.id} onSave={(lines) => onUpdateLayer(l.id, { props: { ...l.props, v7: { ...l.props.v7, lines } } })} onSeek={(s) => onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round(s * FPS))))} /> : <FxItemPreview layer={l} captionFont={p.captionStyle?.font} />}
                          <span className="ac-item-label" hidden={Boolean(l.props?.v7?.lines?.length)}>{l.hidden ? `${T('切換顯示')} · ` : ''}{layerName(l, lang)}</span>
                          {l.behindPerson && <span className="ac-item-pill">{T('人物後')}</span>}
                          {renderKfDiamonds('layer', l.id, l.props?.keyframes, baseValuesForLayer(l), Math.max(0.2, Number(l.duration) || 3), Number(l.start) || 0)}
                          {(l.bookmarks || []).map((bm) => (
                            <button
                              key={`bm-${bm}`}
                              type="button"
                              className="ac-clip-bookmark"
                              style={{ left: `${Math.min(98, Math.max(2, (bm / Math.max(0.2, l.duration)) * 100))}%` }}
                              title={`${T('圖層書籤')} +${bm}s（${T('點擊跳轉 · 右鍵移除')}）`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (e.altKey) onRemoveBookmark?.('layer', l.id, bm);
                                else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((l.start + bm) * FPS))));
                              }}
                              onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('layer', l.id, bm); }}
                            />
                          ))}
                          <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startLayerTrim(e, l, 'right')} />
                        </div>
                      );
                    })}

                  {tr.isSubTrack &&
                    captionCues
                      .filter((cue) => (typeof cue.track === 'string' && /^T([2-6])?$/.test(cue.track.trim().toUpperCase()) ? cue.track.trim().toUpperCase() : 'T') === tr.key)
                      .map((cue) => (
                      <div
                        key={cue.id}
                        data-tl-key={`cue:${cue.id}`}
                        title={cue.text}
                        className={`ac-tl-item caption ${(cue.end - cue.start) * pxPerSec < 46 ? 'is-narrow' : ''} ${selectedCueId === cue.id ? 'selected' : ''} ${multiSel.includes(`cue:${cue.id}`) ? 'is-multi-selected' : ''} ${aiHighlight?.cueId === cue.id ? 'ac-ai-touched' : ''}`}
                        style={{ left: cue.start * pxPerSec, width: Math.max(22, (cue.end - cue.start) * pxPerSec - 1) }}
                        onPointerDown={(e) => startCueDrag(e, cue)}
                        onContextMenu={(e) => openCueMenu(e, cue)}
                      >
                        <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startCueTrim(e, cue, 'left')} />
                        <CaptionItemPreview cue={cue} style={captionStyleById[tr.key]} />
                        {(cue.bookmarks || []).map((bm) => (
                          <button
                            key={`bm-${bm}`}
                            type="button"
                            className="ac-clip-bookmark"
                            style={{ left: `${Math.min(98, Math.max(2, (bm / Math.max(0.2, cue.end - cue.start)) * 100))}%` }}
                            title={`${T('字幕書籤')} +${bm}s`}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (e.altKey) onRemoveBookmark?.('cue', cue.id, bm);
                              else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((cue.start + bm) * FPS))));
                            }}
                            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('cue', cue.id, bm); }}
                          />
                        ))}
                        <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startCueTrim(e, cue, 'right')} />
                      </div>
                    ))}

                  {positionedClips
                    .filter((c) => tr.key === 'V' + c.track)
                    .map(({ clip, idx, startSec, durSec, track }) => (
                      <div
                        key={clip.uid || `${clip.id}-${idx}`}
                        data-tl-key={`clip:${idx}`}
                        title={[mediaName(clip.id), ...badges(clip)].join(' · ')}
                        className={`ac-tl-item video ${durSec * pxPerSec < 84 ? 'is-short-clip' : ''} ${durSec * pxPerSec < 56 ? 'is-tiny-clip' : ''} ${curIndex === idx && !selectedLayerId && !selectedCueId && !selectedSeam ? 'selected' : ''} ${multiSel.includes(`clip:${idx}`) ? 'is-multi-selected' : ''} ${aiHighlight?.clipIndex === idx ? 'ac-ai-touched' : ''}`}
                        style={{ left: startSec * pxPerSec, width: Math.max(isMobile ? 42 : 48, durSec * pxPerSec) }}
                        onPointerDown={(e) => dragClip(e, { clip, idx, startSec, track, durSec })}
                        onContextMenu={(e) => openClipMenu(e, { clip, idx, startSec, track, durSec })}
                      >
                        <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startClipTrim(e, { clip, idx, startSec, track, durSec }, 'left')} />
                        <div
                          className="ac-clip-filmstrip"
                          style={{ backgroundImage: `url('/api/filmstrip/${encodeURIComponent(clip.id)}.jpg')` }}
                        />
                        <div className="ac-clip-scrim">
                          <div className="ac-clip-info">
                            <span className="ac-item-label" title={`${mediaName(clip.id)} (${durSec.toFixed(1)}s)`}><span className="ac-clip-name">{mediaName(clip.id)} </span>{durSec.toFixed(1)}s</span>
                            {!!badges(clip).length && (
                              <div className="ac-clip-badges">
                                {badges(clip).map((s) => (
                                  <span key={s} className="ac-item-pill">{s}</span>
                                ))}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            className="ac-tl-clip-del"
                            aria-label={t('remove')}
                            title={t('remove')}
                            onClick={(e) => { e.stopPropagation(); onRemoveClip(idx); }}
                          >
                            <Icons.Close size={11} />
                          </button>
                        </div>
                        {renderKfDiamonds('clip', idx, clip.keyframes, baseValuesForClip(clip), durSec, startSec)}
                        {(clip.bookmarks || []).filter((bm) => bm >= clip.start - 0.05 && bm <= clip.end + 0.05).map((bm) => {
                          const rate = clip.clipSpeed || p.speed || 1;
                          const localOff = (bm - clip.start) / rate;
                          const pct = Math.min(98, Math.max(2, (localOff / Math.max(0.1, durSec)) * 100));
                          return (
                            <button
                              key={`bm-${bm}`}
                              type="button"
                              className="ac-clip-bookmark"
                              style={{ left: `${pct}%` }}
                              title={`${T('素材書籤')} ${bm}s（${T('點擊跳轉 · 右鍵移除')}）`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (e.altKey) onRemoveBookmark?.('clip', idx, bm);
                                else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((startSec + localOff) * FPS))));
                              }}
                              onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('clip', idx, bm); }}
                            />
                          );
                        })}
                        <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startClipTrim(e, { clip, idx, startSec, track, durSec }, 'right')} />
                      </div>
                    ))}

                  {/^V\d+$/.test(tr.key) && (() => {
                    const laneClips = positionedClips.filter((c) => tr.key === 'V' + c.track).sort((a, b) => a.startSec - b.startSec);
                    const seamsOut = [];
                    for (let k = 0; k < laneClips.length - 1; k++) {
                      const prev = laneClips[k];
                      const next = laneClips[k + 1];
                      if (Math.abs((prev.startSec + prev.durSec) - next.startSec) >= 0.06) continue;
                      const cutX = next.startSec * pxPerSec;
                      const trId = next.clip.transition || (p.transition && p.transition !== 'cut' ? p.transition : '');
                      const hasSeam = (trId && trId !== 'cut') || next.clip.packSeam;
                      const transDur = Math.max(0.15, Math.min(2.0, Number(next.clip.transitionDuration ?? 0.45)));
                      const displayDur = seamResizeState?.clipIdx === next.idx ? seamResizeState.dur : transDur;
                      const isMagTarget = seamDragPreview?.track === tr.key && seamDragPreview.clipIdx === next.idx;
                      if (hasSeam || isMagTarget) {
                        const effDur = isMagTarget && !hasSeam ? 0.45 : displayDur;
                        const maxBlockW = Math.max(58, (prev.durSec + next.durSec) * pxPerSec * 0.88);
                        const blockW = Math.min(maxBlockW, Math.max(66, effDur * pxPerSec));
                        const seamLbl = isMagTarget
                          ? seamDragPreview.label
                          : (next.clip.packSeam?.label || lookLabel(igTransitions, trId));
                        const isSel = selectedSeam?.clipIdx === next.idx;
                        const isResizing = seamResizeState?.clipIdx === next.idx;
                        const compactMode = blockW < 92;
                        seamsOut.push(
                          <div
                            key={`seam-${next.idx}`}
                            data-seam-idx={next.idx}
                            role="button"
                            tabIndex={0}
                            className={`ac-tl-seam-block ${isSel ? 'selected' : ''} ${seamHoverIdx === next.idx || isMagTarget ? 'is-drag-over' : ''} ${isMagTarget && !hasSeam ? 'is-mag-preview' : ''} ${isResizing ? 'is-resizing' : ''} ${compactMode ? 'is-compact' : ''}`}
                            style={{ left: Math.max(0, cutX - blockW / 2), width: blockW }}
                            title={`${seamLbl} · ${effDur.toFixed(2)}s`}
                            onPointerDown={(ev) => ev.stopPropagation()}
                            onClick={(ev) => {
                              if (!hasSeam) return;
                              ev.stopPropagation();
                              onSelectSeam?.({ clipIdx: next.idx, prevIdx: prev.idx });
                              onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round(next.startSec * FPS))));
                            }}
                            onContextMenu={(ev) => {
                              if (!hasSeam) return;
                              ev.preventDefault();
                              ev.stopPropagation();
                              setCtxMenu({
                                x: ev.clientX,
                                y: ev.clientY,
                                items: [
                                  {
                                    label: T('轉場效果調整'),
                                    onClick: () => onSelectSeam?.({ clipIdx: next.idx, prevIdx: prev.idx }),
                                  },
                                  {
                                    label: T('移除轉場 (硬切)'),
                                    danger: true,
                                    onClick: () => onApplySeamTransition?.(next.idx, 'cut'),
                                  },
                                ],
                              });
                            }}
                            onDragOver={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              const pl = readDropPayload(ev);
                              setSeamHoverIdx(next.idx);
                              if (pl?.kind === 'transition' || pl?.kind === 'transition-personal') {
                                const lbl = lookLabel(igTransitions, pl.presetId) || pl.label || T('轉場');
                                setSeamDragPreview({ clipIdx: next.idx, track: tr.key, cutX, presetId: pl.presetId || '', label: lbl });
                              }
                            }}
                            onDragLeave={() => setSeamHoverIdx((cur) => (cur === next.idx ? null : cur))}
                            onDrop={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              setSeamHoverIdx(null);
                              setSeamDragPreview(null);
                              setDragKind(null);
                              const pl = readDropPayload(ev);
                              clearAlterDrag();
                              if (pl?.kind === 'transition' || pl?.kind === 'transition-personal') {
                                onApplySeamTransition?.(next.idx, pl.presetId);
                              }
                            }}
                          >
                            {hasSeam && (
                              <div
                                data-seam-resize="left"
                                className="ac-seam-edge left"
                                title={T('拖曳調整轉場時長')}
                                onPointerDown={(ev) => startSeamResize(ev, { clipIdx: next.idx, trId, prevDur: prev.durSec, nextDur: next.durSec, origDur: transDur, label: seamLbl }, 'left')}
                              />
                            )}
                            <div className="ac-seam-body">
                              <svg className="ac-seam-bowtie" width="13" height="12" viewBox="0 0 14 12" aria-hidden="true">
                                <path d="M1 1.5L6.5 6L1 10.5V1.5ZM13 1.5L7.5 6L13 10.5V1.5Z" fill="currentColor" opacity="0.92" />
                                <rect x="6.5" y="1" width="1" height="10" fill="#fff" opacity="0.7" />
                              </svg>
                              <span className="ac-seam-lbl">{seamLbl}</span>
                              <small className="ac-seam-dur">{effDur.toFixed(2)}s</small>
                            </div>
                            {hasSeam && (
                              <div
                                data-seam-resize="right"
                                className="ac-seam-edge right"
                                title={T('拖曳調整轉場時長')}
                                onPointerDown={(ev) => startSeamResize(ev, { clipIdx: next.idx, trId, prevDur: prev.durSec, nextDur: next.durSec, origDur: transDur, label: seamLbl }, 'right')}
                              />
                            )}
                            {isResizing && <span className="ac-seam-hud">{effDur.toFixed(2)}s</span>}
                          </div>
                        );
                      } else if (dragKind === 'transition' || dragKind === 'transition-personal') {
                        seamsOut.push(
                          <div
                            key={`seam-drop-${next.idx}`}
                            data-seam-idx={next.idx}
                            className={`ac-tl-seam-drop ${seamHoverIdx === next.idx ? 'is-over' : ''}`}
                            style={{ left: Math.max(0, cutX) }}
                            onDragOver={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              const pl = readDropPayload(ev);
                              setSeamHoverIdx(next.idx);
                              if (pl?.kind === 'transition' || pl?.kind === 'transition-personal') {
                                const lbl = lookLabel(igTransitions, pl.presetId) || pl.label || T('轉場');
                                setSeamDragPreview({ clipIdx: next.idx, track: tr.key, cutX, presetId: pl.presetId || '', label: lbl });
                              }
                            }}
                            onDragLeave={() => setSeamHoverIdx((cur) => (cur === next.idx ? null : cur))}
                            onDrop={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              setSeamHoverIdx(null);
                              setSeamDragPreview(null);
                              setDragKind(null);
                              const pl = readDropPayload(ev);
                              clearAlterDrag();
                              if (pl?.kind === 'transition' || pl?.kind === 'transition-personal') {
                                onApplySeamTransition?.(next.idx, pl.presetId);
                              }
                            }}
                          >
                            <Icons.Transition size={12} />
                          </div>
                        );
                      }
                    }
                    return seamsOut;
                  })()}

                  {positionedClips
                    .filter((c) => tr.key === 'A' + (c.clip.audioTrack || c.track) && !c.clip.detached)
                    .map((c) => {
                      const aAsset = media.find((m) => m.id === c.clip.id);
                      const wf = waveforms[c.clip.id];
                      const aDur = Math.max(0.5, wf?.duration || aAsset?.duration || c.durSec);
                      const isMuted = Boolean(c.clip.muted ?? p.muted ?? st.muted);
                      const audioVolKey = `clip-vol:${c.idx}`;
                      const isVolBusy = volPreview?.key === audioVolKey;
                      const volPct = isVolBusy ? volPreview.pct : gainToPct(c.clip.gainDb, isMuted);
                      const volLineBottom = Math.min(92, Math.max(8, volPct / 2));
                      return (
                        <div
                          key={'src' + c.idx}
                          data-tl-key={`clip:${c.idx}`}
                          className={`ac-tl-item audio ${curIndex === c.idx && !selectedLayerId && !selectedCueId && !selectedSeam ? 'selected' : ''} ${isMuted ? 'is-muted' : ''} ${isVolBusy ? 'is-vol-adjusting' : ''} ${volPct > 100 && !isMuted ? 'is-clipping' : ''} ${multiSel.includes(`clip:${c.idx}`) ? 'is-multi-selected' : ''}`}
                          style={{ left: c.startSec * pxPerSec, width: c.durSec * pxPerSec }}
                          onPointerDown={(e) => dragClip(e, c)}
                          onContextMenu={(e) => openClipMenu(e, c)}
                          title={T('與影像同步音軌（長按上下拉動或拖曳音量線可調音量）')}
                        >
                          <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startClipTrim(e, c, 'left')} />
                          {aAsset?.audio && (
                            <>
                              <div className="ac-vol-fill" style={{ height: `${Math.min(100, volPct / 2)}%` }} aria-hidden="true" />
                              <div className="ac-vol-unity" aria-hidden="true" />
                            </>
                          )}
                          {aAsset?.audio && wf?.peaks && (
                            <div className="ac-wave-scale" style={{ transform: `scaleY(${Math.max(0.08, Math.min(1.65, volPct / 100))})` }}>
                              <WaveformSvg
                                peaks={wf.peaks}
                                startFrac={c.clip.start / aDur}
                                endFrac={c.clip.end / aDur}
                              />
                            </div>
                          )}
                          <VolumeEnvelopeSvg curve={c.clip.volumeCurve} />
                          <FadeEnvelopeSvg fadeIn={c.clip.fadeIn} fadeOut={c.clip.fadeOut} durSec={c.durSec} />
                          {aAsset?.audio && (
                            <div
                              data-vol-line
                              role="slider"
                              aria-label={T('調整音軌音量')}
                              aria-valuemin={0}
                              aria-valuemax={200}
                              aria-valuenow={volPct}
                              className="ac-vol-line"
                              style={{ bottom: `${volLineBottom}%` }}
                              title={T('上下拖曳調音量 · 雙擊重設 100%')}
                              onPointerDown={(e) => {
                                if (e.button !== 0) return;
                                e.stopPropagation();
                                e.preventDefault();
                                onSelectCue?.('');
                                onSelectLayer('');
                                onSelectClip(c.idx);
                                startVolumeAdjust(e, {
                                  itemKey: audioVolKey,
                                  startPct: volPct,
                                  onCommit: (patch) => patchAt?.(c.idx, patch),
                                });
                              }}
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                patchAt?.(c.idx, { muted: false, gainDb: 0 });
                              }}
                            >
                              <span className="ac-vol-pill">{formatVolLabel(volPct)}</span>
                            </div>
                          )}
                          {aAsset?.audio && !isMuted && (
                            <>
                              <span
                                role="slider"
                                tabIndex={0}
                                aria-valuemin={0}
                                aria-valuemax={Math.round(c.durSec * 10) / 10}
                                aria-valuenow={Math.round((c.clip.fadeIn || 0) * 10) / 10}
                                className={`ac-fade-handle left ${(c.clip.fadeIn || 0) > 0.01 ? 'is-active' : ''}`}
                                style={{ left: `${Math.min(46, Math.max(4, (((c.clip.fadeIn || 0) / Math.max(0.2, c.durSec)) * 100)))}%` }}
                                title={T('拖曳調整聲音淡入')}
                                aria-label={T('拖曳調整聲音淡入')}
                                onPointerDown={(e) => startFadeDrag(e, 'clip', c.idx, 'left', c.durSec, c.clip.fadeIn)}
                              />
                              <span
                                role="slider"
                                tabIndex={0}
                                aria-valuemin={0}
                                aria-valuemax={Math.round(c.durSec * 10) / 10}
                                aria-valuenow={Math.round((c.clip.fadeOut || 0) * 10) / 10}
                                className={`ac-fade-handle right ${(c.clip.fadeOut || 0) > 0.01 ? 'is-active' : ''}`}
                                style={{ right: `${Math.min(46, Math.max(4, (((c.clip.fadeOut || 0) / Math.max(0.2, c.durSec)) * 100)))}%` }}
                                title={T('拖曳調整聲音淡出')}
                                aria-label={T('拖曳調整聲音淡出')}
                                onPointerDown={(e) => startFadeDrag(e, 'clip', c.idx, 'right', c.durSec, c.clip.fadeOut)}
                              />
                            </>
                          )}
                          {(c.clip.bookmarks || []).filter((bm) => bm >= c.clip.start - 0.05 && bm <= c.clip.end + 0.05).map((bm) => {
                            const rate = c.clip.clipSpeed || p.speed || 1;
                            const localOff = (bm - c.clip.start) / rate;
                            return (
                              <button
                                key={`abm-${bm}`}
                                type="button"
                                className="ac-clip-bookmark"
                                style={{ left: `${Math.min(98, Math.max(2, (localOff / Math.max(0.1, c.durSec)) * 100))}%` }}
                                title={`${T('素材書籤')} ${bm}s`}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (e.altKey) onRemoveBookmark?.('clip', c.idx, bm);
                                  else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((c.startSec + localOff) * FPS))));
                                }}
                                onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('clip', c.idx, bm); }}
                              />
                            );
                          })}
                          <span className="ac-item-label">
                            {aAsset?.audio ? (isMuted ? T('已靜音原聲') : T('原聲')) : T('無音軌')} · {mediaName(c.clip.id)}
                          </span>
                          <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startClipTrim(e, c, 'right')} />
                        </div>
                      );
                    })}

                  {sfxLayers
                    .filter((l) => (l.track || 'A1') === tr.key)
                    .map((l) => {
                      const wfKey = l.sourceMedia || l.presetId || l.filename;
                      const wf = wfKey ? waveforms[wfKey] : null;
                      const isMuted = Boolean(l.muted || l.hidden || st.muted);
                      const sfxSpdBadge = l.speedCurve?.enabled ? T('曲線變速') : (Number(l.sourceRate) && Number(l.sourceRate) !== 1 ? `${Number(l.sourceRate).toFixed(2).replace(/\.?0+$/, '')}×` : '');
                      const itemKey = `layer:${l.id}`;
                      const isVolBusy = volPreview?.key === itemKey;
                      const volPct = isVolBusy ? volPreview.pct : gainToPct(l.gainDb, isMuted);
                      const volLineBottom = Math.min(92, Math.max(8, volPct / 2));
                      return (
                        <div
                          key={l.id}
                          data-tl-key={itemKey}
                          className={`ac-tl-item audio ${selectedLayerId === l.id ? 'selected' : ''} ${multiSel.includes(itemKey) ? 'is-multi-selected' : ''} ${isMuted ? 'is-muted' : ''} ${isVolBusy ? 'is-vol-adjusting' : ''} ${volPct > 100 && !isMuted ? 'is-clipping' : ''}`}
                          style={{ left: l.start * pxPerSec, width: Math.max(42, l.duration * pxPerSec) }}
                          onPointerDown={(e) => startLayerDrag(e, l)}
                          onContextMenu={(e) => openLayerMenu(e, l)}
                          title={T('長按上下拉動或拖曳音量線可調音量 · 雙擊重設 100%')}
                        >
                          <div data-trim="left" className="ac-trim-handle left" onPointerDown={(e) => startLayerTrim(e, l, 'left')} />
                          <div className="ac-vol-fill" style={{ height: `${Math.min(100, volPct / 2)}%` }} aria-hidden="true" />
                          <div className="ac-vol-unity" aria-hidden="true" />
                          {wf?.peaks && (
                            <div className="ac-wave-scale" style={{ transform: `scaleY(${Math.max(0.08, Math.min(1.65, volPct / 100))})` }}>
                              <WaveformSvg peaks={wf.peaks} />
                            </div>
                          )}
                          <VolumeEnvelopeSvg curve={l.volumeCurve} />
                          <FadeEnvelopeSvg fadeIn={l.fadeIn} fadeOut={l.fadeOut} durSec={l.duration} />
                          <div
                            data-vol-line
                            role="slider"
                            aria-label={T('調整音樂音量')}
                            aria-valuemin={0}
                            aria-valuemax={200}
                            aria-valuenow={volPct}
                            className="ac-vol-line"
                            style={{ bottom: `${volLineBottom}%` }}
                            title={T('上下拖曳調音量 · 雙擊重設 100%')}
                            onPointerDown={(e) => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              e.preventDefault();
                              onSelectCue?.('');
                              onSelectLayer(l.id);
                              startVolumeAdjust(e, {
                                itemKey,
                                startPct: volPct,
                                onCommit: (patch) => onUpdateLayer(l.id, patch),
                              });
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              onUpdateLayer(l.id, { muted: false, gainDb: 0 });
                            }}
                          >
                            <span className="ac-vol-pill">{formatVolLabel(volPct)}</span>
                          </div>
                          {!isMuted && (
                            <>
                              <span
                                role="slider"
                                tabIndex={0}
                                aria-valuemin={0}
                                aria-valuemax={Math.round(Math.max(0.2, l.duration) * 10) / 10}
                                aria-valuenow={Math.round((l.fadeIn || 0) * 10) / 10}
                                className={`ac-fade-handle left ${(l.fadeIn || 0) > 0.01 ? 'is-active' : ''}`}
                                style={{ left: `${Math.min(46, Math.max(4, (((l.fadeIn || 0) / Math.max(0.2, l.duration)) * 100)))}%` }}
                                title={T('拖曳調整聲音淡入')}
                                aria-label={T('拖曳調整聲音淡入')}
                                onPointerDown={(e) => startFadeDrag(e, 'layer', l.id, 'left', Math.max(0.2, l.duration), l.fadeIn)}
                              />
                              <span
                                role="slider"
                                tabIndex={0}
                                aria-valuemin={0}
                                aria-valuemax={Math.round(Math.max(0.2, l.duration) * 10) / 10}
                                aria-valuenow={Math.round((l.fadeOut || 0) * 10) / 10}
                                className={`ac-fade-handle right ${(l.fadeOut || 0) > 0.01 ? 'is-active' : ''}`}
                                style={{ right: `${Math.min(46, Math.max(4, (((l.fadeOut || 0) / Math.max(0.2, l.duration)) * 100)))}%` }}
                                title={T('拖曳調整聲音淡出')}
                                aria-label={T('拖曳調整聲音淡出')}
                                onPointerDown={(e) => startFadeDrag(e, 'layer', l.id, 'right', Math.max(0.2, l.duration), l.fadeOut)}
                              />
                            </>
                          )}
                          <span className="ac-item-label">{isMuted ? `${T('靜音')} · ` : ''}{l.label || l.filename}</span>
                          {sfxSpdBadge && <span className="ac-item-pill">{sfxSpdBadge}</span>}
                          {(l.bookmarks || []).map((bm) => (
                            <button
                              key={`bm-${bm}`}
                              type="button"
                              className="ac-clip-bookmark"
                              style={{ left: `${Math.min(98, Math.max(2, (bm / Math.max(0.2, l.duration)) * 100))}%` }}
                              title={`${T('音軌書籤')} +${bm}s`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (e.altKey) onRemoveBookmark?.('layer', l.id, bm);
                                else onSeekFrame?.(Math.max(0, Math.min(totalFrames - 1, Math.round((l.start + bm) * FPS))));
                              }}
                              onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onRemoveBookmark?.('layer', l.id, bm); }}
                            />
                          ))}
                          <div data-trim="right" className="ac-trim-handle right" onPointerDown={(e) => startLayerTrim(e, l, 'right')} />
                        </div>
                      );
                    })}
                </div>
              );
            })}

            {ghost && !ghost.blocked && (
              <>
                <div className="ac-drop-guide is-start" style={{ left: ghost.at * pxPerSec }} aria-hidden="true">
                  <span className="ac-drop-guide-tag">{fmtDropSec(ghost.at)}</span>
                </div>
                <div className="ac-drop-guide is-end" style={{ left: (ghost.at + ghost.dur) * pxPerSec }} aria-hidden="true">
                  <span className="ac-drop-guide-tag">{fmtDropSec(ghost.at + ghost.dur)}</span>
                </div>
              </>
            )}
            {tlTool !== 'blade' && ghostX !== null && (
              <div className="ac-ghost-playhead" style={{ left: ghostX * pxPerSec }} aria-hidden="true">
                <span>{fmtDropSec(ghostX)}</span>
              </div>
            )}
            {tlTool === 'blade' && bladeX !== null && (
              <div className="ac-blade-line" style={{ left: bladeX * pxPerSec }} aria-hidden="true">
                <span>{fmtDropSec(bladeX)}</span>
              </div>
            )}
            <div className="ac-playhead" style={{ left: playheadPx }} aria-hidden="true" />
            <LiveTimelineOverlay pxPerSec={pxPerSec} lanes={tracks} ruler={RULER} height={totalHeight} />
          </div>
        </div>
      </div>

      {isMobile && (
        <div className="ac-mob-tl-zoom-bar" role="toolbar" aria-label={T('手機時間軸縮放')}>
          {!picking && !currentGroup && selectedFx && <button type="button" className="ac-mob-tl-zoom-btn is-pick" onClick={() => { setPicking(true); setMultiSel(['layer:' + selectedFx.id]); }}>{say(lang, '多選特效', 'Select effects', '효과 선택', '複数選択')}</button>}
          <button type="button" className="ac-mob-tl-zoom-btn" aria-label={T('縮小時間軸')} title={T('縮小時間軸')} onClick={() => setZoom?.((z) => Math.max(0.1, Number((z - 0.25).toFixed(2))))}>
            <Icons.Minus size={11} />
          </button>
          <button type="button" className="ac-mob-tl-zoom-btn is-fit" onClick={fitZoom}>
            {say(lang, '全覽', 'Fit', '맞춤', '全体')}
          </button>
          <button type="button" className="ac-mob-tl-zoom-btn" aria-label={T('放大時間軸')} title={T('放大時間軸')} onClick={() => setZoom?.((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}>
            <Icons.Plus size={11} />
          </button>
        </div>
      )}

      {trimTip && <div className="ac-trim-tip" style={{ left: trimTip.x, top: trimTip.y }}>{trimTip.text}</div>}
      {ctxMenu && <ContextMenu x={ctxMenu.x} y={ctxMenu.y} items={ctxMenu.items} onClose={() => setCtxMenu(null)} />}
    </section>
  );
}
