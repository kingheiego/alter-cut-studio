import React, { useEffect, useRef, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { createPortal } from 'react-dom';
import { V7PartOverlay, isV7Layer } from './V7PartOverlay.jsx';
import { clipTransform, placement } from '../edit-geometry.mjs';
import { visibleBox } from '../crop.mjs';
import { cx as cropText } from './crop-kit.mjs';
import { CropOverlay } from './CropOverlay.jsx';
import { clipSpeedOf, defaultCaptionStyle, normalizeCaptionStyle } from '../model.mjs';
import { captureStageAnnotationThumb } from '../stage-thumbnail.mjs';
import {
  buildClipCss,
  computeClipResize,
  computeLayerResize,
  computeLayerRotate,
  describeLayerHit,
  layerBoxesAt,
  recenterLayerPatch,
  snapVisualCenter,
} from '../canvas-geometry.mjs';
import { PinOverlay } from './PinOverlay.jsx';
import { canPinLayer, findTarget, hostsOf, mapFor, withFlat, hitPinned as hitTargetsAt, tx } from './pin-kit.mjs';
import { followsSpeech, withSpeech } from '../v7/index.mjs';

const clamp = (v, lo, hi, fallback = lo) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : fallback);
const round1 = (n) => Math.round(n * 10) / 10;
const ALL_HANDLES = ['t', 'r', 'b', 'l', 'tl', 'tr', 'bl', 'br'];
const CORNER_HANDLES = ['tl', 'tr', 'bl', 'br'];

function measureActiveTarget(doc, p, rect, target, sec = 0) {
  if (!doc || !rect || !target) return null;
  if (target.kind !== 'caption') {
    const t = target.kind === 'layer' ? { kind: 'layer', id: target.id } : { kind: 'clip', idx: target.idx };
    const map = mapFor(p, t, findTarget(p, t), sec, rect.width, rect.height);
    if (map) {
      const flat = withFlat(doc, () => measureBox(doc, p, rect, target));
      if (!flat) return flat;
      const roots = t.kind === 'layer' ? hostsOf(doc, t.id).map((h) => doc.getElementById(`${h.dataset.scid}-mv`)).filter(Boolean) : flat.roots;
      return { ...flat, roots, map };
    }
  }
  return measureBox(doc, p, rect, target);
}

const quadOfBox = (m) => [[m.x, m.y], [m.r, m.y], [m.r, m.b], [m.x, m.b]].map(([x, y]) => (m.map ? m.map.to(x, y) : { x, y }));
function screenBox(m) {
  if (!m?.map) return m;
  const q = quadOfBox(m), xs = q.map((v) => v.x), ys = q.map((v) => v.y);
  return { ...m, map: null, x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}

// 變形咗嘅元素：控制點要跟住斜咗嘅外框行
function placeHandles(el, m, left, top) {
  const on = Boolean(m?.map);
  el.classList.toggle('is-pinned', on);
  const nodes = el.querySelectorAll('[data-handle], [data-rotate-handle]');
  if (!on) { nodes.forEach((n) => { n.style.left = ''; n.style.top = ''; }); return; }
  const cx = (m.x + m.r) / 2, cy = (m.y + m.b) / 2;
  nodes.forEach((n) => {
    const k = n.dataset.handle;
    let at = m.map.to(k ? (k.includes('l') ? m.x : k.includes('r') ? m.r : cx) : cx, k ? (k.includes('t') ? m.y : k.includes('b') ? m.b : cy) : m.y - 28);
    if (!k && at.y < 8) at = m.map.to(cx, m.b + 28);
    n.style.left = `${at.x - left}px`;
    n.style.top = `${at.y - top}px`;
  });
  el.querySelector('.ac-gizmo-quad path')?.setAttribute('d', `M${quadOfBox(m).map((v) => `${v.x - left} ${v.y - top}`).join('L')}Z`);
}

function measureBox(doc, p, rect, target) {
  if (target.kind === 'layer') {
    const m = layerBoxesAt(doc, p, rect).find((n) => n.id === target.id);
    if (!m) return null;
    return { x: m.x, y: m.y, r: m.r, b: m.b, roots: m.roots, isFullCanvas: m.isFullCanvas };
  }
  if (target.kind === 'clip') {
    const vid = doc.getElementById(`v-${target.idx}`);
    if (!vid || vid.style.display === 'none') return null;
    const vr = vid.getBoundingClientRect();
    if (vr.width < 4 || vr.height < 4) return null;
    const full = { x: vr.left, y: vr.top, r: vr.right, b: vr.bottom };
    return { ...(p?.clips?.[target.idx]?.pin?.on ? full : visibleBox(vid)), vid, full };
  }
  if (target.kind === 'caption') {
    const cueEls = [...doc.querySelectorAll('.ac-cue-line')].filter((el) => !el.hidden);
    const el = cueEls.find((e) => e.dataset.cueId === target.cueId) || cueEls[0];
    if (!el) return null;
    const span = el.querySelector('span') || el;
    const r = span.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const stack = doc.querySelector('.ac-cue-stack');
    return { x: r.left, y: r.top, r: r.right, b: r.bottom, cueEl: el, stack };
  }
  return null;
}

export function CanvasControls({
  iframe,
  viewportRef,
  frameRef,
  canvasAspect = [540, 960],
  isMobile = false,
  compactStage = false,
  isFullscreen = false,
  playing = false,
  p,
  id,
  selectedCueId = '',
  multiSel = [],
  onToggleMultiSel,
  onBatchTransform,
  onClearSelection,
  select,
  onSelectCue,
  update,
  selectClip,
  patchAt,
  onPatchProject,
  ratios,
  onSnapGuides,
  onEditLayerText,
  onSeekSec = () => {},
  onEditCueText,
  media = [],
  curSecs = 0,
  annotateMode = false,
  annotations = [],
  onAddAnnotation,
  onSelectAnnotation,
  onPauseRequest,
  onTogglePlay,
  onHoverTargetChange,
  clearToken = 0,
  pinMode = null,
  cropMode = null,
  loupe = null,
}) {
  const box = useRef(null);
  const multiOverlayRef = useRef(null);
  const surface = useRef(null);
  const gesture = useRef(null);
  const tapRef = useRef(null);
  const explicitPickKeyRef = useRef('');

  const [activeClipIdx, setActiveClipIdx] = useState(null);
  const [batchHud, setBatchHud] = useState('');
  const [v7WholeSet, setV7Whole] = useState(false);
  useEffect(() => { setV7Whole(false); }, [id]);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [picker, setPicker] = useState(null);
  const [editPicker, setEditPicker] = useState(null);
  const [pickerHoverBox, setPickerHoverBox] = useState(null);
  const [composer, setComposer] = useState(null);
  const [savingThumb, setSavingThumb] = useState(false);
  const [hudText, setHudText] = useState('');
  const [overlapCount, setOverlapCount] = useState(0);
  const [cursorStyle, setCursorStyle] = useState('default');
  const composerInputRef = useRef(null);

  const selectedLayer = id ? (p.layers || []).find((l) => l.id === id) || null : null;
  const selectedCue = !selectedLayer && selectedCueId ? (p.captionCues || []).find((c) => c.id === selectedCueId) || null : null;
  const activeClip = !selectedLayer && !selectedCue && activeClipIdx !== null ? p.clips?.[activeClipIdx] || null : null;

  const activeTarget = selectedLayer
    ? { kind: 'layer', id: selectedLayer.id, layer: selectedLayer, key: `layer:${selectedLayer.id}` }
    : selectedCue
      ? { kind: 'caption', cueId: selectedCue.id, cue: selectedCue, key: `caption:${selectedCue.id}` }
      : activeClip
        ? { kind: 'clip', idx: activeClipIdx, clip: activeClip, key: `clip:${activeClipIdx}` }
        : null;

  const activeKey = activeTarget?.key || '';
  const v7Whole = v7WholeSet && !followsSpeech(selectedLayer);
  const v7Editing = isV7Layer(selectedLayer) && !v7Whole && multiSel.length <= 1;
  // 四角變形同裁剪都係獨佔畫布嘅模式
  const cropping = Boolean(cropMode?.session), pinning = Boolean(pinMode?.session) || cropping;
  const pinTarget = selectedLayer ? (canPinLayer(selectedLayer) ? { kind: 'layer', id: selectedLayer.id } : null) : activeClip ? { kind: 'clip', idx: activeClipIdx } : null;
  const canPin = Boolean(pinMode && pinTarget && multiSel.length <= 1);
  const measure = (doc, proj, rect, target) => measureActiveTarget(doc, proj, rect, target, curSecs);
  const latestRef = useRef({ activeTarget, p, multiSel, v7Editing, curSecs, pinning });
  latestRef.current = { activeTarget, p, multiSel, v7Editing, curSecs, pinning };
  useEffect(() => { if (pinning && (playing || annotateMode)) (cropping ? cropMode : pinMode).done(); }, [playing, annotateMode]);
  const canCrop = Boolean(cropMode && !selectedLayer && activeClip && !activeClip.mockup && multiSel.length <= 1);

  const activeLayerIsStretched = Boolean(
    selectedLayer &&
      Number.isFinite(Number(selectedLayer.scaleX)) &&
      Number.isFinite(Number(selectedLayer.scaleY)) &&
      Math.abs(selectedLayer.scaleX - selectedLayer.scaleY) >= 0.01
  );
  const activeClipIsStretched = Boolean(
    activeClip &&
      (Math.abs((activeClip.scaleX ?? 1) - (activeClip.scaleY ?? 1)) >= 0.01 ||
        Math.abs((activeClip.scaleX ?? 1) - 1) >= 0.01 ||
        Math.abs((activeClip.scaleY ?? 1) - 1) >= 0.01)
  );
  const canResetAspect = activeLayerIsStretched || activeClipIsStretched;
  const isEditableTextTarget = Boolean(
    (selectedLayer && describeLayerHit(selectedLayer, T).editableText) || selectedCue
  );

  useEffect(() => {
    if (id || selectedCueId) setActiveClipIdx(null);
  }, [id, selectedCueId]);

  useEffect(() => {
    if (activeClipIdx !== null && !p.clips?.[activeClipIdx]) setActiveClipIdx(null);
  }, [p.clips, activeClipIdx]);

  useEffect(() => {
    if (!clearToken) return;
    setActiveClipIdx(null);
    setEditPicker(null);
    setPickerHoverBox(null);
    explicitPickKeyRef.current = '';
  }, [clearToken]);

  useEffect(() => {
    if (explicitPickKeyRef.current && explicitPickKeyRef.current !== activeKey) {
      explicitPickKeyRef.current = '';
    }
  }, [activeKey]);

  useEffect(() => {
    if (playing) {
      setEditPicker(null);
      setPickerHoverBox(null);
    }
  }, [playing]);

  // Draw gizmo overlay tightly around activeTarget (Layer, Caption, or Video Clip) or multi-select boxes
  useEffect(() => {
    let raf;
    function draw() {
      const el = box.current;
      const mWrap = multiOverlayRef.current;
      const doc = iframe.current?.contentDocument;
      const rect = surface.current?.getBoundingClientRect();
      const { activeTarget: curTarget, p: curP, multiSel: curMulti, curSecs: curT, pinning: pinOn } = latestRef.current;
      const isMulti = curMulti && curMulti.length > 1;
      if (el) {
        if (!curTarget || pinOn || latestRef.current.v7Editing || isMulti || annotateMode || playing || !doc || !rect?.width) {
          el.hidden = true;
        } else {
          const raw = measureActiveTarget(doc, curP, rect, curTarget, curT);
          const m = screenBox(raw);
          if (!m) {
            el.hidden = true;
          } else {
            el.hidden = false;
            const left = curTarget.kind === 'clip' ? Math.max(-14, m.x) : m.x;
            const top = curTarget.kind === 'clip' ? Math.max(-14, m.y) : m.y;
            const right = curTarget.kind === 'clip' ? Math.min(rect.width + 14, m.r) : m.r;
            const bottom = curTarget.kind === 'clip' ? Math.min(rect.height + 14, m.b) : m.b;
            const width = Math.max(12, right - left);
            const height = Math.max(12, bottom - top);
            Object.assign(el.style, {
              left: left + 'px',
              top: top + 'px',
              width: width + 'px',
              height: height + 'px',
            });
            placeHandles(el, raw, left, top);
            el.classList.toggle('is-rot-bottom', top < 38);
            el.classList.toggle('is-bar-top', top >= 44 && bottom > rect.height - 46);
            el.classList.toggle('is-compact-w', width < 32);
            el.classList.toggle('is-compact-h', height < 30);
            el.classList.toggle('is-tiny-w', width < 15);
            el.classList.toggle('is-tiny-h', height < 15);
            el.classList.toggle('is-caption', curTarget.kind === 'caption');
          }
        }
      }
      if (mWrap) {
        if (!isMulti || annotateMode || playing || !doc || !rect?.width) {
          mWrap.hidden = true;
        } else {
          mWrap.hidden = false;
          const nodes = mWrap.querySelectorAll('.ac-multi-box');
          nodes.forEach((node) => {
            const tok = node.dataset.token || '';
            let target = null;
            if (tok.startsWith('layer:')) target = { kind: 'layer', id: tok.slice(6) };
            else if (tok.startsWith('clip:')) target = { kind: 'clip', idx: Number(tok.slice(5)) };
            else if (tok.startsWith('cue:')) target = { kind: 'caption', cueId: tok.slice(4) };
            const m = target ? screenBox(measureActiveTarget(doc, curP, rect, target, curT)) : null;
            if (!m) {
              node.style.display = 'none';
            } else {
              node.style.display = 'block';
              const l = target.kind === 'clip' ? Math.max(2, m.x) : m.x;
              const t = target.kind === 'clip' ? Math.max(2, m.y) : m.y;
              const r = target.kind === 'clip' ? Math.min(rect.width - 2, m.r) : m.r;
              const b = target.kind === 'clip' ? Math.min(rect.height - 2, m.b) : m.b;
              node.style.left = l + 'px';
              node.style.top = t + 'px';
              node.style.width = Math.max(12, r - l) + 'px';
              node.style.height = Math.max(12, b - t) + 'px';
            }
          });
        }
      }
      raf = requestAnimationFrame(draw);
    }
    if ((activeKey || multiSel.length > 1) && !annotateMode && !playing) draw();
    else {
      if (box.current) box.current.hidden = true;
      if (multiOverlayRef.current) multiOverlayRef.current.hidden = true;
    }
    return () => cancelAnimationFrame(raf);
  }, [activeKey, multiSel.length, annotateMode, playing, iframe]);

  // Compute overlap count at selected element center for quick layer switching
  useEffect(() => {
    // 冇揀嘢就唔好逐格更新：撳實方向鍵時會連環疊到 React 上限
    if (!activeKey || annotateMode || playing) {
      if (overlapCount) setOverlapCount(0);
      return;
    }
    const rafId = requestAnimationFrame(() => {
      const doc = iframe.current?.contentDocument;
      const rect = surface.current?.getBoundingClientRect();
      const { activeTarget: curTarget, p: curP } = latestRef.current;
      if (!doc || !rect?.width || !curTarget) return;
      const m = screenBox(measure(doc, curP, rect, curTarget));
      if (!m) {
        setOverlapCount(0);
        return;
      }
      const cx = clamp((m.x + m.r) / 2, 4, rect.width - 4);
      const cy = clamp((m.y + m.b) / 2, 4, rect.height - 4);
      const hits = hitTargetsAt(doc, curP, media, curSecs, cx, cy, rect, {
        includeNonSpatial: false,
        T,
        uiLang,
      });
      setOverlapCount(hits.length);
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeKey, curSecs, p, annotateMode, playing, iframe, media]);

  useEffect(() => {
    if (composer) {
      requestAnimationFrame(() => composerInputRef.current?.focus());
    }
  }, [composer]);

  useEffect(() => {
    if (!annotateMode) {
      setHoverInfo(null);
      setPicker(null);
      setComposer(null);
      setPickerHoverBox(null);
      onHoverTargetChange?.(null);
    } else {
      setEditPicker(null);
      setPickerHoverBox(null);
    }
  }, [annotateMode]);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key !== 'Escape' || latestRef.current.pinning) return;
      if (picker || composer || editPicker) {
        setPicker(null);
        setComposer(null);
        setEditPicker(null);
        setPickerHoverBox(null);
        return;
      }
      if (!annotateMode && latestRef.current.activeTarget) {
        select('');
        onSelectCue?.('');
        setActiveClipIdx(null);
        explicitPickKeyRef.current = '';
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [picker, composer, editPicker, annotateMode, select, onSelectCue]);

  // Alt + Arrow keys nudge selected canvas item without interfering with timeline frame stepping
  useEffect(() => {
    const onKey = (e) => {
      const { activeTarget: curTarget, p: curP } = latestRef.current;
      if (!curTarget || annotateMode || latestRef.current.pinning) return;
      if (!e.altKey || e.metaKey || e.ctrlKey) return;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (e.target.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      const step = e.shiftKey ? 2.5 : 0.5;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      if (curTarget.kind === 'layer') {
        const l = curTarget.layer;
        if (l.locked || curP.trackStates?.[l.track || 'FX']?.locked) return;
        const nextX = clamp(round1((l.x || 0) + dx), -250, 250, l.x || 0);
        const nextY = clamp(round1((l.y || 0) + dy), -250, 250, l.y || 0);
        update(l.id, { x: nextX, y: nextY });
      } else if (curTarget.kind === 'clip') {
        const c = curTarget.clip;
        if (curP.trackStates?.[`V${c.track || 1}`]?.locked) return;
        patchAt(curTarget.idx, {
          panX: clamp(round1((c.panX || 0) + dx), -200, 200, c.panX || 0),
          panY: clamp(round1((c.panY || 0) + dy), -200, 200, c.panY || 0),
        });
      } else if (curTarget.kind === 'caption' && dy) {
        const cs = normalizeCaptionStyle(curP.captionStyle || defaultCaptionStyle());
        onPatchProject?.({
          captionStyle: { ...cs, yPct: Math.round(clamp(cs.yPct + dy * 2, 8, 92, cs.yPct)) },
        });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [annotateMode, update, patchAt, onPatchProject]);

  const applyHitSelection = (h, { lockExplicit = false } = {}) => {
    if (!h) return;
    if (lockExplicit) explicitPickKeyRef.current = h.key;
    if (h.targetKind === 'caption') {
      setActiveClipIdx(null);
      select('');
      onSelectCue?.(h.targetId || '');
    } else if (h.targetKind === 'clip') {
      select('');
      onSelectCue?.('');
      if (Number.isInteger(h.clipIndex)) {
        setActiveClipIdx(h.clipIndex);
        selectClip(h.clipIndex);
      }
    } else if (h.layerId || h.targetId) {
      setActiveClipIdx(null);
      onSelectCue?.('');
      select(h.layerId || h.targetId);
    }
  };

  const openEditPickerAtTarget = (ev) => {
    if (editPicker) {
      setEditPicker(null);
      setPickerHoverBox(null);
      return;
    }
    const doc = iframe.current?.contentDocument;
    const rect = surface.current?.getBoundingClientRect();
    if (!doc || !rect || !activeTarget) return;
    const m = screenBox(measure(doc, p, rect, activeTarget));
    const x = m ? clamp((m.x + m.r) / 2, 6, rect.width - 6) : rect.width / 2;
    const y = m ? clamp((m.y + m.b) / 2, 6, rect.height - 6) : rect.height / 2;
    const hits = hitTargetsAt(doc, p, media, curSecs, x, y, rect, {
      includeNonSpatial: false,
      T,
      uiLang,
    });
    if (hits.length >= 2) {
      const btnRect = ev?.currentTarget?.getBoundingClientRect?.();
      const anchorRect = btnRect && btnRect.width > 0
        ? { left: btnRect.left, right: btnRect.right, top: btnRect.top, bottom: btnRect.bottom, width: btnRect.width }
        : m
          ? { left: rect.left + (m.x + m.r) / 2 - 44, right: rect.left + (m.x + m.r) / 2 + 44, top: rect.top + m.b + 4, bottom: rect.top + m.b + 26, width: 88 }
          : { left: rect.left + x - 44, right: rect.left + x + 44, top: rect.top + y, bottom: rect.top + y + 22, width: 88 };
      setEditPicker({ x, y, hits, rectW: rect.width, rectH: rect.height, anchorRect });
      setPickerHoverBox(null);
    }
  };

  const openAnnotationFlowAt = (clientX, clientY) => {
    const rect = surface.current?.getBoundingClientRect();
    const doc = iframe.current?.contentDocument;
    if (!rect || !doc) return;
    onPauseRequest?.();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const xPct = Math.round((Math.max(0, Math.min(rect.width, x)) / Math.max(1, rect.width)) * 1000) / 10;
    const yPct = Math.round((Math.max(0, Math.min(rect.height, y)) / Math.max(1, rect.height)) * 1000) / 10;
    const hits = hitTargetsAt(doc, p, media, curSecs, x, y, rect, {
      includeNonSpatial: true,
      T,
      uiLang,
    });

    if (hits.length >= 2) {
      setComposer(null);
      setPicker({ x, y, xPct, yPct, hits, atSec: Math.round(curSecs * 100) / 100, rectW: rect.width, rectH: rect.height });
      return;
    }

    const single = hits[0] || {
      key: `playhead:${curSecs.toFixed(2)}`,
      targetKind: 'playhead',
      targetId: '',
      badge: T('畫面位置'),
      targetLabel: `${T('播放頭')} ${curSecs.toFixed(1)}s`,
      rangeStart: Math.round(curSecs * 100) / 100,
      rangeEnd: Math.round((curSecs + 1.5) * 100) / 100,
      box: { x: Math.max(0, x - 36), y: Math.max(0, y - 24), r: Math.min(rect.width, x + 36), b: Math.min(rect.height, y + 24) },
      boxPct: {
        xPct: Math.max(0, xPct - 10),
        yPct: Math.max(0, yPct - 8),
        wPct: 20,
        hPct: 16,
      },
    };
    setPicker(null);
    setComposer({
      target: single,
      x,
      y,
      xPct,
      yPct,
      atSec: Math.round(curSecs * 100) / 100,
      rangeStart: single.rangeStart,
      rangeEnd: single.rangeEnd,
      comment: '',
      rectW: rect.width,
      rectH: rect.height,
    });
  };

  const down = (e) => {
    if (e.button !== 0 || pinning) return;
    if (e.target.closest('.ac-layer-picker-popover, .ac-annotation-composer, .ac-stage-pin, .ac-gizmo-edit-pill, .ac-gizmo-bar')) {
      return;
    }

    if (picker || composer || editPicker) {
      setPicker(null);
      setComposer(null);
      setEditPicker(null);
      setPickerHoverBox(null);
    }

    if (annotateMode) {
      e.preventDefault();
      openAnnotationFlowAt(e.clientX, e.clientY);
      return;
    }

    const rect = surface.current?.getBoundingClientRect();
    const doc = iframe.current?.contentDocument;
    if (!doc || !rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const scaleNode = e.target.closest('[data-handle]');
    const rotNode = e.target.closest('[data-rotate-handle]');

    // 1. Handle drag (resize corner/edge or rotate) on currently selected target
    if ((scaleNode || rotNode) && activeTarget) {
      const m = measure(doc, p, rect, activeTarget);
      if (!m) return;
      if (activeTarget.kind === 'layer') {
        const l = activeTarget.layer;
        if (l.locked || p.trackStates?.[l.track || 'FX']?.locked) return;
      } else if (activeTarget.kind === 'clip') {
        if (p.trackStates?.[`V${activeTarget.clip.track || 1}`]?.locked) return;
      } else if (activeTarget.kind === 'caption') {
        if (p.trackStates?.T?.locked) return;
      }
      // Ctrl／Cmd 拖角點：直接入四角變形，同 Photoshop 一樣
      const corner = scaleNode?.dataset.handle;
      if ((e.ctrlKey || e.metaKey) && canPin && CORNER_HANDLES.includes(corner)) {
        e.preventDefault();
        pinMode.open(pinTarget, { corner, pointerId: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' });
        return;
      }
      surface.current.focus({ preventScroll: true });
      const mid = m.full || m, cx = (mid.x + mid.r) / 2, cy = (mid.y + mid.b) / 2;
      gesture.current = {
        mode: rotNode ? 'rotate' : 'scale',
        handle: scaleNode?.dataset.handle || '',
        x: e.clientX,
        y: e.clientY,
        rect,
        activeTarget,
        layer: activeTarget.kind === 'layer' ? activeTarget.layer : null,
        clip: activeTarget.kind === 'clip' ? activeTarget.clip : null,
        idx: activeTarget.kind === 'clip' ? activeTarget.idx : -1,
        vid: m.vid || null,
        roots: m.roots || [],
        stack: m.stack || null,
        box: { x: m.x, y: m.y, r: m.r, b: m.b, full: m.full },
        cx,
        cy,
        map: m.map || null,
        startAngle: m.map ? Math.atan2(m.map.from(x, y).y - cy, m.map.from(x, y).x - cx) : Math.atan2(y - cy, x - cx),
        moved: true,
        clickHits: [],
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    // 2. Canvas click / drag hit-testing in true z-order
    const hits = hitTargetsAt(doc, p, media, curSecs, x, y, rect, {
      includeNonSpatial: false,
      T,
      uiLang,
    });
    const unlockedHits = hits.filter((h) => !h.locked);
    const touchEvent = isMobile || e.pointerType === 'touch';

    if (!unlockedHits.length) {
      if (hits.length) {
        setEditPicker({ x, y, hits, rectW: rect.width, rectH: rect.height });
        return;
      }
      if (touchEvent) {
        tapRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, hadSelected: Boolean(activeTarget || multiSel.length) };
        return;
      }
      select('');
      onSelectCue?.('');
      setActiveClipIdx(null);
      explicitPickKeyRef.current = '';
      onClearSelection?.();
      return;
    }

    const tokenForHit = (h) => {
      if (!h) return '';
      if (h.targetKind === 'layer' || h.layerId) return `layer:${h.layerId || h.targetId}`;
      if (h.targetKind === 'clip') return `clip:${h.clipIndex}`;
      if (h.targetKind === 'caption') return `cue:${h.targetId}`;
      return '';
    };

    const topUnlocked = unlockedHits[0];
    const activeUnlocked = activeKey ? unlockedHits.find((h) => h.key === activeKey) : null;
    const chosen =
      activeUnlocked &&
      (explicitPickKeyRef.current === activeKey || topUnlocked.key === activeKey || topUnlocked.isFullCanvas)
        ? activeUnlocked
        : topUnlocked;

    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      const tok = tokenForHit(chosen);
      if (tok && onToggleMultiSel) {
        surface.current.focus({ preventScroll: true });
        onToggleMultiSel(tok);
        e.preventDefault();
        return;
      }
    }

    // If multi-selection is active and user drags an already-selected item (or non-clip layer), move all together!
    const chosenTok = tokenForHit(chosen);
    if (multiSel.length > 1 && chosenTok && multiSel.includes(chosenTok)) {
      surface.current.focus({ preventScroll: true });
      gesture.current = {
        mode: 'batch-move',
        x: e.clientX,
        y: e.clientY,
        rect,
        moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    // Mobile quick tap on blank/single background clip toggles play/pause or deselects
    const onlyBackgroundClip =
      unlockedHits.filter((h) => h.targetKind !== 'filter').length === 1 && unlockedHits[0].targetKind === 'clip' && hits.filter((h) => h.targetKind !== 'filter').length <= 1;
    if (touchEvent && onlyBackgroundClip && activeKey !== unlockedHits[0].key) {
      tapRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, hadSelected: Boolean(activeTarget || multiSel.length) };
      return;
    }

    if (chosen.key !== explicitPickKeyRef.current) {
      explicitPickKeyRef.current = '';
    }

    surface.current.focus({ preventScroll: true });
    applyHitSelection(chosen);
    if (isV7Layer((p.layers || []).find((l) => l.id === chosen.layerId)) && !v7Whole) {
      // 第一下撳落 v7 效果就直接揀中嗰件元素
      const layerId = chosen.layerId;
      setTimeout(() => window.dispatchEvent(new CustomEvent('ac-v7-tap', { detail: { layerId, x, y } })), 30);
      return;
    }
    if (chosen.targetKind === 'filter') return; // grade layers are selected, never dragged

    const chosenTarget =
      chosen.targetKind === 'caption'
        ? { kind: 'caption', cueId: chosen.targetId, cue: (p.captionCues || []).find((c) => c.id === chosen.targetId) || { id: chosen.targetId }, key: chosen.key }
        : chosen.targetKind === 'clip'
          ? { kind: 'clip', idx: chosen.clipIndex, clip: p.clips?.[chosen.clipIndex], key: chosen.key }
          : { kind: 'layer', id: chosen.layerId || chosen.targetId, layer: (p.layers || []).find((l) => l.id === (chosen.layerId || chosen.targetId)), key: chosen.key };

    const freshBox = measure(doc, p, rect, chosenTarget) || {
      x: chosen.box.x,
      y: chosen.box.y,
      r: chosen.box.r,
      b: chosen.box.b,
      roots: [],
    };

    gesture.current = {
      mode: 'move',
      handle: '',
      x: e.clientX,
      y: e.clientY,
      rect,
      activeTarget: chosenTarget,
      layer: chosenTarget.kind === 'layer' ? chosenTarget.layer : null,
      clip: chosenTarget.kind === 'clip' ? chosenTarget.clip : null,
      idx: chosenTarget.kind === 'clip' ? chosenTarget.idx : -1,
      vid: freshBox.vid || doc.getElementById(`v-${chosenTarget.idx}`) || null,
      roots: freshBox.roots || [],
      stack: freshBox.stack || doc.querySelector('.ac-cue-stack') || null,
      box: { x: freshBox.x, y: freshBox.y, r: freshBox.r, b: freshBox.b, full: freshBox.full },
      cx: (freshBox.x + freshBox.r) / 2,
      cy: (freshBox.y + freshBox.b) / 2,
      moved: false,
      clickX: x,
      clickY: y,
      clickHits: hits,
      map: freshBox.map || null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const move = (e) => {
    const g = gesture.current;
    if (!g) {
      const rect = surface.current?.getBoundingClientRect();
      const doc = iframe.current?.contentDocument;
      if (!rect || !doc) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (!annotateMode || picker || composer) {
        if (!annotateMode && hoverInfo) {
          setHoverInfo(null);
          onHoverTargetChange?.(null);
        }
        if (!annotateMode) {
          if (e.target.closest('[data-handle], [data-rotate-handle]')) {
            setCursorStyle('');
          } else {
            const hoverHits = hitTargetsAt(doc, p, media, curSecs, x, y, rect, {
              includeNonSpatial: false,
              T,
              uiLang,
            });
            const hasUnlocked = hoverHits.some((h) => !h.locked);
            setCursorStyle(hasUnlocked ? 'move' : hoverHits.length ? 'not-allowed' : 'default');
          }
        }
        return;
      }

      if (e.target.closest('.ac-stage-pin')) return;
      const hits = hitTargetsAt(doc, p, media, curSecs, x, y, rect, {
        includeNonSpatial: true,
        T,
        uiLang,
      });
      const primary = hits[0] || null;
      if (primary) {
        setHoverInfo({ primary, hits, x, y });
        onHoverTargetChange?.(primary);
      } else {
        setHoverInfo(null);
        onHoverTargetChange?.(null);
      }
      return;
    }

    let dx = e.clientX - g.x;
    let dy = e.clientY - g.y;
    if (!g.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      g.moved = true;
      setEditPicker(null);
      setPickerHoverBox(null);
    }

    let pointer = { x: e.clientX - g.rect.left, y: e.clientY - g.rect.top };
    if (g.map) {
      if (g.mode === 'move' && e.shiftKey) { g.lock ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (g.lock === 'x') dy = 0; else dx = 0; } else g.lock = null;
      const from = { x: g.x - g.rect.left, y: g.y - g.rect.top }, a = g.map.from(from.x, from.y), b = g.map.from(from.x + dx, from.y + dy);
      pointer = g.map.from(pointer.x, pointer.y);
      dx = b.x - a.x; dy = b.y - a.y;
    }

    if (g.mode === 'batch-move') {
      if (e.shiftKey) {
        g.axis ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (g.axis === 'x') dy = 0;
        else dx = 0;
      } else {
        g.axis = null;
      }
      const rx = round1((100 * dx) / g.rect.width);
      const ry = round1((100 * dy) / g.rect.height);
      g.batchDelta = { dx: rx, dy: ry };
      setBatchHud(`ΔX ${rx > 0 ? '+' : ''}${rx}% · ΔY ${ry > 0 ? '+' : ''}${ry}%`);
      if (multiOverlayRef.current) {
        multiOverlayRef.current.querySelectorAll('.ac-multi-box').forEach((n) => {
          n.style.transform = `translate(${dx}px, ${dy}px)`;
        });
      }
      return;
    }

    if (g.layer) {
      const l = g.layer;
      if (g.mode === 'rotate') {
        const res = computeLayerRotate({
          pointer,
          center: { x: g.cx, y: g.cy },
          startAngle: g.startAngle,
          stageW: g.rect.width,
          stageH: g.rect.height,
          layer: l,
          shiftKey: e.shiftKey,
        });
        g.patch = { x: res.x, y: res.y, rotate: res.rotate };
        setHudText(res.hudText);
      } else if (g.mode === 'scale') {
        const res = computeLayerResize({
          handle: g.handle,
          pointer,
          box: g.box,
          stageW: g.rect.width,
          stageH: g.rect.height,
          layer: l,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
        });
        g.patch = {
          x: res.x,
          y: res.y,
          scale: res.scale,
          scaleX: res.scaleX,
          scaleY: res.scaleY,
        };
        setHudText(res.hudText);
      } else {
        if (e.shiftKey && !g.map) {
          g.axis ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (g.axis === 'x') dy = 0;
          else dx = 0;
        } else {
          g.axis = null;
        }
        const snapped = snapVisualCenter({
          box: g.box,
          dx,
          dy,
          stageW: g.rect.width,
          stageH: g.rect.height,
          altKey: e.altKey || Boolean(g.map),
        });
        dx = snapped.dx;
        dy = snapped.dy;
        onSnapGuides?.({ x: snapped.snapX, y: snapped.snapY });
        const rx = (100 * dx) / g.rect.width;
        const ry = (100 * dy) / g.rect.height;
        const nx = clamp(round1((l.x || 0) + rx), -250, 250, l.x || 0);
        const ny = clamp(round1((l.y || 0) + ry), -250, 250, l.y || 0);
        g.patch = { x: nx, y: ny };
        setHudText(`X ${nx}% · Y ${ny}%`);
      }

      const v = { ...l, ...g.patch };
      const sx = Number.isFinite(Number(v.scaleX)) ? v.scaleX : (v.scale || 1);
      const sy = Number.isFinite(Number(v.scaleY)) ? v.scaleY : (v.scale || 1);
      const scCss = Math.abs(sx - sy) < 0.001 ? `scale(${sx})` : `scale(${sx},${sy})`;
      g.roots.forEach((root) => {
        if (root) root.style.transform = `translate(${v.x || 0}%,${v.y || 0}%) rotate(${v.rotate || 0}deg) ${scCss}`;
      });
    } else if (g.clip) {
      const c = g.clip;
      if (g.mode === 'rotate') {
        const ang = Math.atan2(pointer.y - g.cy, pointer.x - g.cx);
        let nextRot = (c.rotate || 0) + ((ang - g.startAngle) * 180) / Math.PI;
        if (e.shiftKey) nextRot = Math.round(nextRot / 15) * 15;
        while (nextRot > 180) nextRot -= 360;
        while (nextRot < -180) nextRot += 360;
        nextRot = clamp(round1(nextRot), -180, 180, c.rotate || 0);
        g.patch = { rotate: nextRot };
        setHudText(`${Math.round(nextRot)}°`);
      } else if (g.mode === 'scale') {
        const res = computeClipResize({
          handle: g.handle,
          pointer,
          box: g.box,
          stageW: g.rect.width,
          stageH: g.rect.height,
          clip: c,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
        });
        g.patch = {
          panX: res.panX,
          panY: res.panY,
          zoom: res.zoom,
          scaleX: res.scaleX,
          scaleY: res.scaleY,
        };
        setHudText(res.hudText);
      } else {
        if (e.shiftKey && !g.map) {
          g.axis ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (g.axis === 'x') dy = 0;
          else dx = 0;
        } else {
          g.axis = null;
        }
        const snapped = snapVisualCenter({
          box: g.box,
          dx,
          dy,
          stageW: g.rect.width,
          stageH: g.rect.height,
          altKey: e.altKey || Boolean(g.map),
        });
        dx = snapped.dx;
        dy = snapped.dy;
        onSnapGuides?.({ x: snapped.snapX, y: snapped.snapY });
        const rx = (100 * dx) / g.rect.width;
        const ry = (100 * dy) / g.rect.height;
        const px = clamp(round1((c.panX || 0) + rx), -200, 200, c.panX || 0);
        const py = clamp(round1((c.panY || 0) + ry), -200, 200, c.panY || 0);
        g.patch = { panX: px, panY: py };
        setHudText(`X ${px}% · Y ${py}%`);
      }

      const nextClip = { ...c, ...g.patch };
      const css = buildClipCss(nextClip, ratios[c.id], g.rect.width / g.rect.height);
      const propsMap = Object.fromEntries(
        css
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => {
            const idx = s.indexOf(':');
            return idx > 0 ? [s.slice(0, idx).trim(), s.slice(idx + 1).trim()] : null;
          })
          .filter(Boolean)
      );
      for (const elt of [g.vid, iframe.current.contentDocument.getElementById(`p-${g.idx}`)].filter(Boolean)) {
        Object.assign(elt.style, propsMap);
      }
    } else if (g.activeTarget?.kind === 'caption') {
      const cs = normalizeCaptionStyle(p.captionStyle || defaultCaptionStyle());
      if (g.mode === 'scale') {
        const ax = e.altKey ? g.cx : g.handle.includes('l') ? g.box.r : g.box.x;
        const ay = e.altKey ? g.cy : g.handle.includes('t') ? g.box.b : g.box.y;
        const hx = g.handle.includes('l') ? g.box.x : g.box.r;
        const hy = g.handle.includes('t') ? g.box.y : g.box.b;
        const vx = hx - ax;
        const vy = hy - ay;
        const k = clamp(((pointer.x - ax) * vx + (pointer.y - ay) * vy) / Math.max(16, vx * vx + vy * vy), 0.3, 3, 1);
        const nextSizePct = Math.round(clamp(cs.sizePct * k, 60, 180, cs.sizePct));
        g.captionPatch = { ...cs, sizePct: nextSizePct };
        setHudText(`${nextSizePct}%`);
        if (g.stack) {
          const [w, h] = canvasAspect;
          const baseSize = Math.max(12, Math.min(w * 0.055, h * 0.085));
          g.stack.style.fontSize = `${Math.round(baseSize * (nextSizePct / 100))}px`;
        }
      } else {
        const ry = (100 * dy) / g.rect.height;
        const nextY = Math.round(clamp(cs.yPct + ry, 8, 92, cs.yPct));
        g.captionPatch = { ...cs, yPct: nextY };
        setHudText(`Y ${nextY}%`);
        if (g.stack) g.stack.style.top = `${nextY}%`;
      }
    }
  };

  const end = (e) => {
    const tap = tapRef.current;
    if (tap && (!e || tap.id === e.pointerId)) {
      tapRef.current = null;
      if (e && e.type !== 'pointercancel' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) {
        if (tap.hadSelected) {
          select('');
          onSelectCue?.('');
          setActiveClipIdx(null);
          explicitPickKeyRef.current = '';
          onClearSelection?.();
        } else {
          onTogglePlay?.();
        }
      }
      return;
    }

    const g = gesture.current;
    gesture.current = null;
    setHudText('');
    setBatchHud('');
    onSnapGuides?.({ x: false, y: false });
    if (multiOverlayRef.current) {
      multiOverlayRef.current.querySelectorAll('.ac-multi-box').forEach((n) => { n.style.transform = ''; });
    }
    if (!g) return;

    if (!g.moved) {
      return;
    }

    if (g.mode === 'batch-move' && g.batchDelta) {
      onBatchTransform?.(g.batchDelta);
      return;
    }

    if (g.layer && g.patch) {
      update(g.layer.id, g.patch);
    } else if (g.clip && g.patch) {
      patchAt(g.idx, g.patch);
    } else if (g.captionPatch) {
      onPatchProject?.({ captionStyle: g.captionPatch });
    }
  };

  const resetActiveAspect = (e) => {
    e.stopPropagation();
    if (selectedLayer) {
      const s = clamp(Number(selectedLayer.scale ?? 1), 0.1, 6, 1);
      const doc = iframe.current?.contentDocument;
      const rect = surface.current?.getBoundingClientRect();
      const recentered = withFlat(doc, () => recenterLayerPatch({
        doc,
        stageRect: rect,
        layer: selectedLayer,
        nextScale: s,
        nextScaleX: undefined,
        nextScaleY: undefined,
      }));
      update(selectedLayer.id, {
        x: recentered.x,
        y: recentered.y,
        scale: s,
        scaleX: undefined,
        scaleY: undefined,
      });
    } else if (activeClip && activeClipIdx !== null) {
      const tr = clipTransform(activeClip);
      const nextZoom = clamp(Math.round(tr.zoom * ((tr.scaleX + tr.scaleY) / 2) * 100) / 100, 0.1, 5, tr.zoom);
      patchAt(activeClipIdx, { zoom: nextZoom, scaleX: 1, scaleY: 1 });
    }
  };

  const saveComposer = async () => {
    if (!composer || !composer.comment.trim() || savingThumb) return;
    setSavingThumb(true);
    try {
      const t = composer.target;
      const annId = `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const surfRect = surface.current?.getBoundingClientRect();
      const shot = captureStageAnnotationThumb({
        iframe: iframe.current,
        surfaceRect: surfRect,
        canvasAspect,
        targetBoxPct: t.boxPct,
        xPct: composer.xPct,
        yPct: composer.yPct,
      });

      const activeEntries = placement(p)
        .filter((e) => !e.clip.hidden && !p.trackStates?.[`V${e.track}`]?.hidden)
        .filter((e) => composer.atSec >= e.at - 0.04 && composer.atSec <= e.at + e.duration + 0.04)
        .sort((a, b) => b.track - a.track || b.idx - a.idx);
      const topEntry = (Number.isInteger(t.clipIndex) ? activeEntries.find((e) => e.idx === t.clipIndex) : null) || activeEntries[0] || null;
      const mediaTimeSec = topEntry
        ? Math.max(0, (Number(topEntry.clip.start) || 0) + Math.max(0, composer.atSec - topEntry.at) * clipSpeedOf(topEntry.clip, p))
        : composer.atSec;

      let thumbUrl = '';
      try {
        const up = await fetch('/api/annotation-thumb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: annId,
            dataUrl: shot.dataUrl,
            hadVideoFrame: shot.hadVideoFrame,
            mediaId: topEntry?.clip?.id || '',
            mediaTimeSec,
          }),
        });
        const j = await up.json().catch(() => ({}));
        if (up.ok && j.thumbUrl) thumbUrl = j.thumbUrl;
      } catch {}

      onAddAnnotation?.({
        id: annId,
        atSec: composer.atSec,
        rangeStart: Number(composer.rangeStart) || composer.atSec,
        rangeEnd: Math.max(Number(composer.rangeStart) || 0, Number(composer.rangeEnd) || composer.atSec + 1),
        xPct: composer.xPct,
        yPct: composer.yPct,
        box: t.boxPct,
        targetKind: t.targetKind,
        targetId: t.targetId || '',
        clipIndex: t.clipIndex,
        targetLabel: `${t.badge}：${t.targetLabel}`,
        ...(thumbUrl ? { thumbUrl } : {}),
        comment: composer.comment.trim(),
      });
      setComposer(null);
    } finally {
      setSavingThumb(false);
    }
  };

  const visiblePins = (annotations || []).filter(
    (a) => a.status !== 'resolved' && curSecs >= (a.rangeStart ?? a.atSec) - 0.15 && curSecs <= (a.rangeEnd ?? a.atSec + 1) + 0.15
  );

  const showHover = Boolean(annotateMode && !picker && !composer && hoverInfo?.primary);
  const hoverBox = hoverInfo?.primary?.box;
  const activeTargetBox = composer?.target?.box || picker?.hits?.[0]?.box || null;

  const sidePopoverStyle = (popWidth = 248, popHeight = 250, anchorX = 120, anchorY = 120) => {
    const vp = viewportRef?.current?.getBoundingClientRect();
    const fr = (frameRef?.current || surface.current)?.getBoundingClientRect();
    if (isMobile) {
      return {
        position: 'fixed',
        left: '8px',
        right: '8px',
        width: 'auto',
        maxWidth: 'none',
        bottom: 'calc(64px + env(safe-area-inset-bottom))',
        top: 'auto',
        maxHeight: 'calc(100dvh - 140px - env(safe-area-inset-bottom))',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        zIndex: 9992,
      };
    }
    if (!vp || !fr) {
      return { left: `${Math.max(8, anchorX)}px`, top: `${Math.max(8, anchorY)}px` };
    }
    const rightSpace = vp.right - fr.right;
    const leftAvail = fr.left - vp.left - 62;
    const minFit = 164; // 1440×900 開直片時，畫面旁邊只得約 180px；窄少少都好過遮住條片
    let width = popWidth;
    let left;
    if (rightSpace >= popWidth + 8) {
      left = fr.right - vp.left + 6;
    } else if (leftAvail >= popWidth + 8) {
      left = fr.left - vp.left - popWidth - 6;
    } else if (rightSpace >= minFit) {
      width = Math.floor(rightSpace - 8);
      left = fr.right - vp.left + 6;
    } else if (leftAvail >= minFit) {
      width = Math.floor(leftAvail - 8);
      left = fr.left - vp.left - width - 6;
    } else {
      width = Math.min(popWidth, Math.max(180, vp.width - 20));
      left = Math.max(10, Math.min(vp.width - width - 10, fr.left - vp.left + anchorX));
    }
    const desiredTop = fr.top - vp.top + anchorY - 40;
    const top = Math.max(10, Math.min(Math.max(10, vp.height - popHeight - 10), desiredTop));
    // 畫面細時唔好超出可見範圍：限制最高高度，入面可以上下捲動。
    const maxH = Math.max(140, Math.min(vp.height, window.innerHeight - vp.top) - top - 10);
    return { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${width}px`, maxHeight: `${Math.round(maxH)}px`, overflowY: 'auto', overscrollBehavior: 'contain' };
  };

  const editPickerStyle = (ep) => {
    if (typeof window === 'undefined') return {};
    const vp = viewportRef?.current?.getBoundingClientRect();
    const a = ep?.anchorRect;
    const popW = Math.min(232, Math.max(186, window.innerWidth - 16));
    const popH = Math.min(212, 42 + (ep?.hits?.length || 2) * 34);
    const cx = a ? (a.left + a.right) / 2 : (vp ? vp.left + vp.width / 2 : window.innerWidth / 2);
    const left = Math.round(Math.max(8, Math.min(window.innerWidth - popW - 8, cx - popW / 2)));
    const maxBottom = Math.min(window.innerHeight - 10, vp ? vp.bottom : window.innerHeight - 10);
    const belowTop = (a ? a.bottom : (vp ? vp.top + 80 : 120)) + 6;
    const aboveTop = (a ? a.top : (vp ? vp.top + 80 : 120)) - popH - 6;
    const top = Math.round(
      belowTop + popH <= maxBottom
        ? Math.max(8, belowTop)
        : Math.max(8, aboveTop >= 8 ? aboveTop : maxBottom - popH)
    );
    return {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      width: `${popW}px`,
      maxHeight: `${Math.max(120, window.innerHeight - top - 10)}px`,
      overflowY: 'auto',
      maxWidth: `calc(100vw - 16px)`,
      right: 'auto',
      bottom: 'auto',
      zIndex: 9992,
    };
  };

  const renderPopover = (node) => {
    if (isMobile && typeof document !== 'undefined') return createPortal(node, document.body);
    return viewportRef?.current ? createPortal(node, viewportRef.current) : node;
  };

  const activeGizmoLabel = selectedLayer
    ? describeLayerHit(selectedLayer, T).targetLabel
    : selectedCue
      ? T('字幕')
      : activeClip
        ? `${T('主畫面')} #${activeClipIdx + 1}`
        : '';

  const showHandles = activeTarget?.kind === 'caption' ? CORNER_HANDLES : ALL_HANDLES;

  return (
    <div
      ref={surface}
      tabIndex={-1}
      aria-label={T('畫布操作')}
      className={`ac-canvas-surface ${annotateMode ? 'is-annotate-mode' : ''}`}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        touchAction: 'none',
        outline: 0,
        cursor: annotateMode ? 'crosshair' : cursorStyle,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => {
        if (!gesture.current) {
          setHoverInfo(null);
          setCursorStyle('default');
          onHoverTargetChange?.(null);
        }
      }}
      onContextMenu={(e) => { if (e.ctrlKey && e.target.closest('[data-handle]')) e.preventDefault(); }}
      onDoubleClick={() => {
        if (annotateMode || pinning) return;
        if (id) onEditLayerText?.(id);
        else if (selectedCueId) onEditCueText?.(selectedCueId);
      }}
    >
      <div
        ref={multiOverlayRef}
        hidden={multiSel.length <= 1 || annotateMode || playing}
        className="ac-multi-layer"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
      >
        {multiSel.map((tok) => (
          <div key={tok} data-token={tok} className="ac-multi-box" />
        ))}
        {multiSel.length > 1 && (
          <div className="ac-multi-group-bar">
            <span>{batchHud || `${T('批量調整')} (${multiSel.length}) · ${T('拖曳畫布可同時移動所選物件')}`}</span>
          </div>
        )}
      </div>

      {isV7Layer(selectedLayer) && !pinning && !annotateMode && !playing && multiSel.length <= 1 && (
        <V7PartOverlay iframe={iframe} surface={surface} layer={withSpeech(p, selectedLayer)} ratio={canvasAspect[0] / canvasAspect[1]} lang={uiLang()} isMobile={isMobile} whole={v7Whole} setWhole={setV7Whole} update={update}
          plane={selectedLayer.pin ? (w, h) => mapFor(p, { kind: 'layer', id: selectedLayer.id }, selectedLayer, latestRef.current.curSecs, w, h) : null}
          onDistort={canPin ? () => pinMode.open(pinTarget) : null} cues={p.captionCues} playSec={curSecs} onSeek={onSeekSec} />
      )}

      {cropping && !playing && !annotateMode && <CropOverlay cropMode={cropMode} surface={surface} iframe={iframe} canvasAspect={canvasAspect[0] / canvasAspect[1]} isMobile={isMobile} />}
      {pinning && !cropping && !playing && !annotateMode && <PinOverlay pinMode={pinMode} surface={surface} iframe={iframe} p={p} isMobile={isMobile} loupe={loupe} />}

      <div
        ref={box}
        hidden
        data-target-kind={activeTarget?.kind || ''}
        className={`ac-gizmo-overlay ${isMobile ? 'is-mobile' : ''}`}
        style={{ minWidth: 0, minHeight: 0, borderRadius: 0, pointerEvents: 'none', background: 'transparent' }}
      >
        <svg className="ac-gizmo-quad" aria-hidden="true"><path /></svg>
        {activeTarget?.kind !== 'caption' && (
          <>
            <div className="ac-gizmo-rot-stem" />
            <div
              data-rotate-handle="1"
              className="ac-gizmo-rot-handle"
              title={T('拖動旋轉（按住 Shift 以 15° 對齊）')}
            />
          </>
        )}
        {showHandles.map((k) => (
          <div
            key={k}
            data-handle={k}
            className={`ac-gizmo-handle ${k}`}
            title={
              CORNER_HANDLES.includes(k)
                ? T('拖動等比縮放（按住 Shift 自由變形 · Alt 中心縮放）')
                : T('拖動拉伸單邊（按住 Shift 等比縮放）')
            }
          />
        ))}
        {hudText && <div className="ac-gizmo-hud">{hudText}</div>}
        {activeTarget && !hudText && !annotateMode && !isFullscreen && !isMobile && (
          <div className="ac-gizmo-bar" onPointerDown={(e) => e.stopPropagation()}>
            <span className="ac-gizmo-bar-name">{activeGizmoLabel}</span>
            {overlapCount >= 2 && (
              <button
                type="button"
                className="ac-gizmo-bar-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditPickerAtTarget(e);
                }}
                title={T('切換此處重疊的圖層')}
              >
                {uiLang() ? `${overlapCount} layers` : `重疊 ${overlapCount} 層`}
              </button>
            )}
            {isEditableTextTarget && (
              <button
                type="button"
                className="ac-gizmo-bar-btn"
                onClick={() => {
                  if (id) onEditLayerText?.(id);
                  else if (selectedCueId) onEditCueText?.(selectedCueId);
                }}
              >
                {T('改字')}
              </button>
            )}
            {canCrop && <button type="button" className="ac-gizmo-bar-btn" data-crop-open="bar" onClick={() => cropMode.open(activeClipIdx)}>{cropText('crop')}</button>}
            {canPin && (
              <button type="button" className="ac-gizmo-bar-btn" data-pin-open="bar" onClick={() => pinMode.open(pinTarget)}>{tx('distort')}</button>
            )}
            {canResetAspect && (
              <button
                type="button"
                className="ac-gizmo-bar-btn"
                onClick={resetActiveAspect}
                title={T('還原原始長寬比')}
              >
                {T('還原比例')}
              </button>
            )}
          </div>
        )}
        {isMobile && activeTarget && !annotateMode && !isFullscreen && !compactStage && (
          <div className="ac-gizmo-mob-actions" onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="ac-gizmo-edit-pill"
              onClick={(e) => {
                e.stopPropagation();
                if (id) onEditLayerText?.(id);
                else if (selectedCueId) onEditCueText?.(selectedCueId);
                else onEditLayerText?.('');
              }}
            >
              {T('編輯文字／參數')}
            </button>
            {canCrop && <button type="button" className="ac-gizmo-edit-pill is-secondary" data-crop-open="bar" onClick={(e) => { e.stopPropagation(); cropMode.open(activeClipIdx); }}>{cropText('crop')}</button>}
            {canPin && (
              <button type="button" className="ac-gizmo-edit-pill is-secondary" data-pin-open="bar" onClick={(e) => { e.stopPropagation(); pinMode.open(pinTarget); }}>{tx('distort')}</button>
            )}
            {overlapCount >= 2 && (
              <button
                type="button"
                className="ac-gizmo-edit-pill is-secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditPickerAtTarget(e);
                }}
              >
                {uiLang() ? `${overlapCount} layers` : `重疊 ${overlapCount} 層`}
              </button>
            )}
          </div>
        )}
      </div>

      {pickerHoverBox && (
        <div
          className="ac-picker-preview-box"
          style={{
            left: Math.max(2, pickerHoverBox.x) + 'px',
            top: Math.max(2, pickerHoverBox.y) + 'px',
            width: Math.max(16, pickerHoverBox.r - Math.max(2, pickerHoverBox.x)) + 'px',
            height: Math.max(16, pickerHoverBox.b - Math.max(2, pickerHoverBox.y)) + 'px',
          }}
        />
      )}

      {showHover && hoverBox && (
        <div
          className="ac-stage-hover-box"
          style={{
            left: Math.max(2, hoverBox.x) + 'px',
            top: Math.max(2, hoverBox.y) + 'px',
            width: Math.max(24, hoverBox.r - Math.max(2, hoverBox.x)) + 'px',
            height: Math.max(20, hoverBox.b - Math.max(2, hoverBox.y)) + 'px',
          }}
        >
          <div
            className="ac-stage-hover-pill"
            style={{ top: hoverBox.y < 32 ? '6px' : '-26px' }}
          >
            <span>{hoverInfo.primary.badge}: {hoverInfo.primary.targetLabel}</span>
            {hoverInfo.hits.length > 1 && <span className="ac-stage-hover-multi">{uiLang() ? `${hoverInfo.hits.length} layers` : `重疊 ${hoverInfo.hits.length} 層`}</span>}
          </div>
        </div>
      )}

      {activeTargetBox && (
        <div
          className="ac-stage-hover-box is-pinned"
          style={{
            left: Math.max(2, activeTargetBox.x) + 'px',
            top: Math.max(2, activeTargetBox.y) + 'px',
            width: Math.max(24, activeTargetBox.r - Math.max(2, activeTargetBox.x)) + 'px',
            height: Math.max(20, activeTargetBox.b - Math.max(2, activeTargetBox.y)) + 'px',
          }}
        />
      )}

      {visiblePins.map((a, idx) => (
        <button
          key={a.id}
          type="button"
          className="ac-stage-pin"
          style={{ left: `${a.xPct}%`, top: `${a.yPct}%` }}
          title={`${a.targetLabel} (${a.atSec.toFixed(1)}s)：${a.comment}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onSelectAnnotation?.(a);
          }}
        >
          <span>#{idx + 1}</span>
        </button>
      ))}

      {editPicker && typeof document !== 'undefined' && createPortal(
        <div
          className="ac-layer-picker-popover is-edit-picker"
          role="dialog"
          aria-label={T('選擇重疊圖層進行編輯')}
          style={editPickerStyle(editPicker)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="ac-picker-head">
            <strong>{uiLang() ? `${editPicker.hits.length} layers` : `重疊 ${editPicker.hits.length} 層`}</strong>
            <button
              type="button"
              className="ac-icon-btn xs"
              aria-label={T('關閉圖層選單')}
              onClick={() => { setEditPicker(null); setPickerHoverBox(null); }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="ac-picker-list">
            {editPicker.hits.map((h) => {
              const isCurrent = h.key === activeKey;
              return (
                <div key={h.key} className="ac-picker-row">
                  <button
                    type="button"
                    className={`ac-picker-option ${isCurrent ? 'is-current' : ''} ${h.locked ? 'is-locked' : ''}`}
                    onMouseEnter={() => setPickerHoverBox(h.box)}
                    onMouseLeave={() => setPickerHoverBox(null)}
                    onClick={() => {
                      if (h.locked) return;
                      applyHitSelection(h, { lockExplicit: true });
                      setEditPicker(null);
                      setPickerHoverBox(null);
                    }}
                  >
                    <span className="ac-picker-badge">{h.badge}</span>
                    <span className="ac-picker-title">{h.targetLabel}</span>
                    <span className="ac-picker-time">
                      {h.locked ? T('鎖定') : isCurrent ? T('已選') : `${h.rangeStart.toFixed(1)}s`}
                    </span>
                  </button>
                  {h.locked && h.layerId && (
                    <button
                      type="button"
                      className="ac-picker-unlock-btn"
                      onClick={() => {
                        update(h.layerId, { locked: false });
                        applyHitSelection({ ...h, locked: false }, { lockExplicit: true });
                        setEditPicker(null);
                        setPickerHoverBox(null);
                      }}
                    >
                      {T('解鎖')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>,
        document.body
      )}

      {picker && renderPopover(
        <div
          className="ac-layer-picker-popover"
          role="dialog"
          aria-label={T('選擇重疊圖層進行修改標註')}
          style={sidePopoverStyle(236, Math.min(300, 64 + picker.hits.length * 40), picker.x, picker.y)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="ac-picker-head">
            <strong>{uiLang() ? `${picker.hits.length} layers at ${picker.atSec.toFixed(1)}s` : `此處（${picker.atSec.toFixed(1)}s）重疊 ${picker.hits.length} 層`}</strong>
            <button type="button" className="ac-icon-btn xs" aria-label={T('關閉圖層選單')} onClick={() => { setPicker(null); setPickerHoverBox(null); }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="ac-picker-list">
            {picker.hits.map((h) => (
              <button
                key={h.key}
                type="button"
                className="ac-picker-option"
                onMouseEnter={() => setPickerHoverBox(h.box)}
                onMouseLeave={() => setPickerHoverBox(null)}
                onClick={() => {
                  setComposer({
                    target: h,
                    x: picker.x,
                    y: picker.y,
                    xPct: picker.xPct,
                    yPct: picker.yPct,
                    atSec: picker.atSec,
                    rangeStart: h.rangeStart,
                    rangeEnd: h.rangeEnd,
                    comment: '',
                    rectW: picker.rectW,
                    rectH: picker.rectH,
                  });
                  setPicker(null);
                  setPickerHoverBox(null);
                }}
              >
                <span className="ac-picker-badge">{h.badge}</span>
                <span className="ac-picker-title">{h.targetLabel}</span>
                <span className="ac-picker-time">{h.rangeStart.toFixed(1)}–{h.rangeEnd.toFixed(1)}s</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {composer && renderPopover(
        <div
          className="ac-annotation-composer"
          role="dialog"
          aria-label={T('新增修改標註評論')}
          style={sidePopoverStyle(224, 232, composer.x, composer.y)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="ac-picker-head">
            <span className="ac-picker-badge">{composer.target.badge}</span>
            <strong className="ac-composer-target">{composer.target.targetLabel}</strong>
            <button type="button" className="ac-icon-btn xs" aria-label={T('取消標註')} onClick={() => setComposer(null)}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="ac-composer-time-row">
            <span>{composer.atSec.toFixed(1)}s</span>
            <label>
              <span>{T('起')}</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={composer.rangeStart}
                onChange={(e) => setComposer((c) => ({ ...c, rangeStart: Number(e.target.value) }))}
              />
            </label>
            <label>
              <span>{T('至')}</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={composer.rangeEnd}
                onChange={(e) => setComposer((c) => ({ ...c, rangeEnd: Number(e.target.value) }))}
              />
            </label>
          </div>
          <textarea
            ref={composerInputRef}
            className="ac-textarea ac-composer-textarea"
            rows={3}
            value={composer.comment}
            placeholder={T('輸入想改的內容（未定方向寫「怪怪的／不知道怎麼改」也可以）')}
            onChange={(e) => setComposer((c) => ({ ...c, comment: e.target.value }))}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void saveComposer();
              }
            }}
          />
          <div className="ac-composer-actions">
            <button type="button" className="ac-ghost-btn xs" onClick={() => setComposer(null)}>{T('取消')}</button>
            <button type="button" className="ac-primary-btn xs" disabled={!composer.comment.trim() || savingThumb} onClick={() => void saveComposer()}>
              {savingThumb ? T('擷取畫面中…') : T('加入修改標註')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
