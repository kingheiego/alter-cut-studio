import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNudge } from './useNudge.mjs';
import { T } from './tr.mjs';
import { canvasSize, lengthOf, ratioNames } from '../model.mjs';
import { isV7, withSpeech } from '../v7/index.mjs';
import { layerDiff, prepareSwap, applySwap } from '../stage-swap.mjs';
import { buildLiveStageHtml, allCaptionStylesCss, buildCaptionStacksInnerHtml, filterCssFor, filterLayerCssFor } from '../stage.mjs';
import { clipStyle } from '../edit-geometry.mjs';
import { liveCutout, clipShade } from '../cutout-clip.mjs';
import { buildColorAdjustCssFilter } from '../color-adjust.mjs';
import { effectiveFor } from '../model.mjs';
import { Icons, Select } from './icons.jsx';
import { CanvasControls } from './CanvasControls.jsx';
import { Tool, say } from './CardTools.jsx';
import { readDropPayload, clearAlterDrag } from '../drag-bus.mjs';
import { ScreenKitStageOverlay } from './ScreenKitStageOverlay.jsx';

function formatTc(frame, fps) {
  const secs = frame / fps;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${rem}`;
}

export function PlayerStage({
  t,
  p,
  urls,
  ratios,
  media = [],
  onSelectClip,
  patchAt,
  frame = 0,
  onFrameChange,
  selectedLayerId = '',
  selectedCueId = '',
  multiSel = [],
  onToggleMultiSel,
  onBatchTransform,
  onClearSelection,
  onSelectLayer,
  onSelectCue,
  onDropLayerOnStage,
  onUpdateLayer,
  onDeleteLayer,
  onSplit,
  onAnalyzeClip,
  onEditLayerText,
  onEditCueText,
  onPatchProject,
  analyzing,
  compact = false,
  compactStage = false,
  isMobile = false,
  readOnly = false,
  topBanner = null,
  onOpenSettings = null,
  annotateMode = false,
  onToggleAnnotate,
  annotations = [],
  onAddAnnotation,
  onSelectAnnotation,
  onOpenAiModal,
  onOpenReview,
  onCommitProject,
  stageToolsOff = false,
  onToggleStageTools,
  onRequestImportMedia = null,
  onOpenTemplates = null,
  onOpenSharedMedia = null,
  lang = 0,
  pinMode = null,
  cropMode = null,
}) {
  const [playing, setPlaying] = useState(false);
  const [safeZone, setSafeZone] = useState(false);
  const [safePlatform, setSafePlatform] = useState('reels');
  const [tcEdit, setTcEdit] = useState(false);
  const [tcDraft, setTcDraft] = useState('');

  useEffect(() => {
    const onToggleSafe = () => setSafeZone((v) => !v);
    window.addEventListener('alter-toggle-safe-zone', onToggleSafe);
    return () => window.removeEventListener('alter-toggle-safe-zone', onToggleSafe);
  }, []);
  const [stageZoom, setStageZoom] = useState('fit');
  const [viewMode, setViewMode] = useState('composite');
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const [stageSeeking, setStageSeeking] = useState(false);
  const [stageDragActive, setStageDragActive] = useState(false);
  const [snapGuides, setSnapGuides] = useState({ x: false, y: false });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clearToken, setClearToken] = useState(0);
  const nativeFsRef = useRef(false);
  const iframeRef = useRef(null);
  const reportedFrame = useRef(null);
  const curSecsRef = useRef(0);
  const seekIdRef = useRef(0);
  const hotOpIdRef = useRef(0);
  const latestPRef = useRef(p);
  latestPRef.current = p;
  const stageBoxRef = useRef(null);
  const stageViewportRef = useRef(null);
  const stageAreaRef = useRef(null);
  const toggleFsRef = useRef(null);

  const [w, h] = canvasSize(p);
  const FPS = p.fps || 30;
  const totalFrames = Math.max(1, lengthOf(p));
  const curSecs = frame / FPS;
  curSecsRef.current = curSecs;
  const openAnnCount = annotations.filter((a) => a.status !== 'resolved').length;
  const annNudge = useNudge(openAnnCount);

  const personUrls = useMemo(() => {
    const map = {};
    for (const c of p.clips || []) {
      if (c.person) map[c.id] = `/fxmedia/${c.person}`;
    }
    return map;
  }, [p.clips]);

  // Structural signature excludes hot-patchable fields (captions, styles, audio gain/mute,
  // clip filters/transforms, FL filter settings, layer x/y/scale/rotate/opacity, trackStates)
  // so routine edits hot-update in-place without flashing black or jumping back to 0s.
  const structuralKey = useMemo(() => {
    const clipSig = (p.clips || []).map((c) => ({
      id: c.id, start: c.start, end: c.end, at: c.at, track: c.track,
      transition: c.transition, transitionDuration: c.transitionDuration, veilInk:c.veilInk,setWash:c.setWash,
      clipSpeed: c.clipSpeed, speedCurve: c.speedCurve, mockup: c.mockup,
      person: c.person, cutout: liveCutout(c)?.file, presenterSet:c.presenterSet, blendMode: c.blendMode, keyframes: c.keyframes, pin: c.pin, crop: c.keyframes?.enabled ? c.crop : undefined,
    }));
    const layerSig = (p.layers || []).map((l) => {
      if (l.kind === 'sfx') return { id: l.id, kind: l.kind, presetId: l.presetId, sourceMedia: l.sourceMedia, audioUrl: l.audioUrl, start: l.start, duration: l.duration, sourceIn: l.sourceIn, sourceRate: l.sourceRate, speedCurve: l.speedCurve };
      if (l.kind === 'filter') return { id: l.id, kind: l.kind, track: l.track, tone: l.props?.tone, ...(l.props?.sweep ? { sweep: l.props.sweep, start: l.start, duration: l.duration } : {}) };
      return {
        id: l.id, kind: l.kind, presetId: l.presetId, start: l.start, duration: l.duration,
        behindPerson: l.behindPerson, belowTrack: l.belowTrack, props: l.props, label: l.label, pin: l.pin, follow: (({ speech, space }) => ({ speech, space }))(withSpeech(p, l)),
      };
    });
    return JSON.stringify({
      w, h, fps: FPS, size: p.size, look: p.look, transition: p.transition,
      speed: p.speed, bg: p.backgroundColor, bgBlur: p.backgroundBlur, bgPat: p.backgroundPattern,
      clipSig, layerSig, urls, personUrls, ratios,
    });
  }, [w, h, FPS, p.size, p.look, p.transition, p.speed, p.backgroundColor, p.backgroundBlur, p.backgroundPattern, p.clips, p.layers, p.captionCues, urls, personUrls, ratios]);

  // Before a structural rebuild (add/remove layer, new clip), freeze the last painted frame on top so
  // the canvas never flashes black; it is removed once the new stage reports a decoded frame.
  const [holdFrame, setHoldFrame] = useState('');
  const beforeSeek = useRef(null);
  const prevStructRef = useRef(structuralKey);
  function captureFrame() {
    try {
      const doc = iframeRef.current?.contentDocument;
      const v = doc && [...doc.querySelectorAll('video.ac-stage-vid')].find((x) => x.style.display !== 'none' && x.readyState >= 2);
      if (v && v.videoWidth) {
        const c = document.createElement('canvas');
        c.width = Math.min(960, v.videoWidth);
        c.height = Math.round(c.width * (v.videoHeight / v.videoWidth));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.7);
      }
    } catch { /* cross-origin or not ready: fall back to the seeking pill */ }
  }
  useEffect(() => {
    // An AI focus event can seek the old video just before the structural patch arrives.
    const remember = () => {
      const url = captureFrame();
      if (url) beforeSeek.current = { url, at: performance.now() };
    };
    window.addEventListener('alter-before-ai-seek', remember);
    return () => window.removeEventListener('alter-before-ai-seek', remember);
  }, []);
  if (prevStructRef.current !== structuralKey) {
    prevStructRef.current = structuralKey;
    const cached = beforeSeek.current;
    beforeSeek.current = null;
    const url = cached && performance.now() - cached.at < 1500 && cached.url;
    if (url && url !== holdFrame) queueMicrotask(() => setHoldFrame(url));
  }
  useEffect(() => {
    if (!holdFrame) return undefined;
    const t = setTimeout(() => setHoldFrame(''), 2500); // never leave a stale frame up
    return () => clearTimeout(t);
  }, [holdFrame]);
  const stage = useMemo(() => {
    let parts = null;
    const html = buildLiveStageHtml(latestPRef.current, urls, personUrls, ratios, { initialTimeSec: curSecsRef.current, onParts: (x) => { parts = x; } });
    return { html, parts };
  }, [structuralKey]);
  const stageHtml = stage.html;

  // 改字、改色、拖部件都要重建舞台。舊嗰個留喺面，新嗰個喺後面整好先換，咁先唔會閃一下冇咗個效果
  // html＝開呢個 iframe 用嘅內容（唔可以改，一改就會重載）；stage＝而家實際顯示緊嘅內容
  const pair = useRef(null), want = useRef(stage), madeN = useRef(0), swapN = useRef(0);
  if (!pair.current) pair.current = [{ n: 0, html: stageHtml, stage }];
  const [, redrawStages] = useState(0);
  const nextRef = useRef(null), playingRef = useRef(playing);
  playingRef.current = playing;
  const setPair = (list) => { pair.current = list; redrawStages((v) => v + 1); };
  const dropNext = () => { if (pair.current[1]) { nextRef.current = null; setPair([pair.current[0]]); } };
  const rebuild = (to) => setPair([pair.current[0], { n: ++madeN.current, html: to.html, stage: to }]);
  // 只係效果圖層有變：就地換，差唔多即時
  const swapInPlace = (to) => {
    const live = pair.current[0], win = iframeRef.current?.contentWindow, diff = win?.__alterStage && layerDiff(live.stage.parts, to.parts);
    if (!diff) return false;
    const mine = ++swapN.current;
    const commit = () => {
      if (mine !== swapN.current || pair.current[0] !== live || want.current !== to) return;
      try { applySwap(win, diff); } catch { live.stage = { html: '', parts: null }; rebuild(to); return; }
      live.stage = to;
      dropNext();
      if (playingRef.current) { win.__alterStage.hotUpdate({}); setHoldFrame(''); }
      else win.__alterStage.seek(curSecsRef.current, ++seekIdRef.current);
    };
    const shown = (latestPRef.current.layers || []).flatMap((l) => l.props?.items || []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('').slice(0, 400);
    const wait = prepareSwap(win.document, diff, shown);
    if (wait) wait.then(commit); else commit();
    return true;
  };
  useEffect(() => {
    want.current = stage;
    if (pair.current[0].stage.html === stage.html) { swapN.current++; dropNext(); return; }
    if (swapInPlace(stage)) return;
    // 後面仲整緊就由得佢整完先接住整最新嗰個；連續改先會一路跟住變，唔會等到停手
    if (!pair.current[1]) rebuild(stage);
  }, [stage]);
  const promote = (n) => {
    const [, next] = pair.current, el = nextRef.current;
    if (!el || next?.n !== n) return;
    const was = iframeRef.current?.contentWindow?.__alterStage, now = el.contentWindow?.__alterStage;
    const at = playingRef.current ? was?.getState?.().time ?? curSecsRef.current : curSecsRef.current;
    was?.setPlaying?.(false);
    iframeRef.current = el; nextRef.current = null;
    // 等候期間改過嘅字幕、隱藏同時間都要補返
    now?.hotUpdate?.(buildHotPatch(latestPRef.current, viewModeRef.current), ++hotOpIdRef.current);
    if (now && Math.abs((now.getState?.().time ?? -1) - at) > 0.01) now.seek(at, ++seekIdRef.current);
    if (playingRef.current) now?.setPlaying(true);
    setStageSeeking(false); setHoldFrame('');
    setPair([next]);
    if (next.stage.html !== want.current.html && !swapInPlace(want.current)) rebuild(want.current);
  };

  const buildHotPatch = (proj, mode) => {
    const [cw, ch] = canvasSize(proj);
    const ts = proj.trackStates || {};
    const totalDur = Math.max(1, lengthOf(proj) / (proj.fps || 30));
    const clipPatches = (proj.clips || []).map((c, idx) => {
      const trk = c.track || 1;
      const eff = effectiveFor(c, proj);
      const base = filterCssFor(c, eff);
      const adjCss = buildColorAdjustCssFilter(c.adjust, base === 'none' ? '' : base, `clip_adj_${idx}-sharp`, cw);
      const vHidden = Boolean(c.hidden || ts[`V${trk}`]?.hidden);
      const aMuted = Boolean(c.detached || (c.muted ?? proj.muted) || ts[`V${trk}`]?.muted || ts[`A${c.audioTrack || trk}`]?.muted);
      const clipOp = Number.isFinite(Number(c.opacity)) ? Math.max(0, Math.min(1, Number(c.opacity))) : 1;
      return {
        idx, track: trk, hidden: vHidden, muted: aMuted,
        gainDb: Number(c.gainDb || 0), fadeIn: Number(c.fadeIn || 0), fadeOut: Number(c.fadeOut || 0),
        filter: [adjCss === 'none' ? '' : adjCss, clipShade(c, cw, Boolean(liveCutout(c)) || /#png$/.test(urls[c.id] || ''))].filter(Boolean).join(' '), opacity: clipOp,
        // 有關鍵影格就由動畫控制位置同大小，唔可以再疊一次；同 stage.mjs 一致
        css: clipStyle(c.keyframes?.enabled && c.keyframes.points?.length && !c.mockup ? { ...c, panX: 0, panY: 0, zoom: 1, scaleX: 1, scaleY: 1, rotate: 0, flipH: false, flipV: false } : c, ratios[c.id], cw / ch) + (ratios[c.id] ? '' : ';object-fit:cover') + (Number(c.borderRadius) > 0 ? `;border-radius:${Math.min(200, Number(c.borderRadius))}px;overflow:hidden` : '') + `;opacity:${clipOp}`,
      };
    });
    const filterPatches = (proj.layers || []).filter((l) => l.kind === 'filter').map((l) => ({
      id: l.id, start: Number(l.start || 0), dur: Math.max(0.15, Number(l.duration || 3)),
      hidden: Boolean(l.hidden || ts[l.track || 'FL']?.hidden),
      css: filterLayerCssFor(l, cw) || 'none',
      opacity: Number.isFinite(Number(l.opacity)) ? Math.max(0, Math.min(1, Number(l.opacity))) : 1,
    }));
    const audioPatches = (proj.layers || []).filter((l) => l.kind === 'sfx').map((l) => ({
      id: l.id,
      muted: Boolean(l.muted || ts[l.track || 'A1']?.muted || ts[l.track || 'A1']?.hidden),
      gainDb: Number(l.gainDb ?? 0),
      fadeIn: Number(l.fadeIn ?? 0),
      fadeOut: Number(l.fadeOut ?? 0),
    }));
    const layerPatches = (proj.layers || []).filter((l) => l.kind !== 'sfx' && l.kind !== 'filter').map((l) => ({
      id: l.id,
      hidden: Boolean(l.hidden || ts[l.track || 'FX']?.hidden),
      start: Number(l.start || 0),
      dur: Math.max(0.15, Number(l.duration || 3)),
      opacity: Number.isFinite(Number(l.opacity)) ? Math.max(0, Math.min(1, Number(l.opacity))) : 1,
    }));
    return {
      captionCss: allCaptionStylesCss(cw, ch, proj),
      captionHtml: buildCaptionStacksInnerHtml(proj, totalDur, false),
      viewMode: mode,
      clips: clipPatches,
      filters: filterPatches,
      audios: audioPatches,
      layers: layerPatches,
    };
  };

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win?.__alterStage?.hotUpdate) return;
    const opId = ++hotOpIdRef.current;
    win.__alterStage.hotUpdate(buildHotPatch(p, viewMode), opId);
  }, [p.captionCues, p.captionTracks, p.captionStyle, p.syncSubtitleTracks, p.trackStates, p.muted, p.clips, p.layers, viewMode, ratios]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    if (reportedFrame.current === frame) return;
    const seekId = ++seekIdRef.current;
    if (Math.abs((win.__alterStage?.getState?.().time ?? curSecs) - curSecs) > 0.6) {
      setStageSeeking(true);
    }
    if (win.__alterStage) win.__alterStage.seek(curSecs, seekId);
    else win.postMessage({ type: 'alter-seek', time: curSecs, seekId }, '*');
  }, [curSecs, stageHtml]);

  useEffect(() => {
    const onMsg = (ev) => {
      if (ev.data?.type === 'alter-stage-ready' && nextRef.current && ev.source === nextRef.current.contentWindow) {
        const doc = nextRef.current.contentDocument, n = Number(nextRef.current.dataset.stage);
        // 字體未入齊就換，字會跳一下；最多等 0.8 秒
        Promise.race([doc?.fonts?.ready, new Promise((r) => setTimeout(r, 800))]).then(() => promote(n));
        return;
      }
      if (ev.source !== iframeRef.current?.contentWindow || !ev.data) return;
      if (ev.data.type === 'alter-stage-ready') {
        if (!ev.data.seekId || ev.data.seekId >= seekIdRef.current) {
          setStageSeeking(false);
          setHoldFrame('');
        }
        return;
      }
      if (ev.data.type === 'alter-stage-time' && Number.isFinite(ev.data.time)) {
        if (!iframeRef.current?.contentWindow?.__alterStage?.getState().playing) return;
        const nextFrame = Math.max(0, Math.min(totalFrames - 1, Math.round(ev.data.time * FPS)));
        if (nextFrame === reportedFrame.current) return;
        reportedFrame.current = nextFrame;
        onFrameChange?.(nextFrame);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [totalFrames, FPS, onFrameChange]);

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    const win = iframeRef.current?.contentWindow;
    if (win?.__alterStage) win.__alterStage.setPlaying(next);
    else win?.postMessage({ type: 'alter-play', playing: next }, '*');
  };

  // 播緊片都可以開裁剪或者拉角：先停低，控制點先出得到
  const modeOpen = Boolean(cropMode?.session || pinMode?.session);
  useEffect(() => { if (modeOpen && playing) { setPlaying(false); iframeRef.current?.contentWindow?.__alterStage?.setPlaying(false); } }, [modeOpen]);

  const seekToFrame = (f) => {
    const nextF = Math.max(0, Math.min(totalFrames - 1, Math.round(f)));
    if (playing) {
      setPlaying(false);
      iframeRef.current?.contentWindow?.__alterStage?.setPlaying(false);
    }
    onFrameChange?.(nextF);
  };

  // 揀中 v7 效果而播放頭停喺未出場（或者已離場）嘅位置，就跳去元素已經擺定嗰刻，唔好叫人拖睇唔見嘅嘢
  useEffect(() => {
    const l = (p.layers || []).find((q) => q.id === selectedLayerId);
    if (!l || playing || readOnly || !isV7(l.presetId)) return;
    const start = Number(l.start) || 0, len = Number(l.duration) || 3, local = curSecs - start, settled = Math.max(0.2, Math.min(2.4, len - 0.35));
    if (local >= settled - 0.05 && local < len) return;
    seekToFrame((start + settled) * FPS);
  }, [selectedLayerId]);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!stageDragActive) setStageDragActive(true);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (readOnly) { setStageDragActive(false); return; }
    setStageDragActive(false);
    const payload = readDropPayload(e);
    clearAlterDrag();
    if (!payload) return;
    const rect = stageBoxRef.current?.getBoundingClientRect();
    let xPct = 0;
    let yPct = 0;
    if (rect && rect.width > 10 && rect.height > 10) {
      xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100 - 50);
      yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100 - 50);
      if (Math.abs(xPct) < 8) xPct = 0;
      if (Math.abs(yPct) < 8) yPct = 0;
    }
    onDropLayerOnStage?.(payload, frame / FPS, { x: xPct, y: yPct });
  };

  useEffect(() => {
    const onFsChange = () => {
      if (document.fullscreenElement) {
        nativeFsRef.current = true;
      } else if (nativeFsRef.current) {
        nativeFsRef.current = false;
        setIsFullscreen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.classList.toggle('ac-body-stage-fullscreen', isFullscreen);
    return () => { document.body.classList.remove('ac-body-stage-fullscreen'); };
  }, [isFullscreen]);

  const toggleFullscreen = () => {
    const target = stageAreaRef.current;
    if (!target) return;
    if (isFullscreen || document.fullscreenElement) {
      setIsFullscreen(false);
      nativeFsRef.current = false;
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    } else {
      setIsFullscreen(true);
      if (typeof target.requestFullscreen === 'function') {
        Promise.resolve(target.requestFullscreen()).catch(() => {});
      }
    }
  };
  toggleFsRef.current = toggleFullscreen;

  useEffect(() => {
    if (readOnly) return undefined;
    const onToggleFs = () => toggleFsRef.current?.();
    window.addEventListener('alter-toggle-fullscreen', onToggleFs);
    return () => window.removeEventListener('alter-toggle-fullscreen', onToggleFs);
  }, [readOnly]);

  const hasBehindActive = p.clips.some((c) => c.person) && (p.layers || []).some((l) => !l.hidden && l.behindPerson && curSecs >= l.start && curSecs < l.start + l.duration);
  const ratioLabel = p.customCanvas ? p.customCanvas.join('×') : (ratioNames[p.size] || p.size || '9:16');
  const frameStyle = isFullscreen
    ? { aspectRatio: `${w} / ${h}`, width: `min(100%, calc((100dvh - 82px) * ${w / h}))`, maxHeight: 'calc(100dvh - 82px)', height: 'auto', flex: 'none' }
    : stageZoom === 'fit'
      ? { aspectRatio: `${w} / ${h}`, width: `min(100%, calc((100cqh - 4px) * ${w / h}))`, maxHeight: 'calc(100cqh - 4px)', height: 'auto', flex: 'none' }
      : { aspectRatio: `${w} / ${h}`, width: `${Math.round(w * Number(stageZoom))}px`, height: `${Math.round(h * Number(stageZoom))}px`, flex: 'none' };

  return (
    <section ref={stageAreaRef} className={`ac-stage-area ${compact ? 'compact' : ''} ${compactStage ? 'is-compact-mini' : ''} ${isFullscreen ? 'is-fullscreen' : ''}`}>
      {!isFullscreen && topBanner}
      {isFullscreen && (
        <button
          type="button"
          className="ac-fullscreen-exit-btn"
          aria-label={T('退出全螢幕')}
          onClick={toggleFullscreen}
        >
          <Icons.Close size={15} />
          <span>{T('退出全螢幕')}</span>
        </button>
      )}
      <div
        ref={stageViewportRef}
        className="ac-stage-viewport"
        onPointerDown={(e) => {
          if ((e.target === stageViewportRef.current || e.target.classList?.contains('ac-stage-canvas-slot')) && !readOnly && !annotateMode && !pinMode?.session && !cropMode?.session) {
            onSelectLayer?.('');
            onSelectCue?.('');
            onClearSelection?.();
            setClearToken((n) => n + 1);
          }
        }}
      >
        {isMobile && !readOnly && !compactStage && !isFullscreen && (
          <div className="ac-mobile-stage-topstrip">
            <div className="ac-mobile-stage-corner is-left">
              <button
                type="button"
                className="ac-mobile-stage-pill ac-mobile-ratio-pill"
                aria-label={T(`畫布比例 ${ratioLabel}`)}
                onClick={() => onOpenSettings?.()}
              >
                <span>{ratioLabel}</span>
              </button>
            </div>
            <div className="ac-mobile-part-slot" data-part-bar />
            <div hidden={Boolean(selectedLayerId)} className="ac-mobile-stage-pills is-floating" role="toolbar" aria-label={T('手機畫布快捷動作')}>
              {onToggleAnnotate && (
                <button
                  type="button"
                  className={`ac-mobile-stage-pill ${annotateMode ? 'is-active' : ''}`}
                  aria-pressed={annotateMode}
                  onClick={onToggleAnnotate}
                >
                  <Icons.Crosshair size={13} />
                  <span>{annotateMode ? T('點畫面標註中') : T('標註畫面')}</span>
                </button>
              )}
              {onOpenAiModal && (
                <button
                  type="button"
                  className="ac-mobile-stage-pill"
                  aria-label={`${T('修改標註清單')} (${openAnnCount})`}
                  onClick={onOpenAiModal}
                >
                  <Icons.Chat size={13} className={annNudge} />
                  <span>{T('修改標註清單')} ({openAnnCount})</span>
                </button>
              )}
              {onOpenReview && (
                <button type="button" className="ac-mobile-stage-pill" onClick={onOpenReview}>
                  <Icons.Review size={13} />
                  <span>{T('審片')}</span>
                </button>
              )}
            </div>
          </div>
        )}
        {!readOnly && !isMobile && !isFullscreen && !stageToolsOff && (
          <div className="ac-stage-side-rail" role="toolbar" aria-label={T('畫布快速工具')} aria-orientation="vertical">
            {onToggleAnnotate && (
              <Tool
                side="right"
                className={`ac-stage-rail-btn ${annotateMode ? 'is-active' : ''}`}
                aria-pressed={annotateMode}
                label={annotateMode ? T('結束修改標註') : T('修改標註框選')}
                kbd="C"
                onClick={onToggleAnnotate}
              >
                <Icons.Crosshair size={15} />
              </Tool>
            )}
            {onOpenAiModal && (
              <Tool
                side="right"
                className="ac-stage-rail-btn"
                label={`${T('修改標註清單')} (${annotations.length})`}
                onClick={onOpenAiModal}
              >
                <span className="ac-stage-rail-icon-wrap">
                  <Icons.Chat size={15} />
                  {openAnnCount > 0 && <span className={`ac-stage-rail-badge ${annNudge}`}>{openAnnCount}</span>}
                </span>
              </Tool>
            )}
            {onOpenReview && (
              <Tool side="right" className="ac-stage-rail-btn" label={T('審片模式：逐段標要／不要')} onClick={onOpenReview}>
                <Icons.Review size={15} />
              </Tool>
            )}
            <div className="ac-stage-rail-sep" aria-hidden="true" />
            <Tool side="right" className="ac-stage-rail-btn" aria-pressed={safeZone} onClick={() => setSafeZone((v) => !v)} label={t('safeZone')}>
              <Icons.SafeFrame size={15} />
            </Tool>
            <Tool side="right" className="ac-stage-rail-btn" disabled={readOnly} onClick={() => onSplit?.(curSecs)} label={t('split')} kbd="S">
              <Icons.Scissors size={15} />
            </Tool>
            <Tool side="right" className="ac-stage-rail-btn" disabled={readOnly || analyzing} onClick={onAnalyzeClip} label={t('autoRoughCut')}>
              <Icons.Wand size={15} />
            </Tool>
            <Tool side="right" className="ac-stage-rail-btn" onClick={toggleFullscreen} label={T('全螢幕預覽')}>
              <Icons.Maximize2 size={15} />
            </Tool>
            {onToggleStageTools && (
              <>
                <div className="ac-stage-rail-sep" aria-hidden="true" />
                <Tool
                  side="right"
                  className="ac-stage-rail-btn"
                  onClick={onToggleStageTools}
                  label={say(lang, '隱藏畫布工具列（可於頂欄重開）', 'Hide stage toolbar (re-open in top bar)', '캔버스 도구 숨기기', 'キャンバスツールを隠す')}
                >
                  <Icons.ChevronLeft size={14} />
                </Tool>
              </>
            )}
          </div>
        )}
        <div className="ac-stage-canvas-slot">
        <div
          ref={stageBoxRef}
          className={`ac-stage-frame ratio-${p.size || 'tall'} ${stageDragActive ? 'drop-active' : ''}`}
          style={frameStyle}
          onDragOver={handleDragOver}
          onDragLeave={() => setStageDragActive(false)}
          onDrop={handleDrop}
        >
          {pair.current.map((s, i) => {
            const live = i === 0;
            return (
              <iframe
                key={s.n}
                data-stage={s.n}
                ref={(el) => { if (!el) return; if (live) iframeRef.current = el; else nextRef.current = el; }}
                title={live ? T('Alter Cut 畫布') : undefined}
                aria-hidden={live ? undefined : true}
                tabIndex={live ? undefined : -1}
                className={live ? 'ac-stage-iframe' : 'ac-stage-next'}
                srcDoc={s.html}
                sandbox="allow-scripts allow-same-origin"
                onLoad={(ev) => {
                  const win = ev.currentTarget.contentWindow, isLive = pair.current[0].n === s.n;
                  const seekId = ++seekIdRef.current;
                  win?.__alterStage?.hotUpdate?.(buildHotPatch(latestPRef.current, viewMode), ++hotOpIdRef.current);
                  win?.__alterStage?.seek(curSecsRef.current, seekId);
                  if (isLive && playingRef.current) win?.__alterStage?.setPlaying(true);
                  // 冇收到準備好嘅訊號都唔可以卡住舊畫面
                  if (!isLive) setTimeout(() => promote(s.n), 2500);
                }}
              />
            );
          })}
          {holdFrame && <img className="ac-stage-holdframe" src={holdFrame} alt="" aria-hidden="true" />}
          {stageSeeking && (
            <div className="ac-stage-seeking-pill" role="status" aria-live="polite">
              <span>{say(lang, '定位中…', 'Seeking…', '탐색 중…', 'シーク中…')}</span>
            </div>
          )}

          {!readOnly && onCommitProject && !playing && !annotateMode && (
            <ScreenKitStageOverlay p={p} timeSec={curSecs} ratios={ratios} commit={onCommitProject} lang={lang} />
          )}

          {safeZone && (
            <div className="ac-safe-zones" aria-hidden="true">
              <div className="ac-safe-action" />
              <div className="ac-safe-title" />
              <div className="ac-safe-social-top">{safePlatform === 'reels' ? 'Reels · 安全頂欄' : safePlatform === 'shorts' ? 'Shorts · 安全頂欄' : 'TikTok · 安全頂欄'}</div>
              <div className="ac-safe-social-rail" />
              <div className="ac-safe-social-bottom">字幕與標題請保留在此線之上</div>
            </div>
          )}

          {!readOnly && (
            <CanvasControls
              iframe={iframeRef}
              viewportRef={stageViewportRef}
              frameRef={stageBoxRef}
              canvasAspect={[w, h]}
              isMobile={isMobile}
              compactStage={compactStage}
              isFullscreen={isFullscreen}
              playing={playing}
              onTogglePlay={togglePlay}
              p={p}
              id={selectedLayerId}
              selectedCueId={selectedCueId}
              multiSel={multiSel}
              onToggleMultiSel={onToggleMultiSel}
              onBatchTransform={onBatchTransform}
              onClearSelection={onClearSelection}
              select={onSelectLayer}
              onSelectCue={onSelectCue}
              update={onUpdateLayer}
              pinMode={pinMode}
              cropMode={cropMode}
              loupe={pinMode?.session ? { html: stage.html, setup: (win) => win?.__alterStage?.hotUpdate?.(buildHotPatch(latestPRef.current, viewMode)) } : null}
              selectClip={onSelectClip}
              patchAt={patchAt}
              onPatchProject={onPatchProject}
              ratios={ratios}
              onSnapGuides={setSnapGuides}
              onEditLayerText={onEditLayerText}
              onSeekSec={(s) => seekToFrame(s * FPS)}
              onEditCueText={onEditCueText}
              clearToken={clearToken}
              media={media}
              curSecs={curSecs}
              annotateMode={annotateMode}
              annotations={annotations}
              onAddAnnotation={onAddAnnotation}
              onSelectAnnotation={onSelectAnnotation}
              onPauseRequest={() => {
                if (playing) {
                  setPlaying(false);
                  iframeRef.current?.contentWindow?.__alterStage?.setPlaying(false);
                }
              }}
            />
          )}

          {(snapGuides.x || snapGuides.y) && (
            <div className="ac-snap-guides" aria-hidden="true">
              {snapGuides.x && <div className="ac-guide-v" />}
              {snapGuides.y && <div className="ac-guide-h" />}
            </div>
          )}

          {!readOnly && (!p.clips || p.clips.length === 0) && !(p.layers || []).some((l) => !l.hidden && l.kind !== 'sfx') && !playing && !stageDragActive && (
            <div className="ac-stage-empty-guide" aria-label={T('開始剪輯這支作品')}>
              <div className="ac-stage-empty-card">
                <div className="ac-stage-empty-icon" aria-hidden="true">
                  <Icons.Upload size={20} />
                </div>
                <strong>{T('拖入影片開始剪輯')}</strong>
                <span>{T('支援直接拖放影片至此，或從本機選擇素材')}</span>
                <div className="ac-stage-empty-actions">
                  {onRequestImportMedia && (
                    <button
                      type="button"
                      className="ac-primary-btn sm ac-stage-empty-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestImportMedia();
                      }}
                    >
                      <Icons.Plus size={14} />
                      <span>{T('匯入影片')}</span>
                    </button>
                  )}
                  {onOpenTemplates && (
                    <button
                      type="button"
                      className="ac-secondary-btn sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTemplates();
                      }}
                    >
                      <Icons.Grid size={14} />
                      <span>{T('套用模板')}</span>
                    </button>
                  )}
                  {onOpenSharedMedia && (
                    <button
                      type="button"
                      className="ac-secondary-btn sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSharedMedia();
                      }}
                    >
                      <Icons.Folder size={14} />
                      <span>{T('共用素材庫')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {stageDragActive && (
            <div className="ac-stage-drop-overlay">
              <div className="ac-stage-plus-circle">
                <Icons.Plus size={28} />
              </div>
              <span className="ac-stage-drop-hint">{T('放開即時加入舞台與時間軸')}</span>
            </div>
          )}
        </div>
        </div>
      </div>

      <div className={`ac-transport-bar ${isMobile ? 'is-mobile-compact' : ''}`}>
        {isMobile ? (
          <>
            <input
              type="range"
              aria-label="Timeline playhead"
              className="ac-stage-scrub"
              min="0"
              max={Math.max(1, totalFrames - 1)}
              value={Math.min(frame, Math.max(0, totalFrames - 1))}
              onChange={(e) => seekToFrame(Number(e.target.value))}
            />
            <div className="ac-transport-left">
              {tcEdit ? (
                <input
                  type="text"
                  autoFocus
                  className="ac-tc-input"
                  value={tcDraft}
                  placeholder="00:03.5"
                  onChange={(e) => setTcDraft(e.target.value)}
                  onBlur={() => setTcEdit(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') { setTcEdit(false); return; }
                    if (e.key === 'Enter') {
                      const raw = tcDraft.trim();
                      const m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(raw);
                      const sec = m ? Number(m[1]) * 60 + Number(m[2]) : Number(raw);
                      if (Number.isFinite(sec) && sec >= 0) seekToFrame(Math.round(sec * FPS));
                      setTcEdit(false);
                    }
                  }}
                />
              ) : (
                <span
                  className="ac-tc-readout is-interactive"
                  title={T('點擊輸入秒數，或左右拖曳微調播放頭')}
                  onPointerDown={(ev) => {
                    if (ev.button !== 0) return;
                    const x0 = ev.clientX;
                    const f0 = frame;
                    let dragged = false;
                    const onMv = (mv) => {
                      const dx = mv.clientX - x0;
                      if (!dragged && Math.abs(dx) < 4) return;
                      dragged = true;
                      seekToFrame(f0 + Math.round((dx / 8) * (FPS / 10)));
                    };
                    const onUp = () => {
                      window.removeEventListener('pointermove', onMv);
                      window.removeEventListener('pointerup', onUp);
                      if (!dragged) {
                        setTcDraft(curSecs.toFixed(1));
                        setTcEdit(true);
                      }
                    };
                    window.addEventListener('pointermove', onMv);
                    window.addEventListener('pointerup', onUp);
                  }}
                >
                  {formatTc(frame, FPS)} / {formatTc(totalFrames, FPS)}
                </span>
              )}
            </div>
            <button
              type="button"
              className="ac-primary-btn xs ac-play-btn"
              aria-pressed={playing}
              onClick={togglePlay}
              aria-label={playing ? t('pause') : t('play')}
              title={T('播放 / 暫停')}
            >
              {playing ? <Icons.Pause size={14} /> : <Icons.Play size={14} />}
            </button>
            <div className="ac-transport-mob-actions">
              {!readOnly && (
                <button type="button" className="ac-mob-mini-btn" aria-label={t('split')} title={t('split')} onClick={() => onSplit?.(curSecs)}>
                  <Icons.Scissors size={12} />
                </button>
              )}
              <button
                type="button"
                className={`ac-mob-mini-btn ${safeZone ? 'is-active' : ''}`}
                aria-pressed={safeZone}
                aria-label={t('safeZone')}
                title={t('safeZone')}
                onClick={() => setSafeZone((v) => !v)}
              >
                <Icons.SafeFrame size={12} />
              </button>
              <button
                type="button"
                className={`ac-mob-mini-btn ${isFullscreen ? 'is-active' : ''}`}
                aria-pressed={isFullscreen}
                aria-label={isFullscreen ? T('退出全螢幕') : T('全螢幕預覽')}
                title={isFullscreen ? T('退出全螢幕') : T('全螢幕預覽')}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Icons.Minimize2 size={12} /> : <Icons.Maximize2 size={12} />}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="ac-transport-left">
              <Tool label={t('prevFrame')} kbd="←" onClick={() => seekToFrame(frame - 1)}>
                <Icons.StepBack size={13} />
              </Tool>
              <button
                type="button"
                className="ac-primary-btn xs ac-play-btn"
                aria-pressed={playing}
                onClick={togglePlay}
                aria-label={playing ? t('pause') : t('play')}
                title={T('播放 / 暫停 (Space)')}
              >
                {playing ? <Icons.Pause size={13} /> : <Icons.Play size={13} />}
              </button>
              <Tool label={t('nextFrame')} kbd="→" onClick={() => seekToFrame(frame + 1)}>
                <Icons.StepForward size={13} />
              </Tool>
              {tcEdit ? (
                <input
                  type="text"
                  autoFocus
                  className="ac-tc-input"
                  value={tcDraft}
                  placeholder="00:03.5"
                  onChange={(e) => setTcDraft(e.target.value)}
                  onBlur={() => setTcEdit(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') { setTcEdit(false); return; }
                    if (e.key === 'Enter') {
                      const raw = tcDraft.trim();
                      const m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(raw);
                      const sec = m ? Number(m[1]) * 60 + Number(m[2]) : Number(raw);
                      if (Number.isFinite(sec) && sec >= 0) seekToFrame(Math.round(sec * FPS));
                      setTcEdit(false);
                    }
                  }}
                />
              ) : (
                <span
                  className="ac-tc-readout is-interactive"
                  title={T('點擊輸入秒數，或左右拖曳微調播放頭')}
                  onPointerDown={(ev) => {
                    if (ev.button !== 0) return;
                    const x0 = ev.clientX;
                    const f0 = frame;
                    let dragged = false;
                    const onMv = (mv) => {
                      const dx = mv.clientX - x0;
                      if (!dragged && Math.abs(dx) < 4) return;
                      dragged = true;
                      seekToFrame(f0 + Math.round((dx / 8) * (FPS / 10)));
                    };
                    const onUp = () => {
                      window.removeEventListener('pointermove', onMv);
                      window.removeEventListener('pointerup', onUp);
                      if (!dragged) {
                        setTcDraft(curSecs.toFixed(1));
                        setTcEdit(true);
                      }
                    };
                    window.addEventListener('pointermove', onMv);
                    window.addEventListener('pointerup', onUp);
                  }}
                >
                  {formatTc(frame, FPS)} / {formatTc(totalFrames, FPS)}
                </span>
              )}
            </div>

            <input
              type="range"
              aria-label="Timeline playhead"
              className="ac-stage-scrub"
              min="0"
              max={Math.max(1, totalFrames - 1)}
              value={Math.min(frame, Math.max(0, totalFrames - 1))}
              onChange={(e) => seekToFrame(Number(e.target.value))}
            />

            <div className="ac-transport-right">
              {hasBehindActive && <span className="ac-person-badge">{T('人像遮擋中')}</span>}
              {annotateMode && <span className="ac-annotate-mode-tag">{T('標註中 · 點擊畫面元件')}</span>}
              <Select ariaLabel={T('預覽圖層檢視')} className="ac-stage-zoom-select" value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
                <option value="composite">{say(lang, '合成預覽', 'Composite', '합성 미리보기', '合成')}</option>
                <option value="no-subs">{say(lang, '隱藏字幕', 'No Subs', '자막 숨김', '字幕なし')}</option>
                <option value="raw">{say(lang, '純原片', 'Source Raw', '원본만', '素材のみ')}</option>
              </Select>
              <Tool label={T('Reels / Shorts 安全區參考線 (G)')} kbd="G" aria-pressed={safeZone} onClick={() => setSafeZone((v) => !v)}>
                <Icons.SafeFrame size={13} />
              </Tool>
              {safeZone && (
                <Select ariaLabel={T('安全區平台')} className="ac-stage-zoom-select" value={safePlatform} onChange={(e) => setSafePlatform(e.target.value)}>
                  <option value="reels">Reels</option>
                  <option value="tiktok">TikTok</option>
                  <option value="shorts">Shorts</option>
                </Select>
              )}
              <Select ariaLabel={T('畫布檢視縮放')} className="ac-stage-zoom-select" value={stageZoom} onChange={(e) => setStageZoom(e.target.value)}>
                <option value="fit">{say(lang, '全覽', 'Fit', '맞춤', '全体')}</option>
                <option value="0.5">50%</option>
                <option value="0.75">75%</option>
                <option value="1">100%</option>
                <option value="1.5">150%</option>
              </Select>
              <Tool
                className="ac-transport-fs-btn"
                label={isFullscreen ? say(lang, '退出全螢幕 (Esc)', 'Exit Fullscreen (Esc)', '전체 화면 종료 (Esc)', '全画面を終了 (Esc)') : say(lang, '全螢幕播放預覽 (Shift+F)', 'Fullscreen Playback (Shift+F)', '전체 화면 재생 (Shift+F)', '全画面プレビュー (Shift+F)')}
                aria-label={isFullscreen ? T('退出全螢幕') : T('全螢幕播放預覽')}
                aria-pressed={isFullscreen}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Icons.Minimize2 size={14} /> : <Icons.Maximize2 size={14} />}
              </Tool>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
