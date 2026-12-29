import React, { useEffect, useMemo, useRef, useState } from 'react';
import { placement, freezePositions, frameTime, dropClip, placeSound, freezeMediaAt, freezeClipVisuals, splitClipForFreeze } from './edit-geometry.mjs';
import { getDefaultShortcuts } from './timeline/commands.mjs';
import { ShortcutEditor, combo } from './ui/ShortcutEditor.jsx';
import { userAsset } from './workspace-options.mjs';
import { createRoot } from 'react-dom/client';
import {BrandProvider} from './ui/BrandLibrary.jsx';
import { initial, frames, lengthOf, canvasSize, normalizeClipMockup, detectModelCapWarnings, normalizeCaptionStyle, normalizeCaptionTracks, recipeButtons, withClipIds } from './model.mjs';
import { findUnavailableEffects, unavailableMessage } from './unavailable-effects.mjs';
import { normalizeKeyframeTrack, baseValuesForLayer, baseValuesForClip, upsertKeyframeAt, toggleKeyframeAt, moveKeyframeTime, deleteKeyframeById, buildPresetKeyframes } from './keyframes.mjs';
import { curvedDuration } from './speed-curve.mjs';
import { buildAutoDuckVolumeCurve } from './volume-curve.mjs';
import { isAcComponent, normalizeAc } from './ac-components.mjs';
import { cleanFxLabels, mediaSlotSpec, igFilters, igTransitions, fieldsFor, showcaseMediaMeta } from './presets-taxonomy.mjs';
const DEMO_NAMES = Object.fromEntries(showcaseMediaMeta.map((x) => [x.id, x.labels]));
import { createLayerFromDrag } from './drag-bus.mjs';
import {freeById,frameSettings,speechLayers} from './free-library.mjs';
import { cutLines } from './v7/lines.mjs';
import { langs, translator } from './i18n.mjs';
import { Icons } from './ui/icons.jsx';
import { useDock, ProjectSettings } from './ui/WorkspaceTools.jsx';
import { useMediaIntake } from './ui/MediaIntake.jsx';
import { PackLayer } from './ui/PackLayer.jsx';
import { pickedFiles, mediaAccept } from './media-import.mjs';
import { STILL_DEFAULT } from './still-url.mjs';
import { useComparison } from './ui/Comparison.jsx';
import { HeaderBar } from './ui/HeaderBar.jsx';
import { LeftRail } from './ui/LeftRail.jsx';
import { PlayerStage } from './ui/PlayerStage.jsx';
import { InspectorPanel } from './ui/InspectorPanel.jsx';
import { usePinMode } from './ui/usePinMode.mjs';
import { PinDock } from './ui/PinControls.jsx';
import { useCropMode } from './ui/useCropMode.mjs';
import { CropDock } from './ui/CropOverlay.jsx';
import { useCutout } from './ui/useCutout.mjs';
import { useSpace } from './ui/useSpace.mjs';
import { clipShade, liveCutout } from './cutout-clip.mjs';
import { pointAt } from './ui/point-at.mjs';
import { layerName } from './presets-taxonomy.mjs';
import { ProTimeline } from './ui/ProTimeline.jsx';
import { AiCopilotPanel } from './ui/AiCopilotPanel.jsx';
import { ProjectsHub } from './ui/ProjectsHub.jsx';
import { CommandPalette } from './ui/CommandPalette.jsx';
import { MOBILE_TOOLS, normalizeMobileTools, shelfRoute } from './nav-map.mjs';
import { PauseCutModal } from './ui/PauseCutModal.jsx';
import { LiveAiBanner } from './ui/LiveAiBanner.jsx';
import { BeginnerGuideModal } from './ui/BeginnerGuideModal.jsx';
import { ConnectAiModal } from './ui/ConnectAiModal.jsx';
import { setUiLang, T } from './ui/tr.mjs';
import { followsSpeech, isV7 } from './v7/index.mjs';
import { registerEffects } from './effect-registry.mjs';
import { registerDesignCues } from './reference-style.mjs';
import {independentTracks} from './timeline/effects.mjs';
import { syncMicToRecording } from './screen-kit.mjs';
import { AnnotationListModal } from './ui/AnnotationListModal.jsx';
import { ReviewMode } from './ui/ReviewMode.jsx';
import { installAutoTips } from './ui/AutoTips.mjs';
import { VideoDeconstructWorkspace } from './ui/VideoDeconstructWorkspace.jsx';
import { StoryboardWorkbench } from './ui/StoryboardWorkbench.jsx';
import { ModalDialog } from './ui/Modals.jsx';
import { useLiveTheatre, LiveTheatrePanel, LiveTheatreLayer, LiveBeforeBar, bindLiveTheatreEvents, RightDockSwitch } from './ui/LiveTheatre.jsx';
import { subscribeSharedEvents } from './shared-events.mjs';
import { diffProjectOps, diffTeachSteps } from './project-diff-ops.mjs';
import { enqueueTeachSteps, teachIsRunning } from './ui/AgentTeachReplay.jsx';
import { startRealCursorAction, finishRealCursorAction, clearRealCursorAction, pulseRealCursorAction } from './ui/LiveTheatreStore.mjs';
import { autoCutClipsToBeats } from './beat-cut.mjs';
import { applyVideoTemplate, replaceTemplateSlot } from './video-templates.mjs';
import { applySmartReframe } from './reframe.mjs';

const actionLabels = {
  'toggle-play': '播放／暫停',
  'toggle-fullscreen': '全螢幕播放預覽',
  'stop-playback': '停止播放',
  'seek-forward': '前進一秒',
  'seek-backward': '後退一秒',
  'frame-step-forward': '下一格',
  'frame-step-backward': '上一格',
  'jump-forward': '前進五秒',
  'jump-backward': '後退五秒',
  'goto-start': '跳至開頭',
  'goto-end': '跳至結尾',
  split: '在播放頭分割',
  'split-left': '剪走播放頭左段',
  'split-right': '剪走播放頭右段',
  'delete-selected': '移除選取項目',
  'copy-selected': '複製選取',
  'paste-copied': '貼到播放頭',
  'duplicate-selected': '複製到原段之後',
  'toggle-snapping': '切換時間吸附',
  'toggle-ripple-editing': '切換連動刪剪',
  'toggle-source-audio': '分離／連結原聲',
  'freeze-frame': '插入定格幀 2s',
  'flip-horizontal': '水平鏡像翻轉',
  'tool-select': '選取工具 (Edits)',
  'tool-trim': '滑移修剪工具 (Edits)',
  'tool-blade': '刀片點擊分割工具 (Edits)',
  'tool-hand': '抓手平移時間軸 (Edits)',
  'jump-prev-cut': '跳到上一個剪接點 (Edits)',
  'jump-next-cut': '跳到下一個剪接點 (Edits)',
  'volume-up': '調高選取音量 (+1.5dB)',
  'volume-down': '調低選取音量 (-1.5dB)',
  'toggle-safe-guides': '切換 9:16 安全區參考線',
  'toggle-bookmark': '加入／移除時間書籤',
  'select-all': '全選片段與效果',
  'deselect-all': '取消全部選取',
  'cancel-interaction': '取消目前選取',
  'toggle-elements-muted-selected': '選取項目靜音／開聲',
  'toggle-elements-visibility-selected': '隱藏／顯示選取項目',
  undo: '復原',
  redo: '重做',
  'open-command-palette': '開啟全局搜尋與指令面板',
  'timeline-zoom-in': '放大時間軸',
  'timeline-zoom-out': '縮小時間軸',
  'timeline-zoom-fit': '時間軸適應全片',
  'remove-media-asset': '從素材庫移除所選素材',
  'remove-media-assets': '從素材庫移除多選素材',
};

const lsGet = (k, def) => {
  try {
    return JSON.parse(localStorage.getItem('alter.v5.' + k)) ?? def;
  } catch {
    return def;
  }
};
const lsPut = (k, v) => localStorage.setItem('alter.v5.' + k, JSON.stringify(v));

async function api(route, data, method) {
  const opts =
    method === 'DELETE'
      ? { method: 'DELETE' }
      : data === undefined
        ? {}
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
  const r = await fetch('/api/' + route, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || 'failed');
  return j;
}

const uid = () => crypto.randomUUID();
// 手機版面：窄窗口，或者打橫嘅手機（闊過 820 但係好矮）
const PHONE = '(max-width: 820px), (max-width: 1000px) and (max-height: 500px) and (pointer: coarse)';
const makeClip = (a) => ({ id: a.id, uid: uid().slice(0, 8), start: 0, end: a.still ? STILL_DEFAULT : a.duration });


function EditorApp() {
  const [lang, setLang] = useState(() => lsGet('lang', 0));
  setUiLang(lang);
  const say4 = (...n) => n[lang] || n[0];
  const dock = useDock(lang);
  const t = translator(lang);
  const [dark, setDark] = useState(() => lsGet('dark', false));
  const initialUrlPid = typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('project') || '') : '';
  const [view, setView] = useState(() => (initialUrlPid || location.hash === '#editor' ? 'editor' : 'projects'));

  const seed = lsGet('draft', null);
  const [pid, setPid] = useState(seed?.id || '');
  const [p, setP] = useState(seed?.p || initial());
  const FPS = p.fps || 30;
  const [keys, setKeys] = useState(() => ({ ...getDefaultShortcuts(), ...lsGet('keys', {}) }));
  const [assetSelection, selectAssets] = useState([]);
  const [curIndex, setCurIndex] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState('');
  const [selectedCueId, setSelectedCueId] = useState('');
  const [multiSel, setMultiSel] = useState([]);
  const [selectedSeam, setSelectedSeam] = useState(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [tlTool, setTlTool] = useState('select');

  useEffect(() => {
    lsPut('lang', lang);
    if (typeof document !== 'undefined') document.documentElement.lang = langs[lang] || 'zh-Hant';
  }, [lang]);
  const [tlZoom, setTlZoom] = useState(1);
  const compareApplyRef = useRef(null);
  const compare = useComparison(pid, lang, { baseP: p, onApply: (nextP) => compareApplyRef.current?.(nextP) });
  const [history, setHistory] = useState([]);
  const [adjust, setAdjust] = useState(null);
  const previewParam = (type, id, key, val) => setAdjust(val === null || key === null ? null : { type, id, key, val });
  const previewProject = useMemo(
    () =>
      !adjust
        ? p
        : adjust.type === 'clip'
          ? {
              ...p,
              clips: p.clips.map((c, i) => {
                if (i !== adjust.id) return c;
                if (String(adjust.key).startsWith('adjust.')) {
                  return { ...c, adjust: { ...(c.adjust || {}), [String(adjust.key).slice(7)]: adjust.val } };
                }
                const nextClip = { ...c, [adjust.key]: adjust.val };
                if (c.keyframes?.enabled && c.keyframes.auto !== false) {
                  const entry = placement(p).find((e) => e.idx === i);
                  const dur = entry?.duration || Math.max(0.2, (c.end - c.start) / (c.clipSpeed || p.speed || 1));
                  const localT = Math.max(0, Math.min(dur, (currentFrame / FPS) - (entry?.at || 0)));
                  const kfPatch = {};
                  if (adjust.key === 'panX') kfPatch.x = adjust.val;
                  else if (adjust.key === 'panY') kfPatch.y = adjust.val;
                  else if (adjust.key === 'zoom') kfPatch.scale = adjust.val;
                  else if (adjust.key === 'scaleX') kfPatch.scaleX = (c.zoom ?? 1) * adjust.val;
                  else if (adjust.key === 'scaleY') kfPatch.scaleY = (c.zoom ?? 1) * adjust.val;
                  else if (adjust.key === 'rotate') kfPatch.rotate = adjust.val;
                  else if (adjust.key === 'opacity') kfPatch.opacity = adjust.val;
                  else if (adjust.key === 'borderRadius') kfPatch.borderRadius = adjust.val;
                  if (Object.keys(kfPatch).length) {
                    nextClip.keyframes = upsertKeyframeAt(c.keyframes, localT, kfPatch, baseValuesForClip(c), dur);
                  }
                }
                return nextClip;
              }),
            }
          : {
              ...p,
              layers: p.layers.map((l) => {
                if (l.id !== adjust.id) return l;
                const ANIM_KEYS = ['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'opacity'];
                let nextLayer;
                if (adjust.key === 'borderRadius') {
                  const nextProps = { ...(l.props || {}), borderRadius: adjust.val };
                  if (isAcComponent(l.presetId)) {
                    nextProps.ac = { ...normalizeAc(l.presetId, l.props?.ac), radius: adjust.val };
                  }
                  nextLayer = { ...l, props: nextProps };
                } else {
                  nextLayer = { ...l, [adjust.key]: adjust.val };
                }
                if (l.kind !== 'sfx' && l.props?.keyframes?.enabled && l.props.keyframes.auto !== false && (ANIM_KEYS.includes(adjust.key) || adjust.key === 'borderRadius')) {
                  const dur = Math.max(0.2, Number(l.duration) || 3);
                  const localT = Math.max(0, Math.min(dur, (currentFrame / FPS) - (Number(l.start) || 0)));
                  const kfPatch = { [adjust.key]: adjust.val };
                  const nextKf = upsertKeyframeAt(l.props.keyframes, localT, kfPatch, baseValuesForLayer(l), dur);
                  nextLayer = { ...nextLayer, props: { ...(nextLayer.props || {}), keyframes: nextKf } };
                }
                return nextLayer;
              }),
            },
    [p, adjust, currentFrame, FPS]
  );
  const [future, setFuture] = useState([]);

  const [projects, setProjects] = useState([]);
  const [mediaRaw, setMedia] = useState([]);
  // 內置示範片有四語名；用家自己嘅檔名永遠照原樣
  const media = useMemo(() => (lang ? mediaRaw.map((x) => (DEMO_NAMES[x.id]?.[lang] ? { ...x, name: DEMO_NAMES[x.id][lang] } : x)) : mediaRaw), [mediaRaw, lang]);
  const [catalog, setCatalog] = useState([]);
  const [enabledEffects, setEnabledEffects] = useState(null);
  const [audioCatalog, setAudioCatalog] = useState([]);
  const [earshotRecipes, setEarshotRecipes] = useState([]);
  const [mcpPath, setMcpPath] = useState('');
  const [sseConnected, setSseConnected] = useState(false);

  const [leftPage, selectPage] = useState(() => (new URLSearchParams(location.search).has('brand') ? 'brands' : ((p.clips?.length || 0) === 0 ? 'media' : 'reels')));
  const [shelf, setShelf] = useState({group:'all', key:0});
  const setLeftPage = page => {
    const group=shelfRoute(page);
    if(group||page==='reels')setShelf(prev=>({group:group||'all',key:prev.key+1}));
    selectPage(group?'reels':page);
  };
  const lastTabPidRef = useRef('');
  useEffect(() => {
    if (view !== 'editor' || !pid || lastTabPidRef.current === pid) return;
    lastTabPidRef.current = pid;
    if (!new URLSearchParams(location.search).has('brand')) {
      setLeftPage((p.clips?.length || 0) === 0 ? 'media' : 'reels');
    }
  }, [view, pid, p.clips?.length]);
  const [leftCollapsed, setLeftCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth > 820 && window.innerWidth <= 1180);
  // Narrow desktop (side-by-side with an AI tool): keep only the icon rail so the canvas stays readable.
  useEffect(() => {
    let narrow = window.innerWidth > 820 && window.innerWidth <= 1180;
    const onResize = () => {
      const next = window.innerWidth > 820 && window.innerWidth <= 1180;
      if (next && !narrow) setLeftCollapsed(true);
      narrow = next;
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [annotateMode, setAnnotateMode] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(PHONE).matches : false));
  const [mobileTab, setMobileTab] = useState(()=>new URLSearchParams(location.search).has('brand')?'add':'preview');
  const [mobileSheetFull, setMobileSheetFull] = useState(false);
  // Teach replay / practice tour ask for the parameter panel; on phones that is the 調參數 sheet.
  useEffect(() => {
    const open = () => { if (window.matchMedia?.(PHONE).matches) { setMobileSheetFull(false); setMobileTab('adjust'); } };
    // ...and the timeline lives under the sheet on phones, so close the sheet when a block must be clicked.
    const showTl = () => { if (window.matchMedia?.(PHONE).matches) { setMobileSheetFull(false); setMobileTab('preview'); } };
    window.addEventListener('alter-open-inspector', open);
    window.addEventListener('alter-show-timeline', showTl);
    return () => { window.removeEventListener('alter-open-inspector', open); window.removeEventListener('alter-show-timeline', showTl); };
  }, []);
  const [sheetDragH, setSheetDragH] = useState(null);
  const sheetDragRef = useRef(null);
  const [mobileQuickCfg, setMobileQuickCfg] = useState(() => normalizeMobileTools(lsGet('mobileQuickTools', null)));
  const quickMediaInputRef = useRef(null);
  const isMobileRef = useRef(isMobile);

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  useEffect(() => {
    lsPut('mobileQuickTools', mobileQuickCfg);
  }, [mobileQuickCfg]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(PHONE);
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [reframeBusy, setReframeBusy] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [pauseAnalysis, setPauseAnalysis] = useState(null);
  const [agentLogs, setAgentLogs] = useState([]);
  const [liveAi, setLiveAi] = useState(null);
  const [followAi, setFollowAi] = useState(() => lsGet('followAi', true));
  const [aiHighlight, setAiHighlight] = useState(null);

  const [refs, setRefs] = useState([]);
  const [selectedRefId, setSelectedRefId] = useState('');
  const [gapReport, setGapReport] = useState(null);
  const [asrStatus, setAsrStatus] = useState(null);
  const [asrBusy, setAsrBusy] = useState(false);
  const [deconstructBusy, setDeconstructBusy] = useState('');

  const [busy, setBusy] = useState('');
  const [busyBehind, setBusyBehind] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState('');
  const [recoveryDraft, setRecoveryDraft] = useState(null);
  const [missingDepBanner, setMissingDepBanner] = useState('');
  const [modal, setModal] = useState(null);
  const [renderResult, setRenderResult] = useState(null);
  const [renderProgress, setRenderProgress] = useState(0);
  const [compositionExport, setCompositionExport] = useState(null);
  const [packsData, setPacksData] = useState(null);
  const [packPathInput, setPackPathInput] = useState('');
  const [slotModalLayerId, setSlotModalLayerId] = useState('');
  const liveTheatre = useLiveTheatre({ pid, lang, zoom: tlZoom, isMobile, media, fps: FPS, onSeekFrame: setCurrentFrame, onNotice: setNotice });

  const mediaIntake = useMediaIntake((asset) => {
    setMedia((prev) => (prev.some((m) => m.id === asset.id) ? prev : [...prev, asset]));
    const curP = latestPRef.current;
    if (curP && !(curP.mediaIds || []).includes(asset.id)) {
      const nextHidden = (curP.hiddenAssets || []).filter((id) => id !== asset.id);
      commitProject({ ...curP, mediaIds: [...(curP.mediaIds || []), asset.id], hiddenAssets: nextHidden }, false);
    }
    if (isMobileRef.current) setNotice(`已匯入素材：${asset.name}（點一下即可加到時間軸）`);
  });
  const projectFile = useRef(null);
  const clipBoard = useRef(null);
  const [selectAll, setSelectAll] = useState(false);
  const [snapping, setSnapping] = useState(true);
  const saveTimerRef = useRef(null);
  const unsaved = useRef(null);
  const saving = useRef(null);
  const latestPRef = useRef(p);
  const followAiRef = useRef(followAi);
  const viewRef = useRef(view);
  const aiBannerTimerRef = useRef(null);
  const aiHighlightTimerRef = useRef(null);

  useEffect(() => {
    if (!notice) return undefined;
    const tmr = setTimeout(() => setNotice(''), 4200);
    return () => clearTimeout(tmr);
  }, [notice]);

  useEffect(() => { latestPRef.current = p; }, [p]);
  useEffect(() => {
    const onSeek = (e) => {
      const sec = Number(e.detail?.sec);
      if (!Number.isFinite(sec)) return;
      setCurrentFrame(Math.round(sec * (latestPRef.current?.fps || 30)));
      document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec);
      window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: sec } }));
    };
    const onSelect = (e) => {
      const k = String(e.detail?.tlKey || '');
      if (k.startsWith('layer:')) { setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(k.slice(6)); }
      else if (k.startsWith('cue:')) { setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setSelectedCueId(k.slice(4)); }
      else if (k.startsWith('clip:')) { setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(Number(k.slice(5))); }
    };
    window.addEventListener('alter-seek-sec', onSeek);
    window.addEventListener('alter-select-item', onSelect);
    return () => { window.removeEventListener('alter-seek-sec', onSeek); window.removeEventListener('alter-select-item', onSelect); };
  }, []);

  useEffect(() => { followAiRef.current = followAi; lsPut('followAi', followAi); }, [followAi]);
  useEffect(() => { viewRef.current = view; }, [view]);

  const safeCur = Math.min(curIndex, Math.max(0, p.clips.length - 1));
  const curClip = p.clips[safeCur];
  const urls = useMemo(() => Object.fromEntries(media.map((m) => [m.id, location.origin + m.url])), [media]);
  const ratios = useMemo(() => Object.fromEntries(media.map((m) => [m.id, m.width / m.height])), [media]);
  const allReady = !!(p.clips.length || p.layers?.length || p.captionCues?.length) && p.clips.every((c) => urls[c.id]);

  useEffect(() => { document.documentElement.lang = langs[lang]; lsPut('lang', lang); }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#07080c' : '#eef2f6');
    lsPut('dark', dark);
  }, [dark]);
  useEffect(() => { if (pid) lsPut('draft', { id: pid, p }); }, [pid, p]);
  useEffect(() => { location.hash = view === 'editor' ? '#editor' : '#projects'; }, [view]);

  const refreshAudio = async () => {
    const res = await api('audio/catalog');
    setAudioCatalog(res.items || []);
    setEarshotRecipes(res.earshotRecipes || []);
  };
  useEffect(() => {
    const reload = async () => { if (await flushRef.current()) location.reload(); else setNotice('未能儲存，已保留目前剪輯。請重試後再返回。'); };
    window.addEventListener('alter-save-and-reload', reload);
    return () => window.removeEventListener('alter-save-and-reload', reload);
  }, []);
  const flushRef = useRef(async () => true);
  const flushEdits = async () => {
    clearTimeout(saveTimerRef.current);
    if (saving.current) return saving.current;
    if (!unsaved.current) return true;
    const work = async () => {
      while (unsaved.current) {
        const doc = unsaved.current;
        try {
          const saved = await api('projects', doc);
          if (unsaved.current === doc) unsaved.current = null;
          try { localStorage.removeItem('alter.recovery.' + doc.id); } catch {}
          setRecoveryDraft((cur) => (cur?.pid === doc.id ? null : cur));
          setProjects((prev) => [saved, ...prev.filter((x) => x.id !== doc.id)]);
        } catch {
          setSaveStatus('未儲存 · 可重試');
          return false;
        }
      }
      setSaveStatus(t('saved'));
      setLastSavedAt(new Date().toTimeString().slice(0, 5));
      return true;
    };
    saving.current = work().finally(() => { saving.current = null; });
    return saving.current;
  };
  flushRef.current = flushEdits;
  useEffect(() => {
    const warn = (e) => { if (unsaved.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  useEffect(() => {
    let live = true;
    const failed = (msg) => { if (live) setNotice(msg); };
    api('startup').then(async (st) => {
      if (live && st.loadingPacks) {
        setMedia(st.assets || []);
        setMcpPath(st.mcpPath || '');
        if (Array.isArray(st.effects)) setEnabledEffects(st.effects);
        setNotice('正在讀取素材包，內建效果與影片案例可先使用。');
        st = await api('status');
        if (live) setNotice(last=>last==='正在讀取素材包，內建效果與影片案例可先使用。'?'':last);
      }
      if (live) {
        setMedia(st.assets || []);
        setMcpPath(st.mcpPath || '');
        if (Array.isArray(st.effects)) setEnabledEffects(st.effects);
      }
    }).catch(() => failed('未能載入素材狀態，請重新整理'));
    fetch('/catalog.json').then((r) => { if (!r.ok) throw Error(); return r.json(); }).then((cat) => { if (live) { setCatalog(cat); setEnabledEffects((prev) => (prev === null ? cat.map((x) => x.id) : prev)); } }).catch(() => failed('未能載入動態效果，請重新整理'));
    api('audio/catalog').then((aud) => { if (live) { setAudioCatalog(aud.items || []); setEarshotRecipes(aud.earshotRecipes || []); } }).catch(() => failed('音源暫時無法載入，其他剪輯功能仍可使用'));
    api('asr/status').then((st) => { if (live) setAsrStatus(st); }).catch(() => {});
    api('doctor').then((d) => {
      if (live && d?.checks?.some((c) => ['ffmpeg', 'ffprobe'].includes(c.id) && !c.ok)) {
        setMissingDepBanner('brew install ffmpeg');
      }
    }).catch(() => {});
    api('references').then((d) => {
      if (!live) return;
      const list = d.references || [];
      setRefs(list);
      if (list.length) setSelectedRefId((prev) => prev || list[0].id);
    }).catch(() => {});
    api('projects').then(async (projRes) => {
      if (!live) return;
      const list = projRes.projects || [];
      setProjects(list);
      if (initialUrlPid) {
        let target = list.find((x) => x.id === initialUrlPid);
        if (!target) {
          target = await api(`projects/${encodeURIComponent(initialUrlPid)}`).catch(() => null);
        }
        if (live && target?.p) {
          setPid(target.id);
          setP(withClipIds(target.p));
          setView('editor');
          try {
            const raw = localStorage.getItem('alter.recovery.' + target.id);
            const rec = raw ? JSON.parse(raw) : null;
            if (rec?.p && JSON.stringify(rec.p) !== JSON.stringify(target.p)) setRecoveryDraft(rec);
          } catch {}
          return;
        }
      }
      if (!list.length) {
        localStorage.removeItem('alter.v5.draft');
        setPid('');
        setView('projects');
      } else if (!seed?.p || !list.some((x) => x.id === seed?.id)) {
        setPid(list[0].id);
        setP(withClipIds(list[0].p));
      }
    }).catch(() => failed('未能載入專案列表，請重新整理'));

    const describeProjectDiff = (prevP, nextP, evt = {}) => {
      if (!nextP) return null;
      if (evt.focusLayerId) {
        const layer = (nextP.layers || []).find((l) => l.id === evt.focusLayerId);
        return {
          track: layer?.track || 'FX',
          timeSec: Number.isFinite(evt.focusTimeSec) ? Number(evt.focusTimeSec) : Number(layer?.start) || 0,
          focusLayerId: evt.focusLayerId,
        };
      }
      if (evt.focusCueId) {
        const cue = (nextP.captionCues || []).find((c) => c.id === evt.focusCueId);
        return {
          track: 'T',
          timeSec: Number.isFinite(evt.focusTimeSec) ? Number(evt.focusTimeSec) : Number(cue?.start) || 0,
          focusCueId: evt.focusCueId,
        };
      }
      if (Number.isInteger(evt.focusClipIndex)) {
        const entry = placement(nextP).find((e) => e.idx === evt.focusClipIndex);
        return {
          track: `V${entry?.track || 1}`,
          timeSec: Number.isFinite(evt.focusTimeSec) ? Number(evt.focusTimeSec) : Number(entry?.at) || 0,
          focusClipIndex: evt.focusClipIndex,
        };
      }
      if (Number.isFinite(evt.focusTimeSec)) {
        return { track: evt.track || 'V1', timeSec: Number(evt.focusTimeSec) };
      }
      if (!prevP) return null;

      const prevCues = prevP.captionCues || [];
      const nextCues = nextP.captionCues || [];
      if (JSON.stringify(prevCues) !== JSON.stringify(nextCues)) {
        const changed = nextCues.find((c, i) => JSON.stringify(c) !== JSON.stringify(prevCues[i])) || nextCues[0];
        if (changed) return { track: 'T', timeSec: Number(changed.start) || 0, focusCueId: changed.id || '' };
        return { track: 'T', timeSec: 0 };
      }

      const prevLayers = prevP.layers || [];
      const nextLayers = nextP.layers || [];
      if (JSON.stringify(prevLayers) !== JSON.stringify(nextLayers)) {
        const changed = nextLayers.find((l) => {
          const old = prevLayers.find((o) => o.id === l.id);
          return !old || JSON.stringify(old) !== JSON.stringify(l);
        }) || nextLayers[0];
        if (changed) {
          return {
            track: changed.track || (changed.kind === 'audio' ? 'A1' : 'FX'),
            timeSec: Number(changed.start) || 0,
            focusLayerId: changed.id || '',
          };
        }
        return { track: 'FX', timeSec: 0 };
      }

      const prevClips = prevP.clips || [];
      const nextClips = nextP.clips || [];
      if (JSON.stringify(prevClips) !== JSON.stringify(nextClips)) {
        const idx = nextClips.findIndex((c, i) => JSON.stringify(c) !== JSON.stringify(prevClips[i]));
        const safeIdx = idx >= 0 ? idx : Math.max(0, nextClips.length - 1);
        const entry = placement(nextP).find((e) => e.idx === safeIdx);
        return {
          track: `V${entry?.track || 1}`,
          timeSec: Number(entry?.at) || 0,
          focusClipIndex: nextClips.length ? safeIdx : null,
        };
      }

      if (JSON.stringify(prevP.beatMarkers || []) !== JSON.stringify(nextP.beatMarkers || [])) {
        return { track: 'A1', timeSec: Number(nextP.beatMarkers?.[0]) || 0 };
      }

      const visualKeys = ['look', 'filter', 'transition', 'aspect', 'ratio', 'bg', 'bgColor', 'title', 'name', 'fps'];
      if (visualKeys.some((k) => JSON.stringify(prevP[k]) !== JSON.stringify(nextP[k]))) {
        return { selector: '.ac-stage-frame' };
      }
      return null;
    };

    const focusFromAi = (evt = {}) => {
      if (!followAiRef.current) return;
      const fpsNow = latestPRef.current?.fps || 30;
      if (Number.isFinite(evt.focusTimeSec)) {
        const sec = Math.max(0, Number(evt.focusTimeSec));
        window.dispatchEvent(new Event('alter-before-ai-seek'));
        setCurrentFrame(Math.round(sec * fpsNow));
        document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec);
        window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: sec } }));
      }
      if (evt.focusLayerId) {
        setSelectedCueId('');
        setSelectedLayerId(evt.focusLayerId);
      } else if (evt.focusCueId) {
        setSelectedLayerId('');
        setSelectedCueId(evt.focusCueId);
      } else if (Number.isInteger(evt.focusClipIndex)) {
        setSelectedLayerId('');
        setSelectedCueId('');
        setCurIndex(evt.focusClipIndex);
      }
      if (evt.focusLayerId || evt.focusCueId || Number.isInteger(evt.focusClipIndex)) {
        setAiHighlight({ layerId: evt.focusLayerId || '', cueId: evt.focusCueId || '', clipIndex: evt.focusClipIndex, ts: Date.now() });
        if (aiHighlightTimerRef.current) clearTimeout(aiHighlightTimerRef.current);
        aiHighlightTimerRef.current = setTimeout(() => setAiHighlight(null), 3400);
      }
    };

    const sseListeners = new Map();
    const esAdapter = {
      addEventListener(name, fn) {
        if (!sseListeners.has(name)) sseListeners.set(name, []);
        sseListeners.get(name).push(fn);
      },
    };
    const onConnected = () => setSseConnected(true);
    esAdapter.addEventListener('connected', onConnected);
    esAdapter.addEventListener('assets-changed', (ev) => {
      try { const d = JSON.parse(ev.data); if (d.assets) setMedia(d.assets); } catch {}
    });
    esAdapter.addEventListener('asr-status', (ev) => {
      try { setAsrStatus(JSON.parse(ev.data)); } catch {}
    });
    esAdapter.addEventListener('audio-changed', () => { void refreshAudio(); });
    esAdapter.addEventListener('agent-activity', (ev) => {
      try {
        const d = JSON.parse(ev.data);
        setLiveAi(d);
        setAgentLogs((prev) => [`${d.actor || 'AI'} · ${d.step}`, ...prev.slice(0, 14)]);
        focusFromAi(d);
        const hasRealTarget =
          Number.isFinite(d.focusTimeSec) ||
          Boolean(d.focusLayerId) ||
          Boolean(d.focusCueId) ||
          Number.isInteger(d.focusClipIndex) ||
          Boolean(d.track);
        if (d.phase === 'done') {
          if (hasRealTarget) {
            finishRealCursorAction('agent-activity', {
              track: d.track || '',
              timeSec: Number.isFinite(d.focusTimeSec) ? d.focusTimeSec : null,
              focusLayerId: d.focusLayerId || '',
              focusCueId: d.focusCueId || '',
              focusClipIndex: Number.isInteger(d.focusClipIndex) ? d.focusClipIndex : null,
              label: d.step || '',
              detail: d.detail || '',
            });
          } else {
            finishRealCursorAction('agent-activity');
          }
        } else if (d.phase === 'error') {
          clearRealCursorAction('agent-activity');
        } else if (hasRealTarget) {
          startRealCursorAction({
            id: 'agent-activity',
            track: d.track || '',
            timeSec: Number.isFinite(d.focusTimeSec) ? d.focusTimeSec : null,
            focusLayerId: d.focusLayerId || '',
            focusCueId: d.focusCueId || '',
            focusClipIndex: Number.isInteger(d.focusClipIndex) ? d.focusClipIndex : null,
            label: d.step || '',
            detail: d.detail || '',
          });
        }
        if (aiBannerTimerRef.current) clearTimeout(aiBannerTimerRef.current);
        if (d.phase === 'done' || d.phase === 'error') {
          const hideWhenIdle = () => {
            if (teachIsRunning()) aiBannerTimerRef.current = setTimeout(hideWhenIdle, 8500);
            else setLiveAi(null);
          };
          aiBannerTimerRef.current = setTimeout(hideWhenIdle, 8500);
        }
      } catch {}
    });
    esAdapter.addEventListener('component-ui', (ev) => {
      try {
        const d = JSON.parse(ev.data || '{}');
        if (!d.projectId || d.projectId === pid) {
          window.dispatchEvent(new CustomEvent('alter-set-open-component', { detail: d }));
        }
      } catch {}
    });
    esAdapter.addEventListener('references-changed', (ev) => {
      try {
        const { id } = JSON.parse(ev.data || '{}');
        api('references').then((d) => { setRefs(d.references || []); if (id) setSelectedRefId(id); }).catch(() => {});
        setNotice('AI 已完成解構，結果已加入「已解構紀錄」');
      } catch {}
    });
    esAdapter.addEventListener('projects-changed', (ev) => {
      try {
        const x = JSON.parse(ev.data);
        if (x.op === 'rename' && x.id === pid) {
          setP((v) => ({ ...v, name: x.name }));
          if (unsaved.current?.id === pid) unsaved.current = { ...unsaved.current, p: { ...unsaved.current.p, name: x.name } };
        }
        api('projects').then((r) => { if (live) setProjects(r.projects || []); }).catch(() => {});
        window.dispatchEvent(new Event('alter-library-changed'));
      } catch {}
    });
    esAdapter.addEventListener('project-updated', (ev) => {
      try {
        const d = JSON.parse(ev.data);
        if (d.source !== 'ui' && d.project) {
          const prevP = latestPRef.current;
          const diffOps = diffProjectOps(prevP, d.project.p);
          const target = describeProjectDiff(prevP, d.project.p, d) || diffOps[0] || null;
          if (d.project.id === pid) {
            setHistory((h) => [...h.slice(-29), prevP]);
            setFuture([]);
            setP(withClipIds(d.project.p));
            const teach = diffTeachSteps(prevP, d.project.p);
            if (teach.length) {
              // Preserve the actual packed row and minimum block width before React removes it.
              for (const step of teach) {
                if (step.op === 'add' && step.layerId) {
                  const id = d.project.p.layers?.find(l => l.id === step.layerId)?.componentId;
                  if (id?.startsWith('ai-')) step.autoComponent = id;
                }
                if (step.op !== 'remove') continue;
                const key = step.layerId ? `layer:${step.layerId}` : `cue:${step.cueId}`;
                const block = document.querySelector(`[data-tl-key="${CSS.escape(key)}"]`);
                const lane = block?.closest('[data-lane]');
                if (!lane) continue;
                const r = block.getBoundingClientRect(), parent = lane.getBoundingClientRect();
                step.oldBox = { x: r.left - parent.left, y: r.top - parent.top, width: r.width, height: r.height };
                if(step.layerId && r.width && r.height)step.oldBox.absolute=r.toJSON();
                step.removedKey = key;
              }
              // Replay the real steps (block → click → changed field) after React has painted the new state.
              requestAnimationFrame(() => requestAnimationFrame(() => enqueueTeachSteps(teach, { actor: d.actor })));
            } else if (target) {
              requestAnimationFrame(() => pulseRealCursorAction({
                id: 'project-updated',
                ...target,
                label: target.label || d.step || '已更新時間軸',
                detail: target.detail || '',
              }));
            }
          } else if (followAiRef.current && viewRef.current === 'projects') {
            setPid(d.project.id);
            setP(withClipIds(d.project.p));
            setView('editor');
            if (target) {
              requestAnimationFrame(() => pulseRealCursorAction({
                id: 'project-updated',
                ...target,
                label: target.label || d.step || '已更新時間軸',
                detail: target.detail || '',
              }));
            }
          }
          focusFromAi(d);
        }
        api('projects').then((r) => setProjects(r.projects || [])).catch(() => {});
      } catch {}
    });
    esAdapter.addEventListener('brands-changed', () => window.dispatchEvent(new Event('alter-brands')));
    bindLiveTheatreEvents(esAdapter);

    const sseHandlers = {
      onerror: () => setSseConnected(false),
      onAny: (eventName, rawData) => {
        if (eventName === 'connected') setSseConnected(true);
        const fns = sseListeners.get(eventName);
        if (fns) fns.forEach((fn) => fn({ type: eventName, data: rawData }));
      },
    };
    const unsubscribeSse = subscribeSharedEvents('/api/events', sseHandlers, {
      namedEvents: [...sseListeners.keys()],
    });
    setSseConnected(true);
    return () => { live = false; unsubscribeSse(); };
  }, [pid]);

  const pinCleanRef = useRef((x) => x);
  const commitProject = (nextP, pushHistory = true, { fromCompare = false } = {}) => {
    if(nextP.layers)nextP={...nextP,layers:independentTracks(nextP.layers,nextP.trackStates)};
    if (compare.option && !fromCompare) { setNotice('正在試看候選版本；請先選「原片」再修改。'); return; }
    if (liveTheatre.spectate || liveTheatre.previewP) { setNotice(liveTheatre.spectate ? '觀看模式只可回答問題；請先關閉觀看模式再修改。' : '正在預覽原片；請切回「剪輯後」再修改。'); return; }
    if ((nextP.fps || 30) !== FPS) setCurrentFrame((v) => Math.max(0, Math.min(lengthOf(nextP) - 1, Math.round((v * (nextP.fps || 30)) / FPS))));
    if (pushHistory) {
      const before = pinCleanRef.current(p);
      setHistory((h) => [...h.slice(-29), before]);
      setFuture([]);
    }
    setP(withClipIds(nextP));
    const capWarns = detectModelCapWarnings(nextP);
    if (capWarns.length) setNotice(capWarns[0]);
    const targetId = pid || `proj-${uid().slice(0, 8)}`;
    if (!pid) setPid(targetId);
    try {
      localStorage.setItem('alter.recovery.' + targetId, JSON.stringify({ pid: targetId, ts: Date.now(), p: nextP }));
    } catch {}
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveStatus('儲存中…');
    unsaved.current = { id: targetId, p: nextP, source: 'ui' };
    saveTimerRef.current = setTimeout(flushEdits, 350);
  };

  const findAdjacentSeams = (proj = p) => {
    const entries = placement(proj);
    const out = [];
    for (const next of entries) {
      const prev = entries.find((v) => v.idx !== next.idx && v.track === next.track && Math.abs((v.at + v.duration) - next.at) < 0.06);
      if (prev) out.push({ prev, next });
    }
    return out;
  };

  const clearSelection = () => {
    setMultiSel([]);
    setSelectedLayerId('');
    setSelectedCueId('');
    setSelectedSeam(null);
    setCurIndex(-1);
  };

  const toggleMultiSel = (token) => {
    if (!token) return;
    setSelectedSeam(null);
    setMultiSel((prev) => {
      let base = prev;
      if (!base.length) {
        if (selectedLayerId) base = [`layer:${selectedLayerId}`];
        else if (selectedCueId) base = [`cue:${selectedCueId}`];
        else if (safeCur >= 0 && p.clips?.[safeCur]) base = [`clip:${safeCur}`];
      }
      if (base.includes(token)) return base.filter((x) => x !== token);
      return [...base, token];
    });
  };

  const applySeamTransition = (targetClipIdx, transitionId, customDur = null, veilInk) => {
    const seams = findAdjacentSeams(p);
    const match = seams.find((s) => s.next.idx === targetClipIdx);
    if (!match) {
      setNotice(T('需要兩段相鄰影片才可套用轉場，請先加入第二段素材'));
      return false;
    }
    const { prev, next } = match;
    if (!transitionId || transitionId === 'cut') {
      const nextClips = p.clips.map((c, i) => (i === targetClipIdx ? { ...c, transition: 'cut', packSeam: undefined } : c));
      commitProject({ ...p, clips: nextClips });
      setSelectedSeam(null);
      setNotice(T('移除轉場 (硬切)'));
      return true;
    }
    const existingDur = p.clips[targetClipIdx]?.transitionDuration;
    const td = Math.round(Math.max(0.15, Math.min(2.0, Number(customDur ?? existingDur ?? 0.45))) * 100) / 100;
    const nextClips = p.clips.map((c, i) => (i === targetClipIdx ? { ...c, transition: transitionId, transitionDuration: td, veilInk:veilInk??(transitionId===c.transition?c.veilInk:undefined), packSeam: undefined } : c));
    const nextP = { ...p, clips: nextClips };
    commitProject(nextP);
    setSelectedLayerId('');
    setSelectedCueId('');
    setMultiSel([]);
    setCurIndex(targetClipIdx);
    setSelectedSeam({ clipIdx: targetClipIdx, prevIdx: prev.idx });
    const seekSec = Math.min(Math.max(0, next.at + Math.min(0.18, td * 0.35)), Math.max(0, (lengthOf(nextP) - 1) / FPS));
    setCurrentFrame(Math.round(seekSec * FPS));
    document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(seekSec);
    const lbl = igTransitions.find((tr) => tr.id === transitionId)?.labels?.[lang] || igTransitions.find((tr) => tr.id === transitionId)?.labels?.[0] || transitionId;
    setNotice(T('已套用轉場：') + lbl);
    return true;
  };

  const handleSmartTransitionClick = (transitionId) => {
    const seams = findAdjacentSeams(p);
    if (!seams.length) {
      setNotice(T('需要兩段相鄰影片才可套用轉場，請先加入第二段素材'));
      return false;
    }
    const picked =
      (selectedSeam && seams.find((s) => s.next.idx === selectedSeam.clipIdx)) ||
      seams.find((s) => s.next.idx === safeCur) ||
      seams.find((s) => s.prev.idx === safeCur) ||
      seams[0];
    return applySeamTransition(picked.next.idx, transitionId);
  };

  const patchProject = (patch) => commitProject({ ...p, ...patch });
  compareApplyRef.current = (nextP) => commitProject({ ...p, ...nextP, name: p.name }, true, { fromCompare: true });
  const patchClipAtIdx = (targetIdx, patch) => {
    if (targetIdx < 0 || !p.clips?.[targetIdx]) {
      setNotice('請先點「+ 加素材」加入一段影片，再套用濾鏡或轉場');
      return;
    }
    const prevClip = p.clips[targetIdx];
    let mergedPatch = { ...(patch.transition !== undefined ? { packSeam: undefined } : {}), ...patch };
    const CLIP_ANIM_KEYS = ['panX', 'panY', 'zoom', 'scaleX', 'scaleY', 'rotate', 'opacity', 'borderRadius'];
    const touchesAnim = CLIP_ANIM_KEYS.some((k) => k in patch);
    if (prevClip.keyframes?.enabled && prevClip.keyframes.auto !== false && touchesAnim && !('keyframes' in patch)) {
      const entry = placement(p).find((e) => e.idx === targetIdx);
      const dur = entry?.duration || Math.max(0.2, (prevClip.end - prevClip.start) / (prevClip.clipSpeed || p.speed || 1));
      const localT = Math.max(0, Math.min(dur, (currentFrame / FPS) - (entry?.at || 0)));
      const nextClipView = { ...prevClip, ...mergedPatch };
      const kfPatch = {};
      if ('panX' in patch) kfPatch.x = patch.panX;
      if ('panY' in patch) kfPatch.y = patch.panY;
      if ('zoom' in patch) kfPatch.scale = patch.zoom;
      if ('scaleX' in patch || 'zoom' in patch) kfPatch.scaleX = (nextClipView.zoom ?? 1) * (nextClipView.scaleX ?? 1);
      if ('scaleY' in patch || 'zoom' in patch) kfPatch.scaleY = (nextClipView.zoom ?? 1) * (nextClipView.scaleY ?? 1);
      if ('rotate' in patch) kfPatch.rotate = patch.rotate;
      if ('opacity' in patch) kfPatch.opacity = patch.opacity;
      if ('borderRadius' in patch) kfPatch.borderRadius = patch.borderRadius;
      mergedPatch.keyframes = upsertKeyframeAt(prevClip.keyframes, localT, kfPatch, baseValuesForClip(prevClip), dur);
    }
    const nextClips = p.clips.map((c, i) => (i === targetIdx ? { ...c, ...mergedPatch } : c));
    commitProject({ ...p, clips: nextClips });
  };
  const patchClip = (patch) => {
    const targetIdx = curClip ? safeCur : (p.clips?.length ? 0 : -1);
    if (targetIdx < 0) {
      setNotice('請先點「+ 加素材」加入一段影片，再套用濾鏡或轉場');
      return false;
    }
    if (targetIdx !== safeCur) setCurIndex(targetIdx);
    patchClipAtIdx(targetIdx, patch);
    if (patch.filter !== undefined) {
      const lbl = igFilters.find((f) => f.id === patch.filter)?.labels?.[lang] || igFilters.find((f) => f.id === patch.filter)?.labels?.[0] || patch.filter;
      setNotice('已套用濾鏡：' + lbl);
      if (isMobile && mobileSheetFull) setMobileSheetFull(false);
    } else if (patch.transition !== undefined) {
      const lbl = igTransitions.find((tr) => tr.id === patch.transition)?.labels?.[lang] || igTransitions.find((tr) => tr.id === patch.transition)?.labels?.[0] || patch.transition;
      setNotice(T('已套用轉場：') + lbl);
      if (isMobile && mobileSheetFull) setMobileSheetFull(false);
    }
  };

  const undo = () => {
    if (cropMode.session) { cropMode.back(); return; }   // 裁剪途中，復原只退裁剪嘅一步
    if (!history.length) return;
    const prev = history.at(-1);
    const restored = (prev.layers || []).find((l) => !p.layers?.some((v) => v.id === l.id));
    if (restored) setSelectedLayerId(restored.id);
    const current = pinCleanRef.current(p);
    setFuture((f) => [current, ...f]);
    setHistory((h) => h.slice(0, -1));
    commitProject(prev, false);
  };
  const redo = () => {
    if (cropMode.session || !future.length) return;
    const [next, ...rest] = future;
    if (!next.layers?.some((l) => l.id === selectedLayerId)) setSelectedLayerId('');
    const current = pinCleanRef.current(p);
    setHistory((h) => [...h, current]);
    setFuture(rest);
    commitProject(next, false);
  };

  const modeBlocked = Boolean(compare.option || liveTheatre.previewP || liveTheatre.spectate);
  const modeSeek = (sec) => { const to = Math.max(0, Math.min(lengthOf(p) - 1, Math.round(sec * FPS))); setCurrentFrame(to); document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(to / FPS); };
  const cropMode = useCropMode({ p, sec: currentFrame / FPS, commit: commitProject, seek: modeSeek, selectedLayerId, selectedCueId, curIndex, pid, blocked: modeBlocked, notify: setNotice, ratios });
  useSpace({ p, latest: latestPRef, commit: (next) => commitProject(next, false), pid, blocked: modeBlocked });
  const cutoutMode = useCutout({ p, latest: latestPRef, commit: (next) => commitProject(next), notify: setNotice, pid, words: { ready: say4('背景已移除，可以加陰影或者放第二段片做背景。', 'Background removed. Add a shadow, or put another clip behind.', '배경을 제거했습니다. 그림자를 넣거나 뒤에 다른 클립을 놓아 보세요.', '背景を削除しました。影を付けるか、後ろに別のクリップを置けます。'), changed: say4('片段已經改動，請再按一次「移除背景」。', 'The clip changed. Press Remove background again.', '클립이 바뀌었습니다. 배경 제거를 다시 눌러 주세요.', 'クリップが変わりました。もう一度「背景を削除」を押してください。'), failed: say4('未能移除背景，請再試一次。', 'Could not remove the background. Please try again.', '배경을 제거하지 못했습니다. 다시 시도해 주세요.', '背景を削除できませんでした。もう一度お試しください。') } });
  const curAsset = media.find((m) => m.id === curClip?.id), transparentClip = curAsset?.still === 'png';
  // 拖滑桿嗰陣直接改預覽，放手先記一步
  const previewClip = ({ shadow }) => { const doc = document.querySelector('.ac-stage-iframe')?.contentDocument, el = doc?.getElementById(`v-${safeCur}`); if (!el) return; const own = el.style.filter.replace(/drop-shadow\((?:[^()]|\([^()]*\))*\)/g, '').replace(/^none$/, '').trim(); el.style.filter = [own, clipShade({ shadow }, canvasSize(p)[0], true)].filter(Boolean).join(' ') || 'none'; };
  // 四角變形模式
  const pinMode = usePinMode({
    p, sec: currentFrame / FPS, commit: commitProject, history, setHistory, future, setFuture, selectedLayerId, selectedCueId, curIndex, pid,
    blocked: modeBlocked, notify: setNotice,
    seek: modeSeek,
  });
  pinCleanRef.current = pinMode.clean;
  const cropOpenRef = useRef(null); cropOpenRef.current = cropMode.open;
  const distortOpenRef = useRef(null); distortOpenRef.current = pinMode.open;
  const finishModes = () => { if (cropMode.session) cropMode.done(); if (pinMode.session) pinMode.done(); };
  // 手機：收起抽屜，成個畫面讓俾四隻角
  const cropOpen = Boolean(cropMode.session), pinOpen = Boolean(pinMode.session) || cropOpen;
  useEffect(() => { if (pinOpen && isMobileRef.current) { setMobileTab('preview'); setMobileSheetFull(false); } }, [pinOpen]);
  // 離開編輯器（返去工程列表）當完成，唔好留低空白平面
  useEffect(() => { if (view !== 'editor') { pinMode.done(); cropMode.done(); } }, [view]);
  const phoneLayer = (p.layers || []).find((l) => l.id === selectedLayerId);
  const modeRef = useRef(null); modeRef.current = { open: pinOpen, finish: finishModes };

  const unavailNotifiedRef = useRef('');
  useEffect(() => {
    if (view !== 'editor' || !pid || enabledEffects === null) return;
    const key = `${pid}:${(p.layers || []).map((l) => l.presetId).join(',')}:${(p.clips || []).map((c) => `${c.fx || ''}|${c.mofast || ''}|${c.filter || ''}|${c.transition || ''}`).join(',')}`;
    if (unavailNotifiedRef.current === key) return;
    const unavail = findUnavailableEffects(p, { enabledFx: enabledEffects });
    if (unavail.ids.length) {
      unavailNotifiedRef.current = key;
      setNotice(unavailableMessage(unavail.ids, lang));
    }
  }, [view, pid, enabledEffects, p]);

  const openProjectDoc = (doc) => {
    setHistory([]);
    setFuture([]);
    setPid(doc.id);
    setP(withClipIds(doc.p));
    try {
      const raw = localStorage.getItem('alter.recovery.' + doc.id);
      const rec = raw ? JSON.parse(raw) : null;
      if (rec?.p && JSON.stringify(rec.p) !== JSON.stringify(doc.p)) setRecoveryDraft(rec);
      else setRecoveryDraft(null);
    } catch {
      setRecoveryDraft(null);
    }
    setCurIndex(0);
    setSelectedLayerId('');
    setSelectedCueId('');
    setMultiSel([]);
    setSelectedSeam(null);
    setCurrentFrame(0);
    setView('editor');
    const fxList = Array.isArray(enabledEffects) ? enabledEffects : catalog.map((x) => x.id);
    const unavail = findUnavailableEffects(doc.p, { enabledFx: fxList });
    if (unavail.ids.length) setNotice(unavailableMessage(unavail.ids, lang));
  };

  const handleApplyTemplate = (tpl) => {
    try {
      const next = applyVideoTemplate(p, tpl, media, lang, () => uid().slice(0, 8));
      commitProject(next);
      setCurIndex(0);
      setCurrentFrame(0);
      setNotice(lang ? `Applied template: ${tpl.name[lang] || tpl.name[0]} (⌘Z to undo)` : `已套用模板：${tpl.name[0]}。上方可逐格換片，想還原原本剪輯按 ⌘Z`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleReplaceTemplateSlot = (slotId, asset) => {
    const next = replaceTemplateSlot(p, slotId, asset);
    commitProject(next);
    setNotice(lang ? `Updated slot with ${asset.name || asset.id}` : `已換入素材：${asset.name || asset.id}`);
  };

  const handleImportForTemplateSlot = async (slotId, file) => {
    const resp = await fetch('/api/import', {
      method: 'POST',
      headers: { 'x-file-name': encodeURIComponent(file.name) },
      body: file,
    });
    const asset = await resp.json();
    if (!resp.ok || !asset?.id) throw Error(asset?.error || '匯入失敗');
    setMedia((m) => (m.some((x) => x.id === asset.id) ? m : [asset, ...m]));
    const next = replaceTemplateSlot(latestPRef.current || p, slotId, asset);
    commitProject(next);
    setNotice(lang ? `Imported & slotted ${asset.name || asset.id}` : `已匯入並填入槽位：${asset.name || asset.id}`);
  };

  const handleAutoBeatCut = async (opts = {}) => {
    startRealCursorAction({ id: 'beat-cut', track: 'V1', timeSec: 0, selector: '.ac-timeline [data-lane="V1"]' });
    try {
      let beats = p.beatMarkers || [];
      if (beats.length < 2) {
        const r = await api('beats', { id: curClip?.id, projectId: pid });
        beats = r?.beatMarkers || [];
      }
      const res = autoCutClipsToBeats(p, media, { beatMarkers: beats, everyBeat: opts.everyBeat || 2, mode: opts.mode || 'cut', fps: FPS });
      if (!res.cutsApplied) {
        setNotice(lang ? 'Add at least one video clip and audio beat first.' : '請先加入影片片段並偵測鼓點');
        clearRealCursorAction('beat-cut');
        return;
      }
      commitProject(res.p);
      finishRealCursorAction('beat-cut', { track: 'V1', timeSec: res.firstBeatSec || 0 });
      setNotice(lang ? `Aligned ${res.cutsApplied} clips to beats` : `已完成跟拍剪輯（對齊 ${res.cutsApplied} 個拍點段落）`);
    } catch {
      clearRealCursorAction('beat-cut');
      setNotice(lang ? 'Beat detection failed' : '偵測鼓點失敗');
    }
  };

  const handleClearBeats = () => {
    patchProject({ beatMarkers: [] });
    setNotice(lang ? 'Cleared beat markers' : '已清除時間軸鼓點');
  };

  const handleSmartReframe = async (targetSize = 'tall') => {
    if (!p.clips?.length) return;
    setReframeBusy(true);
    try {
      const res = await api('reframe', { projectId: pid, clips: p.clips, targetSize });
      const next = applySmartReframe(p, res?.results || [], targetSize, media);
      commitProject(next);
      const usedVision = (res?.results || []).some((r) => r.method === 'vision');
      setNotice(lang
        ? `Auto-Reframe complete (${targetSize})`
        : `已完成主體追蹤轉比例（${usedVision ? '人物對位追蹤' : '視覺焦點對位'}）`);
    } catch {
      setNotice(lang ? 'Auto-Reframe failed' : '主體追蹤轉比例失敗，請確認素材檔案');
    } finally {
      setReframeBusy(false);
    }
  };

  const createNewProject = async (size = 'tall', folderId = '') => {
    const newId = `proj-${uid().slice(0, 8)}`;
    const nextP = { ...initial(), size, name: size === 'tall' ? '新增 IG Reels (9:16)' : size === 'square' ? '新增方片 (1:1)' : '新增橫片 (16:9)' };
    const saved = await api('projects', { id: newId, p: nextP, source: 'ui', folderId });
    setProjects((prev) => [saved, ...prev]);
    openProjectDoc(saved);
  };

  const organizeProjects = async (action) => {
    const result = await api('project-library', action);
    setProjects(result.projects);
    return result;
  };

  const handleDropPreset = async (payload, sec = 0, extra = {}) => {
    if (!payload) return;
    const entry=freeById.get(payload.presetId);
    if(entry?.kind==='speaker'){
      const layers=speechLayers(entry.id,p,Math.max(0,sec),uid);
      commitProject({...p,layers:[...(p.layers||[]),...layers]});
      setMultiSel([]);setSelectedSeam(null);setSelectedCueId('');setSelectedLayerId(layers[0].id);
      if(isMobile&&mobileSheetFull)setMobileSheetFull(false);
      return true;
    }
    if(entry&&['frame','back','look'].includes(entry.kind)){
      const index=placement(p).find(r=>r.at<=sec&&sec<r.at+r.duration&&!r.clip.hidden)?.idx??safeCur;
      const clip=p.clips[index];
      if(!clip){setNotice(say4('請先加入一段影片。','Add a clip first.','먼저 영상을 추가하세요.','先に動画を追加してください。'));return false}
      if(entry.kind==='back'&&(clip.mockup?freeById.get(clip.mockup.surface)?.kind!=='frame':!liveCutout(clip))){
        setNotice(say4('請先選取已去背的人物片段。','Select a cutout clip first.','먼저 배경을 제거한 클립을 선택하세요.','先に背景を削除したクリップを選んでください。'));
        return false;
      }
      const patch=entry.kind==='look'?{filter:entry.id}:entry.kind==='frame'?{mockup:frameSettings(entry.id)}:
        clip.mockup?.surface?{mockup:{...clip.mockup,place:entry.id}}:{presenterSet:entry.id};
      patchClipAtIdx(index,patch);
      return true;
    }
    if (payload.kind === 'sfx' && payload.ovItem && !payload.audioUrl) {
      try {
        setNotice('正在下載免費音效並加入聲軌…');
        const dl = await api('audio/openverse-download', { item: payload.ovItem });
        const saved = dl?.item;
        if (!saved) { setNotice('音效下載失敗'); return; }
        await refreshAudio();
        payload = {
          kind: 'sfx',
          presetId: saved.id,
          label: `${saved.name} (${saved.filename})`,
          audioUrl: saved.url,
          filename: saved.filename,
          duration: saved.duration || 1.2,
          syncLeadMs: 0,
        };
      } catch {
        setNotice('音效下載失敗');
        return;
      }
    }
    if (payload.kind === 'transition') {
      const seams = findAdjacentSeams(p);
      if (!seams.length) {
        setNotice(T('需要兩段相鄰影片才可套用轉場，請先加入第二段素材'));
        return false;
      }
      let targetIdx = Number.isInteger(extra.seamClipIdx) ? extra.seamClipIdx : null;
      if (targetIdx === null) {
        let best = seams[0];
        let bestDist = Infinity;
        for (const s of seams) {
          const d = Math.abs(s.next.at - sec);
          if (d < bestDist) { bestDist = d; best = s; }
        }
        targetIdx = best.next.idx;
      }
      return applySeamTransition(targetIdx, payload.presetId);
    }
    if (payload.kind === 'transition-personal' && payload.asset) {
      const seams = findAdjacentSeams(p);
      const targetIdx = Number.isInteger(extra.seamClipIdx) ? extra.seamClipIdx : seams[0]?.next?.idx;
      if (targetIdx !== undefined) {
        setNotice(T('已套用轉場：') + (payload.label || 'Custom'));
      }
      return;
    }
    if (payload.kind === 'extra') {
      const r = await api('extra-packs/apply', { p, assetId: payload.presetId, at: sec, clipIndex: safeCur });
      commitProject(r.p);
      setNotice('已套用：' + payload.label);
      if (isMobile && mobileSheetFull) setMobileSheetFull(false);
      return;
    }
    if (payload.kind === 'media') {
      const a = media.find((m) => m.id === payload.presetId);
      if (a) {
        const track = Number(/^V(\d+)$/.exec(extra.track)?.[1] || 1);
        const next = dropClip(p, makeClip(a), track, sec);
        if (!next) { setNotice('軌道已滿，請改放在空白時段'); return; }
        const mediaIds = [...new Set([...(next.mediaIds || []), a.id])];
        commitProject({ ...next, mediaIds, hiddenAssets: (next.hiddenAssets || []).filter((id) => id !== a.id) });
        setCurIndex(next.clips.length - 1);
        setSelectedLayerId('');
        setSelectedCueId('');
        setNotice('已加入時間軸：' + (a.name || payload.label));
      }
      return;
    }
    if (payload.props?.mockup && !extra.forceLayer && (p.clips || []).length > 0) {
      const targetEntry = placement(p).find((e) => sec >= e.at && sec < e.at + e.duration) || placement(p)[safeCur];
      const targetIdx = targetEntry ? targetEntry.idx : (curClip ? safeCur : -1);
      if (targetIdx >= 0 && p.clips[targetIdx]) {
        const mk = normalizeClipMockup({
          ...payload.props.mockup,
          presetId: payload.presetId,
          label: payload.label,
          bgMode: payload.props.mockup.bgMode || 'blur',
        });
        if (mk) {
          const nextClips = p.clips.map((c, i) => (i === targetIdx ? { ...c, mockup: mk } : c));
          commitProject({ ...p, clips: nextClips });
          setSelectedLayerId('');
          setSelectedCueId('');
          setCurIndex(targetIdx);
          if (isMobile && mobileSheetFull) setMobileSheetFull(false);
          setNotice(`已合併 3D 裝置至片段（可右鍵分離）：${payload.label || mk.device}`);
          return;
        }
      }
    }
    const recipeHint = recipeButtons[payload.presetId];
    if (payload.kind === 'caption') {
      const nextMotion = recipeHint?.caption || payload.motion || 'pop';
      const nextCapStyle = normalizeCaptionStyle({ ...(p.captionStyle || {}), motion: nextMotion });
      const nextCapTracks = normalizeCaptionTracks(p.captionTracks, nextCapStyle).map((tr, idx) => (idx === 0 ? { ...tr, style: nextCapStyle } : tr));
      commitProject({ ...p, caption: nextMotion, captionStyle: nextCapStyle, captionTracks: nextCapTracks });
      setSelectedLayerId('');
      setNotice(`已套用至字幕軌（不另開 FX 圖層）：${payload.label || payload.presetId}`);
      if (isMobile && mobileSheetFull) setMobileSheetFull(false);
      return;
    }
    let layer = createLayerFromDrag(payload, sec, extra);
    if(extra.saved)layer={...layer,opacity:payload.opacity??1,duration:payload.duration||layer.duration};
    if (['fx','ac','mofast'].includes(layer.kind) && p.clips.length) {
      const end = Math.max(...placement(p).map(e=>e.at+e.duration));
      if (layer.start < end && end >= .2) {
        layer.start=Math.min(layer.start,end-.2);
        layer.duration=Math.min(layer.duration,end-layer.start);
      }
    }
    // 跟聲效果：有字幕就由呢刻蓋到講完為止，唔使自己拉長
    if (followsSpeech(layer)) { const last = (p.captionCues || []).filter((c) => (c.track || 'T') === 'T' && c.end > layer.start).reduce((m, c) => Math.max(m, c.end), 0), end = p.clips.length ? Math.max(...placement(p).map((e) => e.at + e.duration)) : last; if (last) layer.duration = Math.max(layer.duration, Math.round((Math.min(end, last + 0.3) - layer.start) * 100) / 100); }
    if (layer.kind === 'sfx') {
      const next = placeSound(p, layer, /^A\d+$/.test(extra.track) ? extra.track : 'A1');
      if (!next) { setNotice('聲軌已滿'); return; }
      commitProject(next);
      setSelectedSeam(null);
      setMultiSel([]);
      setSelectedCueId('');
      setSelectedLayerId(layer.id);
      setNotice('已加入音效：' + (layer.label || payload.label));
      return;
    }
    if (payload.kind === 'sfx' && /^A\d+$/.test(extra.track)) layer.track = extra.track;
    let nextClips = p.clips;
    const spec = mediaSlotSpec[layer.presetId];
    if ((spec || layer.props?.mockup) && !layer.props?.slotMedia?.length) {
      const pool = [...new Set([...p.clips.map((c) => c.id), ...media.filter((m) => userAsset(m) && !p.hiddenAssets?.includes(m.id)).map((m) => m.id)])];
      if (pool.length) {
        const cnt = spec?.defaultCount || 1;
        layer.props = {
          ...layer.props,
          slotMedia: Array.from({ length: cnt }, (_, i) => pool[i % pool.length]),
          ...(layer.props?.mockup ? { mockup: { ...layer.props.mockup, mediaId: pool[0] } } : {}),
        };
      }
    }
    const wantsBehind = Boolean(layer.behindPerson);
    const neededBehind = wantsBehind
      ? placement(p).filter((e) => e.at < sec + layer.duration && e.at + e.duration > sec && !e.clip.hidden)
      : [];
    if (wantsBehind && !neededBehind.length) {
      layer = { ...layer, behindPerson: false };
    }
    const pendingMaskNeeded = wantsBehind && neededBehind.some((n) => !n.clip.person);
    if (pendingMaskNeeded) {
      layer = { ...layer, behindPerson: false };
    }
    const nextProject = { ...p, clips: nextClips, layers: [...(p.layers || []), layer] };
    commitProject(nextProject);
    setSelectedSeam(null);
    setMultiSel([]);
    setSelectedCueId('');
    setSelectedLayerId(layer.id);
    const playSec = currentFrame / FPS;
    if (isV7(layer.presetId)) {
      const settled = Math.min(sec + Math.max(0.2, Math.min(2.4, layer.duration - 0.35)), Math.max(0, (lengthOf(nextProject) - 1) / FPS));
      setCurrentFrame(Math.round(settled * FPS));
      document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(settled);
    } else if (extra.saved || playSec < sec || playSec > sec + (layer.duration || 3)) {
      const targetSec = Math.min(Math.max(0, sec + (extra.saved?Math.min(.9,layer.duration*.6):.25)), Math.max(0, (lengthOf(nextProject) - 1) / FPS));
      setCurrentFrame(Math.round(targetSec * FPS));
      document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(targetSec);
    }
    if (isMobile && mobileSheetFull) setMobileSheetFull(false);

    if (wantsBehind && !neededBehind.length) {
      setNotice(`已套用效果：${layer.label || payload.label}（目前位置無人物片段，已以前景圖層顯示）`);
      return;
    }
    if (pendingMaskNeeded) {
      setNotice(`已即時套用「${layer.label || payload.label}」（背景準備人物去背遮罩中…）`);
      setBusyBehind(true);
      const addedLayerId = layer.id;
      void (async () => {
        try {
          const personMap = new Map();
          for (const { clip } of neededBehind) {
            if (clip.person) continue;
            const res = await api('prepare', { id: clip.id, start: clip.start, end: clip.end, kinds: ['person'] });
            if (res.person) personMap.set(clip.uid || clip.id, res.person);
          }
          if (!personMap.size) return;
          const curP = latestPRef.current;
          if (!curP?.layers?.some((l) => l.id === addedLayerId)) return;
          commitProject({
            ...curP,
            clips: curP.clips.map((c) => {
              const pUrl = personMap.get(c.uid || c.id);
              return pUrl && !c.person ? { ...c, person: pUrl } : c;
            }),
            layers: curP.layers.map((l) => (l.id === addedLayerId ? { ...l, behindPerson: true } : l)),
          }, false);
          setNotice(`已完成人物分離：${layer.label || payload.label} 已切至人物後方`);
        } catch (e) {
          setNotice(e.message === 'mask' ? '人像分離工具未能啟動；文字會留在人物前面' : `已套用效果：${layer.label || payload.label}（以前景圖層套用）`);
        } finally {
          setBusyBehind(false);
        }
      })();
      return;
    }
    setNotice(`已套用效果：${layer.label || payload.label}`);
  };

  const updateLayer = (layerId, patch) => {
    const source = p.layers?.find((l) => l.id === layerId);
    if (!source) return;
    if(source.locked && !('locked' in patch || 'hidden' in patch))return;
    if (source.kind === 'sfx' && ('start' in patch || 'track' in patch)) {
      const next = placeSound(p, { ...source, ...patch });
      if (next) commitProject(next);
      else setNotice('聲軌已滿');
      return;
    }
    let nextPatch = patch;
    const ANIM_KEYS = ['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'opacity'];
    const hasAnim = ANIM_KEYS.some((k) => k in patch) || (patch.props && 'borderRadius' in patch.props);
    if (
      source.kind !== 'sfx' &&
      source.props?.keyframes?.enabled &&
      source.props.keyframes.auto !== false &&
      hasAnim &&
      patch.props?.keyframes === undefined
    ) {
      const dur = Math.max(0.2, Number(patch.duration ?? source.duration) || 3);
      const localT = Math.max(0, Math.min(dur, (currentFrame / FPS) - (Number(source.start) || 0)));
      const kfPatch = {};
      for (const k of ANIM_KEYS) if (k in patch) kfPatch[k] = patch[k];
      if (patch.props && 'borderRadius' in patch.props) kfPatch.borderRadius = patch.props.borderRadius;
      const nextKf = upsertKeyframeAt(source.props.keyframes, localT, kfPatch, baseValuesForLayer(source), dur);
      nextPatch = { ...patch, props: { ...(source.props || {}), ...(patch.props || {}), keyframes: nextKf } };
    }
    const nextLayers = (p.layers || []).map((l) => (l.id === layerId ? { ...l, ...nextPatch } : l));
    commitProject({ ...p, layers: nextLayers });
  };

  const handleKeyframeAction = (kind, target, action, arg1, arg2) => {
    if (kind === 'layer') {
      const l = (p.layers || []).find((x) => x.id === target);
      if (!l) return;
      const dur = Math.max(0.2, Number(l.duration) || 3);
      const base = baseValuesForLayer(l);
      const curKf = l.props?.keyframes;
      let nextKf = curKf;
      if (action === 'toggleEnable') {
        nextKf = curKf?.enabled
          ? { ...curKf, enabled: false }
          : normalizeKeyframeTrack({ enabled: true, auto: true, points: curKf?.points || [{ id: 'kf-0', t: 0, ...base }, { id: 'kf-1', t: dur, ...base }] }, base, dur);
      } else if (action === 'setAuto') {
        nextKf = { ...(curKf || {}), auto: Boolean(arg1) };
      } else if (action === 'toggleAt') {
        nextKf = toggleKeyframeAt(curKf, arg1, base, dur);
      } else if (action === 'upsertAt') {
        nextKf = upsertKeyframeAt(curKf, arg1, arg2 || {}, base, dur);
      } else if (action === 'move') {
        nextKf = moveKeyframeTime(curKf, arg1, arg2, dur, base);
      } else if (action === 'delete') {
        nextKf = deleteKeyframeById(curKf, arg1, base, dur);
      } else if (action === 'preset') {
        nextKf = buildPresetKeyframes(arg1, base, dur);
      } else if (action === 'clear') {
        nextKf = { enabled: false, auto: true, points: [] };
      } else if (action === 'setEase') {
        if (curKf?.points) {
          nextKf = normalizeKeyframeTrack({ ...curKf, points: curKf.points.map((pt) => (pt.id === arg1 ? { ...pt, ease: arg2 } : pt)) }, base, dur);
        }
      } else if (action === 'updatePoint') {
        if (curKf?.points && arg2 && typeof arg2 === 'object') {
          nextKf = normalizeKeyframeTrack({ ...curKf, points: curKf.points.map((pt) => (pt.id === arg1 ? { ...pt, ...arg2 } : pt)) }, base, dur);
        }
      }
      commitProject({ ...p, layers: (p.layers || []).map((x) => (x.id === target ? { ...x, props: { ...(x.props || {}), keyframes: nextKf } } : x)) });
      return;
    }
    if (kind === 'clip') {
      const c = p.clips?.[target];
      if (!c) return;
      const entry = placement(p).find((e) => e.idx === target);
      const dur = entry?.duration || Math.max(0.2, (c.end - c.start) / (c.clipSpeed || p.speed || 1));
      const base = baseValuesForClip(c);
      const curKf = c.keyframes;
      let nextKf = curKf;
      if (action === 'toggleEnable') {
        nextKf = curKf?.enabled
          ? { ...curKf, enabled: false }
          : normalizeKeyframeTrack({ enabled: true, auto: true, points: curKf?.points || [{ id: 'kf-0', t: 0, ...base }, { id: 'kf-1', t: dur, ...base }] }, base, dur);
      } else if (action === 'setAuto') {
        nextKf = { ...(curKf || {}), auto: Boolean(arg1) };
      } else if (action === 'toggleAt') {
        nextKf = toggleKeyframeAt(curKf, arg1, base, dur);
      } else if (action === 'upsertAt') {
        nextKf = upsertKeyframeAt(curKf, arg1, arg2 || {}, base, dur);
      } else if (action === 'move') {
        nextKf = moveKeyframeTime(curKf, arg1, arg2, dur, base);
      } else if (action === 'delete') {
        nextKf = deleteKeyframeById(curKf, arg1, base, dur);
      } else if (action === 'preset') {
        nextKf = buildPresetKeyframes(arg1, base, dur);
      } else if (action === 'clear') {
        nextKf = { enabled: false, auto: true, points: [] };
      } else if (action === 'setEase') {
        if (curKf?.points) {
          nextKf = normalizeKeyframeTrack({ ...curKf, points: curKf.points.map((pt) => (pt.id === arg1 ? { ...pt, ease: arg2 } : pt)) }, base, dur);
        }
      } else if (action === 'updatePoint') {
        if (curKf?.points && arg2 && typeof arg2 === 'object') {
          nextKf = normalizeKeyframeTrack({ ...curKf, points: curKf.points.map((pt) => (pt.id === arg1 ? { ...pt, ...arg2 } : pt)) }, base, dur);
        }
      }
      commitProject({ ...p, clips: p.clips.map((x, idx) => (idx === target ? { ...x, keyframes: nextKf } : x)) });
    }
  };

  const updateAudioSpeed = (layerId, { sourceRate, speedCurve }) => {
    const l = (p.layers || []).find((x) => x.id === layerId);
    if (!l) return;
    const prevRate = Math.max(0.1, Math.min(8, Number(l.sourceRate) || 1));
    const baseDur = Math.max(0.1, Number(l.baseDuration) || Number(l.duration || 1) * prevRate);
    const nextRate = sourceRate !== undefined ? Math.max(0.1, Math.min(8, Number(sourceRate))) : prevRate;
    const nextCurve = speedCurve !== undefined ? speedCurve : l.speedCurve;
    const nextDur = nextCurve?.enabled ? curvedDuration(nextCurve, baseDur, nextRate) : baseDur / nextRate;
    updateLayer(layerId, {
      sourceRate: Math.round(nextRate * 100) / 100,
      baseDuration: Math.round(baseDur * 100) / 100,
      duration: Math.max(0.2, Math.round(nextDur * 100) / 100),
      ...(speedCurve !== undefined ? { speedCurve } : {}),
    });
  };

  const autoDuckLayer = (layerId) => {
    const l = (p.layers || []).find((x) => x.id === layerId);
    if (!l || l.kind !== 'sfx') return;
    const cueSpans = (p.captionCues || []).filter((c) => Number(c.end) > Number(c.start)).map((c) => ({ start: Number(c.start), end: Number(c.end) }));
    const clipSpans = placement(p).filter((e) => e.track === 1 && !e.clip.muted).map((e) => ({ start: e.at, end: e.at + e.duration }));
    const spans = cueSpans.length ? cueSpans : clipSpans;
    const vc = buildAutoDuckVolumeCurve(Number(l.start) || 0, Math.max(0.2, Number(l.duration) || 3), spans, 0.22, 0.24);
    updateLayer(layerId, { volumeCurve: vc });
    setNotice(cueSpans.length ? '已依字幕口播時段自動產生 BGM 閃避音量曲線' : '已依主軌畫面時段自動產生 BGM 閃避音量曲線');
  };

  // 一次過令所有音樂讓開人聲：旁白、字幕時段，兩樣都冇就跟主軌有聲片段
  const duckMusic = () => {
    const layers = p.layers || [], isVoice = (l) => /^旁白：/.test(l.label || '') || /(^|\/)(vo|voice|tts)-/.test(`${l.presetId || ''} ${l.audioUrl || ''}`);
    const music = layers.filter((l) => l.kind === 'sfx' && !isVoice(l) && Number(l.duration) >= 5);
    if (!music.length) { setNotice(say4('時間軸上還沒有音樂。', 'There is no music on the timeline yet.', '타임라인에 아직 음악이 없습니다.', 'タイムラインにまだ音楽がありません。')); return; }
    const talk = [...layers.filter((l) => l.kind === 'sfx' && isVoice(l) && !l.muted).map((l) => ({ start: Number(l.start), end: Number(l.start) + Number(l.duration) })), ...(p.captionCues || []).filter((c) => Number(c.end) > Number(c.start)).map((c) => ({ start: Number(c.start), end: Number(c.end) }))].sort((a, b) => a.start - b.start);
    const spans = talk.length ? talk : placement(p).filter((e) => e.track === 1 && !(e.clip.muted ?? p.muted)).map((e) => ({ start: e.at, end: e.at + e.duration }));
    if (!spans.length) { setNotice(say4('未找到說話時段，請先加入旁白或字幕。', 'No speech found. Add a voice-over or captions first.', '말하는 구간이 없습니다. 내레이션이나 자막을 먼저 추가하세요.', '話している部分が見つかりません。先にナレーションか字幕を追加してください。')); return; }
    const ids = new Set(music.map((l) => l.id));
    commitProject({ ...p, layers: layers.map((l) => (ids.has(l.id) ? { ...l, volumeCurve: buildAutoDuckVolumeCurve(Number(l.start) || 0, Math.max(0.2, Number(l.duration) || 3), spans, 0.22, 0.24) } : l)) });
    setNotice(say4(`已調低 ${music.length} 條音樂在說話時的音量`, `Music now drops under speech (${music.length})`, `말할 때 음악 ${music.length}개의 음량을 낮췄습니다`, `話している間、音楽 ${music.length} 件の音量を下げました`));
  };

  const parseMultiSelTokens = (tokens = multiSel) => {
    const clips = [];
    const layers = [];
    const cues = [];
    for (const tok of tokens) {
      if (typeof tok !== 'string') continue;
      if (tok.startsWith('clip:')) clips.push(Number(tok.slice(5)));
      else if (tok.startsWith('layer:')) layers.push(tok.slice(6));
      else if (tok.startsWith('cue:')) cues.push(tok.slice(4));
    }
    return { clips: clips.filter((n) => Number.isInteger(n) && n >= 0), layers, cues };
  };

  const batchTransformSelected = (delta = {}, tokens = multiSel) => {
    const parsed = parseMultiSelTokens(tokens);
    if (Number.isFinite(delta.dt) && Math.abs(delta.dt) >= 0.01) {
      batchShiftTimeline(parsed, delta.dt);
      return;
    }
    const clipSet = new Set(parsed.clips);
    const layerSet = new Set(parsed.layers);
    const playSec = currentFrame / FPS;
    const entries = placement(p);
    const nextLayers = (p.layers || []).map((l) => {
      if (!layerSet.has(l.id) || l.locked) return l;
      let nx = Number(l.x ?? 0);
      let ny = Number(l.y ?? 0);
      let ns = Number(l.scale ?? 1);
      let nr = Number(l.rotate ?? 0);
      let nop = Number(l.opacity ?? 1);
      let nbr = Number(l.props?.borderRadius ?? 0);
      if (delta.align === 'centerH') nx = 0;
      if (delta.align === 'centerV') ny = 0;
      if (delta.align === 'top') ny = -28;
      if (delta.align === 'bottom') ny = 28;
      if (delta.dx) nx = Math.max(-200, Math.min(200, Math.round((nx + delta.dx) * 10) / 10));
      if (delta.dy) ny = Math.max(-200, Math.min(200, Math.round((ny + delta.dy) * 10) / 10));
      if (delta.scaleFactor) ns = Math.max(0.15, Math.min(5, Math.round(ns * delta.scaleFactor * 100) / 100));
      if (delta.dRotate) nr = Math.max(-180, Math.min(180, Math.round(nr + delta.dRotate)));
      if (delta.opacity !== undefined) nop = Math.max(0, Math.min(1, Number(delta.opacity)));
      if (delta.borderRadius !== undefined) nbr = Math.max(0, Math.min(120, Math.round(Number(delta.borderRadius))));
      const nextProps = { ...(l.props || {}), ...(delta.borderRadius !== undefined ? { borderRadius: nbr } : {}) };
      if (delta.borderRadius !== undefined && isAcComponent(l.presetId)) {
        nextProps.ac = { ...normalizeAc(l.presetId, l.props?.ac), radius: nbr };
      }
      if (nextProps.keyframes?.enabled && nextProps.keyframes.auto !== false) {
        const localT = Math.max(0, Math.min(l.duration || 3, playSec - (l.start || 0)));
        nextProps.keyframes = upsertKeyframeAt(
          nextProps.keyframes,
          localT,
          { x: nx, y: ny, scale: ns, rotate: nr, opacity: nop, ...(delta.borderRadius !== undefined ? { borderRadius: nbr } : {}) },
          baseValuesForLayer(l),
          l.duration || 3
        );
      }
      return { ...l, x: nx, y: ny, scale: ns, ...(l.scaleX !== undefined ? { scaleX: ns, scaleY: ns } : {}), rotate: nr, opacity: nop, props: nextProps };
    });

    const nextClips = (p.clips || []).map((c, idx) => {
      if (!clipSet.has(idx)) return c;
      let px = Number(c.panX ?? 0);
      let py = Number(c.panY ?? 0);
      let zm = Number(c.zoom ?? 1);
      let rot = Number(c.rotate ?? 0);
      let op = Number(c.opacity ?? 1);
      let br = Number(c.borderRadius ?? 0);
      if (delta.align === 'centerH') px = 0;
      if (delta.align === 'centerV') py = 0;
      if (delta.dx) px = Math.max(-200, Math.min(200, Math.round((px + delta.dx) * 10) / 10));
      if (delta.dy) py = Math.max(-200, Math.min(200, Math.round((py + delta.dy) * 10) / 10));
      if (delta.scaleFactor) zm = Math.max(0.2, Math.min(5, Math.round(zm * delta.scaleFactor * 100) / 100));
      if (delta.dRotate) rot = Math.max(-180, Math.min(180, Math.round(rot + delta.dRotate)));
      if (delta.opacity !== undefined) op = Math.max(0, Math.min(1, Number(delta.opacity)));
      if (delta.borderRadius !== undefined) br = Math.max(0, Math.min(120, Math.round(Number(delta.borderRadius))));
      let nextKf = c.keyframes;
      if (nextKf?.enabled && nextKf.auto !== false) {
        const ent = entries.find((e) => e.idx === idx);
        const dur = ent?.duration || Math.max(0.2, (c.end - c.start) / (c.clipSpeed || p.speed || 1));
        const localT = Math.max(0, Math.min(dur, playSec - (ent?.at || 0)));
        nextKf = upsertKeyframeAt(nextKf, localT, { x: px, y: py, scale: zm, rotate: rot, opacity: op, ...(delta.borderRadius !== undefined ? { borderRadius: br } : {}) }, baseValuesForClip(c), dur);
      }
      return { ...c, panX: px, panY: py, zoom: zm, rotate: rot, opacity: op, ...(delta.borderRadius !== undefined ? { borderRadius: br } : {}), ...(nextKf ? { keyframes: nextKf } : {}) };
    });
    commitProject({ ...p, layers: nextLayers, clips: nextClips });
  };

  const batchKeyframeSelected = (tokens = multiSel) => {
    const parsed = parseMultiSelTokens(tokens);
    const clipSet = new Set(parsed.clips);
    const layerSet = new Set(parsed.layers);
    const playSec = currentFrame / FPS;
    const entries = placement(p);
    const nextLayers = (p.layers || []).map((l) => {
      if (!layerSet.has(l.id) || l.kind === 'sfx') return l;
      const dur = Math.max(0.2, Number(l.duration) || 3);
      const localT = Math.max(0, Math.min(dur, playSec - (Number(l.start) || 0)));
      const nextKf = upsertKeyframeAt(l.props?.keyframes, localT, {}, baseValuesForLayer(l), dur);
      return { ...l, props: { ...(l.props || {}), keyframes: nextKf } };
    });
    const nextClips = (p.clips || []).map((c, idx) => {
      if (!clipSet.has(idx)) return c;
      const ent = entries.find((e) => e.idx === idx);
      const dur = ent?.duration || Math.max(0.2, (c.end - c.start) / (c.clipSpeed || p.speed || 1));
      const localT = Math.max(0, Math.min(dur, playSec - (ent?.at || 0)));
      const nextKf = upsertKeyframeAt(c.keyframes, localT, {}, baseValuesForClip(c), dur);
      return { ...c, keyframes: nextKf };
    });
    commitProject({ ...p, layers: nextLayers, clips: nextClips });
    setNotice(T('在播放頭同步加關鍵幀'));
  };

  const batchTogglePropSelected = (prop, tokens = multiSel) => {
    const parsed = parseMultiSelTokens(tokens);
    const clipSet = new Set(parsed.clips);
    const layerSet = new Set(parsed.layers);
    const anyUnlockedOrShown = (p.layers || []).some((l) => layerSet.has(l.id) && !l[prop]) || (p.clips || []).some((c, i) => clipSet.has(i) && !c[prop]);
    const targetVal = anyUnlockedOrShown;
    commitProject({
      ...p,
      layers: (p.layers || []).map((l) => (layerSet.has(l.id) ? { ...l, [prop]: targetVal } : l)),
      clips: (p.clips || []).map((c, i) => (clipSet.has(i) && prop === 'hidden' ? { ...c, hidden: targetVal } : c)),
    });
  };

  const batchDeleteSelected = (tokens = multiSel) => {
    const parsed = parseMultiSelTokens(tokens);
    batchDeleteTimeline(parsed);
    clearSelection();
  };

  const deleteLayer = (layerId) => {
    if(p.layers?.some(l=>l.id===layerId&&l.locked))return;
    commitProject({ ...p, layers: (p.layers || []).filter((l) => l.id !== layerId) });
    if (selectedLayerId === layerId) setSelectedLayerId('');
  };

  const patchAt = (i, patch) => {
    if (Number.isFinite(patch.at)) {
      const next = dropClip(p, p.clips[i], patch.track || 1, patch.at, i);
      if (next) commitProject(next);
      else setNotice('軌道已滿，請改放在空白時段');
      return;
    }
    const source = p.clips?.[i];
    let nextPatch = patch;
    if (source && source.keyframes?.enabled && source.keyframes.auto !== false && !('keyframes' in patch)) {
      const entry = placement(p).find((e) => e.idx === i);
      const dur = entry?.duration || Math.max(0.2, (source.end - source.start) / (source.clipSpeed || p.speed || 1));
      const localT = Math.max(0, Math.min(dur, (currentFrame / FPS) - (entry?.at || 0)));
      const kfPatch = {};
      if ('panX' in patch) kfPatch.x = patch.panX;
      if ('panY' in patch) kfPatch.y = patch.panY;
      if ('zoom' in patch) kfPatch.scale = patch.zoom;
      if ('scaleX' in patch) kfPatch.scaleX = (patch.zoom ?? source.zoom ?? 1) * patch.scaleX;
      if ('scaleY' in patch) kfPatch.scaleY = (patch.zoom ?? source.zoom ?? 1) * patch.scaleY;
      if ('rotate' in patch) kfPatch.rotate = patch.rotate;
      if ('opacity' in patch) kfPatch.opacity = patch.opacity;
      if ('borderRadius' in patch) kfPatch.borderRadius = patch.borderRadius;
      if (Object.keys(kfPatch).length) {
        nextPatch = { ...patch, keyframes: upsertKeyframeAt(source.keyframes, localT, kfPatch, baseValuesForClip(source), dur) };
      }
    }
    commitProject({ ...p, clips: freezePositions(p).map((c, j) => (j === i ? { ...c, ...nextPatch } : c)) });
  };

  const flipHorizontalClip = (idx = safeCur) => {
    if (idx < 0 || !p.clips?.[idx]) return;
    patchAt(idx, { flipH: !p.clips[idx].flipH });
    setNotice(p.clips[idx].flipH ? '已還原水平翻轉' : '已水平鏡像翻轉');
  };

  const freezeClipAtPlayhead = async (idx = safeCur) => {
    const entry = placement(p)[idx];
    if (!entry) { setNotice('請先點選要定格的影片片段'); return; }
    const { clip, at, duration, rate } = entry;
    const sec = currentFrame / FPS;
    const rel = Math.max(0, Math.min(duration, sec - at));
    const mediaAt = freezeMediaAt(clip, rel, rate);
    setNotice('正在擷取定格畫面…');
    try {
      const r = await api('clip/freeze', { assetId: clip.id, atSec: mediaAt, duration: 2.0, ...(clip.cutout ? { cutout: clip.cutout } : {}) });
      if (!r?.asset) throw Error('failed');
      setMedia((m) => (m.some((x) => x.id === r.asset.id) ? m : [...m, r.asset]));
      const freezeClip = {
        ...freezeClipVisuals(clip, rel),
        ...(r.asset.cutout ? { cutout: r.asset.cutout } : {}),
        id: r.asset.id, uid: uid(), track: clip.track || 1, start: 0, end: 2.0, at: frameTime(at + rel, FPS), muted: true, freezeDur: 2.0,
      };
      const frozen = freezePositions(p);
      if (rel > 0.08 && duration - rel > 0.08) {
        const cut = Math.round(mediaAt * 1000) / 1000;
        const { left, right: rawRight } = splitClipForFreeze(frozen[idx], cut, rel);
        const right = { ...rawRight, uid: uid(), at: frameTime(at + rel + 2.0, FPS) };
        const updated = frozen.flatMap((c, j) => {
          if (j === idx) return [left, freezeClip, right];
          if ((c.track || 1) === (clip.track || 1) && (c.at || 0) >= at + duration - 0.05) return [{ ...c, at: frameTime((c.at || 0) + 2.0, FPS) }];
          return [c];
        });
        commitProject({ ...p, mediaIds: [...new Set([...(p.mediaIds || []), r.asset.id])], clips: updated });
      } else {
        const insertAt = rel <= 0.08 ? at : at + duration;
        freezeClip.at = frameTime(insertAt, FPS);
        const updated = [];
        frozen.forEach((c, j) => {
          if (rel <= 0.08 && j === idx) updated.push(freezeClip);
          const shifted = (c.track || 1) === (clip.track || 1) && (c.at || 0) >= insertAt - 0.02 ? { ...c, at: frameTime((c.at || 0) + 2.0, FPS) } : c;
          updated.push(shifted);
          if (rel > 0.08 && j === idx) updated.push(freezeClip);
        });
        commitProject({ ...p, mediaIds: [...new Set([...(p.mediaIds || []), r.asset.id])], clips: updated });
      }
      setNotice('已插入 2.0s 定格幀');
    } catch {
      setNotice('定格失敗，請稍後再試');
    }
  };

  const reverseSelectedClip = async (idx = safeCur) => {
    const c = p.clips?.[idx];
    if (!c) { setNotice('請先點選要倒放的影片片段'); return; }
    if (media.find((m) => m.id === c.id)?.still) { setNotice(say4('圖片沒有動作，不能倒放。', 'A picture has no movement to reverse.', '이미지는 움직임이 없어 역재생할 수 없습니다.', '画像には動きがないため逆再生できません。')); return; }
    setNotice('正在生成倒放片段…');
    try {
      const r = await api('clip/reverse', { assetId: c.id, start: c.start, end: c.end });
      if (!r?.asset) throw Error('failed');
      setMedia((m) => (m.some((x) => x.id === r.asset.id) ? m : [...m, r.asset]));
      patchAt(idx, { id: r.asset.id, start: 0, end: r.asset.duration, reversedFrom: c.id });
      setNotice('已完成片段倒放');
    } catch {
      setNotice('片段倒放失敗，請確認素材格式');
    }
  };

  // Screen-recording toolkit: push=false while a slider is being dragged (one undo step per drag).
  const skCommit = (nextP, push = true) => commitProject(syncMicToRecording(nextP), push);
  const skSeek = (sec) => setCurrentFrame(Math.max(0, Math.round(sec * FPS)));

  const noCut = () => say4('請先把播放頭移到要剪開的位置。', 'Move the playhead to where you want to cut.', '자를 위치로 재생 헤드를 옮기세요.', '再生ヘッドを切りたい位置に移動してください。');
  const splitHere = (sec, keep = 'both') => {
    const l = p.layers?.find((l) => l.id === selectedLayerId);
    if (l) {
      const d = frameTime(sec - l.start, FPS);
      if (d < 1 / FPS || d > l.duration - 1 / FPS) { setNotice(noCut()); return; }
      const left = { ...l, duration: d, ...(l.props?.v7?.lines ? { props: cutLines(l.props, d, 'left') } : {}) };
      const right = { ...l, id: uid(), start: sec, duration: l.duration - d, ...(l.props?.v7?.lines ? { props: cutLines(l.props, d, 'right') } : {}), ...(l.sourceMedia ? { sourceIn: (l.sourceIn || 0) + d * (l.sourceRate || 1) } : {}) };
      const parts = keep === 'left' ? [left] : keep === 'right' ? [right] : [left, right];
      commitProject({ ...p, layers: p.layers.flatMap((v) => (v === l ? parts : [v])) });
      setSelectedLayerId(parts[0].id);
      return;
    }
    // 選中嗰段唔喺播放頭下面，就剪播放頭實際指住嗰段
    const inside = (e) => e && sec >= e.at + 1 / FPS && sec <= e.at + e.duration - 1 / FPS;
    const all = placement(p), entry = inside(all[safeCur]) ? all[safeCur] : all.filter((e) => (e.track || 1) === 1).find(inside);
    if (!entry) { setNotice(noCut()); return; }
    const { clip, at, rate } = entry, i = all.indexOf(entry);
    const cut = clip.start + (sec - at) * rate;
    const clips = freezePositions(p);
    const left = { ...clips[i], end: cut };
    const right = { ...clips[i], uid: uid(), start: cut, at: sec };
    clips.splice(i, 1, ...(keep === 'left' ? [left] : keep === 'right' ? [right] : [left, right]));
    commitProject({ ...p, clips });
  };

  const removeAt = (i) => {
    const e = placement(p)[i];
    if (!e) return;
    const rippleShift = Boolean(p.ripple && (e.track || 1) === 1);
    const cutEnd = e.at + e.duration - 1e-6;
    const shiftLayers = rippleShift
      ? (p.layers || []).map((l) => {
          if (l.kind === 'sfx' && p.musicLock) return l;
          if (Number(l.start || 0) >= cutEnd) return { ...l, start: Math.max(0, Math.round((Number(l.start) - e.duration) * 1000) / 1000) };
          return l;
        })
      : p.layers;
    const shiftCues = rippleShift
      ? (p.captionCues || []).map((c) => (Number(c.start || 0) >= cutEnd
          ? { ...c, start: Math.max(0, Math.round((Number(c.start) - e.duration) * 1000) / 1000), end: Math.max(0.05, Math.round((Number(c.end) - e.duration) * 1000) / 1000) }
          : c))
      : p.captionCues;
    commitProject({
      ...p,
      clips: freezePositions(p).flatMap((c, j) => {
        if (j === i) return [];
        const closeGap = (p.ripple && c.track === e.track) || (p.magnetic && (c.track || 1) === 1 && e.track === 1);
        return [closeGap && c.at >= cutEnd ? { ...c, at: Math.max(0, c.at - e.duration) } : c];
      }),
      layers: shiftLayers,
      captionCues: shiftCues,
    });
  };

  const linkSound = (i) => {
    const entry = placement(p)[i];
    if (!entry) return;
    const { clip, at, duration, rate, track } = entry;
    const clips = freezePositions(p);
    const key = clip.uid || uid();
    const layers = p.layers || [];
    if (clip.detached && !layers.some((l) => l.linkUid === key)) return;
    clips[i] = { ...clips[i], uid: key, detached: !clip.detached };
    commitProject({
      ...p,
      clips,
      layers: clip.detached
        ? layers.filter((l) => l.linkUid !== key)
        : [...layers, { id: uid(), kind: 'sfx', track: 'A' + (clip.audioTrack || track), sourceMedia: clip.id, sourceIn: clip.start, sourceRate: rate, linkUid: key, start: at, duration, label: '片段原聲', gainDb: 0 }],
    });
  };

  const addMediaToProject = (ids) => {
    const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
    if (!list.length) return;
    const set = new Set(list);
    commitProject({
      ...p,
      mediaIds: [...new Set([...(p.mediaIds || []), ...list])],
      hiddenAssets: (p.hiddenAssets || []).filter((id) => !set.has(id)),
    });
    setNotice(`已將 ${list.length} 項素材加入目前專案`);
  };

  const removeMediaFromProject = (ids) => {
    const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
    if (!list.length) return;
    const set = new Set(list);
    commitProject({
      ...p,
      mediaIds: (p.mediaIds || []).filter((id) => !set.has(id)),
      hiddenAssets: [...new Set([...(p.hiddenAssets || []), ...list])],
    });
    setNotice(`已將 ${list.length} 項素材移出目前專案`);
  };

  const appendMediaBatch = (ids) => {
    const list = (Array.isArray(ids) ? ids : [ids]).map((id) => media.find((m) => m.id === id)).filter(Boolean);
    if (!list.length) return;
    const addedClips = list.map((a) => makeClip(a));
    const nextMediaIds = [...new Set([...(p.mediaIds || []), ...list.map((a) => a.id)])];
    const nextHidden = (p.hiddenAssets || []).filter((id) => !list.some((a) => a.id === id));
    const nextClips = [...p.clips, ...addedClips];
    commitProject({ ...p, clips: nextClips, mediaIds: nextMediaIds, hiddenAssets: nextHidden });
    setSelectedLayerId('');
    setSelectedCueId('');
    setCurIndex(nextClips.length - 1);
    setNotice(`已將 ${list.length} 項素材加入時間軸 V1`);
  };

  const detachClipMockup = (clipIdx) => {
    const entries = placement(p);
    const entry = entries[clipIdx];
    const c = p.clips?.[clipIdx];
    if (!entry || !c?.mockup) return;
    const mk = c.mockup;
    const nextClips = p.clips.map((item, j) => {
      if (j !== clipIdx) return item;
      const { mockup, ...rest } = item;
      return rest;
    });
    const newLayer = {
      id: uid(),
      track: 'FX',
      kind: 'mofast',
      presetId: mk.presetId || `mockup-${mk.device}`,
      label: mk.label || `${mk.device.toUpperCase()} 展示框`,
      start: Math.round(entry.at * 100) / 100,
      duration: Math.max(0.4, Math.round(entry.duration * 100) / 100),
      x: 0,
      y: 0,
      scale: 1,
      rotate: 0,
      opacity: 1,
      props: {
        slotMedia: [c.id],
        mockup: { ...mk, mediaId: c.id },
      },
    };
    commitProject({ ...p, clips: nextClips, layers: [...(p.layers || []), newLayer] });
    setSelectedSeam(null);
    setMultiSel([]);
    setSelectedCueId('');
    setSelectedLayerId(newLayer.id);
    setNotice('已將 3D 裝置分離至獨立 FX 軌');
  };

  const mergeMockupLayerToClip = (layerId) => {
    const l = (p.layers || []).find((x) => x.id === layerId);
    if (!l?.props?.mockup) return;
    const entries = placement(p);
    const lStart = Number(l.start) || 0;
    const lEnd = lStart + (Number(l.duration) || 3);
    const match = entries.find((e) => e.at < lEnd && e.at + e.duration > lStart) || entries[safeCur];
    if (!match) { setNotice('找不到可合併的影像片段'); return; }
    const mk = normalizeClipMockup({ ...l.props.mockup, presetId: l.presetId, label: l.label });
    if (!mk) return;
    const nextClips = p.clips.map((c, j) => (j === match.idx ? { ...c, mockup: mk } : c));
    const nextLayers = (p.layers || []).filter((x) => x.id !== layerId);
    commitProject({ ...p, clips: nextClips, layers: nextLayers });
    setSelectedSeam(null);
    setMultiSel([]);
    setSelectedLayerId('');
    setCurIndex(match.idx);
    setNotice('已將 3D 裝置合併至影像片段');
  };

  const duplicateClip = (idx) => {
    const entries = placement(p);
    const e = entries[idx];
    if (!e) return;
    const frozen = freezePositions(p);
    const dup = { ...frozen[idx], uid: uid().slice(0, 8), at: frameTime(e.at + e.duration, FPS) };
    const next = dropClip(p, dup, dup.track || 1, dup.at);
    if (next) {
      commitProject(next);
      setCurIndex(next.clips.length - 1);
      setNotice('已複製片段');
    } else setNotice('後方無足夠空間可複製');
  };

  const duplicateLayer = (layerId) => {
    const l = (p.layers || []).find((x) => x.id === layerId);
    if (!l) return;
    const dup = { ...structuredClone(l), id: uid(), start: Math.round(((Number(l.start) || 0) + (Number(l.duration) || 3)) * 100) / 100 };
    if (l.componentId) { dup.componentId = l.componentId; dup.componentName = l.componentName || ''; }
    if (dup.kind === 'sfx') {
      const next = placeSound(p, dup, dup.track || 'A1');
      if (next) { commitProject(next); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(dup.id); }
      else setNotice('聲軌已滿');
      return;
    }
    commitProject({ ...p, layers: [...(p.layers || []), dup] });
    setSelectedSeam(null);
    setMultiSel([]);
    setSelectedLayerId(dup.id);
    setNotice('已複製圖層');
  };

  const duplicateCue = (cueId) => {
    const c = (p.captionCues || []).find((x) => x.id === cueId);
    if (!c) return;
    const dur = Math.max(0.4, (Number(c.end) || 2) - (Number(c.start) || 0));
    const dup = { ...c, id: `cue-${Date.now()}`, start: Number((c.end || 0).toFixed(2)), end: Number(((c.end || 0) + dur).toFixed(2)) };
    patchProject({ captionCues: [...(p.captionCues || []), dup] });
    setSelectedCueId(dup.id);
    setNotice('已複製字幕');
  };

  const batchShiftTimeline = (selItems, deltaSec) => {
    if (!Number.isFinite(deltaSec) || Math.abs(deltaSec) < 0.005) return;
    const clipSet = new Set(selItems.clips || []);
    const layerSet = new Set(selItems.layers || []);
    const cueSet = new Set(selItems.cues || []);
    const frozen = freezePositions(p);
    let minAllowed = -Infinity;
    frozen.forEach((c, idx) => { if (clipSet.has(idx)) minAllowed = Math.max(minAllowed, -(Number(c.at) || 0)); });
    (p.layers || []).forEach((l) => { if (layerSet.has(l.id)) minAllowed = Math.max(minAllowed, -(Number(l.start) || 0)); });
    (p.captionCues || []).forEach((c) => { if (cueSet.has(c.id)) minAllowed = Math.max(minAllowed, -(Number(c.start) || 0)); });
    const d = frameTime(Math.max(minAllowed === -Infinity ? deltaSec : minAllowed, deltaSec), FPS);
    if (Math.abs(d) < 0.005) return;
    const nextClips = frozen.map((c, idx) => (clipSet.has(idx) ? { ...c, at: Math.max(0, frameTime((Number(c.at) || 0) + d, FPS)) } : c));
    const nextLayers = (p.layers || []).map((l) => (layerSet.has(l.id) ? { ...l, start: Math.max(0, Math.round(((Number(l.start) || 0) + d) * 100) / 100) } : l));
    const nextCues = (p.captionCues || []).map((c) => (cueSet.has(c.id) ? { ...c, start: Math.max(0, Math.round((c.start + d) * 100) / 100), end: Math.max(0.2, Math.round((c.end + d) * 100) / 100) } : c));
    commitProject({ ...p, clips: nextClips, layers: nextLayers, captionCues: nextCues });
  };

  const batchDeleteTimeline = (selItems) => {
    const clipSet = new Set(selItems.clips || []);
    const layerSet = new Set(selItems.layers || []);
    const cueSet = new Set(selItems.cues || []);
    if (!clipSet.size && !layerSet.size && !cueSet.size) return;
    const frozen = freezePositions(p);
    commitProject({
      ...p,
      clips: frozen.filter((_, idx) => !clipSet.has(idx)),
      layers: (p.layers || []).filter((l) => l.locked||!layerSet.has(l.id)),
      captionCues: (p.captionCues || []).filter((c) => !cueSet.has(c.id)),
    });
    if (layerSet.has(selectedLayerId)) setSelectedLayerId('');
    if (cueSet.has(selectedCueId)) setSelectedCueId('');
    setNotice('已刪除選取項目');
  };

  const toggleBookmark = () => {
    const sec = Math.round((currentFrame / FPS) * 100) / 100;
    const toggleInList = (list, val, eps = 0.08) => {
      const arr = Array.isArray(list) ? list : [];
      if (arr.some((x) => Math.abs(x - val) <= eps)) return arr.filter((x) => Math.abs(x - val) > eps);
      return [...arr, Math.round(val * 100) / 100].sort((a, b) => a - b);
    };
    const selLayer = selectedLayerId ? (p.layers || []).find((l) => l.id === selectedLayerId) : null;
    if (selLayer) {
      const dur = Math.max(0.1, Number(selLayer.duration) || 3);
      const localOff = Math.round(Math.max(0, Math.min(dur, sec - (Number(selLayer.start) || 0))) * 100) / 100;
      updateLayer(selLayer.id, { bookmarks: toggleInList(selLayer.bookmarks, localOff) });
      setNotice('已在所選圖層標記書籤');
      return;
    }
    const selCue = selectedCueId ? (p.captionCues || []).find((c) => c.id === selectedCueId) : null;
    if (selCue) {
      const dur = Math.max(0.1, Number(selCue.end) - Number(selCue.start));
      const localOff = Math.round(Math.max(0, Math.min(dur, sec - (Number(selCue.start) || 0))) * 100) / 100;
      patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === selCue.id ? { ...c, bookmarks: toggleInList(c.bookmarks, localOff) } : c)) });
      setNotice('已在所選字幕標記書籤');
      return;
    }
    if (safeCur >= 0 && p.clips?.[safeCur]) {
      const entry = placement(p).find((e) => e.idx === safeCur);
      const c = p.clips[safeCur];
      const rate = entry?.rate || c.clipSpeed || p.speed || 1;
      const rel = entry ? Math.max(0, Math.min(entry.duration, sec - entry.at)) : 0;
      const mediaSec = Math.round(Math.max(c.start, Math.min(c.end, c.start + rel * rate)) * 100) / 100;
      patchAt(safeCur, { bookmarks: toggleInList(c.bookmarks, mediaSec) });
      setNotice(`已在片段 #${safeCur + 1} 標記書籤`);
      return;
    }
    const marks = p.bookmarks || [];
    patchProject({
      bookmarks: marks.some((t) => Math.round(t * FPS) === currentFrame) ? marks.filter((t) => Math.round(t * FPS) !== currentFrame) : [...marks, sec],
    });
  };

  const removeItemBookmark = (kind, id, val) => {
    const eps = 0.08;
    if (kind === 'global') {
      patchProject({ bookmarks: (p.bookmarks || []).filter((t) => Math.abs(t - val) > eps) });
    } else if (kind === 'clip') {
      const c = p.clips?.[id];
      if (c) patchAt(id, { bookmarks: (c.bookmarks || []).filter((t) => Math.abs(t - val) > eps) });
    } else if (kind === 'layer') {
      const l = (p.layers || []).find((x) => x.id === id);
      if (l) updateLayer(id, { bookmarks: (l.bookmarks || []).filter((t) => Math.abs(t - val) > eps) });
    } else if (kind === 'cue') {
      patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === id ? { ...c, bookmarks: (c.bookmarks || []).filter((t) => Math.abs(t - val) > eps) } : c)) });
    }
  };

  const toggleTrackState = (trackKey, prop) => {
    if (trackKey === '__ripple__') {
      patchProject({ ripple: !p.ripple });
      setNotice(p.ripple ? '已關閉連動刪剪' : '已開啟連動刪剪');
      return;
    }
    if (trackKey === '__magnetic__') {
      patchProject({ magnetic: !p.magnetic });
      setNotice(p.magnetic ? '已關閉主軌磁吸緊貼' : '已開啟主軌磁吸緊貼');
      return;
    }
    const cur = p.trackStates || {};
    const prev = cur[trackKey] || {};
    patchProject({
      trackStates: { ...cur, [trackKey]: { ...prev, [prop]: !prev[prop] } },
    });
  };

  useEffect(() => {
    const key = (e) => {
      if (view !== 'editor' || e.defaultPrevented) return;
      const c = combo(e);
      if (c === 'ctrl+k' && !modal) {
        e.preventDefault();
        modeRef.current.finish();
        setCmdkOpen((v) => !v);
        return;
      }
      if (modal || cmdkOpen || document.querySelector('dialog[open]') || e.isComposing || e.target.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      if (compare.option && ![' ', 'k', 'j', 'l', 'arrowleft', 'arrowright', 'home', 'end'].includes(e.key.toLowerCase())) return;
      const k = e.key.toLowerCase();
      const code = { ' ': 'space', arrowleft: 'left', arrowright: 'right', escape: 'escape' }[k] || k;
      if (k === '?') { e.preventDefault(); setModal('shortcuts'); return; }
      if (k === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey && leftPage !== 'deconstruct') {
        e.preventDefault();
        setAnnotateMode((v) => !v);
        return;
      }
      const action = keys[c];
      if (!action || (code === 'enter' && e.target.closest?.('button'))) return;
      e.preventDefault();
      // 裁剪同拉角途中，淨係俾播放、郁播放頭、縮放時間軸同復原；剪片嘅掣唔可以喺背後改片
      if (modeRef.current.open && !/^(toggle-play|toggle-fullscreen|stop-playback|seek-|frame-step-|jump-|goto-|timeline-zoom-|undo$|redo$)/.test(action)) return;
      const selected = p.layers?.find((l) => l.id === selectedLayerId);
      const sec = currentFrame / FPS;
      const selection = () => ({
        clips: freezePositions(p).filter((c, i) => selectAll || (!selected && safeCur === i)),
        layers: (p.layers || []).filter((l) => selectAll || l === selected),
      });
      const paste = (data, duplicate) => {
        if (!data || (!data.clips.length && !data.layers.length)) return;
        const starts = [...data.clips.map((c) => c.at), ...data.layers.map((l) => l.start)];
        const first = Math.min(...starts);
        const last = Math.max(...data.clips.map((c) => c.at + (c.end - c.start) / (c.clipSpeed || p.speed || 1)), ...data.layers.map((l) => l.start + l.duration));
        const delta = (duplicate ? last : sec) - first;
        let next = p;
        const links = new Map();
        for (const cl of data.clips) {
          const newUid = uid();
          if (cl.uid) links.set(cl.uid, newUid);
          next = dropClip(next, { ...cl, uid: newUid }, cl.track, frameTime(cl.at + delta));
          if (!next) { setNotice('軌道已滿'); return; }
        }
        const layers = data.layers.map((l) => ({ ...l, id: uid(), start: frameTime(l.start + delta), linkUid: links.get(l.linkUid) || '' }));
        commitProject({ ...next, layers: [...(next.layers || []), ...layers] });
        setSelectAll(false);
        setSelectedLayerId(layers[0]?.id || '');
        if (data.clips.length) setCurIndex(next.clips.length - 1);
      };
      const jump = (n) => setCurrentFrame((v) => Math.min(lengthOf(p) - 1, Math.max(0, v + n)));
      switch (action) {
        case 'open-command-palette': setCmdkOpen(true); break;
        case 'timeline-zoom-in': setTlZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2)))); break;
        case 'timeline-zoom-out': setTlZoom((z) => Math.max(0.1, Number((z - 0.2).toFixed(2)))); break;
        case 'timeline-zoom-fit': window.dispatchEvent(new Event('alter-timeline-fit')); break;
        case 'stop-playback': document.querySelector('.ac-play-btn[aria-pressed="true"]')?.click(); break;
        case 'toggle-ripple-editing': toggleTrackState('__ripple__'); break;
        case 'toggle-source-audio': if (curClip && media.find((m) => m.id === curClip.id)?.audio) linkSound(safeCur); else setNotice('選取的片段沒有原聲'); break;
        case 'toggle-bookmark': toggleBookmark(); break;
        case 'toggle-elements-muted-selected':
        case 'toggle-elements-visibility-selected': {
          const prop = action.includes('muted') ? 'muted' : 'hidden';
          const pickC = (cl, i) => selectAll || (!selected && i === safeCur);
          const pickL = (l) => selectAll || l === selected;
          const picked = [...p.clips.filter(pickC), ...(p.layers || []).filter(pickL)].filter((v) => prop === 'hidden' || v.kind === 'sfx' || !v.kind);
          if (picked.length) {
            const val = !picked.every((v) => v[prop]);
            commitProject({
              ...p,
              clips: p.clips.map((cl, i) => (pickC(cl, i) ? { ...cl, [prop]: val } : cl)),
              layers: (p.layers || []).map((l) => (pickL(l) && (prop === 'hidden' || l.kind === 'sfx') ? { ...l, [prop]: val } : l)),
            });
          }
          break;
        }
        case 'remove-media-asset':
        case 'remove-media-assets': {
          if (leftPage !== 'media' || !assetSelection.length) { setNotice('請先在影片素材勾選項目'); break; }
          const ids = action === 'remove-media-asset' ? assetSelection.slice(-1) : assetSelection;
          patchProject({ hiddenAssets: [...new Set([...(p.hiddenAssets || []), ...ids])] });
          selectAssets([]);
          break;
        }
        case 'undo': undo(); break;
        case 'redo': redo(); break;
        case 'toggle-play': document.querySelector('.ac-play-btn')?.click(); break;
        case 'goto-start': setCurrentFrame(0); break;
        case 'goto-end': setCurrentFrame(lengthOf(p) - 1); break;
        case 'seek-forward': jump(FPS); break;
        case 'seek-backward': jump(-FPS); break;
        case 'jump-forward': jump(FPS * 5); break;
        case 'jump-backward': jump(-FPS * 5); break;
        case 'frame-step-forward': jump(1); break;
        case 'frame-step-backward': jump(-1); break;
        case 'jump-prev-cut':
        case 'jump-next-cut': {
          const pts = [
            0,
            lengthOf(p) / FPS,
            ...placement(p).flatMap((e) => [e.at, e.at + e.duration]),
            ...(p.layers || []).flatMap((l) => [Number(l.start) || 0, (Number(l.start) || 0) + Math.max(0, Number(l.duration) || 0)]),
            ...(p.captionCues || []).flatMap((c) => [Number(c.start) || 0, Number(c.end) || 0]),
          ]
            .filter((x) => Number.isFinite(x) && x >= 0)
            .sort((a, b) => a - b);
          const uniq = [];
          for (const x of pts) {
            if (!uniq.length || Math.abs(x - uniq[uniq.length - 1]) > 0.02) uniq.push(x);
          }
          const targetSec = action === 'jump-prev-cut'
            ? [...uniq].reverse().find((x) => x < sec - 0.025)
            : uniq.find((x) => x > sec + 0.025);
          if (Number.isFinite(targetSec)) {
            setCurrentFrame(Math.max(0, Math.min(lengthOf(p) - 1, Math.round(targetSec * FPS))));
            document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(targetSec);
          }
          break;
        }
        case 'split': splitHere(sec); break;
        case 'split-left': splitHere(sec, 'right'); break;
        case 'split-right': splitHere(sec, 'left'); break;
        case 'freeze-frame': void freezeClipAtPlayhead(safeCur); break;
        case 'flip-horizontal': flipHorizontalClip(safeCur); break;
        case 'tool-select': setTlTool('select'); setNotice('選取工具 (A)'); break;
        case 'tool-trim': setTlTool((t) => (t === 'trim' ? 'select' : 'trim')); setNotice(tlTool === 'trim' ? '選取工具 (A)' : '滑移修剪工具 (T) · 橫拉片段原地移動原片視窗'); break;
        case 'tool-blade': setTlTool((t) => (t === 'blade' ? 'select' : 'blade')); setNotice(tlTool === 'blade' ? '選取工具 (A)' : '刀片工具 (B) · 點擊片段即時分割'); break;
        case 'tool-hand': setTlTool((t) => (t === 'hand' ? 'select' : 'hand')); setNotice(tlTool === 'hand' ? '選取工具 (A)' : '抓手工具 · 拖曳平移時間軸'); break;
        case 'toggle-safe-guides': window.dispatchEvent(new Event('alter-toggle-safe-zone')); break;
        case 'toggle-fullscreen': window.dispatchEvent(new Event('alter-toggle-fullscreen')); break;
        case 'volume-up':
        case 'volume-down': {
          const stepDb = action === 'volume-up' ? 1.5 : -1.5;
          if (selected && (selected.kind === 'sfx' || /^A\d+$/.test(selected.track || ''))) {
            const nextDb = Math.max(-24, Math.min(6, Math.round(((Number(selected.gainDb) || 0) + stepDb) * 4) / 4));
            updateLayer(selected.id, { muted: false, gainDb: nextDb });
            setNotice(`音樂音量：${nextDb >= 0 ? '+' : ''}${nextDb.toFixed(1)} dB`);
          } else if (curClip) {
            const nextDb = Math.max(-24, Math.min(6, Math.round(((Number(curClip.gainDb) || 0) + stepDb) * 4) / 4));
            patchAt(safeCur, { muted: false, gainDb: nextDb });
            setNotice(`片段音量：${nextDb >= 0 ? '+' : ''}${nextDb.toFixed(1)} dB`);
          }
          break;
        }
        case 'copy-selected': clipBoard.current = structuredClone(selection()); break;
        case 'paste-copied': paste(clipBoard.current, false); break;
        case 'duplicate-selected': paste(selection(), true); break;
        case 'toggle-snapping': setSnapping((v) => !v); break;
        case 'select-all': setSelectAll(true); break;
        case 'deselect-all':
        case 'cancel-interaction': setSelectAll(false); setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(-1); selectAssets([]); break;
        case 'delete-selected':
          if (e.repeat || e.isComposing || e.target.isContentEditable) break;
          if (selectAll) { commitProject({ ...p, clips: [], layers: [] }); setSelectAll(false); setSelectedSeam(null); }
          else if (selected) deleteLayer(selected.id);
          else if (selectedLayerId) setSelectedLayerId('');
          else if (selectedCueId) {
            const cues = p.captionCues || [];
            if (cues.some(cue => cue.id === selectedCueId && !cue.locked)) {
              patchProject({ captionCues: cues.filter(cue => cue.id !== selectedCueId) });
              setSelectedCueId('');
            }
          }
          else if (selectedSeam) {
            const idx = selectedSeam.clipIdx;
            if (Number.isInteger(idx) && p.clips[idx]) {
              patchAt(idx, { transition: 'cut', transitionDuration: undefined, packSeam: undefined });
            }
            setSelectedSeam(null);
          }
          else if (curIndex>=0 && curClip && !curClip.locked) removeAt(safeCur);
          break;
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const prepareBehindLayer = async (layerId, checkedVal) => {
    let nextClips = p.clips;
    if (checkedVal) {
      const layer = p.layers?.find((l) => l.id === layerId);
      if (!layer) return;
      const needed = placement(p).filter((e) => !e.clip.hidden && e.at < layer.start + layer.duration && e.at + e.duration > layer.start);
      if (!needed.length) { setNotice('效果時段沒有可分離的人物片段'); return; }
      setBusyBehind(true);
      try {
        nextClips = [...nextClips];
        for (const { clip, idx } of needed) {
          if (clip.person) continue;
          const res = await api('prepare', { id: clip.id, start: clip.start, end: clip.end, kinds: ['person'] });
          if (!res.person) throw Error();
          nextClips[idx] = { ...clip, person: res.person };
        }
      } catch (e) {
        setNotice(e.message === 'mask' ? '人像分離工具未能啟動；文字會留在人物前面' : '找不到人像輪廓；未啟用人物遮擋');
        return;
      } finally {
        setBusyBehind(false);
      }
    }
    const nextLayers = (p.layers || []).map((l) => (l.id === layerId ? { ...l, behindPerson: Boolean(checkedVal) } : l));
    commitProject({ ...p, clips: nextClips, layers: nextLayers });
  };

  const autoFillSlots = (layerId) => {
    const pool = media.filter((m) => userAsset(m) && !p.hiddenAssets?.includes(m.id)).map((m) => m.id);
    const layer = (p.layers || []).find((l) => l.id === layerId);
    if (!layer || !pool.length) return;
    updateLayer(layerId, {
      props: {
        ...layer.props,
        slotMedia: pool.slice(0, 7),
        ...(layer.props?.mockup ? { mockup: { ...layer.props.mockup, mediaId: pool[0] } } : {}),
      },
    });
  };

  const handleAutoCaptions = async ({ language = 'auto', engine = 'auto', stay = false } = {}) => {
    try {
      const res = await api('captions/auto', { projectId: pid, p, language, engine });
      if (Array.isArray(res?.cues)) {
        const doc = stay ? latestPRef.current : p, last = res.cues.reduce((m, c) => Math.max(m, Number(c.end) || 0), 0), end = doc.clips?.length ? Math.max(...placement(doc).map((e) => e.at + e.duration)) : last;
        commitProject({ ...doc, captionCues: res.cues, ...(stay && last ? { layers: (doc.layers || []).map((l) => (l.id === selectedLayerId && followsSpeech(l) ? { ...l, duration: Math.max(l.duration, Math.round((Math.min(end, last + 0.3) - l.start) * 100) / 100) } : l)) } : {}) });
        if (res.cues.length && !stay) {
          setSelectedCueId(res.cues[0].id || '');
          setCurrentFrame(Math.max(0, Math.round((Number(res.cues[0].start) || 0) * FPS)));
        }
        setNotice(`已用 ${res.engineLabel || 'AI'} 自動上好 ${res.cues.length} 句字幕`);
      }
    } catch (e) {
      setNotice(e?.message || '自動上字幕失敗，請確認時間軸有含聲片段或改匯入 .SRT');
    }
  };

  const handleImportSrtCues = (parsed, { replace = true, filename = '' } = {}) => {
    if (!Array.isArray(parsed) || !parsed.length) return;
    const nextCues = replace ? parsed : [...(p.captionCues || []), ...parsed].sort((a, b) => a.start - b.start);
    commitProject({ ...p, captionCues: nextCues });
    setSelectedCueId(parsed[0]?.id || '');
    setCurrentFrame(Math.max(0, Math.round((Number(parsed[0]?.start) || 0) * FPS)));
    setNotice(`已匯入 ${parsed.length} 句字幕${filename ? `（${filename}）` : ''}`);
  };

  const handleAnalyzeClip = async () => {
    if (!curClip) return;
    setAnalyzing(true);
    try {
      const res = await api('analyze', { id: curClip.id });
      setPauseAnalysis(res);
    } catch {
      setNotice('無法分析口播段落');
    } finally {
      setAnalyzing(false);
    }
  };

  const applyPauseCutSegments = (kept, applyCut) => {
    if (!kept.length || !curClip) return;
    let tCursor = 0;
    const cues = kept.map((seg, i) => {
      const dur = Math.max(0.25, seg.end - seg.start);
      const cue = { id: `cue-${Date.now()}-${i}`, start: Number(tCursor.toFixed(2)), end: Number((tCursor + dur).toFixed(2)), text: seg.text, style: p.captionStyle?.style || 'pill' };
      tCursor += dur;
      return cue;
    });
    if (applyCut) {
      const newClips = kept.map((seg) => ({
        ...curClip,
        uid: uid().slice(0, 8),
        start: Number(seg.start.toFixed(2)),
        end: Number(seg.end.toFixed(2)),
        at: undefined,
      }));
      const rest = p.clips.filter((_, idx) => idx !== safeCur);
      commitProject({ ...p, clips: [...newClips, ...rest], captionCues: cues });
      setNotice(`已完成靜音初剪（保留 ${kept.length} 段）並建立字幕`);
    } else {
      commitProject({ ...p, captionCues: cues });
      setNotice(`已建立 ${kept.length} 句時間字幕`);
    }
    setPauseAnalysis(null);
  };

  const aiTargetInfo = useMemo(() => {
    const timeSec = currentFrame / FPS;
    const layer = (p.layers || []).find((l) => l.id === selectedLayerId);
    if (layer) return { kind: 'layer', layerId: layer.id, clipIndex: safeCur, label: `圖層：${layer.label || layer.presetId}`, timeSec: layer.start ?? timeSec };
    const cue = (p.captionCues || []).find((c) => c.id === selectedCueId);
    if (cue) return { kind: 'cue', cueId: cue.id, clipIndex: safeCur, label: `字幕：「${String(cue.text || '').slice(0, 14)}」`, timeSec: cue.start ?? timeSec };
    if (curClip) {
      const a = media.find((m) => m.id === curClip.id);
      return { kind: 'clip', clipIndex: safeCur, label: `V1 片段 #${safeCur + 1} (${a?.name || curClip.id})`, timeSec };
    }
    return { kind: 'playhead', label: `播放頭 ${timeSec.toFixed(1)}s`, timeSec };
  }, [p.layers, p.captionCues, selectedLayerId, selectedCueId, curClip, safeCur, media, currentFrame, FPS]);

  const handlePromptApply = async (promptStr, targetMeta = {}) => {
    const res = await api('prompt-apply', { projectId: pid, p, prompt: promptStr, ...targetMeta });
    if (res.mode === 'style-reference') {
      await copyPromptAndQueue(res.brief, { source:'prompt-card',summary:'Style reference · '+(res.referenceId||'') });
      return;
    }
    if (res.p) {
      setHistory((h) => [...h.slice(-29), p]);
      setFuture([]);
      setP(withClipIds(res.p));
    }
    if (res.layer?.id) setSelectedLayerId(res.layer.id);
    if (Number.isFinite(res.focusTimeSec)) {
      setCurrentFrame(Math.round(res.focusTimeSec * FPS));
      document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(res.focusTimeSec);
      window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: res.focusTimeSec } }));
    }
    setAgentLogs((prev) => [`已執行：${promptStr}`, ...prev.slice(0, 12)]);
  };

  const handleAiMatchAudio = async (promptStr) => {
    startRealCursorAction({ id: 'ai-audio', track: 'A1', timeSec: currentFrame / FPS, selector: '.ac-audio-hub, .ac-timeline [data-lane="A1"]' });
    try {
      const res = await api('audio/ai-match', { projectId: pid, p, prompt: promptStr });
      if (res.p) setP(withClipIds(res.p));
      const added = (res.matchedAudio || []).map((m) => m.filename).join(', ');
      finishRealCursorAction('ai-audio', { track: 'A1', timeSec: Number(res.matchedAudio?.[0]?.start) || 0 });
      setNotice(`AI 已配好音訊並放入 A1：${added || 'Synced SFX'}`);
      setAgentLogs((prev) => [`AI 配音 -> ${added}`, ...prev.slice(0, 12)]);
    } catch (e) {
      clearRealCursorAction('ai-audio');
      throw e;
    }
  };

  const handleRenderMp4 = async (settings = {}) => {
    const output = { ...p, ...settings };
    patchProject(settings);
    setBusy('render');
    setRenderProgress(0);
    setRenderResult(null);
    setModal('render');
    try {
      const { id } = await api('render', output);
      while (true) {
        await new Promise((r) => setTimeout(r, 700));
        const st = await api(`job/${id}`);
        setRenderProgress(st.progress || 0);
        if (st.status === 'done') {
          const ext = output.outputFormat || 'mp4';
          const fname = String(output.exportConfig?.filename || output.name || 'altercut-export').replace(/[\\/:*?"<>|]/g, '').trim() || 'altercut-export';
          setRenderResult({ id, ext, filename: fname, hasSrt: Boolean(output.exportConfig?.exportSrt), url: `/export/${id}.${ext}?play=1`, simplified: Boolean(st.unsupportedFeatures?.length) });
          break;
        }
        if (st.status === 'failed' || st.status === 'cancelled') {
          setNotice(st.error ? T(st.error) : t('cancelled'));
          setModal(null);
          break;
        }
      }
    } catch {
      setNotice('failed');
      setModal(null);
    } finally {
      setBusy('');
    }
  };

  const handleExportComposition = async () => {
    setBusy('composition');
    try {
      const res = await api('composition/export', { projectId: pid, p });
      setCompositionExport(res);
      setModal('composition');
    } catch {
      setNotice('failed');
    } finally {
      setBusy('');
    }
  };

  const openPacksModal = async () => {
    const data = await api('packs').catch(() => null);
    setPacksData(data);
    setModal('packs');
  };

  // 打開一個面板分頁；桌面同手機共用。q＝順手填入該面板嘅搜尋格
  const openPage = (page, q = '') => {
    if (isMobile) { setLeftPage(page); setMobileTab(page === 'deconstruct' || page === 'storyboard' ? page : 'add'); setMobileSheetFull(false); }
    else { setLeftCollapsed(false); setLeftPage(page); }
    if(shelfRoute(page))page='reels';
    window.__acPanelQuery = q ? { page, q } : null;
    if (q) window.dispatchEvent(new CustomEvent('ac-panel-query', { detail: { page, q } }));
  };
  const openInspector = (tab = '') => {
    if (isMobile) { setMobileSheetFull(false); setMobileTab('adjust'); }
    if (tab) { window.__acInspTab = isMobile ? tab : ''; if (!isMobile || mobileTab === 'adjust') window.dispatchEvent(new CustomEvent('ac-insp-tab', { detail: tab })); }
  };
  const addTrack = (kind) => patchProject(kind === 'V'
    ? { videoTracks: Math.min(24, (p.videoTracks || 1) + 1), audioTracks: Math.max(p.audioTracks || 1, Math.min(24, (p.videoTracks || 1) + 1)) }
    : { audioTracks: Math.min(24, (p.audioTracks || 1) + 1) });
  // 搜尋揀中一個功能：直接做；做唔到就講清楚欠甚麼
  const runFeature = (f) => {
    const needClip = () => { if (curClip) return true; openPage('media'); setNotice(say4('請先加入一段影片。', 'Add a video first.', '먼저 영상을 추가하세요.', '先に動画を追加してください。')); return false; };
    const only = () => { setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); if (curClip && curIndex !== safeCur) setCurIndex(safeCur); };
    const layer = (p.layers || []).find((l) => l.id === selectedLayerId && l.kind !== 'sfx' && l.kind !== 'filter');
    if (f.run === 'behind' && layer) { openInspector('basic'); pointAt(f.at); return; }
    if (f.page) { openPage(f.page, f.q?.[lang] || f.q || ''); if (f.at && f.run !== 'behind') pointAt(f.at); return; }
    // 揀咗圖層就改圖層，冇揀就改目前片段
    if (f.insp) { if (!(f.keep && layer)) { if (!needClip()) return; only(); } openInspector(f.insp); if (f.at) pointAt(f.at); return; }
    if (/^lang-/.test(f.run)) { setLang(Number(f.run.slice(5))); return; }
    const tl = { split: 1, reverse: 1, freeze: 1, mute: 1, pausecut: 1, flip: 1, reframe: 1, detach: 1 };
    if (tl[f.run] && !needClip()) return;
    switch (f.run) {
      case 'mute': toggleClipMute(); setNotice((curClip.muted ?? p.muted) ? say4('已開聲', 'Sound on', '소리를 켰습니다', '音を戻しました') : say4('已靜音', 'Muted', '음소거했습니다', 'ミュートしました')); break;
      case 'pausecut': void handleAnalyzeClip(); break;
      case 'aisfx': void handleAiMatchAudio('自動配音整段時間軸'); break;
      case 'duck': duckMusic(); break;
      case 'split': splitHere(currentFrame / FPS); break;
      case 'reverse': void reverseSelectedClip(); break;
      case 'freeze': void freezeClipAtPlayhead(); break;
      case 'delete':
        if (selectedLayerId) deleteLayer(selectedLayerId);
        else if (selectedCueId) { patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== selectedCueId) }); setSelectedCueId(''); }
        else if (needClip()) removeAt(safeCur);
        break;
      case 'font':
        if (selectedLayerId || selectedCueId) openInspector();
        else setNotice(f.tip[lang] || f.tip[0]);
        break;
      case 'cutout': if (needClip()) { setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); openInspector('basic'); if (!curClip.cutout) cutoutMode.toggle(curClip); } break;
      case 'crop': if (needClip()) { setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); if (curIndex !== safeCur) setCurIndex(safeCur); setTimeout(() => cropOpenRef.current?.(safeCur), 60); } break;
      case 'distort': if (layer) distortOpenRef.current?.({ kind: 'layer', id: layer.id }); else if (needClip()) { only(); setTimeout(() => distortOpenRef.current?.({ kind: 'clip', idx: safeCur }), 60); } break;
      case 'shadow':
        if (!needClip()) break;
        only(); openInspector('basic');
        if (liveCutout(curClip) || media.find((m) => m.id === curClip.id)?.still === 'png') pointAt('shadow'); else setNotice(f.tip[lang] || f.tip[0]);
        break;
      case 'flip': flipHorizontalClip(safeCur); break;
      case 'reframe': void handleSmartReframe('tall'); break;
      case 'duplicate': if (selectedLayerId) duplicateLayer(selectedLayerId); else if (selectedCueId) duplicateCue(selectedCueId); else if (needClip()) duplicateClip(safeCur); break;
      case 'trimleft': if (selectedLayerId || needClip()) splitHere(currentFrame / FPS, 'right'); break;
      case 'trimright': if (selectedLayerId || needClip()) splitHere(currentFrame / FPS, 'left'); break;
      case 'detach': if (media.find((m) => m.id === curClip.id)?.audio) linkSound(safeCur); else setNotice(say4('這段影片沒有原聲', 'This clip has no sound', '이 클립에는 소리가 없습니다', 'このクリップに音声はありません')); break;
      case 'videotrack': addTrack('V'); setNotice(say4('已加影像軌道', 'Video track added', '영상 트랙을 추가했습니다', '映像トラックを追加しました')); break;
      case 'audiotrack': addTrack('A'); setNotice(say4('已加聲音軌道', 'Audio track added', '오디오 트랙을 추가했습니다', '音声トラックを追加しました')); break;
      case 'fit': window.dispatchEvent(new Event('alter-timeline-fit')); break;
      case 'safe': window.dispatchEvent(new Event('alter-toggle-safe-zone')); break;
      case 'fullscreen': window.dispatchEvent(new Event('alter-toggle-fullscreen')); break;
      case 'projects': void flushEdits().then((ok) => (ok ? setView('projects') : setNotice('未能儲存，已保留目前剪輯。請重試後再返回。'))); break;
      case 'export': setModal('export-options'); break;
      case 'settings': setModal('settings'); break;
      case 'shortcuts': setModal('shortcuts'); break;
      case 'connect': setConnectOpen(true); break;
      case 'review': setReviewOpen(true); break;
      case 'annotate': setAnnotateMode(true); setNotice(f.tip[lang] || f.tip[0]); break;
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'theme': setDark((d) => !d); break;
      case 'bookmark': toggleBookmark(); break;
      case 'snap': setSnapping((v) => !v); setNotice(snapping ? say4('已關閉自動貼齊', 'Snapping off', '스냅 끔', 'スナップをオフにしました') : say4('已開啟自動貼齊', 'Snapping on', '스냅 켬', 'スナップをオンにしました')); break;
      case 'ripple': toggleTrackState('__ripple__'); break;
      case 'beats': void api('beats', { id: curClip?.id, projectId: pid }).then((r) => { patchProject({ beatMarkers: r.beatMarkers }); setNotice(t('beatsDetected')); }).catch(() => setNotice(say4('未能偵測鼓點', 'Could not find the beat', '비트를 찾지 못했습니다', 'ビートを検出できませんでした'))); break;
      default: setNotice(f.tip[lang] || f.tip[0]);
    }
  };

  const addAnnotation = (ann) => {
    const entry = {
      id: ann?.id || `ann-${Date.now().toString(36)}-${uid().slice(0, 4)}`,
      ...ann,
      status: 'open',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    patchProject({ aiAnnotations: [...(p.aiAnnotations || []), entry] });
    setAnnotateMode(false);
    setNotice(`已加入「修改標註」：${entry.targetLabel}`);
  };

  const updateAnnotation = (annId, patch) => {
    patchProject({
      aiAnnotations: (p.aiAnnotations || []).map((a) => (a.id === annId ? { ...a, ...patch, updatedAt: Date.now() } : a)),
    });
  };

  const deleteAnnotation = (annId) => {
    patchProject({
      aiAnnotations: (p.aiAnnotations || []).filter((a) => a.id !== annId),
    });
  };

  const jumpToAnnotation = (ann) => {
    if (!ann) return;
    if (leftPage === 'deconstruct') setLeftPage('media');
    const sec = Number(ann.atSec || 0);
    setCurrentFrame(Math.max(0, Math.round(sec * FPS)));
    document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec);
    window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: sec } }));
    if (['title', 'fx', 'mockup'].includes(ann.targetKind) && ann.targetId) {
      setSelectedCueId('');
      setSelectedLayerId(ann.targetId);
    } else if (ann.targetKind === 'caption' && ann.targetId) {
      setSelectedLayerId('');
      setSelectedCueId(ann.targetId);
    } else if (Number.isInteger(ann.clipIndex)) {
      setSelectedLayerId('');
      setSelectedCueId('');
      setCurIndex(ann.clipIndex);
    }
  };

  const copyPromptAndQueue = async (promptText, meta = {}) => {
    try {
      await navigator.clipboard?.writeText(promptText);
    } catch {}
    await api('ai-queue', {
      source: meta.source || 'ai-edit',
      projectId: pid,
      projectName: p.name,
      referenceId: meta.referenceId || '',
      summary: meta.summary || `修改標註交辦（${meta.annotationsCount || 0} 項）`,
      promptText,
      annotationsCount: meta.annotationsCount || 0,
    }).catch(() => {});
    setNotice('已複製提示詞並同步至 AI 待辦佇列，貼到聊天室即可，隨時可切換去做其他事');
  };

  const checkDeconstructGap = async (refId) => {
    if (!refId) return;
    try {
      const res = await fetch('/api/reference/check-footage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceId: refId, projectId: pid, p }),
      });
      const d = await res.json();
      if (res.ok && d.report) setGapReport(d.report);
    } catch {}
  };

  useEffect(() => {
    if (selectedRefId) void checkDeconstructGap(selectedRefId);
  }, [selectedRefId, p.clips?.length]);

  const setupAsr = async (model = 'large-v3-turbo') => {
    setAsrBusy(true);
    try {
      const res = await api('asr/setup', { model });
      setAsrStatus(res);
      setNotice(res.ready ? `對白模型已準備好（${res.activeModel}）` : '對白模型設定完成');
      return Boolean(res.ready);
    } catch (e) {
      setNotice(e.message || '無法安裝對白辨識模型');
      return false;
    } finally {
      setAsrBusy(false);
    }
  };

  // 解構：工具只收片，交 AI 分析。
  const dropDeconstructFile = async (file) => {
    if (!file) return null;
    const res = await fetch('/api/reference/drop', { method: 'POST', headers: { 'X-File-Name': encodeURIComponent(file.name) }, body: file });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setNotice(d.error || `加入影片失敗（${res.status}）`); return null; }
    setNotice(`已加入：${file.name}`);
    return d;
  };

  const retranscribeDeconstruct = async (referenceId, model = 'large-v3-turbo') => {
    if (!referenceId) return;
    setAsrBusy(true);
    try {
      const res = await api('reference/retranscribe', { referenceId, model });
      if (res.reference) {
        setRefs((prev) => prev.map((x) => (x.id === res.reference.id ? res.reference : x)));
        setNotice(`已補齊對白逐字稿（共 ${res.reference.dialogueProfile?.segments?.length || 0} 句）`);
      }
    } catch (e) {
      setNotice(e.message || '補跑對白失敗');
    } finally {
      setAsrBusy(false);
    }
  };

  const cloneDeconstructToProject = async (referenceId, options) => {
    setDeconstructBusy('clone');
    try {
      const res = await api('reference/clone', { referenceId, projectId: pid, p, options });
      if (res.p) {
        commitProject(res.p);
        if (res.gapReport) setGapReport(res.gapReport);
        setLeftPage('media');
        setMobileTab('preview');
        setNotice(res.summary || '已將解構結構寫入時間軸並切回剪片介面');
      }
    } catch (e) {
      setNotice(e.message || '套用解構結構失敗');
    } finally {
      setDeconstructBusy('');
    }
  };

  const slotLayer = (p.layers || []).find((l) => l.id === slotModalLayerId) || null;
  const openAnnotationsCount = (p.aiAnnotations || []).filter((a) => a.status !== 'resolved').length;
  const isDeconstructView = leftPage === 'deconstruct';
  const isStoryboardView = leftPage === 'storyboard';

  const isSheetFullActive = isMobile && mobileTab !== 'preview' && (mobileSheetFull || (sheetDragH !== null && sheetDragH >= (typeof window !== 'undefined' ? window.innerHeight * 0.54 : 450)));

  const appendMediaClip = (id) => {
    const a = media.find((m) => m.id === id);
    if (!a) return;
    const nextClips = [...p.clips, makeClip(a)];
    const mediaIds = [...new Set([...(p.mediaIds || []), a.id])];
    const hiddenAssets = (p.hiddenAssets || []).filter((hid) => hid !== a.id);
    const nextProject = { ...p, clips: nextClips, mediaIds, hiddenAssets };
    commitProject(nextProject);
    setSelectedLayerId('');
    setSelectedCueId('');
    setCurIndex(nextClips.length - 1);
    const entries = placement(nextProject);
    const lastEntry = entries[entries.length - 1];
    if (lastEntry) {
      const targetSec = Math.max(0, lastEntry.at + 0.05);
      setCurrentFrame(Math.round(targetSec * FPS));
      document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(targetSec);
    }
    setNotice('已加入時間軸：' + a.name);
    if (isMobile && mobileSheetFull) setMobileSheetFull(false);
  };

  const applyExtraPackItem = async (item) => {
    try {
      const r = await api('extra-packs/apply', { p, assetId: item.id, at: currentFrame / FPS, clipIndex: safeCur });
      commitProject(r.p);
      setNotice('已套用：' + item.name);
      if (isMobile && mobileSheetFull) setMobileSheetFull(false);
    } catch (err) {
      setNotice(err?.message || '未能套用素材包');
      return false;
    }
    return true;
  };

  const toggleClipMute = () => { if (curClip) patchClip({ muted: !(curClip.muted ?? p.muted) }); };
  const runMobileQuickTool = (toolId) => {
    switch (toolId) {
      case 'mute':
        toggleClipMute();
        break;
      case 'search':
        setCmdkOpen(true);
        break;
      case 'crop':
        if (curClip) { setSelectedLayerId(''); setSelectedCueId(''); if (curIndex !== safeCur) setCurIndex(safeCur); setTimeout(() => cropOpenRef.current?.(safeCur), 60); }
        break;
      case 'cutout':
        if (curClip) { setSelectedLayerId(''); setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); openInspector('basic'); if (!curClip.cutout) cutoutMode.toggle(curClip); }
        break;
      case 'distort':
        if (selectedLayerId) pinMode.open({ kind: 'layer', id: selectedLayerId });
        else if (curClip) pinMode.open({ kind: 'clip', idx: safeCur });
        break;
      case 'add-media':
        setLeftPage('media');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'upload-video':
        quickMediaInputRef.current?.click();
        break;
      case 'effects':
        setLeftPage('reels');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'packs':
        setLeftPage('extra-packs');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'split':
        splitHere(currentFrame / FPS);
        break;
      case 'rough-cut':
        void handleAnalyzeClip();
        break;
      case 'captions':
        setLeftPage('captions');
        setMobileTab('add');
        setMobileSheetFull(false);
        break;
      case 'audio':
        setLeftPage('music');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'filters':
        setLeftPage('filters');
        setMobileTab('add');
        setMobileSheetFull(false);
        break;
      case 'transitions':
        setLeftPage('transitions');
        setMobileTab('add');
        setMobileSheetFull(false);
        break;
      case 'voice':
        setLeftPage('voice');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'decision':
        setLeftPage('decision');
        setMobileTab('add');
        setMobileSheetFull(true);
        break;
      case 'storyboard':
        setMobileTab('storyboard');
        setMobileSheetFull(true);
        break;
      case 'screen':
        setLeftPage('screen');
        setMobileTab('add');
        setMobileSheetFull(false);
        break;
      case 'mockups':
        setLeftPage('mockups');
        setMobileTab('add');
        setMobileSheetFull(false);
        break;
      default:
        break;
    }
  };

  return (
    <BrandProvider notice={setNotice} p={p} layer={p.layers?.find(l=>l.id===selectedLayerId)} clip={curClip} patchProject={patchProject} patchClip={patchClip}
      drop={pl=>{if(initialUrlPid&&!pid)return setNotice('工程正在載入，請稍後再試');return handleDropPreset(pl,currentFrame/FPS,{x:pl.x,y:pl.y??0,scale:pl.scale,rotate:pl.rotate,saved:true}).catch(e=>setNotice(e.message))}}
      adjust={()=>{if(isMobile){setMobileSheetFull(false);setMobileTab('adjust')}}}>
    <div className="ac-shell" onPointerDownCapture={() => { if (selectAll) setSelectAll(false); }}>
      <PackLayer lang={lang} add={(pl) => handleDropPreset(pl, currentFrame / FPS)} open={async (page) => {
        if (view !== 'editor') { if (pid) { lastTabPidRef.current = pid; setView('editor'); } else await createNewProject('tall'); }
        openPage(page);
        if (isMobile) setMobileSheetFull(true);
      }} />
      <input
        ref={quickMediaInputRef}
        type="file"
        hidden
        multiple
        accept={mediaAccept}
        onChange={(e) => {
          const files = pickedFiles(e.target.files || []);
          e.target.value = '';
          if (files.length) {
            void mediaIntake.begin(() => files);
            setNotice(`正在從裝置匯入 ${files.length} 段影片…`);
          }
        }}
      />
      {notice && (
        <div className="ac-toast" role="status">
          <span>{T(notice)}</span>
          <button type="button" className="ac-icon-btn xs" aria-label={T('關閉提示')} onClick={() => setNotice('')}>
            <Icons.Close size={12} />
          </button>
        </div>
      )}

      <input
        type="file"
        hidden
        ref={projectFile}
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          e.target.value = '';
          try {
            const doc = JSON.parse(await f.text());
            if (doc.format !== 'Alter Cut Studio' || doc.version !== 1 || !doc.project) throw Error();
            const saved = await api('projects', { id: 'proj-' + uid().slice(0, 12), p: doc.project, source: 'ui' });
            setProjects((v) => [saved, ...v]);
            openProjectDoc(saved);
          } catch {
            setNotice('未能開啟工程：請選 .altercut.json，並確認原素材仍在本機素材庫。');
          }
        }}
      />

      {view === 'projects' ? (
        <ProjectsHub
          onOpenFile={() => projectFile.current?.click()}
          t={t}
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          projects={projects}
          media={media}
          mediaCount={media.length}
          audioCount={audioCatalog.length}
          onNewProject={createNewProject}
          onOpenProject={openProjectDoc}
          organize={organizeProjects}
          lang={lang}
          onLangChange={setLang}
          onOpenPacks={() => void openPacksModal()}
          onQuickStart={async (mode) => {
            if (mode === 'guide') {
              setGuideOpen(true);
              return;
            }
            if (mode === 'templates') {
              await createNewProject('tall');
              setLeftPage('templates');
              if (isMobile) { setMobileTab('add'); setMobileSheetFull(false); }
              return;
            }
            if (!projects.length) {
              await createNewProject('tall');
            } else {
              openProjectDoc(projects[0]);
            }
            if (mode === 'deconstruct' || mode === 'clone') {
              if (isMobile) { setMobileTab('deconstruct'); setMobileSheetFull(false); }
              else setLeftPage('deconstruct');
            } else if (mode === 'roughcut') {
              setLeftPage('media');
              setMobileTab('preview');
              setTimeout(() => void handleAnalyzeClip(), 250);
            } else if (mode === 'point-tell') {
              if (isMobile) { setMobileTab('modify'); setMobileSheetFull(false); }
              else setAiOpen(true);
              setAnnotateMode(true);
            }
          }}
        />
      ) : (
        <div className={`ac-workspace ${isMobile ? 'is-mobile' : ''} ${isMobile && mobileTab !== 'preview' ? 'sheet-open' : ''} ${isSheetFullActive ? 'sheet-full' : ''} ${pinOpen ? 'pin-open' : ''}`}>
          <HeaderBar
            isMobile={isMobile}
            dock={dock.controls}
            compareLaunch={compare.launch}
            onSettings={() => setModal('settings')}
            format={p.outputFormat || 'mp4'}
            t={t}
            lang={lang}
            onLangChange={setLang}
            dark={dark}
            onToggleTheme={() => setDark((d) => !d)}
            projectName={p.name}
            onRename={(name) => patchProject({ name })}
            aspect={p.customCanvas?.join('×') || p.size}
            fps={p.fps || 30}
            saveStatus={saveStatus}
            lastSavedAt={lastSavedAt}
            sseConnected={sseConnected}
            canUndo={cropOpen ? cropMode.session.steps.length > 0 : history.length > 0}
            canRedo={future.length > 0}
            onUndo={undo}
            onRedo={redo}
            aiOpen={isMobile ? mobileTab === 'modify' : aiOpen}
            onToggleAi={() => {
              if (isMobile) setMobileTab((cur) => (cur === 'modify' ? 'preview' : 'modify'));
              else setAiOpen((s) => !s);
            }}
            openAnnotationCount={openAnnotationsCount}
            busy={busy}
            rendering={busy === 'render'}
            allReady={allReady}
            onRetrySave={() => void flushEdits()}
            saveFailed={saveStatus === '未儲存 · 可重試'}
            onBackToProjects={async () => {
              if (await flushEdits()) setView('projects');
              else setNotice('未能儲存，已保留目前剪輯。請重試後再返回。');
            }}
            onExport={() => setModal('export-options')}
            onExportComposition={() => void handleExportComposition()}
            onOpenPacks={() => void openPacksModal()}
            onOpenFile={() => projectFile.current?.click()}
            onOpenShortcuts={() => setModal('shortcuts')}
            onOpenCmdk={() => { finishModes(); setCmdkOpen(true); }}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenConnect={() => setConnectOpen(true)}
          />

          {compare.dialog}
          {compare.bar}
          {missingDepBanner && (
            <div className="ac-doctor-bar" role="alert">
              <span>{T('偵測到本機缺少 FFmpeg，匯出或自動剪片可能受影響：')} <code>{missingDepBanner}</code></span>
              <div className="ac-row gap6">
                <button
                  type="button"
                  className="ac-secondary-btn xs"
                  onClick={() => {
                    navigator.clipboard?.writeText(missingDepBanner).catch(() => {});
                    setNotice(T('已複製修復指令'));
                  }}
                >
                  {T('複製修復指令')}
                </button>
                <button type="button" className="ac-ghost-btn xs" onClick={() => setMissingDepBanner('')}>
                  {T('略過')}
                </button>
              </div>
            </div>
          )}
          {recoveryDraft && recoveryDraft.pid === pid && (
            <div className="ac-recovery-bar" role="region" aria-label={T('偵測到本機暫存草稿')}>
              <span>
                {T('偵測到未同步的本機暫存草稿')} · {new Date(recoveryDraft.ts).toLocaleTimeString()}
              </span>
              <div className="ac-row gap6">
                <button
                  type="button"
                  className="ac-primary-btn xs"
                  onClick={() => {
                    commitProject(recoveryDraft.p);
                    setRecoveryDraft(null);
                    setNotice(T('已恢復本機暫存草稿'));
                  }}
                >
                  {T('恢復草稿')}
                </button>
                <button
                  type="button"
                  className="ac-secondary-btn xs"
                  onClick={() => {
                    try { localStorage.removeItem('alter.recovery.' + recoveryDraft.pid); } catch {}
                    setRecoveryDraft(null);
                  }}
                >
                  {T('略過')}
                </button>
              </div>
            </div>
          )}
          {tourStep > 0 && (() => {
            const step1Done = (p?.clips?.length || 0) > 0;
            const step2Done = (p?.clips?.length || 0) > 1 || (p?.layers?.length || 0) > 0 || (p?.captionCues?.length || 0) > 0;
            const stepsMeta = [
              { n: 1, done: step1Done, label: T('匯入素材') },
              { n: 2, done: step2Done, label: T('套版／剪輯') },
              { n: 3, done: false, label: T('預覽匯出') },
            ];
            return (
              <div className="ac-tour-bar" role="region" aria-label={T('新手 3 步導覽')}>
                <div className="ac-tour-pills" role="group" aria-label={T('3 步開剪')}>
                  {stepsMeta.map((sm, idx) => (
                    <React.Fragment key={sm.n}>
                      {idx > 0 && <span className="ac-tour-sep" aria-hidden="true">→</span>}
                      <button
                        type="button"
                        className={`ac-tour-pill ${tourStep === sm.n ? 'is-active' : ''} ${sm.done ? 'is-done' : ''}`}
                        aria-current={tourStep === sm.n ? 'step' : undefined}
                        onClick={() => setTourStep(sm.n)}
                      >
                        <span className="ac-tour-pill-dot">{sm.done ? <Icons.Check size={10} /> : sm.n}</span>
                        <span>{sm.label}</span>
                      </button>
                    </React.Fragment>
                  ))}
                </div>
                <div className="ac-tour-actions">
                  <button
                    type="button"
                    className="ac-secondary-btn sm"
                    onClick={() => {
                      if (tourStep === 1) { setLeftPage('media'); quickMediaInputRef.current?.click(); }
                      else if (tourStep === 2) { setLeftPage('templates'); }
                      else { setModal('export-options'); setTourStep(0); }
                    }}
                  >
                    {tourStep === 1 ? T('立即匯入影片') : tourStep === 2 ? T('打開模板') : T('打開匯出設定')}
                  </button>
                  <button
                    type="button"
                    className="ac-icon-btn sm"
                    aria-label={T('完成指引')}
                    title={T('完成指引')}
                    onClick={() => setTourStep(0)}
                  >
                    <Icons.Close size={14} />
                  </button>
                </div>
              </div>
            );
          })()}
          {isMobile ? (
            <main className="ac-mobile-main">
              <div className="ac-mobile-main-stack">
                <PlayerStage
                  isMobile
                  pinMode={pinMode}
                  cropMode={cropMode}
                  lang={lang}
                  onCommitProject={skCommit}
                  onRequestImportMedia={() => { setLeftPage('media'); quickMediaInputRef.current?.click(); }}
                  onOpenTemplates={() => { setLeftPage('templates'); setMobileTab('add'); setMobileSheetFull(false); }}
                  onOpenSharedMedia={() => { setLeftPage('media'); setMobileTab('add'); setMobileSheetFull(false); window.dispatchEvent(new CustomEvent('alter:set-media-scope', { detail: 'shared' })); }}
                  compactStage={isSheetFullActive}
                  t={t}
                  p={compare.option?.p || liveTheatre.previewP || previewProject}
                  readOnly={!!compare.option || !!liveTheatre.previewP}
                  urls={urls}
                  ratios={ratios}
                  media={media}
                  onOpenSettings={() => setModal('settings')}
                  onSelectClip={(idx) => { setSelectedCueId(''); setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(idx); }}
                  patchAt={patchAt}
                  frame={currentFrame}
                  onFrameChange={setCurrentFrame}
                  selectedLayerId={selectedLayerId}
                  selectedCueId={selectedCueId}
                  multiSel={multiSel}
                  onToggleMultiSel={toggleMultiSel}
                  onBatchTransform={batchTransformSelected}
                  onClearSelection={clearSelection}
                  onSelectLayer={(lid) => { setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
                  onSelectCue={(cid) => { setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setSelectedCueId(cid); }}
                  onPatchProject={patchProject}
                  onDropLayerOnStage={(pl, sec, extra) => void handleDropPreset(pl, sec, extra)}
                  onUpdateLayer={updateLayer}
                  onDeleteLayer={deleteLayer}
                  onSplit={splitHere}
                  onAnalyzeClip={() => void handleAnalyzeClip()}
                  onEditLayerText={(lid) => {
                    if (lid) setSelectedLayerId(lid);
                    setMobileTab('adjust');
                    setMobileSheetFull(false);
                  }}
                  onEditCueText={(cid) => {
                    setSelectedLayerId('');
                    setSelectedCueId(cid);
                    setMobileTab('adjust');
                    setMobileSheetFull(false);
                  }}
                  analyzing={analyzing}
                  annotateMode={annotateMode}
                  onToggleAnnotate={() => setAnnotateMode((v) => !v)}
                  annotations={p.aiAnnotations || []}
                  onAddAnnotation={addAnnotation}
                  onSelectAnnotation={(ann) => {
                    jumpToAnnotation(ann);
                    setAiModalOpen(true);
                  }}
                  onOpenAiModal={() => setAiModalOpen(true)}
                onOpenReview={() => setReviewOpen(true)}
                  topBanner={liveTheatre.visible ? null : (
                    <LiveAiBanner
                      liveAi={liveAi}
                      followAi={followAi}
                      onToggleFollow={() => setFollowAi((v) => !v)}
                      canUndo={cropOpen ? cropMode.session.steps.length > 0 : history.length > 0}
                      onUndo={undo}
                      onDismiss={() => setLiveAi(null)}
                      aiOpen={mobileTab === 'modify'}
                    />
                  )}
                />

                <LiveTheatrePanel isMobile lang={lang} />

                <ProTimeline
                  isMobile
                  projectId={pid}
                  onCommitProject={skCommit}
                  lang={lang}
                  selectAll={selectAll}
                  snapping={snapping}
                  setSnapping={setSnapping}
                  onShowKeys={() => setModal('shortcuts')}
                  t={t}
                  p={p}
                  media={media}
                  audioCatalog={audioCatalog}
                  curIndex={safeCur}
                  selectedLayerId={selectedLayerId}
                  selectedCueId={selectedCueId}
                  multiSel={multiSel}
                  onMultiSelChange={setMultiSel}
                  selectedSeam={selectedSeam}
                  onSelectSeam={(s) => { setSelectedLayerId(''); setSelectedCueId(''); setMultiSel([]); setSelectedSeam(s); if (s) setCurIndex(-1); }}
                  onApplySeamTransition={applySeamTransition}
                  onKeyframeAction={handleKeyframeAction}
                  onClearSelection={clearSelection}
                  onSelectLayer={(lid) => { setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
                  currentFrame={currentFrame}
                  onSelectClip={(idx) => { setSelectedCueId(''); setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(idx); }}
                  patchAt={patchAt}
                  addTrack={addTrack}
                  onSeekFrame={setCurrentFrame}
                  onSelectCue={(id) => {
                    if (!id) {
                      setSelectedCueId('');
                      return;
                    }
                    setSelectedLayerId('');
                    setSelectedCueId(id);
                    setMobileTab('adjust');
                  }}
                  onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
                  onTrimClip={(idx, nextClip) => {
                const frozen = freezePositions(p);
                const oldEntries = placement({ ...p, clips: frozen });
                const oldEntry = oldEntries.find((e) => e.idx === idx);
                let nextClips = frozen.map((c, i) => (i === idx ? nextClip : c));
                if (p.magnetic && oldEntry?.track === 1) {
                  const newEntry = placement({ ...p, clips: nextClips }).find((e) => e.idx === idx);
                  if (newEntry) {
                    const oldEnd = oldEntry.at + oldEntry.duration;
                    const newEnd = newEntry.at + newEntry.duration;
                    const delta = newEnd - oldEnd;
                    if (delta < -1e-4) {
                      nextClips = nextClips.map((c, i) => (i !== idx && (c.track || 1) === 1 && (c.at || 0) >= oldEnd - 1e-4 ? { ...c, at: Math.max(0, frameTime((c.at || 0) + delta, FPS)) } : c));
                    }
                  }
                }
                commitProject({ ...p, clips: nextClips });
              }}
              onToggleSafeGuides={() => window.dispatchEvent(new Event('alter-toggle-safe-zone'))}
                  onSplit={splitHere}
                  onSplitSide={(side) => splitHere(currentFrame / FPS, side)}
                  onRemoveClip={removeAt}
                  onDropLayerAtTime={(pl, sec, extra) => void handleDropPreset(pl, sec, extra)}
                  onUpdateLayer={updateLayer}
                  onDeleteLayer={deleteLayer}
                  onDuplicateClip={duplicateClip}
                  onDuplicateLayer={duplicateLayer}
                  onDuplicateCue={duplicateCue}
                  onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
                  onDetachClipMockup={detachClipMockup}
                  onMergeMockupLayerToClip={mergeMockupLayerToClip}
                  onBatchShiftTimeline={batchShiftTimeline}
                  onBatchDeleteTimeline={batchDeleteTimeline}
                  onAutoBeatCut={handleAutoBeatCut}
                  onClearBeats={handleClearBeats}
                  onDetectBeats={() => {
                    startRealCursorAction({ id: 'detect-beats', track: 'A1', timeSec: 0, selector: '.ac-timeline [data-lane="A1"], .ac-timeline [data-lane="V1"]' });
                    void api('beats', { id: curClip?.id, projectId: pid })
                      .then((r) => {
                        patchProject({ beatMarkers: r.beatMarkers });
                        finishRealCursorAction('detect-beats', { track: 'A1', timeSec: Number(r.beatMarkers?.[0]) || 0 });
                        setNotice(t('beatsDetected'));
                      })
                      .catch(() => clearRealCursorAction('detect-beats'));
                  }}
                  onAiSoundDesign={() => void handleAiMatchAudio('自動配音整段時間軸')}
                  onToggleTrackState={toggleTrackState}
                  tlTool={tlTool}
                  onToolChange={setTlTool}
                  onNotice={setNotice}
                  onToggleBookmark={toggleBookmark}
                  onRemoveBookmark={removeItemBookmark}
                  onFreezeClip={(i = safeCur) => void freezeClipAtPlayhead(i)}
                  onReverseClip={(i = safeCur) => void reverseSelectedClip(i)}
                  onFlipHorizontal={(i = safeCur) => flipHorizontalClip(i)}
                  onToggleClipAudio={(i = safeCur) => linkSound(i)}
                  onSelectAnnotation={(ann) => {
                    jumpToAnnotation(ann);
                    setAiModalOpen(true);
                  }}
                  zoom={tlZoom}
                  setZoom={setTlZoom}
                  aiHighlight={aiHighlight}
                />
              </div>

              {mobileTab !== 'preview' && (
                <section
                  className={`ac-mobile-sheet ${mobileSheetFull ? 'is-full' : 'is-half'} ${sheetDragH !== null ? 'is-dragging' : ''}`}
                  style={sheetDragH !== null ? { height: `${sheetDragH}px` } : undefined}
                  aria-label={T('手機剪輯情境面板')}
                >
                  <div
                    className="ac-mobile-sheet-head"
                    onPointerDown={(e) => {
                      if (e.target.closest('button')) return;
                      const sheetEl = e.currentTarget.closest('.ac-mobile-sheet');
                      const startH = sheetEl?.getBoundingClientRect().height || 360;
                      sheetDragRef.current = { y: e.clientY, t: performance.now(), full: mobileSheetFull, startH };
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      const st = sheetDragRef.current;
                      if (!st) return;
                      const dy = e.clientY - st.y;
                      const maxH = Math.max(380, (typeof window !== 'undefined' ? window.innerHeight : 844) - 184);
                      const nextH = Math.round(Math.max(136, Math.min(maxH, st.startH - dy)));
                      setSheetDragH(nextH);
                    }}
                    onPointerUp={(e) => {
                      const st = sheetDragRef.current;
                      if (!st) return;
                      sheetDragRef.current = null;
                      const dy = e.clientY - st.y;
                      const dt = Math.max(16, performance.now() - st.t);
                      const vy = dy / dt;
                      const endH = st.startH - dy;
                      const winH = typeof window !== 'undefined' ? window.innerHeight : 844;
                      setSheetDragH(null);
                      if (dy < -30 || vy < -0.38 || (dy < -12 && endH >= winH * 0.55)) {
                        setMobileSheetFull(true);
                      } else if (dy > 32 || vy > 0.36) {
                        if (st.full && endH >= winH * 0.3 && !(dy >= 165 && vy > 0.75) && dy < 230) {
                          setMobileSheetFull(false);
                        } else {
                          setMobileTab('preview');
                          setMobileSheetFull(false);
                        }
                      }
                    }}
                    onPointerCancel={() => {
                      sheetDragRef.current = null;
                      setSheetDragH(null);
                    }}
                  >
                    <div className="ac-mobile-sheet-grab" aria-hidden="true" />
                    {mobileTab === 'adjust' && (phoneLayer || selectedCueId || selectedSeam || multiSel.length > 1) && <button type="button" className="ac-icon-btn ac-mobile-sheet-back" aria-label={say4('返回片段', 'Back to the clip', '클립으로 돌아가기', 'クリップに戻る')} onClick={clearSelection}><Icons.ChevronLeft size={17} /></button>}
                    <strong className="ac-mobile-sheet-title">
                      {{
                        modify: say4('修改標註', 'Notes', '수정 메모', '修正メモ'),
                        add: say4('加入', 'Add', '추가', '追加'),
                        adjust: multiSel.length > 1 ? say4(`已選 ${multiSel.length} 項`, `${multiSel.length} selected`, `${multiSel.length}개 선택`, `${multiSel.length} 件選択`) : phoneLayer ? layerName(phoneLayer, lang) : selectedSeam ? say4('轉場', 'Transition', '전환', '切り替え') : selectedCueId ? say4('字幕', 'Caption', '자막', '字幕') : curClip ? say4(`片段 ${safeCur + 1}`, `Clip ${safeCur + 1}`, `클립 ${safeCur + 1}`, `クリップ ${safeCur + 1}`) : say4('調整', 'Adjust', '조정', '調整'),
                        storyboard: say4('AI 分鏡', 'Storyboard', '스토리보드', '絵コンテ'),
                        deconstruct: say4('解構影片', 'Deconstruct', '영상 분석', '動画を分析'),
                      }[mobileTab] || ''}
                    </strong>
                    <div className="ac-mobile-sheet-actions">
                      <button type="button" className="ac-ghost-btn xs ac-mobile-sheet-ctrl" aria-label={say4('搜尋', 'Search', '검색', '検索')} onClick={() => setCmdkOpen(true)}><Icons.Search size={15} /></button>
                      <button
                        type="button"
                        className="ac-ghost-btn xs ac-mobile-sheet-ctrl"
                        onClick={() => setMobileSheetFull((f) => !f)}
                      >
                        {mobileSheetFull ? say4('縮小', 'Smaller', '작게', '小さく') : say4('放大', 'Larger', '크게', '大きく')}
                      </button>
                      <button
                        type="button"
                        className="ac-secondary-btn xs ac-mobile-sheet-ctrl"
                        onClick={() => {
                          setMobileTab('preview');
                          setMobileSheetFull(false);
                        }}
                      >
                        {say4('完成', 'Done', '완료', '完了')}
                      </button>
                    </div>
                  </div>

                  <div className="ac-mobile-sheet-body">
                    {mobileTab === 'modify' && (
                      <AiCopilotPanel
                        t={t}
                        open
                        onClose={() => setMobileTab('preview')}
                        sseConnected={sseConnected}
                        mcpPath={mcpPath}
                        onPromptApply={handlePromptApply}
                        onAiMatchAudio={handleAiMatchAudio}
                        agentLogs={agentLogs}
                        targetInfo={aiTargetInfo}
                        projectId={pid}
                        projectName={p.name}
                        annotations={p.aiAnnotations || []}
                        annotateMode={annotateMode}
                        onToggleAnnotateMode={() => {
                          setAnnotateMode((v) => !v);
                          setMobileTab('preview');
                        }}
                        onOpenAiModal={() => setAiModalOpen(true)}
                onOpenReview={() => setReviewOpen(true)}
                        onJumpToAnnotation={(ann) => {
                          jumpToAnnotation(ann);
                          setMobileSheetFull(false);
                        }}
                        onDeleteAnnotation={deleteAnnotation}
                        onCopyPromptAndQueue={(txt, anns) => {
                          void copyPromptAndQueue(txt, {
                            source: 'ai-edit',
                            annotationsCount: anns?.length || 0,
                            summary: `修改標註交辦（${anns?.length || 0} 項）`,
                          });
                        }}
                        onOpenDeconstructTab={() => {
                          setMobileTab('deconstruct');
                          setMobileSheetFull(false);
                        }}
                        onNotice={setNotice}
                      />
                    )}

                    {mobileTab === 'add' && (
                      <LeftRail
                        isMobile
                        onExtraApply={applyExtraPackItem}
                onCommitProject={skCommit}
                onSplitAt={(sec) => splitHere(sec)}
                        onPersonal={async (a) => {
                          if (a.kind === 'lut') {
                            if (!curClip) { setNotice('請先選取影像片段'); return; }
                            try {
                              const m = await api('personal/grade', { look: a.id, mediaId: curClip.id });
                              setMedia((v) => (v.some((x) => x.id === m.id) ? v : [...v, m]));
                              patchClip({ id: m.id, gradeLabel: a.name });
                            } catch {
                              setNotice('未能套用調色');
                            }
                            return;
                          }
                          if (a.requiresMatte) {
                            if (!a.packAsset) { setNotice('請先加入對應亮度遮罩素材包'); return; }
                            try {
                              const r = await api('extra-packs/apply', { p, assetId: a.packAsset, at: currentFrame / FPS, clipIndex: safeCur });
                              commitProject(r.p);
                            } catch (err) {
                              setNotice(err.message);
                            }
                            return;
                          }
                          const asset = media.find((m) => m.id === a.id);
                          if (!asset) return;
                          const track = Math.max(1, ...placement(p).filter((e) => e.at <= currentFrame / FPS && currentFrame / FPS < e.at + e.duration).map((e) => e.track));
                          const next = dropClip(p, { ...makeClip(asset), blend: 'screen', muted: true }, track, currentFrame / FPS);
                          if (next) {
                            commitProject(next);
                            setSelectedLayerId('');
                            setSelectedCueId('');
                            setCurIndex(next.clips.length - 1);
                          }
                        }}
                        t={t}
                        lang={lang}
                        p={p}
                        urls={urls}
                        ratios={ratios}
                        curClip={curClip}
                        curTime={currentFrame / FPS}
                        media={media}
                        catalog={catalog}
                        audioCatalog={audioCatalog}
                        earshotRecipes={earshotRecipes}
                        activePage={leftPage === 'deconstruct' || leftPage === 'storyboard' ? 'media' : leftPage}
                        shelf={shelf}
                        onSelectPage={(page) => (page === 'deconstruct' || page === 'storyboard' ? openPage(page) : setLeftPage(page))}
                        mediaIntake={mediaIntake}
                        assetSelection={assetSelection}
                        selectAssets={selectAssets}
                        onSelectMediaClip={(id) => {
                          const a = media.find((m) => m.id === id);
                          if (a && curClip) {
                            patchClip({ id: a.id, start: 0, end: Math.min(4, a.duration), person: undefined, gradeLabel: undefined });
                            setNotice('已取代目前片段：' + a.name);
                            if (isMobile && mobileSheetFull) setMobileSheetFull(false);
                          }
                        }}
                        onAppendMediaClip={appendMediaClip}
                        onAddMediaToProject={addMediaToProject}
                        onRemoveMediaFromProject={removeMediaFromProject}
                        onAppendMediaBatch={appendMediaBatch}
                        onApplyTemplate={handleApplyTemplate}
                        onReplaceTemplateSlot={handleReplaceTemplateSlot}
                        onImportForTemplateSlot={handleImportForTemplateSlot}
                        onPatchClip={patchClip}
                        onApplyTransition={handleSmartTransitionClick}
                        onPatchProject={patchProject}
                        onSeekSec={(sec) => { setCurrentFrame(Math.max(0, Math.round(sec * FPS))); document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec); }}
                        onAnalyzeClip={() => void handleAnalyzeClip()}
                        analyzing={analyzing}
                        onDropPreset={handleDropPreset}
                        onRefreshAudio={refreshAudio}
                        onEarshotSynth={(data) => api('audio/earshot-make', data).then((r) => r.item)}
                        onOpenverseDownload={(item) => api('audio/openverse-download', { item }).then((r) => r.item)}
                        onAiMatchAudio={(q) => void handleAiMatchAudio(q)}
                onDuckMusic={duckMusic}
                        onAddCue={(sec) => {
                          const id = `cue-${Date.now()}`;
                          patchProject({ captionCues: [...(p.captionCues || []), { id, start: Number(sec.toFixed(1)), end: Number((sec + 1.8).toFixed(1)), text: '新重點字幕', style: 'pill' }] });
                          setSelectedSeam(null);
                          setMultiSel([]);
                          setSelectedLayerId('');
                          setSelectedCueId(id);
                        }}
                        onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
                onReplaceCues={(cues) => patchProject({ captionCues: cues })}
                        onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
                        selectedCueId={selectedCueId}
                        onSelectCue={(cid) => { setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(''); setSelectedCueId(cid); }}
                        onNotice={setNotice}
                      />
                    )}

                    {mobileTab === 'adjust' && (
                      <InspectorPanel
                        phone
                        t={t}
                        lang={lang}
                        enabledEffects={enabledEffects}
                        pinMode={pinMode}
                        cropMode={cropMode}
                        cutoutMode={cutoutMode}
                        transparentClip={transparentClip}
                        onPreviewClip={previewClip}
                        p={p}
                        curClip={curClip}
                        curIndex={safeCur}
                        curTime={currentFrame / FPS}
                        asset={media.find((m) => m.id === curClip?.id)}
                        media={media}
                        audioCatalog={audioCatalog}
                        selectedLayerId={selectedLayerId}
                        selectedCueId={selectedCueId}
                        multiSel={multiSel}
                        selectedSeam={selectedSeam}
                        onSelectLayer={(lid) => { setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
                        onSelectCue={(cid) => { setSelectedSeam(null); setMultiSel([]); setSelectedCueId(cid); }}
                        onSelectSeam={setSelectedSeam}
                        onApplySeamTransition={applySeamTransition}
                        onSeekSec={(sec) => { setCurrentFrame(Math.max(0, Math.round(sec * FPS))); document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec); }}
                        onKeyframeAction={handleKeyframeAction}
                        onUpdateAudioSpeed={updateAudioSpeed}
                        onAutoDuckLayer={autoDuckLayer}
                        onFreezeClip={(i) => void freezeClipAtPlayhead(i)}
                        onReverseClip={(i) => void reverseSelectedClip(i)}
                        onBatchTransform={batchTransformSelected}
                        onBatchKeyframe={batchKeyframeSelected}
                        onBatchToggle={batchTogglePropSelected}
                        onBatchDelete={batchDeleteSelected}
                        onClearSelection={clearSelection}
                        onUpdateLayer={updateLayer}
                        onListen={() => handleAutoCaptions({ stay: true })}
                        pid={pid}
                        onDuplicateLayer={duplicateLayer}
                        onDeleteLayer={deleteLayer}
                        onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
                        onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
                onReplaceCues={(cues) => patchProject({ captionCues: cues })}
                        onPrepareBehindLayer={(lid, chk) => void prepareBehindLayer(lid, chk)}
                        onOpenSlotModal={(lid) => { setSlotModalLayerId(lid); setModal('slots'); }}
                        onAutoFillSlots={autoFillSlots}
                        busyBehind={busyBehind}
                        onPatchClip={patchClip}
                        onPatchProject={patchProject}
                        onSmartReframe={handleSmartReframe}
                        reframeBusy={reframeBusy}
                        onLinkSound={() => linkSound(safeCur)}
                        onDetachClipMockup={detachClipMockup}
                        previewParam={previewParam}
                        onAskAiTarget={() => {
                          setMobileTab('modify');
                          setMobileSheetFull(false);
                        }}
                      />
                    )}

                    {mobileTab === 'storyboard' && (
                      <StoryboardWorkbench isMobile p={p} projectId={pid} media={media} urls={urls} ratios={ratios} onBackToEditor={() => setMobileTab('preview')} onNotice={setNotice} onProjectUpdated={(proj) => { if (proj?.p) setP(proj.p); }} />
                    )}
                    {mobileTab === 'deconstruct' && (
                      <VideoDeconstructWorkspace
                        p={p}
                        projectId={pid}
                        media={media}
                        refs={refs}
                        selectedRefId={selectedRefId}
                        onSelectRefId={setSelectedRefId}
                        asrStatus={asrStatus}
                        asrBusy={asrBusy}
                        deconstructBusy={deconstructBusy}
                        onSetupAsr={setupAsr}
                        onDropReference={dropDeconstructFile}
                        onRetranscribe={retranscribeDeconstruct}
                        onCheckGap={checkDeconstructGap}
                        gapReport={gapReport}
                        onCloneToProject={cloneDeconstructToProject}
                        onQueueAndCopyHandoff={(promptText, refObj, mode) => {
                          void copyPromptAndQueue(promptText, {
                            source: 'video-deconstruct',
                            referenceId: refObj?.id || '',
                            summary: `解構影片交辦（${refObj?.title || ''} · ${mode}）`,
                          });
                        }}
                        onBackToEditor={() => {
                          setMobileTab('preview');
                          setMobileSheetFull(false);
                        }}
                        onOpenMediaTab={() => {
                          setLeftPage('media');
                          setMobileTab('add');
                          setMobileSheetFull(false);
                        }}
                        onNotice={setNotice}
                      />
                    )}
                  </div>
                </section>
              )}

              {mobileTab === 'preview' && (
                <div className="ac-mobile-quick-strip" role="toolbar" aria-label={T('手機快捷剪輯工具列')}>
                  {(selectedLayerId || selectedCueId) && (
                    <>
                      <button
                        type="button"
                        className="ac-mobile-quick-pill is-accent"
                        onClick={() => { setMobileTab('adjust'); setMobileSheetFull(false); }}
                      >
                        <Icons.Sliders size={13} />
                        <span>{say4('調整', 'Adjust', '조정', '調整')}</span>
                      </button>
                      <button
                        type="button"
                        className="ac-mobile-quick-pill"
                        onClick={() => {
                          if (selectedLayerId) deleteLayer(selectedLayerId);
                          else if (selectedCueId) {
                            patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== selectedCueId) });
                            setSelectedCueId('');
                          }
                        }}
                      >
                        <Icons.Trash size={13} />
                        <span>{say4('刪除', 'Delete', '삭제', '削除')}</span>
                      </button>
                    </>
                  )}
                  {mobileQuickCfg.order
                    .filter((id) => !mobileQuickCfg.hidden.includes(id))
                    .map((id) => {
                      const def = MOBILE_TOOLS.find((x) => x.id === id);
                      if (!def) return null;
                      const Icon = (id === 'mute' && curClip && (curClip.muted ?? p.muted) ? Icons.Volume : Icons[def.icon]) || Icons.Sparkles;
                      const disabled = (id === 'rough-cut' && (analyzing || !curClip)) || (['mute', 'crop', 'distort', 'cutout'].includes(id) && !curClip);
                      const isMuted = id === 'mute' && Boolean(curClip && (curClip.muted ?? p.muted));
                      const label = id === 'rough-cut' && analyzing ? say4('處理中', 'Working', '처리 중', '処理中') : isMuted ? say4('開聲', 'Unmute', '소리 켜기', '音を戻す') : say4(...def.label);
                      return (
                        <button
                          key={id}
                          type="button"
                          data-quick-tool={id}
                          className={`ac-mobile-quick-pill ${def.accent ? 'is-accent' : ''}`}
                          disabled={disabled}
                          onClick={() => runMobileQuickTool(id)}
                        >
                          <Icon size={13} />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  {!(selectedLayerId || selectedCueId) && (
                    <button
                      type="button"
                      className="ac-mobile-quick-pill ac-quick-customize-btn"
                      onClick={() => setModal('mobile-quick-tools')}
                    >
                      <Icons.Sliders size={13} />
                      <span>{say4('調整按鈕', 'Buttons', '버튼 편집', 'ボタン')}</span>
                    </button>
                  )}
                </div>
              )}

              {cropOpen ? <CropDock cropMode={cropMode} /> : pinOpen && <PinDock pinMode={pinMode} />}

              <nav className="ac-mobile-tabbar" aria-label={T('手機剪輯底欄')}>
                {[
                  ['preview', say4('預覽', 'Preview', '미리보기', 'プレビュー'), Icons.Play, 0],
                  ['add', say4('加入', 'Add', '추가', '追加'), Icons.Plus, 0],
                  ['adjust', say4('調整', 'Adjust', '조정', '調整'), Icons.Sliders, 0],
                  ['modify', say4('標註', 'Notes', '메모', 'メモ'), Icons.Crosshair, openAnnotationsCount],
                  ['deconstruct', say4('解構', 'Analyse', '분석', '分析'), Icons.Compare, 0],
                ].map(([id, label, Icon, badge]) => {
                  const active = mobileTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`ac-mobile-tab-btn ${active ? 'active' : ''}`}
                      aria-pressed={active}
                      onClick={() => {
                        if (id === 'preview') {
                          setMobileTab('preview');
                          setMobileSheetFull(false);
                        } else if (active) {
                          setMobileTab('preview');
                          setMobileSheetFull(false);
                        } else {
                          setMobileTab(id);
                          setMobileSheetFull(false);
                        }
                      }}
                    >
                      <span className="ac-mobile-tab-icon">
                        <Icon size={17} />
                        {badge > 0 && <span className="ac-stage-rail-badge">{badge}</span>}
                      </span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </nav>
            </main>
          ) : (
          <main {...dock.props} className={`${dock.props.className || ''} ${isDeconstructView || isStoryboardView ? 'is-deconstruct-mode' : ''}`}>
            <div className="ac-editor-top">
              <LeftRail
                collapsed={leftCollapsed && !isDeconstructView && !isStoryboardView}
                onCollapse={() => setLeftCollapsed((v) => !v)}
                deconstructOnly={isDeconstructView || isStoryboardView}
                onExtraApply={applyExtraPackItem}
                onCommitProject={skCommit}
                onSplitAt={(sec) => splitHere(sec)}
                onPersonal={async (a) => {
                  if (a.kind === 'lut') {
                    if (!curClip) { setNotice('請先選取影像片段'); return; }
                    try {
                      const m = await api('personal/grade', { look: a.id, mediaId: curClip.id });
                      setMedia((v) => (v.some((x) => x.id === m.id) ? v : [...v, m]));
                      patchClip({ id: m.id, gradeLabel: a.name });
                    } catch {
                      setNotice('未能套用調色');
                    }
                    return;
                  }
                  if (a.requiresMatte) {
                    if (!a.packAsset) { setNotice('請先加入對應亮度遮罩素材包'); return; }
                    try {
                      const r = await api('extra-packs/apply', { p, assetId: a.packAsset, at: currentFrame / FPS, clipIndex: safeCur });
                      commitProject(r.p);
                    } catch (err) {
                      setNotice(err.message);
                    }
                    return;
                  }
                  const asset = media.find((m) => m.id === a.id);
                  if (!asset) return;
                  const track = Math.max(1, ...placement(p).filter((e) => e.at <= currentFrame / FPS && currentFrame / FPS < e.at + e.duration).map((e) => e.track));
                  const next = dropClip(p, { ...makeClip(asset), blend: 'screen', muted: true }, track, currentFrame / FPS);
                  if (next) {
                    commitProject(next);
                    setSelectedLayerId('');
                    setSelectedCueId('');
                    setCurIndex(next.clips.length - 1);
                  }
                }}
                t={t}
                lang={lang}
                p={p}
                urls={urls}
                ratios={ratios}
                curClip={curClip}
                curTime={currentFrame / FPS}
                media={media}
                catalog={catalog}
                audioCatalog={audioCatalog}
                earshotRecipes={earshotRecipes}
                activePage={leftPage}
                shelf={shelf}
                onSelectPage={(nextPage) => {
                  if (nextPage === leftPage && nextPage !== 'deconstruct' && !leftCollapsed) {
                    setLeftCollapsed(true);
                    return;
                  }
                  setLeftPage(nextPage);
                  setLeftCollapsed(false);
                  if (typeof window !== 'undefined' && window.innerWidth > 820 && window.innerWidth <= 1060) {
                    dock.setRightOff(true);
                  }
                }}
                mediaIntake={mediaIntake}
                assetSelection={assetSelection}
                selectAssets={selectAssets}
                onSelectMediaClip={(id) => {
                  const a = media.find((m) => m.id === id);
                  if (a && curClip) patchClip({ id: a.id, start: 0, end: Math.min(4, a.duration), person: undefined, gradeLabel: undefined });
                }}
                onAppendMediaClip={appendMediaClip}
                onAddMediaToProject={addMediaToProject}
                onRemoveMediaFromProject={removeMediaFromProject}
                onAppendMediaBatch={appendMediaBatch}
                onApplyTemplate={handleApplyTemplate}
                onReplaceTemplateSlot={handleReplaceTemplateSlot}
                onImportForTemplateSlot={handleImportForTemplateSlot}
                onPatchClip={patchClip}
                onApplyTransition={handleSmartTransitionClick}
                onPatchProject={patchProject}
                onSeekSec={(sec) => { setCurrentFrame(Math.max(0, Math.round(sec * FPS))); document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec); }}
                onAnalyzeClip={() => void handleAnalyzeClip()}
                onAutoCaptions={handleAutoCaptions}
                onImportSrtCues={handleImportSrtCues}
                analyzing={analyzing}
                onDropPreset={handleDropPreset}
                onRefreshAudio={refreshAudio}
                onEarshotSynth={(data) => api('audio/earshot-make', data).then((r) => r.item)}
                onOpenverseDownload={(item) => api('audio/openverse-download', { item }).then((r) => r.item)}
                onAiMatchAudio={(q) => void handleAiMatchAudio(q)}
                onDuckMusic={duckMusic}
                onAddCue={(sec) => {
                  const id = `cue-${Date.now()}`;
                  patchProject({ captionCues: [...(p.captionCues || []), { id, start: Number(sec.toFixed(1)), end: Number((sec + 1.8).toFixed(1)), text: '新重點字幕', style: 'pill' }] });
                  setSelectedSeam(null);
                  setMultiSel([]);
                  setSelectedLayerId('');
                  setSelectedCueId(id);
                }}
                onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
                onReplaceCues={(cues) => patchProject({ captionCues: cues })}
                onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
                selectedCueId={selectedCueId}
                onSelectCue={(cid) => { setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(''); setSelectedCueId(cid); }}
                onNotice={setNotice}
              />

              {isStoryboardView ? (
              <StoryboardWorkbench p={p} projectId={pid} media={media} urls={urls} ratios={ratios} onBackToEditor={() => setLeftPage('media')} onNotice={setNotice} onProjectUpdated={(proj) => { if (proj?.p) setP(proj.p); }} />
            ) : isDeconstructView ? (
                <VideoDeconstructWorkspace
                  p={p}
                  projectId={pid}
                  media={media}
                  refs={refs}
                  selectedRefId={selectedRefId}
                  onSelectRefId={setSelectedRefId}
                  asrStatus={asrStatus}
                  asrBusy={asrBusy}
                  deconstructBusy={deconstructBusy}
                  onSetupAsr={setupAsr}
                  onDropReference={dropDeconstructFile}
                  onRetranscribe={retranscribeDeconstruct}
                  onCheckGap={checkDeconstructGap}
                  gapReport={gapReport}
                  onCloneToProject={cloneDeconstructToProject}
                  onQueueAndCopyHandoff={(promptText, refObj, mode) => {
                    void copyPromptAndQueue(promptText, {
                      source: 'video-deconstruct',
                      referenceId: refObj?.id || '',
                      summary: `解構影片交辦（${refObj?.title || ''} · ${mode}）`,
                    });
                  }}
                  onBackToEditor={() => setLeftPage('media')}
                  onOpenMediaTab={() => setLeftPage('media')}
                  onNotice={setNotice}
                />
              ) : (
              <>
              {dock.grip('left')}
              <PlayerStage
                t={t}
                lang={lang}
                pinMode={pinMode}
                cropMode={cropMode}
                stageToolsOff={dock.stageToolsOff}
                onToggleStageTools={dock.toggleStageTools}
                onCommitProject={skCommit}
                onRequestImportMedia={() => { setLeftPage('media'); quickMediaInputRef.current?.click(); }}
                onOpenTemplates={() => { setLeftCollapsed(false); setLeftPage('templates'); }}
                onOpenSharedMedia={() => { setLeftCollapsed(false); setLeftPage('media'); window.dispatchEvent(new CustomEvent('alter:set-media-scope', { detail: 'shared' })); }}
                p={compare.option?.p || liveTheatre.previewP || previewProject}
                readOnly={!!compare.option || !!liveTheatre.previewP}
                urls={urls}
                ratios={ratios}
                media={media}
                onSelectClip={(idx) => { setSelectedCueId(''); setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(idx); }}
                patchAt={patchAt}
                frame={currentFrame}
                onFrameChange={setCurrentFrame}
                selectedLayerId={selectedLayerId}
                selectedCueId={selectedCueId}
                multiSel={multiSel}
                onToggleMultiSel={toggleMultiSel}
                onBatchTransform={batchTransformSelected}
                onClearSelection={clearSelection}
                onSelectLayer={(lid) => { setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
                onSelectCue={(cid) => { setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setSelectedCueId(cid); }}
                onPatchProject={patchProject}
                onDropLayerOnStage={(pl, sec, extra) => void handleDropPreset(pl, sec, extra)}
                onUpdateLayer={updateLayer}
                onDeleteLayer={deleteLayer}
                onSplit={splitHere}
                onAnalyzeClip={() => void handleAnalyzeClip()}
                onEditLayerText={(lid) => {
                  if (lid) setSelectedLayerId(lid);
                  if (typeof window !== 'undefined' && window.innerWidth > 820 && window.innerWidth <= 1060) {
                    setLeftCollapsed(true);
                  }
                  dock.setRightOff(false);
                  requestAnimationFrame(() => {
                    const el = document.querySelector('aside.ac-inspector :is(textarea.ac-text-input, input.ac-text-input, textarea)');
                    el?.focus();
                    el?.select?.();
                  });
                }}
                onEditCueText={(cid) => {
                  setSelectedLayerId('');
                  setSelectedCueId(cid);
                  if (typeof window !== 'undefined' && window.innerWidth > 820 && window.innerWidth <= 1060) {
                    setLeftCollapsed(true);
                  }
                  dock.setRightOff(false);
                  requestAnimationFrame(() => {
                    const el = document.querySelector('aside.ac-inspector textarea');
                    el?.focus();
                    el?.select?.();
                  });
                }}
                analyzing={analyzing}
                annotateMode={annotateMode}
                onToggleAnnotate={() => setAnnotateMode((v) => !v)}
                annotations={p.aiAnnotations || []}
                onAddAnnotation={addAnnotation}
                onSelectAnnotation={(ann) => {
                  jumpToAnnotation(ann);
                  setAiModalOpen(true);
                }}
                onOpenAiModal={() => setAiModalOpen(true)}
                onOpenReview={() => setReviewOpen(true)}
                topBanner={liveTheatre.visible ? null : (
                  <LiveAiBanner
                    liveAi={liveAi}
                    followAi={followAi}
                    onToggleFollow={() => setFollowAi((v) => !v)}
                    canUndo={cropOpen ? cropMode.session.steps.length > 0 : history.length > 0}
                    onUndo={undo}
                    onDismiss={() => setLiveAi(null)}
                    aiOpen={aiOpen}
                  />
                )}
              />

              {dock.grip('right')}
              <RightDockSwitch lang={lang} />
              <LiveTheatrePanel lang={lang} />
              <InspectorPanel
                hiddenByLive
                enabledEffects={enabledEffects}
                pinMode={pinMode}
                cropMode={cropMode}
                cutoutMode={cutoutMode}
                transparentClip={transparentClip}
                onPreviewClip={previewClip}
                t={t}
                lang={lang}
                p={p}
                curClip={curClip}
                curIndex={safeCur}
                curTime={currentFrame / FPS}
                asset={media.find((m) => m.id === curClip?.id)}
                media={media}
                audioCatalog={audioCatalog}
                selectedLayerId={selectedLayerId}
                selectedCueId={selectedCueId}
                multiSel={multiSel}
                selectedSeam={selectedSeam}
                onSelectLayer={(lid) => { setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
                onSelectCue={(cid) => { setSelectedSeam(null); setMultiSel([]); setSelectedCueId(cid); }}
                onSelectSeam={setSelectedSeam}
                onApplySeamTransition={applySeamTransition}
                onSeekSec={(sec) => { setCurrentFrame(Math.max(0, Math.round(sec * FPS))); document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(sec); }}
                onKeyframeAction={handleKeyframeAction}
                onUpdateAudioSpeed={updateAudioSpeed}
                onAutoDuckLayer={autoDuckLayer}
                onFreezeClip={(i) => void freezeClipAtPlayhead(i)}
                onReverseClip={(i) => void reverseSelectedClip(i)}
                onBatchTransform={batchTransformSelected}
                onBatchKeyframe={batchKeyframeSelected}
                onBatchToggle={batchTogglePropSelected}
                onBatchDelete={batchDeleteSelected}
                onClearSelection={clearSelection}
                onUpdateLayer={updateLayer}
                onListen={() => handleAutoCaptions({ stay: true })}
                pid={pid}
                onDuplicateLayer={duplicateLayer}
                onDeleteLayer={deleteLayer}
                onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
                onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
                onReplaceCues={(cues) => patchProject({ captionCues: cues })}
                onPrepareBehindLayer={(lid, chk) => void prepareBehindLayer(lid, chk)}
                onOpenSlotModal={(lid) => { setSlotModalLayerId(lid); setModal('slots'); }}
                onAutoFillSlots={autoFillSlots}
                busyBehind={busyBehind}
                onPatchClip={patchClip}
                onPatchProject={patchProject}
                onSmartReframe={handleSmartReframe}
                reframeBusy={reframeBusy}
                onLinkSound={() => linkSound(safeCur)}
                onDetachClipMockup={detachClipMockup}
                previewParam={previewParam}
                onAskAiTarget={() => setAiOpen(true)}
              />
              </>
              )}

              <AiCopilotPanel
                t={t}
                open={aiOpen}
                onClose={() => setAiOpen(false)}
                sseConnected={sseConnected}
                mcpPath={mcpPath}
                onPromptApply={handlePromptApply}
                onAiMatchAudio={handleAiMatchAudio}
                agentLogs={agentLogs}
                targetInfo={aiTargetInfo}
                projectId={pid}
                projectName={p.name}
                annotations={p.aiAnnotations || []}
                annotateMode={annotateMode}
                onToggleAnnotateMode={() => {
                  if (isDeconstructView) setLeftPage('media');
                  setAnnotateMode((v) => !v);
                }}
                onOpenAiModal={() => setAiModalOpen(true)}
                onOpenReview={() => setReviewOpen(true)}
                onJumpToAnnotation={jumpToAnnotation}
                onDeleteAnnotation={deleteAnnotation}
                onCopyPromptAndQueue={(txt, anns) => {
                  void copyPromptAndQueue(txt, {
                    source: 'ai-edit',
                    annotationsCount: anns?.length || 0,
                    summary: `修改標註交辦（${anns?.length || 0} 項）`,
                  });
                }}
                onOpenDeconstructTab={() => setLeftPage('deconstruct')}
                onNotice={setNotice}
              />
            </div>

            {!isDeconstructView && !isStoryboardView && (
            <>
            {dock.grip('bottom')}
            <ProTimeline
              lang={lang}
              projectId={pid}
              onCommitProject={skCommit}
              selectAll={selectAll}
              snapping={snapping}
              setSnapping={setSnapping}
              onShowKeys={() => setModal('shortcuts')}
              t={t}
              p={p}
              media={media}
              audioCatalog={audioCatalog}
              curIndex={safeCur}
              selectedLayerId={selectedLayerId}
              selectedCueId={selectedCueId}
              multiSel={multiSel}
              onMultiSelChange={setMultiSel}
              selectedSeam={selectedSeam}
              onSelectSeam={(s) => { setSelectedLayerId(''); setSelectedCueId(''); setMultiSel([]); setSelectedSeam(s); if (s) setCurIndex(-1); }}
              onApplySeamTransition={applySeamTransition}
              onKeyframeAction={handleKeyframeAction}
              onClearSelection={clearSelection}
              onSelectLayer={(lid) => { setSelectedCueId(''); setSelectedSeam(null); setMultiSel([]); setSelectedLayerId(lid); }}
              currentFrame={currentFrame}
              onSelectClip={(idx) => { setSelectedCueId(''); setSelectedLayerId(''); setSelectedSeam(null); setMultiSel([]); setCurIndex(idx); }}
              patchAt={patchAt}
              addTrack={addTrack}
              onSeekFrame={setCurrentFrame}
              onSelectCue={(id) => {
                if (!id) {
                  setSelectedCueId('');
                  return;
                }
                setSelectedLayerId('');
                setSelectedCueId(id);
                setLeftPage('captions');
                requestAnimationFrame(() => document.querySelector(`[data-cue-id="${CSS.escape(id)}"] input`)?.focus());
              }}
              onUpdateCue={(cid, patch) => patchProject({ captionCues: (p.captionCues || []).map((c) => (c.id === cid ? { ...c, ...patch } : c)) })}
              onTrimClip={(idx, nextClip) => {
                const frozen = freezePositions(p);
                const oldEntries = placement({ ...p, clips: frozen });
                const oldEntry = oldEntries.find((e) => e.idx === idx);
                let nextClips = frozen.map((c, i) => (i === idx ? nextClip : c));
                if (p.magnetic && oldEntry?.track === 1) {
                  const newEntry = placement({ ...p, clips: nextClips }).find((e) => e.idx === idx);
                  if (newEntry) {
                    const oldEnd = oldEntry.at + oldEntry.duration;
                    const newEnd = newEntry.at + newEntry.duration;
                    const delta = newEnd - oldEnd;
                    if (delta < -1e-4) {
                      nextClips = nextClips.map((c, i) => (i !== idx && (c.track || 1) === 1 && (c.at || 0) >= oldEnd - 1e-4 ? { ...c, at: Math.max(0, frameTime((c.at || 0) + delta, FPS)) } : c));
                    }
                  }
                }
                commitProject({ ...p, clips: nextClips });
              }}
              onToggleSafeGuides={() => window.dispatchEvent(new Event('alter-toggle-safe-zone'))}
              onImportSrtCues={handleImportSrtCues}
              onSplit={splitHere}
              onSplitSide={(side) => splitHere(currentFrame / FPS, side)}
              onRemoveClip={removeAt}
              onDropLayerAtTime={(pl, sec, extra) => void handleDropPreset(pl, sec, extra)}
              onUpdateLayer={updateLayer}
              onDeleteLayer={deleteLayer}
              onDuplicateClip={duplicateClip}
              onDuplicateLayer={duplicateLayer}
              onDuplicateCue={duplicateCue}
              onDeleteCue={(cid) => patchProject({ captionCues: (p.captionCues || []).filter((c) => c.id !== cid) })}
              onDetachClipMockup={detachClipMockup}
              onMergeMockupLayerToClip={mergeMockupLayerToClip}
              onBatchShiftTimeline={batchShiftTimeline}
              onBatchDeleteTimeline={batchDeleteTimeline}
              onAutoBeatCut={handleAutoBeatCut}
              onClearBeats={handleClearBeats}
              onDetectBeats={() => {
                startRealCursorAction({ id: 'detect-beats', track: 'A1', timeSec: 0, selector: '.ac-timeline [data-lane="A1"], .ac-timeline [data-lane="V1"]' });
                void api('beats', { id: curClip?.id, projectId: pid })
                  .then((r) => {
                    patchProject({ beatMarkers: r.beatMarkers });
                    finishRealCursorAction('detect-beats', { track: 'A1', timeSec: Number(r.beatMarkers?.[0]) || 0 });
                    setNotice(t('beatsDetected'));
                  })
                  .catch(() => clearRealCursorAction('detect-beats'));
              }}
              onAiSoundDesign={() => void handleAiMatchAudio('自動配音整段時間軸')}
              onToggleTrackState={toggleTrackState}
              tlTool={tlTool}
              onToolChange={setTlTool}
              onNotice={setNotice}
              onToggleBookmark={toggleBookmark}
              onRemoveBookmark={removeItemBookmark}
              onFreezeClip={(i = safeCur) => void freezeClipAtPlayhead(i)}
              onReverseClip={(i = safeCur) => void reverseSelectedClip(i)}
              onFlipHorizontal={(i = safeCur) => flipHorizontalClip(i)}
              onToggleClipAudio={(i = safeCur) => linkSound(i)}
              onSelectAnnotation={(ann) => {
                jumpToAnnotation(ann);
                setAiModalOpen(true);
              }}
              zoom={tlZoom}
              setZoom={setTlZoom}
              aiHighlight={aiHighlight}
            />
            </>
            )}
          </main>
          )}
        </div>
      )}

      {view === 'editor' && <LiveTheatreLayer />}
      {view === 'editor' && <LiveBeforeBar lang={lang} />}
      {reviewOpen && (
        <ReviewMode
          open
          close={() => setReviewOpen(false)}
          projectId={pid}
          p={p}
          media={media}
          urls={urls}
          ratios={ratios}
          onCopyPrompt={(txt, n) => void copyPromptAndQueue(txt, { source: 'ai-edit', annotationsCount: n, summary: `審片標記交辦（${n} 項）` })}
        />
      )}
      <AnnotationListModal
        open={aiModalOpen}
        close={() => setAiModalOpen(false)}
        projectId={pid}
        projectName={p.name}
        annotations={p.aiAnnotations || []}
        onUpdateAnnotation={updateAnnotation}
        onDeleteAnnotation={deleteAnnotation}
        onJumpToAnnotation={jumpToAnnotation}
        onStartAnnotateMode={() => {
          if (isDeconstructView) setLeftPage('media');
          setAnnotateMode(true);
        }}
        onCopyPromptAndQueue={(txt, anns) => {
          void copyPromptAndQueue(txt, {
            source: 'ai-edit',
            annotationsCount: anns?.length || 0,
            summary: `修改標註交辦（${anns?.length || 0} 項）`,
          });
        }}
      />

      {connectOpen && <ConnectAiModal lang={lang} close={() => setConnectOpen(false)} onNotice={(m) => setNotice(m)} />}
      <BeginnerGuideModal
        open={guideOpen}
        close={() => setGuideOpen(false)}
        lang={lang}
        p={view === 'projects' ? null : p}
        onRequestImportMedia={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          setLeftPage('media');
          setTimeout(() => quickMediaInputRef.current?.click(), 120);
        }}
        onOpenExport={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          setModal('export-options');
        }}
        onStartTour={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          setTourStep(1);
        }}
        onStartDeconstruct={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          if (isMobile) { setMobileTab('deconstruct'); setMobileSheetFull(false); }
          else setLeftPage('deconstruct');
        }}
        onStartRoughCut={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          setLeftPage('media');
          setTimeout(() => void handleAnalyzeClip(), 200);
        }}
        onStartPointTell={async () => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          if (isMobile) { setMobileTab('modify'); setMobileSheetFull(false); }
          else setAiOpen(true);
          setAnnotateMode(true);
        }}
        onFocusZone={async (zone) => {
          if (view === 'projects') {
            if (projects.length) openProjectDoc(projects[0]);
            else await createNewProject('tall');
          }
          if (zone === 'stage') setNotice('中間是預覽舞台：所有文字、標題、裝置框都可以直接拖拉！');
          else if (zone === 'timeline') setNotice('下面是時間軸：點任何一格再按右側「加入修改標註」即可記錄！');
        }}
      />

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        lang={lang}
        catalog={catalog}
        audioCatalog={audioCatalog}
        state={{ muted: Boolean(curClip && (curClip.muted ?? p.muted)) }}
        onFeature={runFeature}
        onAdd={(pl) => void handleDropPreset({ ...pl, ...(pl.kind === 'sfx' ? {} : { props: { ...(pl.props || {}), ...(pl.props?.mockup || pl.props?.atmosphere ? {} : { items: fieldsFor(pl.presetId, pl.label, [], lang), theme: 'dark', ...(isV7(pl.presetId) ? { lang } : {}) }) } }) }, currentFrame / FPS)}
        onLook={(look, name) => {
          if (look.transition) { handleSmartTransitionClick(look.transition); return; }
          if (!curClip) { setNotice(say4('請先加入一段影片。', 'Add a video first.', '먼저 영상을 추가하세요.', '先に動画を追加してください。')); return; }
          patchClip(look); setNotice(say4(`已套用「${name}」`, `Applied ${name}`, `${name} 적용됨`, `「${name}」を適用しました`));
        }}
        onExtra={async (item) => {
          try { const r = await api('extra-packs/apply', { p, assetId: item.id, at: currentFrame / FPS, clipIndex: safeCur }); commitProject(r.p); setNotice(say4('已加入：', 'Added: ', '추가됨: ', '追加しました：') + item.name); }
          catch (err) { setNotice(err.message); }
        }}
        onShowAll={openPage}
      />

      {pauseAnalysis && (
        <PauseCutModal
          analysis={pauseAnalysis}
          clip={curClip}
          close={() => setPauseAnalysis(null)}
          onApply={applyPauseCutSegments}
        />
      )}

      {modal === 'slots' && slotLayer && (
        <ModalDialog title={t('selectMedia')} close={() => setModal(null)} wide>
          <div className="ac-modal-body">
            <div className="ac-slot-modal-top">
              <span className="ac-meta-chip">已選 {slotLayer.props?.slotMedia?.length || 0} 段素材</span>
              <button type="button" className="ac-secondary-btn sm" onClick={() => autoFillSlots(slotLayer.id)}>從素材庫填入</button>
            </div>
            <div className="ac-slot-picker-grid">
              {media.filter((m) => userAsset(m) && !p.hiddenAssets?.includes(m.id)).map((m) => {
                const idx = (slotLayer.props?.slotMedia || []).indexOf(m.id);
                const selected = idx >= 0;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`ac-slot-pick-card ${selected ? 'selected' : ''}`}
                    onClick={() => {
                      const curList = slotLayer.props?.slotMedia || [];
                      const nextList = selected ? curList.filter((x) => x !== m.id) : [...curList, m.id];
                      updateLayer(slotLayer.id, {
                        props: {
                          ...slotLayer.props,
                          slotMedia: nextList,
                          ...(slotLayer.props?.mockup ? { mockup: { ...slotLayer.props.mockup, mediaId: nextList[0] || '' } } : {}),
                        },
                      });
                    }}
                  >
                    <video src={m.url} muted playsInline preload="metadata" />
                    <span className="ac-pick-name">{m.name}</span>
                    {selected && <span className="ac-pick-num">{idx + 1}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </ModalDialog>
      )}

      {modal === 'render' && (
        <ModalDialog title={t('export')} close={() => setModal(null)}>
          <div className="ac-modal-body">
            {renderResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ margin: 0 }}>{t('exportDone')}</p>
                {renderResult.simplified && <p role="alert" className="ac-export-warn">{T('這個版本用了簡化匯出，部分動畫及轉場沒有加入。請重新匯出；如果仍然出現，請檢查瀏覽器元件。')}</p>}
                {['wav', 'mp3'].includes(renderResult.ext) ? (
                  <audio src={renderResult.url} controls autoPlay style={{ width: '100%' }} />
                ) : renderResult.ext === 'gif' ? (
                  <img src={renderResult.url} alt="GIF preview" style={{ width: '100%', maxHeight: 340, objectFit: 'contain', borderRadius: 0, background: '#090a11', display: 'block' }} />
                ) : (
                  <video src={renderResult.url} controls autoPlay style={{ width: '100%', maxHeight: 340, borderRadius: 0, background: '#090a11', display: 'block' }} />
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a className="ac-primary-btn" href={`/export/${renderResult.id}.${renderResult.ext}?name=${encodeURIComponent(renderResult.filename || 'altercut-export')}`} download={`${renderResult.filename || 'altercut-export'}.${renderResult.ext}`}>
                    <Icons.Download size={14} />
                    <span>{t('downloadMp4').replace('MP4', renderResult.ext.toUpperCase())}</span>
                  </a>
                  {renderResult.hasSrt && (
                    <a className="ac-secondary-btn" href={`/export/${renderResult.id}.srt?name=${encodeURIComponent(renderResult.filename || 'altercut-export')}`} download={`${renderResult.filename || 'altercut-export'}.srt`}>
                      <Icons.Download size={14} />
                      <span>{T('下載 .SRT 字幕')}</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: 0 }}>{t('working')} ({Math.round(renderProgress * 100)}%)</p>
                <progress max="1" value={renderProgress} style={{ width: '100%' }} />
              </div>
            )}
          </div>
        </ModalDialog>
      )}

      {modal === 'shortcuts' && <ShortcutEditor keys={keys} labels={actionLabels} update={(next) => { setKeys(next); lsPut('keys', next); }} close={() => setModal(null)} />}
      {modal === 'mobile-quick-tools' && (
        <ModalDialog title={say4('調整快捷按鈕', 'Edit quick buttons', '빠른 버튼 편집', 'クイックボタンを編集')} close={() => setModal(null)} wide>
          <div className="ac-modal-body ac-quick-cfg-body">
            <p className="ac-quick-cfg-hint">{say4('選擇要顯示的按鈕，並調整次序。', 'Choose which buttons to show and in what order.', '표시할 버튼과 순서를 정하세요.', '表示するボタンと順番を選びます。')}</p>
            <div className="ac-quick-cfg-list">
              {mobileQuickCfg.order.map((id, idx) => {
                const def = MOBILE_TOOLS.find((x) => x.id === id);
                if (!def) return null;
                const Icon = Icons[def.icon] || Icons.Sparkles;
                const shown = !mobileQuickCfg.hidden.includes(id);
                return (
                  <div key={id} className={`ac-quick-cfg-row ${shown ? '' : 'is-hidden'}`} data-quick-cfg-id={id}>
                    <div className="ac-quick-cfg-info">
                      <Icon size={15} />
                      <div>
                        <strong>{say4(...def.label)}</strong>
                        <small>{say4(...def.tip)}</small>
                      </div>
                    </div>
                    <div className="ac-quick-cfg-actions">
                      <button
                        type="button"
                        className="ac-ghost-btn xs"
                        disabled={idx === 0}
                        aria-label={`${say4('上移', 'Move up', '위로', '上へ')} ${say4(...def.label)}`}
                        onClick={() =>
                          setMobileQuickCfg((prev) => {
                            if (idx <= 0) return prev;
                            const nextOrder = [...prev.order];
                            [nextOrder[idx - 1], nextOrder[idx]] = [nextOrder[idx], nextOrder[idx - 1]];
                            return { ...prev, order: nextOrder };
                          })
                        }
                      >
                        <Icons.ChevronUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="ac-ghost-btn xs"
                        disabled={idx === mobileQuickCfg.order.length - 1}
                        aria-label={`${say4('下移', 'Move down', '아래로', '下へ')} ${say4(...def.label)}`}
                        onClick={() =>
                          setMobileQuickCfg((prev) => {
                            if (idx >= prev.order.length - 1) return prev;
                            const nextOrder = [...prev.order];
                            [nextOrder[idx + 1], nextOrder[idx]] = [nextOrder[idx], nextOrder[idx + 1]];
                            return { ...prev, order: nextOrder };
                          })
                        }
                      >
                        <Icons.ChevronDown size={14} />
                      </button>
                      <button
                        type="button"
                        className={`ac-secondary-btn xs ${shown ? 'is-on' : ''}`}
                        aria-pressed={shown}
                        onClick={() =>
                          setMobileQuickCfg((prev) => ({
                            ...prev,
                            hidden: shown
                              ? [...prev.hidden, id]
                              : prev.hidden.filter((x) => x !== id),
                          }))
                        }
                      >
                        {shown ? say4('顯示', 'Shown', '표시', '表示') : say4('隱藏', 'Hidden', '숨김', '非表示')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="ac-quick-cfg-foot">
              <button
                type="button"
                className="ac-ghost-btn sm"
                onClick={() => setMobileQuickCfg(normalizeMobileTools(null))}
              >
                {say4('還原預設', 'Reset', '초기화', '初期設定に戻す')}
              </button>
              <button type="button" className="ac-primary-btn sm" onClick={() => setModal(null)}>
                {say4('完成', 'Done', '완료', '完了')}
              </button>
            </div>
          </div>
        </ModalDialog>
      )}
      {modal === 'export-options' && <ProjectSettings exporting p={p} media={media} lang={lang} commit={handleRenderMp4} close={() => setModal(null)} />}
      {modal === 'settings' && <ProjectSettings p={p} media={media} lang={lang} commit={patchProject} close={() => setModal(null)} onSmartReframe={handleSmartReframe} reframeBusy={reframeBusy} />}

      {modal === 'composition' && compositionExport && (
        <ModalDialog title="匯出剪輯工程" close={() => setModal(null)}>
          <div className="ac-modal-body">
            <p style={{ margin: 0 }}>已匯出剪輯工程（<code>{compositionExport.width}×{compositionExport.height}</code> · {compositionExport.duration}s）</p>
            <p style={{ margin: 0 }}>路徑：<code>{compositionExport.outDir}</code></p>
            <p style={{ margin: 0 }}>Lint 檢查：{compositionExport.lint?.ok !== false ? '通過 (0 errors)' : JSON.stringify(compositionExport.lint)}</p>
          </div>
        </ModalDialog>
      )}

      {modal === 'packs' && (
        <ModalDialog title={t('assetPacks')} close={() => setModal(null)}>
          <div className="ac-modal-body">
            {view === 'editor' && (
              <button type="button" className="ac-secondary-btn sm" onClick={() => { setModal(null); setLeftPage('extra-packs'); }}>
                開啟額外素材包 · 加入資料夾
              </button>
            )}
            <p style={{ margin: 0 }}>內建：{packsData?.builtIn?.cleanFx || 65} 款效果 · {packsData?.builtIn?.mofast || 45} 款動態樣式 · {packsData?.builtIn?.audioItems || audioCatalog.length} 個免費音效</p>
            <div className="ac-ov-search">
              <input type="text" className="ac-text-input" placeholder="貼上 .alterpack.zip 本機路徑匯入…" value={packPathInput} onChange={(e) => setPackPathInput(e.target.value)} />
              <button
                type="button"
                className="ac-primary-btn sm"
                onClick={async () => {
                  const res = await api('packs/install', { packFile: packPathInput.trim() });
                  setNotice(`已安裝課程包：${res.pack?.name}`);
                  setModal(null);
                }}
              >
                安裝課程包
              </button>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
    </BrandProvider>
  );
}

installAutoTips();
// 先載入已安裝嘅每週效果，之後先畫介面；否則用咗新效果嘅工程會當唔識，保存時會掉走設定
async function loadEffectPacks() {
  try {
    const { packs,designCues } = await fetch('/api/effect-packs').then((r) => (r.ok ? r.json() : { packs: [] }));
    registerDesignCues(designCues);
    for (const p of packs) { try { registerEffects((await import(/* @vite-ignore */ `/effect-packs/${p.key}.mjs`)).default); } catch (e) { console.error('效果包載入失敗', p.key, e); } }
  } catch {}
}
loadEffectPacks().finally(() => createRoot(document.getElementById('root')).render(<EditorApp/>));
