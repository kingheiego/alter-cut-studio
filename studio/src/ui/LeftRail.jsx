import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { AudioHubPanel } from './AudioHubPanel.jsx';
import { VoiceStudio } from './VoiceStudio.jsx';
import { DecisionStudio } from './DecisionStudio.jsx';
import { EffectLibrary } from './EffectLibrary.jsx';
import {BrandPanel} from './BrandLibrary.jsx';
import { MockupAtmoPanel } from './MockupAtmoPanel.jsx';
import { Looks } from './Looks.jsx';
import { PackShelf } from './PackShelf.jsx';
import { CaptionsPanel } from './CaptionsPanel.jsx';
import { Prompt, Tool, say, canHoverFine, isTouchPrimary, FilterPillBar } from './CardTools.jsx';
import { MediaIntake } from './MediaIntake.jsx';
import { ModalDialog } from './Modals.jsx';
import { userAsset } from '../workspace-options.mjs';
import { buildCardLivePreview } from '../card-live-preview.mjs';
import { canvasSize } from '../model.mjs';
import { WaterfallGrid, aspectPaddingStyle } from './WaterfallGrid.jsx';
import { ScreenKitPanel } from './ScreenKitPanel.jsx';
import { ContextMenu } from './ContextMenu.jsx';
import { TemplatesPanel } from './TemplatesPanel.jsx';
import { BrollLibraryPanel } from './BrollLibraryPanel.jsx';
import { StickerGifPanel } from './StickerGifPanel.jsx';
import { ClipAudioPanel } from './ClipAudioPanel.jsx';
import { NAV_GROUPS, groupOf } from '../nav-map.mjs';
import { stillUrl } from '../still-url.mjs';

export function LeftRail({
  t,
  lang,
  p,
  urls = {},
  ratios = {},
  curClip,
  curTime = 0,
  media = [],
  catalog = [],
  audioCatalog = [],
  earshotRecipes = [],
  activePage,
  onSelectPage,
  mediaIntake,
  assetSelection,
  selectAssets,
  onSelectMediaClip,
  onAppendMediaClip,
  onPatchClip,
  onApplyTransition,
  onPatchProject,
  onAnalyzeClip,
  onAutoCaptions,
  onImportSrtCues,
  analyzing,
  onDropPreset,
  onRefreshAudio,
  onEarshotSynth,
  onOpenverseDownload,
  onAiMatchAudio,
  onAddCue,
  onDeleteCue,
  onReplaceCues,
  onDuckMusic,
  onUpdateCue,
  selectedCueId = '',
  onSelectCue,
  onNotice,
  collapsed = false,
  onCollapse = null,
  deconstructOnly = false,
  isMobile = false,
  onPersonal,
  onExtraApply,
  onCommitProject,
  onSeekSec,
  onSplitAt,
  onAddMediaToProject,
  onRemoveMediaFromProject,
  onAppendMediaBatch,
  onApplyTemplate = null,
  onReplaceTemplateSlot = null,
  onImportForTemplateSlot = null,
}) {
  const [preview, setPreview] = useState(null);
  const [mediaScope, setMediaScope] = useState('project');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [sortMode, setSortMode] = useState('recent');
  const [sharedPath, setSharedPath] = useState('');
  const [sharedFlat, setSharedFlat] = useState(false);
  const [mediaQ, setMediaQ] = useState('');
  const [personalItems, setPersonalItems] = useState([]);
  const [liveCardKey, setLiveCardKey] = useState('');
  const [flashedMediaId, setFlashedMediaId] = useState('');
  const [ctxMenu, setCtxMenu] = useState(null);
  const lastAssetIdxRef = useRef(-1);
  const mediaFlashTimer = useRef(null);
  useEffect(() => () => { if (mediaFlashTimer.current) clearTimeout(mediaFlashTimer.current); }, []);
  const touchMode = isMobile || isTouchPrimary();
  const hoverFine = canHoverFine();

  useEffect(() => {
    fetch('/api/personal').then((r) => (r.ok ? r.json() : [])).then((d) => {
      if (Array.isArray(d)) setPersonalItems(d);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setLiveCardKey('');
  }, [activePage, collapsed]);

  useEffect(() => {
    const onScope = (e) => {
      const next = e?.detail;
      if (next === 'shared' || next === 'project') {
        setMediaScope(next);
        setMediaFilter('all');
      }
    };
    window.addEventListener('alter:set-media-scope', onScope);
    return () => window.removeEventListener('alter:set-media-scope', onScope);
  }, []);

  const [cw, ch] = canvasSize(p || {});
  const targetAspect = `${cw} / ${ch}`;

  const liveSnapshotRef = useRef({ p, curTime, media, urls, ratios });
  liveSnapshotRef.current = { p, curTime, media, urls, ratios };

  // 效果庫唔跟播放頭重畫，所以回呼要經 ref 攞最新嘅時間同工程，唔可以記住舊嗰個
  const latest = useRef({}); latest.current = { onPersonal, onDropPreset, curTime };
  const stable = useMemo(() => ({ onPersonal: (...a) => latest.current.onPersonal?.(...a), onAdd: (pl) => latest.current.onDropPreset(pl, latest.current.curTime) }), []);

  const liveFactory = useMemo(
    () => ({
      activeKey: liveCardKey,
      targetAspect,
      versionKey: `${p?.name || ''}:${(p?.clips || []).length}:${cw}x${ch}:${activePage}`,
      onToggleLive: (key) => setLiveCardKey((prev) => (prev === key ? '' : key)),
      buildForItem: (item) => {
        const snap = liveSnapshotRef.current;
        return buildCardLivePreview({ ...snap, item });
      },
      buildForPack: (packItem) => {
        const snap = liveSnapshotRef.current;
        return buildCardLivePreview({ ...snap, packItem });
      },
    }),
    [liveCardKey, p?.name, p?.clips?.length, cw, ch, targetAspect, activePage]
  );

  const allUserMedia = useMemo(() => media.filter((m) => userAsset(m)), [media]);
  const projectMediaSet = useMemo(() => {
    const s = new Set(Array.isArray(p?.mediaIds) ? p.mediaIds : []);
    for (const c of p?.clips || []) if (c?.id) s.add(c.id);
    for (const l of p?.layers || []) {
      if (l?.sourceMedia) s.add(l.sourceMedia);
      if (l?.props?.mediaId) s.add(l.props.mediaId);
      if (l?.props?.mockup?.mediaId) s.add(l.props.mockup.mediaId);
      for (const sm of l?.props?.slotMedia || []) if (sm) s.add(sm);
    }
    return s;
  }, [p?.mediaIds, p?.clips, p?.layers]);
  const projectMedia = useMemo(
    () => media.filter((m) => projectMediaSet.has(m.id) && !p?.hiddenAssets?.includes(m.id)),
    [media, projectMediaSet, p?.hiddenAssets]
  );
  const visibleMedia = mediaScope === 'project' ? projectMedia : allUserMedia;
  const mediaFolders = useMemo(
    () => [...new Set(visibleMedia.map((m) => m.folder).filter(Boolean))],
    [visibleMedia]
  );
  const aspectOfMedia = (m) => {
    if (m.width && m.height) return `${m.width} / ${m.height}`;
    const r = Number(ratios[m.id]);
    if (Number.isFinite(r) && r > 0) return `${r} / 1`;
    return m.orientation === 'portrait' ? '9 / 16' : '16 / 10';
  };
  const isPortraitMedia = (m) => {
    if (m.width && m.height) return m.height > m.width;
    const r = Number(ratios[m.id]);
    return Number.isFinite(r) && r > 0 ? r < 1 : m.orientation === 'portrait';
  };
  const filteredMedia = useMemo(() => {
    const term = mediaQ.trim().toLowerCase();
    const list = visibleMedia.filter((m) => {
      if (mediaFilter === 'portrait' && !isPortraitMedia(m)) return false;
      if (mediaFilter === 'landscape' && isPortraitMedia(m)) return false;
      if (term && !String(m.name || '').toLowerCase().includes(term) && !String(m.folder || '').toLowerCase().includes(term)) return false;
      return true;
    });
    if (sortMode === 'name') return [...list].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (sortMode === 'duration') return [...list].sort((a, b) => (Number(b.duration) || 0) - (Number(a.duration) || 0));
    return list;
  }, [visibleMedia, mediaFilter, mediaQ, ratios, sortMode]);

  const { childFolders, displayMedia } = useMemo(() => {
    if (mediaScope !== 'shared' || sharedFlat || mediaQ.trim()) {
      return { childFolders: [], displayMedia: filteredMedia };
    }
    const prefix = String(sharedPath || '').replace(/^\/+|\/+$/g, '');
    const folderMap = new Map();
    const direct = [];
    for (const m of filteredMedia) {
      const f = String(m.folder || '').replace(/^\/+|\/+$/g, '');
      if (!prefix) {
        const seg = f ? f.split('/')[0] : '';
        if (!seg) {
          direct.push(m);
        } else {
          const entry = folderMap.get(seg) || { name: seg, fullPath: seg, count: 0, cover: null };
          entry.count += 1;
          if (!entry.cover && m.poster) entry.cover = m;
          else if (!entry.cover) entry.cover = m;
          folderMap.set(seg, entry);
        }
      } else if (f === prefix) {
        direct.push(m);
      } else if (f.startsWith(prefix + '/')) {
        const rest = f.slice(prefix.length + 1);
        const seg = rest.split('/')[0];
        if (seg) {
          const full = `${prefix}/${seg}`;
          const entry = folderMap.get(full) || { name: seg, fullPath: full, count: 0, cover: null };
          entry.count += 1;
          if (!entry.cover && m.poster) entry.cover = m;
          else if (!entry.cover) entry.cover = m;
          folderMap.set(full, entry);
        }
      }
    }
    return {
      childFolders: [...folderMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      displayMedia: direct,
    };
  }, [filteredMedia, mediaScope, sharedFlat, mediaQ, sharedPath]);

  const handleAssetPick = (m, idx, e) => {
    const list = displayMedia;
    if (e?.shiftKey && lastAssetIdxRef.current >= 0 && lastAssetIdxRef.current < list.length) {
      const lo = Math.min(lastAssetIdxRef.current, idx);
      const hi = Math.max(lastAssetIdxRef.current, idx);
      const rangeIds = list.slice(lo, hi + 1).map((x) => x.id);
      selectAssets((prev) => [...new Set([...prev, ...rangeIds])]);
      return;
    }
    lastAssetIdxRef.current = idx;
    selectAssets((s) => (s.includes(m.id) ? s.filter((id) => id !== m.id) : [...s, m.id]));
  };

  const openMediaContextMenu = (e, m) => {
    e.preventDefault();
    e.stopPropagation();
    const inProject = projectMediaSet.has(m.id) && !p?.hiddenAssets?.includes(m.id);
    const inBatch = assetSelection.length > 1 && assetSelection.includes(m.id);
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          label: T('加入時間軸 (+ V1)'),
          onClick: () => {
            if (mediaFlashTimer.current) clearTimeout(mediaFlashTimer.current);
            setFlashedMediaId(m.id);
            mediaFlashTimer.current = setTimeout(() => setFlashedMediaId(''), 1400);
            onAppendMediaClip(m.id);
          },
        },
        {
          label: T('取代目前片段'),
          disabled: !curClip,
          onClick: () => onSelectMediaClip(m.id),
        },
        ...(inBatch ? [{
          label: uiLang() ? `Add ${assetSelection.length} selected to V1` : `將已選 ${assetSelection.length} 項全部加入 V1`,
          onClick: () => {
            onAppendMediaBatch?.(assetSelection);
            selectAssets([]);
          },
        }] : []),
        { type: 'sep' },
        ...(inProject
          ? [{ label: T('從本專案隱藏'), onClick: () => onRemoveMediaFromProject?.(inBatch ? assetSelection : [m.id]) }]
          : [{ label: T('加入目前專案'), onClick: () => onAddMediaToProject?.(inBatch ? assetSelection : [m.id]) }]),
        { label: previewLabel, onClick: () => setPreview(m) },
      ],
    });
  };
  const [railLabels, setRailLabels] = useState(() => {
    try { return localStorage.getItem('alter.railLabels') !== '0'; } catch { return true; }
  });
  useEffect(() => {
    const sync = () => {
      try { setRailLabels(localStorage.getItem('alter.railLabels') !== '0'); } catch {}
    };
    window.addEventListener('alter:rail-labels', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('alter:rail-labels', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const previewLabel = say(lang, '預覽素材', 'Preview media', '소재 미리보기', '素材をプレビュー');
  // 每個入口記住上次用緊嘅分頁
  const group = groupOf(activePage), lastPage = useRef({});
  if (group.pages.some((q) => q.id === activePage)) lastPage.current[group.id] = activePage;
  const openGroup = (g) => onSelectPage(g.id === group.id ? activePage : lastPage.current[g.id] || g.pages[0].id);
  const pages = group.pages.filter((q) => q.id !== 'screen' || onCommitProject);
  const hasTabs = pages.length > 1;
  // 分頁多過一行時，自動捲到目前嗰個
  const tabsRef = useRef(null);
  useEffect(() => { const el = tabsRef.current?.querySelector('.active'), box = tabsRef.current; if (el && box) box.scrollLeft = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2; }, [activePage, lang, collapsed]);
  const showLabels = isMobile || railLabels;
  const personalOverlays = useMemo(() => personalItems.filter((a) => a.kind === 'overlay'&&!/^(Noise |Dust and Scratches |Film |Analog Glitch )/.test(a.name)), [personalItems]);
  const personalLuts = useMemo(() => personalItems.filter((a) => a.kind === 'lut'), [personalItems]);
  const personalSeams = useMemo(() => personalItems.filter((a) => a.kind === 'seam'), [personalItems]);
  const railCollapse = !isMobile && onCollapse ? onCollapse : null;
  const drawerCollapse = hasTabs ? null : railCollapse;

  return (
    <aside className={`ac-left-rail-shell ${collapsed ? 'collapsed' : ''} ${deconstructOnly ? 'deconstruct-only' : ''} ${isMobile ? 'is-mobile' : ''}`}>
      <nav className={`ac-rail-icons ${showLabels ? 'has-labels' : ''}`} aria-label="Editor categories">
        <div className="ac-rail-list">
        {NAV_GROUPS.map((g) => {
          const Icon = Icons[g.icon], active = g.id === group.id && !collapsed, label = say(lang, ...g.label);
          const common = { className: `ac-rail-btn ${active ? 'active' : ''}`, 'data-rail': g.id, 'aria-current': active ? 'page' : undefined, onClick: () => openGroup(g) };
          return (
            <React.Fragment key={g.id}>
              {g.cut && <i className="ac-rail-sep" aria-hidden="true" />}
              {showLabels
                ? <button type="button" title={g.tip ? `${label} · ${say(lang, ...g.tip)}` : label} aria-label={label} {...common}><Icon size={18} /><span>{label}</span></button>
                : <Tool label={label} side="right" {...common}><Icon size={18} /></Tool>}
            </React.Fragment>
          );
        })}
        </div>
      </nav>

      {!deconstructOnly && !collapsed && (
      <div className={`ac-rail-drawer ${hasTabs ? 'has-tabs' : ''}`}>
        {hasTabs && (
          <div className="ac-page-tabs">
            <div ref={tabsRef} className="ac-page-tabs-list" role="tablist" aria-label={say(lang, ...group.label)}>
              {pages.map((q) => (
                <button key={q.id} type="button" role="tab" data-page={q.id} aria-selected={q.id === activePage} className={`ac-page-tab ${q.id === activePage ? 'active' : ''}`}
                  onClick={() => { if (q.id !== activePage) onSelectPage(q.id); }}>{say(lang, ...q.label)}</button>
              ))}
            </div>
            {railCollapse && <Tool label={T('收起側欄')} onClick={railCollapse}><Icons.ChevronLeft size={14} /></Tool>}
          </div>
        )}
        {activePage==='brands'&&<BrandPanel collapse={drawerCollapse}/>}
        {activePage === 'screen' && onCommitProject && (
          <ScreenKitPanel lang={lang} p={p} media={media} curTime={curTime} commit={onCommitProject} onNotice={onNotice} onSeek={onSeekSec} onSplit={onSplitAt} isMobile={isMobile} onCollapse={drawerCollapse} />
        )}
        {activePage === 'templates' && (
          <TemplatesPanel
            lang={lang}
            p={p}
            media={media}
            onApplyTemplate={onApplyTemplate}
            onReplaceSlot={onReplaceTemplateSlot}
            onImportForSlot={onImportForTemplateSlot}
            onCollapse={drawerCollapse}
          />
        )}
        {activePage === 'broll' && (
          <BrollLibraryPanel
            lang={lang}
            p={p}
            onCollapse={drawerCollapse}
            onAddMediaToProject={onAddMediaToProject}
            onAppendMediaClip={onAppendMediaClip}
            onNotice={onNotice}
          />
        )}
        {activePage === 'stickers' && (
          <StickerGifPanel
            lang={lang}
            onCollapse={drawerCollapse}
            onAdd={(pl) => onDropPreset(pl, curTime)}
            onNotice={onNotice}
          />
        )}
        {activePage === 'extra-packs' && (
          <PackShelf isMobile={isMobile} apply={onExtraApply} lang={lang} liveFactory={liveFactory} onCollapse={drawerCollapse} />
        )}
        {activePage === 'reels' && (
          <EffectLibrary
            catalog={catalog}
            lang={lang}
            personalOverlays={personalOverlays}
            onPersonal={stable.onPersonal}
            liveFactory={liveFactory}
            onCollapse={drawerCollapse}
            onAdd={stable.onAdd}
          />
        )}
        {activePage === 'mockups' && (
          <MockupAtmoPanel lang={lang} liveFactory={liveFactory} onCollapse={drawerCollapse} onAdd={(pl) => onDropPreset(pl, curTime)} />
        )}
        {activePage === 'media' && (
          <div
            className="ac-drawer-pane"
            onClick={(e) => {
              if (!e.target.closest('button, input, select, .ac-media-card, .ac-media-folder-card, .ac-batch-bar')) {
                if (assetSelection.length) selectAssets([]);
              }
            }}
          >
            <div className="ac-drawer-head">
              <h2>{t('railMedia')}</h2>
              {drawerCollapse && (
                <Tool label={T('收起側欄')} onClick={drawerCollapse}>
                  <Icons.ChevronLeft size={14} />
                </Tool>
              )}
            </div>
            <MediaIntake
              lang={lang}
              intake={mediaIntake}
              isMobile={isMobile}
              compact={visibleMedia.length > 0}
              extraAction={
                <button
                  type="button"
                  className={isMobile ? 'ac-ghost-btn sm full' : 'ac-ghost-btn sm'}
                  disabled={analyzing || !curClip}
                  title={t('autoRoughCut')}
                  onClick={onAnalyzeClip}
                >
                  <Icons.Scissors size={13} />
                  <span>{analyzing ? t('analyzing') : t('autoRoughCut')}</span>
                </button>
              }
            />
            <div className="ac-media-scope-tabs" role="tablist" aria-label={T('素材顯示範圍')}>
              <button
                type="button"
                role="tab"
                aria-selected={mediaScope === 'project'}
                className={`ac-scope-tab ${mediaScope === 'project' ? 'active' : ''}`}
                onClick={() => { setMediaScope('project'); setMediaFilter('all'); }}
              >
                {say(lang, `目前專案 (${projectMedia.length})`, `This project (${projectMedia.length})`, `현재 프로젝트 (${projectMedia.length})`, `このプロジェクト (${projectMedia.length})`)}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mediaScope === 'shared'}
                className={`ac-scope-tab ${mediaScope === 'shared' ? 'active' : ''}`}
                onClick={() => { setMediaScope('shared'); setMediaFilter('all'); }}
              >
                {say(lang, `共用素材庫 (${allUserMedia.length})`, `Shared library (${allUserMedia.length})`, `공유 라이브러리 (${allUserMedia.length})`, `共有ライブラリ (${allUserMedia.length})`)}
              </button>
            </div>
            {assetSelection.length > 0 && (
              <div className="ac-batch-bar">
                <span className="ac-batch-count">{say(lang, `已選 ${assetSelection.length} 項`, `${assetSelection.length} selected`, `${assetSelection.length}개 선택됨`, `${assetSelection.length}件選択`)}</span>
                <div className="ac-batch-actions">
                  <button
                    type="button"
                    className="ac-secondary-btn xs"
                    onClick={() => {
                      onAppendMediaBatch?.(assetSelection);
                      selectAssets([]);
                    }}
                  >
                    + V1
                  </button>
                  {mediaScope === 'shared' ? (
                    <button
                      type="button"
                      className="ac-ghost-btn xs"
                      onClick={() => {
                        onAddMediaToProject?.(assetSelection);
                        selectAssets([]);
                      }}
                    >
                      {T('加入專案')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ac-ghost-btn xs"
                      onClick={() => {
                        onRemoveMediaFromProject?.(assetSelection);
                        selectAssets([]);
                      }}
                    >
                      {T('移出專案')}
                    </button>
                  )}
                  <button type="button" className="ac-ghost-btn xs" onClick={() => selectAssets([])}>
                    {T('取消')}
                  </button>
                </div>
              </div>
            )}
            {(mediaScope === 'shared' || projectMedia.length >= 4 || mediaQ.trim().length > 0) && (
              <div className="ac-media-search-row">
                <div className="ac-search-row">
                  <Icons.Search size={13} />
                  <input
                    type="search"
                    className="ac-search-input"
                    aria-label={T('搜尋素材檔名或資料夾…')}
                    placeholder={T('搜尋素材檔名或資料夾…')}
                    value={mediaQ}
                    onChange={(e) => setMediaQ(e.target.value)}
                  />
                </div>
                {mediaScope === 'shared' && (
                  <button
                    type="button"
                    className={`ac-ghost-btn xs ac-media-view-btn ${sharedFlat ? 'active' : ''}`}
                    onClick={() => setSharedFlat((v) => !v)}
                  >
                    <Icons.Folder size={12} />
                    <span>{sharedFlat ? T('資料夾瀏覽') : T('全部平鋪')}</span>
                  </button>
                )}
              </div>
            )}
            <FilterPillBar lang={lang} ariaLabel={T('素材顯示範圍')}>
              {[
                ['all', say(lang, '全部', 'All', '전체', 'すべて')],
                ['portrait', say(lang, '直片', 'Portrait', '세로', '縦型')],
                ['landscape', say(lang, '橫片', 'Landscape', '가로', '横型')],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mediaFilter === id}
                  className={`ac-filter-pill ${mediaFilter === id ? 'active' : ''}`}
                  onClick={() => setMediaFilter(id)}
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                className={`ac-filter-pill ${sortMode !== 'recent' ? 'active' : ''}`}
                title={T('切換素材排序')}
                onClick={() => setSortMode((s) => (s === 'recent' ? 'name' : s === 'name' ? 'duration' : 'recent'))}
              >
                {sortMode === 'name' ? T('依名稱') : sortMode === 'duration' ? T('依時長') : T('最新優先')}
              </button>
            </FilterPillBar>
            {mediaScope === 'shared' && !sharedFlat && !mediaQ.trim() && sharedPath && (
              <div className="ac-media-breadcrumb">
                <button
                  type="button"
                  className="ac-ghost-btn xs"
                  onClick={() => {
                    const parts = sharedPath.split('/');
                    parts.pop();
                    setSharedPath(parts.join('/'));
                  }}
                >
                  <Icons.ChevronLeft size={12} />
                  <span>{T('返回上一層')}</span>
                </button>
                <div className="ac-media-crumbs">
                  <button type="button" className="ac-crumb-btn" onClick={() => setSharedPath('')}>
                    {T('共用素材庫')}
                  </button>
                  {sharedPath.split('/').map((seg, i, arr) => {
                    const full = arr.slice(0, i + 1).join('/');
                    const isLast = i === arr.length - 1;
                    return (
                      <React.Fragment key={full}>
                        <span className="ac-crumb-sep">/</span>
                        <button
                          type="button"
                          className={`ac-crumb-btn ${isLast ? 'is-current' : ''}`}
                          onClick={() => setSharedPath(full)}
                        >
                          {seg}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            )}
            {mediaScope === 'project' && displayMedia.length === 0 ? (
              <div className="ac-media-empty">
                {mediaQ.trim() ? (
                  <>
                    <p>{T('找不到符合的素材')}</p>
                    <button type="button" className="ac-secondary-btn sm" onClick={() => setMediaQ('')}>
                      {T('清除搜尋')}
                    </button>
                  </>
                ) : (
                  <>
                    <p>{T('本專案尚未匯入素材，只會顯示本專案加入的影片。')}</p>
                    <div className="ac-media-empty-actions">
                      {allUserMedia.length > 0 && (
                        <button type="button" className="ac-secondary-btn sm" onClick={() => setMediaScope('shared')}>
                          <Icons.Folder size={13} />
                          <span>{say(lang, `前往共用素材庫挑選 (${allUserMedia.length})`, `Browse shared (${allUserMedia.length})`, `공유 라이브러리 탐색 (${allUserMedia.length})`, `共有ライブラリを見る (${allUserMedia.length})`)}</span>
                        </button>
                      )}
                      <button type="button" className="ac-secondary-btn sm" onClick={() => onSelectPage?.('templates')}>
                        <Icons.Grid size={13} />
                        <span>{T('套用模板')}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
            <>
              {childFolders.length > 0 && (
                <div className="ac-media-folder-grid">
                  {childFolders.map((f) => (
                    <button
                      key={f.fullPath}
                      type="button"
                      className="ac-media-folder-card"
                      title={T('點擊進入資料夾')}
                      onClick={() => setSharedPath(f.fullPath)}
                    >
                      <div className="ac-media-folder-thumb">
                        {f.cover?.poster ? (
                          <img src={f.cover.poster} alt="" loading="lazy" />
                        ) : (
                          <Icons.Folder size={22} />
                        )}
                        <span className="ac-media-folder-badge">{f.count} {T('個素材')}</span>
                      </div>
                      <div className="ac-media-folder-meta">
                        <Icons.Folder size={13} />
                        <strong title={f.name}>{f.name}</strong>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {displayMedia.length > 0 && (
            <WaterfallGrid className="ac-media-cards is-waterfall">
              {displayMedia.map((m, mIdx) => (
                <div
                  key={m.id}
                  className={`ac-media-card ${curClip?.id === m.id ? 'active' : ''} ${assetSelection.includes(m.id) ? 'is-multi-selected' : ''} ${flashedMediaId === m.id ? 'is-applied' : ''}`}
                  draggable={!touchMode && hoverFine}
                  onDragStart={(e) => startAlterDrag(e, { kind: 'media', presetId: m.id, label: m.name, duration: Math.min(4, m.duration) })}
                  onDragEnd={clearAlterDrag}
                  onContextMenu={(e) => openMediaContextMenu(e, m)}
                  onClick={(e) => {
                    if (e.target.closest('button, .ac-card-overlay-actions, .ac-media-add-fab')) return;
                    if (e.shiftKey || e.metaKey || e.ctrlKey) {
                      e.preventDefault();
                      handleAssetPick(m, mIdx, e);
                    }
                  }}
                  onDoubleClick={(e) => {
                    if (e.target.closest('button, .ac-card-overlay-actions, .ac-media-add-fab')) return;
                    if (mediaFlashTimer.current) clearTimeout(mediaFlashTimer.current);
                    setFlashedMediaId(m.id);
                    mediaFlashTimer.current = setTimeout(() => setFlashedMediaId(''), 1400);
                    onAppendMediaClip(m.id);
                  }}
                >
                  <div
                    className="ac-media-thumb"
                    style={aspectPaddingStyle(aspectOfMedia(m), 16 / 10)}
                    onClick={(e) => {
                      if (e.target.closest('button, .ac-card-overlay-actions, .ac-media-add-fab')) return;
                      if (e.shiftKey || e.metaKey || e.ctrlKey) return;
                      if (!touchMode) return;
                      if (mediaFlashTimer.current) clearTimeout(mediaFlashTimer.current);
                      setFlashedMediaId(m.id);
                      mediaFlashTimer.current = setTimeout(() => setFlashedMediaId(''), 1400);
                      onAppendMediaClip(m.id);
                    }}
                  >
                    <div className="ac-card-overlay-actions">
                      <button
                        type="button"
                        className={`ac-card-action-pill ac-media-sel-pill ${assetSelection.includes(m.id) ? 'is-on' : ''}`}
                        aria-label={assetSelection.includes(m.id) ? T('取消選取') : T('選取素材')}
                        aria-pressed={assetSelection.includes(m.id)}
                        title={assetSelection.includes(m.id) ? T('取消選取') : T('多選素材')}
                        onClick={(e) => { e.stopPropagation(); handleAssetPick(m, mIdx, e); }}
                      >
                        <Icons.Check size={11} />
                      </button>
                    </div>
                    {(() => {
                      const imgSrc = m.poster || (['talk', 'food'].includes(m.id) ? `/assets/${m.id}.jpg` : m.showcase ? `/showcase-media/${m.id}.jpg` : '');
                      return imgSrc ? <img draggable={false} src={imgSrc} alt="" loading={mIdx < 6 ? 'eager' : 'lazy'} /> : <video draggable={false} src={m.url} muted playsInline preload="metadata" />;
                    })()}
                    <div className="ac-media-scrim" aria-hidden="true" />
                    <span className="ac-media-dur">
                      {m.audio && <Icons.Volume size={10} />}
                      <span>{m.still ? say(lang, '圖片', 'Picture', '이미지', '画像') : `${Number(m.duration || 0).toFixed(1)}s`}</span>
                    </span>
                    {flashedMediaId === m.id && <span className="ac-card-applied-badge" role="status">{T('已加')}</span>}
                    <button
                      type="button"
                      className="ac-media-add-fab"
                      aria-label={`${T('加入時間軸 (+ V1)')} ${m.name}`}
                      title={T('加入時間軸 (+ V1) · 右鍵更多選項')}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (mediaFlashTimer.current) clearTimeout(mediaFlashTimer.current);
                        setFlashedMediaId(m.id);
                        mediaFlashTimer.current = setTimeout(() => setFlashedMediaId(''), 1400);
                        onAppendMediaClip(m.id);
                      }}
                    >
                      <Icons.Plus size={13} />
                    </button>
                  </div>
                  <div className="ac-media-card-foot is-minimal">
                    <strong title={`${m.name}${m.folder ? ` (${m.folder})` : ''}`}>{m.name}</strong>
                    <span className="ac-media-foot-actions">
                      <Prompt
                        lang={lang}
                        iconOnly
                        item={{
                          kind: 'media',
                          label: m.name,
                          duration: m.duration,
                          brief: {
                            'ugc-coffee': '由杯緣近攝牛奶流入濃縮咖啡，順手腕搖動拉出葉形。',
                            'ugc-brew': '近攝手握磨豆器、旋動把手與粉末落入容器。',
                            'ugc-unbox': '俯拍雙手把盒蓋揭開、取出包裝及模型零件，保持連續方向。',
                          }[m.id],
                        }}
                      />
                      <Tool label={`${previewLabel} · ${m.folder ? m.folder + '/' : ''}${m.name}`} className="ac-card-foot-btn" onClick={(e) => { e.stopPropagation(); setPreview(m); }}>
                        <Icons.Play size={13} />
                      </Tool>
                    </span>
                  </div>
                </div>
              ))}
            </WaterfallGrid>
              )}
            </>
            )}
            {preview && (
              <ModalDialog title={`${previewLabel} · ${preview.name}`} close={() => setPreview(null)} wide>
                <div className="ac-modal-body">
                  {preview.still
                    ? <img key={preview.id} className="ac-source-player" src={stillUrl(preview.url)} alt={preview.name} />
                    : <video key={preview.id} className="ac-source-player" src={preview.url} controls playsInline autoPlay />}
                  <p className="ac-meta-chip" style={{ margin: 0 }}>
                    {preview.folder && preview.folder + ' / '}
                    {preview.name} · {preview.width} × {preview.height}{preview.still ? '' : ` · ${Number(preview.duration).toFixed(1)}s`}
                  </p>
                </div>
              </ModalDialog>
            )}
          </div>
        )}

        {['filters', 'transitions'].includes(activePage) && (
          <Looks
            key={activePage}
            kind={activePage === 'filters' ? 'filter' : 'transition'}
            lang={lang}
            personalLooks={(activePage === 'filters' ? personalLuts : personalSeams).filter(a=>!/^Vintage 18$|^Film Transition |^Torn Film Transition /.test(a.name))}
            onPersonal={onPersonal}
            liveFactory={liveFactory}
            onCollapse={drawerCollapse}
            apply={(pl) => {
              if (activePage === 'transitions' && onApplyTransition && 'transition' in (pl || {})) {
                return onApplyTransition(pl.transition);
              }
              return onPatchClip?.(pl);
            }}
          />
        )}

        {(activePage === 'audio' || activePage === 'music') && (() => {
          const clipEnd = (p?.clips || []).reduce((acc, c) => acc + Math.max(0.2, ((Number(c.end) || 0) - (Number(c.start) || 0)) / (Number(c.clipSpeed) || Number(p?.speed) || 1)), 0);
          const layerEnd = (p?.layers || []).filter((l) => l.kind !== 'sfx' && !l.hidden).reduce((acc, l) => Math.max(acc, (Number(l.start) || 0) + (Number(l.duration) || 0)), 0);
          const cueEnd = (p?.captionCues || []).reduce((acc, c) => Math.max(acc, Number(c.end) || 0), 0);
          const projDur = Math.max(clipEnd, layerEnd, cueEnd);
          return (
            <div className="ac-drawer-pane">
              <AudioHubPanel
                key={activePage}
                view={activePage === 'music' ? 'music' : 'sfx'}
                lang={lang}
                isMobile={isMobile}
                audioCatalog={audioCatalog}
                earshotRecipes={earshotRecipes}
                curTime={curTime}
                projectDuration={projDur}
                onRefreshAudio={onRefreshAudio}
                onAddAudioToTimeline={onDropPreset}
                onAiMatchAudio={onAiMatchAudio}
                onOpenverseDownload={onOpenverseDownload}
                onEarshotSynth={onEarshotSynth}
                onNotice={onNotice}
              />
            </div>
          );
        })()}

        {activePage === 'voice' && (
          <div className="ac-drawer-pane">
            <VoiceStudio lang={lang} curTime={curTime} curClipId={curClip?.id || ''} cues={p.captionCues || []} onAddAudioToTimeline={onDropPreset} onRefreshAudio={onRefreshAudio} onNotice={onNotice} onReplaceCues={onReplaceCues} />
          </div>
        )}

        {activePage === 'original' && (
          <ClipAudioPanel lang={lang} p={p} media={media} curClip={curClip} analyzing={analyzing} onAnalyzeClip={onAnalyzeClip} onPatchClip={onPatchClip} onPatchProject={onPatchProject} onDuckMusic={onDuckMusic} />
        )}

        {activePage === 'decision' && (
          <div className="ac-drawer-pane">
            <div className="ac-drawer-head">
              <h2>{say(lang, 'AI 決策', 'AI Decide', 'AI 결정', 'AI 判定')}</h2>
              {drawerCollapse && (
                <Tool label={T('收起側欄')} onClick={drawerCollapse}>
                  <Icons.ChevronLeft size={14} />
                </Tool>
              )}
            </div>
            <DecisionStudio
              lang={lang}
              projectId={p?.id || ''}
              p={p}
              media={media}
              onPatchProject={onPatchProject}
              onAppendMediaClip={onAppendMediaClip}
              onNotice={onNotice}
            />
          </div>
        )}

        {activePage === 'captions' && (
          <CaptionsPanel
            lang={lang}
            t={t}
            p={p}
            media={media}
            curClip={curClip}
            curTime={curTime}
            analyzing={analyzing}
            selectedCueId={selectedCueId}
            onAnalyzeClip={onAnalyzeClip}
            onAutoCaptions={onAutoCaptions}
            onImportSrtCues={onImportSrtCues}
            onAddCue={onAddCue}
            onUpdateCue={onUpdateCue}
            onDeleteCue={onDeleteCue}
            onSelectCue={onSelectCue}
            onReplaceCues={onReplaceCues}
            onPatchClip={onPatchClip}
            onPatchProject={onPatchProject}
            onCommitProject={onCommitProject}
            onSeekSec={onSeekSec}
            onNotice={onNotice}
            onCollapse={drawerCollapse}
          />
        )}
      </div>
      )}
      {ctxMenu && <ContextMenu x={ctxMenu.x} y={ctxMenu.y} items={ctxMenu.items} onClose={() => setCtxMenu(null)} />}
    </aside>
  );
}
