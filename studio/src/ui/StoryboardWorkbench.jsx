import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icons } from './icons.jsx';
import { ModalDialog } from './Modals.jsx';
import { T } from './tr.mjs';
import { buildLiveStageHtml } from '../stage.mjs';
import { userAsset } from '../workspace-options.mjs';

function buildVariantMiniProject(baseP, shot, variant) {
  const dur = Math.max(0.5, Number(shot.duration) || 3);
  const clip = variant.clip || {};
  return {
    schema: 'alter.cut/1',
    name: `${shot.title} · ${variant.key}`,
    size: baseP?.size || 'tall',
    fps: baseP?.fps || 30,
    muted: true,
    clips: clip.id ? [{
      id: clip.id,
      uid: `sbv-${variant.key}`,
      track: 1,
      at: 0,
      start: Number(clip.start || 0),
      end: Math.max(Number(clip.start || 0) + 0.2, Number(clip.end || dur)),
      fit: clip.fit || 'cover',
      zoom: Number(clip.zoom || 1),
      panX: Number(clip.panX || 0),
      panY: Number(clip.panY || 0),
      filter: clip.filter || 'none',
      transition: 'cut',
      muted: true,
    }] : [],
    layers: (variant.layers || []).map((l, idx) => ({
      ...l,
      id: `pv-${variant.key}-${idx}`,
      start: Math.max(0, Number(l.start || 0)),
      duration: Math.max(0.3, Math.min(dur, Number(l.duration || dur))),
    })),
    captionStyle: baseP?.captionStyle,
    captionTracks: baseP?.captionTracks,
    captionCues: (variant.captions || []).map((c, idx) => ({
      ...c,
      id: `pvc-${variant.key}-${idx}`,
      start: Math.max(0, Number(c.start || 0)),
      end: Math.max(0.2, Math.min(dur, Number(c.end || dur))),
    })),
  };
}

function VariantStagePreview({ baseP, shot, variant, urls, ratios, playTime, playing }) {
  const iframeRef = useRef(null);
  const srcDoc = useMemo(
    () => buildLiveStageHtml(buildVariantMiniProject(baseP, shot, variant), urls, {}, ratios, { initialTimeSec: 0 }),
    [baseP?.size, baseP?.fps, baseP?.captionStyle, shot.shotId, shot.duration, variant.key, variant.clip?.id, variant.clip?.filter, variant.clip?.zoom, variant.clip?.start, variant.clip?.end, variant.captions, variant.layers, urls, ratios]
  );
  useEffect(() => {
    const win = iframeRef.current?.contentWindow?.__alterStage;
    if (!win) return;
    try {
      win.setPlaying?.(false);
      win.seek?.(Math.min(Math.max(0, playTime), Math.max(0.2, Number(shot.duration || 3) - 0.05)));
    } catch {}
  }, [playTime, shot.duration, playing]);

  const isWide = ['wide', 'classic', 'cinema'].includes(baseP?.size || 'tall');
  return (
    <div className={`ac-sb-live-frame ${isWide ? 'is-wide' : 'is-tall'}`}>
      <iframe ref={iframeRef} title={T(`${shot.title} · 方案 ${variant.key}`)} srcDoc={srcDoc} sandbox="allow-scripts allow-same-origin" />
    </div>
  );
}

export function StoryboardWorkbench({
  p,
  projectId,
  media = [],
  urls = {},
  ratios = {},
  isMobile = false,
  onBackToEditor,
  onNotice,
  onProjectUpdated,
}) {
  const [draft, setDraft] = useState(null);
  const [currentRevision, setCurrentRevision] = useState(1);
  const [hasConflict, setHasConflict] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [zoomShotId, setZoomShotId] = useState('');
  const [zoomActiveKey, setZoomActiveKey] = useState('A');
  const [swapShotId, setSwapShotId] = useState('');
  const [instEdits, setInstEdits] = useState({});
  const [playTime, setPlayTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [assetQuery, setAssetQuery] = useState('');

  const playableMedia = useMemo(() => media.filter((m) => userAsset(m) && !m.showcase), [media]);

  const loadDraft = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/storyboard/draft?projectId=${encodeURIComponent(projectId)}`);
      const d = await r.json();
      if (r.ok && d.ok) {
        setDraft(d.draft || null);
        setCurrentRevision(d.currentRevision || 1);
        setHasConflict(Boolean(d.hasConflict));
        const nextInst = {};
        for (const s of d.draft?.shots || []) nextInst[s.shotId] = s.variants?.find(v=>v.key===s.chosenVariant)?.captions?.[0]?.text || '';
        setInstEdits(nextInst);
      }
    } catch {}
    finally { setLoading(false); }
  }, [projectId]);

  useEffect(() => {
    void loadDraft();
    const es = new EventSource('/api/events');
    const onSb = (ev) => {
      try {
        const d = JSON.parse(ev.data || '{}');
        if (d.projectId === projectId) {
          setDraft(d.draft || null);
          if (Number.isFinite(Number(d.currentRevision))) setCurrentRevision(d.currentRevision);
          setHasConflict(Boolean(d.draft && Number(d.draft.baseRevision) !== Number(d.currentRevision)));
        }
      } catch {}
    };
    const onProj = (ev) => {
      try {
        const d = JSON.parse(ev.data || '{}');
        if (d.projectId === projectId && d.project?.revision) {
          setCurrentRevision(d.project.revision);
          setDraft((prev) => {
            if (prev) setHasConflict(Number(prev.baseRevision) !== Number(d.project.revision));
            return prev;
          });
        }
      } catch {}
    };
    es.addEventListener('storyboard-updated', onSb);
    es.addEventListener('project-updated', onProj);
    return () => { es.close(); };
  }, [projectId, loadDraft]);

  useEffect(() => {
    if (!playing || !zoomShotId) return undefined;
    const shot = draft?.shots?.find((s) => s.shotId === zoomShotId);
    const dur = Math.max(1, Number(shot?.duration) || 3);
    const startWall = performance.now() - playTime * 1000;
    const id = setInterval(() => {
      const next = ((performance.now() - startWall) / 1000) % dur;
      setPlayTime(next);
    }, 60);
    return () => clearInterval(id);
  }, [playing, zoomShotId, draft]);

  const callSb = async (route, body, busyTag) => {
    setBusy(busyTag);
    setErrorMsg('');
    try {
      const res = await fetch(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || T(`操作失敗 (${res.status})`));
        if (data.code === 'REVISION_CONFLICT') {
          setHasConflict(true);
          if (Number.isFinite(Number(data.currentRevision))) setCurrentRevision(data.currentRevision);
        }
        return null;
      }
      if (data.draft) setDraft(data.draft);
      if (Number.isFinite(Number(data.currentRevision))) setCurrentRevision(data.currentRevision);
      if (data.hasConflict !== undefined) setHasConflict(Boolean(data.hasConflict));
      return data;
    } catch (e) {
      setErrorMsg(e.message || T('連線失敗'));
      return null;
    } finally {
      setBusy('');
    }
  };

  const generateDraft = async (mode = draft?.mode || 'preview_first') => {
    const out = await callSb('/api/storyboard/draft', { mode }, 'generate');
    if (out?.draft) {
      const nextInst = {};
      for (const s of out.draft.shots || []) nextInst[s.shotId] = s.variants?.find(v=>v.key===s.chosenVariant)?.captions?.[0]?.text || '';
      setInstEdits(nextInst);
      onNotice?.(T('已產生 A／B／C 真實畫面分鏡草稿（未批准前不會修改時間軸）'));
    }
  };

  const switchMode = async (mode) => {
    if (!draft) { await generateDraft(mode); return; }
    const out = await callSb('/api/storyboard/select', { mode }, 'mode');
    if (out) onNotice?.(mode === 'auto_director' ? T('已切換至「自動導演」模式') : T('已切換至「先預覽」模式'));
  };

  const applyToTimeline = async () => {
    if (!draft) return;
    const out = await callSb('/api/storyboard/apply', { expectedRevision: draft.baseRevision }, 'apply');
    if (out?.ok && out.project) {
      setHasConflict(false);
      setCurrentRevision(out.revision);
      onProjectUpdated?.(out.project);
      onNotice?.(T(`已套用分鏡方案至時間軸（版本 r${out.revision}）`));
    }
  };

  const autoDirectorApproveAndApply = async () => {
    if (!draft) return;
    const ap = await callSb('/api/storyboard/approve', { approveAll: true }, 'approve');
    if (!ap?.draft) return;
    const out = await callSb('/api/storyboard/apply', { expectedRevision: ap.draft.baseRevision }, 'apply');
    if (out?.ok && out.project) {
      setHasConflict(false);
      setCurrentRevision(out.revision);
      onProjectUpdated?.(out.project);
      onNotice?.(T(`自動導演已批准並套用至時間軸（版本 r${out.revision}）`));
    }
  };

  const pendingCount = (draft?.shots || []).filter((s) => s.status === 'pending').length;
  const approvedCount = (draft?.shots || []).filter((s) => s.status === 'approved' || s.status === 'locked').length;
  const zoomShot = (draft?.shots || []).find((s) => s.shotId === zoomShotId) || null;
  const swapShot = (draft?.shots || []).find((s) => s.shotId === swapShotId) || null;
  const filteredSwapMedia = playableMedia.filter((m) => !assetQuery.trim() || String(m.name || '').toLowerCase().includes(assetQuery.trim().toLowerCase()));

  return (
    <section className={`ac-sb-ws ${isMobile ? 'is-mobile' : ''}`} aria-label={T('AI 分鏡審批工作台')}>
      <header className="ac-sb-header">
        <div className="ac-sb-head-left">
          <span className="ac-sb-mode-pill">{T('AI 分鏡審批工作台')}</span>
          {draft && (
            <span className={`ac-sb-rev-pill ${hasConflict ? 'is-conflict' : ''}`}>
              {T(`草稿基底 r${draft.baseRevision} · 時間軸 r${currentRevision}`)}
            </span>
          )}
        </div>
        <div className="ac-sb-head-actions">
          <div className="ac-seg-group" role="tablist" aria-label={T('分鏡執行模式')}>
            <button
              type="button"
              role="tab"
              aria-selected={(draft?.mode || 'preview_first') === 'preview_first'}
              className={`ac-seg-btn ${(draft?.mode || 'preview_first') === 'preview_first' ? 'active' : ''}`}
              disabled={Boolean(busy)}
              onClick={() => void switchMode('preview_first')}
            >
              {T('先預覽')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={draft?.mode === 'auto_director'}
              className={`ac-seg-btn ${draft?.mode === 'auto_director' ? 'active' : ''}`}
              disabled={Boolean(busy)}
              onClick={() => void switchMode('auto_director')}
            >
              {T('自動導演')}
            </button>
          </div>
          {onBackToEditor && (
            <button type="button" className="ac-secondary-btn sm" onClick={onBackToEditor}>
              <Icons.ChevronLeft size={14} />
              <span>{T('返回剪片')}</span>
            </button>
          )}
        </div>
      </header>

      <div className="ac-sb-toolbar">
        <button type="button" className="ac-secondary-btn sm" disabled={Boolean(busy)} onClick={() => void generateDraft()}>
          <Icons.Sparkles size={13} />
          <span>{busy === 'generate' ? T('產生預覽中…') : draft ? T('重新產生 A／B／C 草稿') : T('一鍵產生分鏡草稿')}</span>
        </button>

        {draft && (
          <>
            {hasConflict && (
              <button
                type="button"
                className="ac-secondary-btn sm ac-sb-rebase-btn"
                disabled={Boolean(busy)}
                onClick={async () => {
                  const out = await callSb('/api/storyboard/rebase', {}, 'rebase');
                  if (out) onNotice?.(T(`已同步草稿至最新時間軸版本 r${out.currentRevision}`));
                }}
              >
                <Icons.RotateCw size={13} />
                <span>{T(`同步最新版本 (r${currentRevision})`)}</span>
              </button>
            )}
            <button
              type="button"
              className="ac-secondary-btn sm"
              disabled={Boolean(busy) || pendingCount === 0}
              onClick={async () => {
                const out = await callSb('/api/storyboard/approve', { approveAll: true }, 'approve');
                if (out) onNotice?.(T(`已批准 ${out.approvedCount} 個分鏡（尚未套用至時間軸）`));
              }}
            >
              <Icons.Check size={13} />
              <span>{T(`全部批准 (${approvedCount}/${draft.shots.length})`)}</span>
            </button>
            {draft.mode === 'auto_director' ? (
              <button
                type="button"
                className="ac-primary-btn sm"
                disabled={Boolean(busy)}
                onClick={() => void autoDirectorApproveAndApply()}
              >
                <Icons.Play size={13} />
                <span>{busy === 'apply' ? T('套用中…') : T('自動導演：批准並套用')}</span>
              </button>
            ) : (
              <button
                type="button"
                className="ac-primary-btn sm"
                disabled={Boolean(busy) || pendingCount > 0}
                title={pendingCount > 0 ? T('尚有未批准的分鏡，批准後才可套用至時間軸') : T('套用已批准方案至時間軸')}
                onClick={() => void applyToTimeline()}
              >
                <Icons.Check size={13} />
                <span>{busy === 'apply' ? T('套用中…') : T('套用至時間軸')}</span>
              </button>
            )}
          </>
        )}
      </div>

      {errorMsg && (
        <div className="ac-sb-alert" role="alert">
          <Icons.Info size={14} />
          <span>{errorMsg}</span>
        </div>
      )}

      {!draft && !loading && (
        <div className="ac-sb-empty">
          <Icons.Grid size={28} />
          <h3>{T('尚未建立分鏡草稿')}</h3>
          <p>{T('點擊上方「一鍵產生分鏡草稿」，系統會為每個分鏡產生 A／B／C 三款真實畫面預覽。在「先預覽」模式下，批准前不會改動時間軸。')}</p>
          <button type="button" className="ac-primary-btn" onClick={() => void generateDraft('preview_first')}>
            <Icons.Sparkles size={14} />
            <span>{T('立即產生 A／B／C 分鏡預覽')}</span>
          </button>
        </div>
      )}

      {draft && (
        <div className="ac-sb-list">
          {draft.shots.map((shot) => {
            const isLocked = shot.status === 'locked';
            const isApproved = shot.status === 'approved';
            return (
              <article key={shot.shotId} className={`ac-sb-shot ${isLocked ? 'is-locked' : isApproved ? 'is-approved' : ''}`}>
                <div className="ac-sb-shot-head">
                  <div className="ac-sb-shot-meta">
                    <span className="ac-sb-shot-num">#{shot.index + 1}</span>
                    <strong>{shot.title}</strong>
                    <span className="ac-sb-tc">{Number(shot.start).toFixed(1)}s–{(Number(shot.start) + Number(shot.duration)).toFixed(1)}s</span>
                    <span className={`ac-sb-status is-${shot.status}`}>
                      {isLocked ? T('已鎖定') : isApproved ? T('已批准') : T('待審批')}
                    </span>
                  </div>
                  <div className="ac-sb-shot-btns">
                    <button
                      type="button"
                      className="ac-secondary-btn xs"
                      onClick={() => { setPlayTime(0); setPlaying(false); setZoomActiveKey(shot.chosenVariant || 'A'); setZoomShotId(shot.shotId); }}
                    >
                      <Icons.Maximize2 size={12} />
                      <span>{T('放大預覽')}</span>
                    </button>
                    <button
                      type="button"
                      className="ac-secondary-btn xs"
                      disabled={isLocked || Boolean(busy)}
                      onClick={() => { setAssetQuery(''); setSwapShotId(shot.shotId); }}
                    >
                      <Icons.Film size={12} />
                      <span>{T('更換素材')}</span>
                    </button>
                    <button
                      type="button"
                      className={`ac-secondary-btn xs ${isLocked ? 'is-active' : ''}`}
                      disabled={Boolean(busy)}
                      onClick={() => void callSb('/api/storyboard/select', { shotId: shot.shotId, locked: !isLocked }, 'lock')}
                    >
                      {isLocked ? <Icons.Lock size={12} /> : <Icons.Unlock size={12} />}
                      <span>{isLocked ? T('解鎖') : T('鎖定')}</span>
                    </button>
                    {!isLocked && (
                      <button
                        type="button"
                        className={`ac-primary-btn xs ${isApproved ? 'is-done' : ''}`}
                        disabled={Boolean(busy) || isApproved}
                        onClick={() => void callSb('/api/storyboard/approve', { shotIds: [shot.shotId] }, 'approve')}
                      >
                        <Icons.Check size={12} />
                        <span>{isApproved ? T('已批准') : T('批准')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="ac-sb-variants-grid">
                  {(shot.variants || []).map((v) => {
                    const selected = shot.chosenVariant === v.key;
                    const recommended = shot.recommendedVariant === v.key;
                    return (
                      <div key={v.key} className={`ac-sb-vcard ${selected ? 'is-selected' : ''}`}>
                        <button
                          type="button"
                          className={`ac-sb-vimg-btn ${['wide','classic','cinema'].includes(p?.size || 'tall') ? 'is-wide' : 'is-tall'}`}
                          onClick={() => { setPlayTime(0); setPlaying(false); setZoomActiveKey(v.key); setZoomShotId(shot.shotId); }}
                          aria-label={T(`放大預覽分鏡 ${shot.index + 1} 方案 ${v.key}`)}
                        >
                          <img src={v.previewUrl} alt={T(`分鏡 ${shot.index + 1} 方案 ${v.key} 真實預覽`)} loading="lazy" />
                          <span className="ac-sb-vkey">{v.key}</span>
                          {recommended && <span className="ac-sb-vrec">{T('推薦')}</span>}
                          <span className="ac-sb-vzoom"><Icons.Maximize2 size={12} /></span>
                        </button>
                        <div className="ac-sb-vbody">
                          <div className="ac-sb-vtitle">
                            <strong>{v.name}</strong>
                          </div>
                          <p>{v.why}</p>
                          <div className="ac-sb-vfoot">
                            <button
                              type="button"
                              className={selected ? 'ac-primary-btn xs full' : 'ac-secondary-btn xs full'}
                              disabled={isLocked || Boolean(busy)}
                              onClick={() => void callSb('/api/storyboard/select', { shotId: shot.shotId, chosenVariant: v.key }, 'select')}
                            >
                              {selected ? <><Icons.Check size={11} /><span>{T(`已選方案 ${v.key}`)}</span></> : <span>{T(`選擇方案 ${v.key}`)}</span>}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="ac-sb-inst-row">
                  <input
                    type="text"
                    className="ac-text-input"
                    aria-label={T(`分鏡 ${shot.index + 1} 修改指示`)}
                    placeholder={T('字幕')}
                    aria-label={T('字幕')}
                    disabled={isLocked}
                    value={instEdits[shot.shotId] ?? shot.variants?.[0]?.captions?.[0]?.text ?? ''}
                    onChange={(e) => setInstEdits((prev) => ({ ...prev, [shot.shotId]: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="ac-secondary-btn sm"
                    disabled={isLocked || Boolean(busy)}
                    onClick={async () => {
                      const out = await callSb('/api/storyboard/select', { shotId: shot.shotId, captionText: instEdits[shot.shotId] ?? shot.variants?.[0]?.captions?.[0]?.text ?? '' }, 'inst');
                      if (out) onNotice?.(T('更新預覽'));
                    }}
                  >
                    <span>{T('更新預覽')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {zoomShot && (
        <ModalDialog title={T(`分鏡 #${zoomShot.index + 1} · A／B／C 放大比較預覽`)} close={() => { setPlaying(false); setZoomShotId(''); }} fullscreen>
          <div className="ac-sb-zoom-wrap">
            <div className="ac-sb-zoom-controls">
              <button type="button" className="ac-secondary-btn sm" onClick={() => setPlaying((v) => !v)}>
                {playing ? <Icons.Pause size={14} /> : <Icons.Play size={14} />}
                <span>{playing ? T('暫停') : T('播放預覽')}</span>
              </button>
              <input
                type="range"
                className="ac-range"
                aria-label={T('預覽時間軸')}
                min={0}
                max={Math.max(0.5, Number(zoomShot.duration) || 3)}
                step={0.05}
                value={playTime}
                onChange={(e) => { setPlaying(false); setPlayTime(Number(e.target.value)); }}
              />
              <span className="ac-tc-readout">{playTime.toFixed(2)}s / {Number(zoomShot.duration || 3).toFixed(2)}s</span>
              {isMobile && (
                <div className="ac-seg-group">
                  {['A', 'B', 'C'].map((k) => (
                    <button key={k} type="button" className={`ac-seg-btn ${zoomActiveKey === k ? 'active' : ''}`} onClick={() => setZoomActiveKey(k)}>{k}</button>
                  ))}
                </div>
              )}
            </div>
            <div className={`ac-sb-zoom-grid ${isMobile ? 'is-single' : ''}`}>
              {(zoomShot.variants || []).filter((v) => !isMobile || v.key === zoomActiveKey).map((v) => (
                <div key={v.key} className={`ac-sb-zoom-card ${zoomShot.chosenVariant === v.key ? 'is-selected' : ''}`}>
                  <div className="ac-sb-zoom-head">
                    <strong>{v.key} · {v.name}</strong>
                    {zoomShot.recommendedVariant === v.key && <span className="ac-meta-chip">{T('推薦')}</span>}
                  </div>
                  <VariantStagePreview baseP={p} shot={zoomShot} variant={v} urls={urls} ratios={ratios} playTime={playTime} playing={playing} />
                  <p className="ac-sb-zoom-why">{v.why}</p>
                  <button
                    type="button"
                    className={zoomShot.chosenVariant === v.key ? 'ac-primary-btn sm full' : 'ac-secondary-btn sm full'}
                    disabled={zoomShot.status === 'locked' || Boolean(busy)}
                    onClick={async () => {
                      await callSb('/api/storyboard/select', { shotId: zoomShot.shotId, chosenVariant: v.key }, 'select');
                      await callSb('/api/storyboard/approve', { shotIds: [zoomShot.shotId] }, 'approve');
                      onNotice?.(T(`已選擇並批准分鏡 #${zoomShot.index + 1} 方案 ${v.key}`));
                    }}
                  >
                    <Icons.Check size={13} />
                    <span>{zoomShot.chosenVariant === v.key && zoomShot.status !== 'pending' ? T(`已批准方案 ${v.key}`) : T(`選擇並批准方案 ${v.key}`)}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </ModalDialog>
      )}

      {swapShot && (
        <ModalDialog title={T(`更換分鏡 #${swapShot.index + 1} 素材`)} close={() => setSwapShotId('')} wide>
          <div className="ac-modal-body">
            <input
              type="text"
              className="ac-text-input"
              placeholder={T('搜尋素材檔名…')}
              value={assetQuery}
              onChange={(e) => setAssetQuery(e.target.value)}
            />
            <div className="ac-sb-asset-grid">
              {filteredSwapMedia.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="ac-sb-asset-tile"
                  onClick={async () => {
                    const out = await callSb('/api/storyboard/select', { shotId: swapShot.shotId, mediaId: m.id, clipStart: 0, clipEnd: Math.min(Number(m.duration) || swapShot.duration, Number(swapShot.duration) || 3), applyToAllVariants: true }, 'swap');
                    if (out) {
                      setSwapShotId('');
                      onNotice?.(T(`已更換分鏡 #${swapShot.index + 1} 素材為「${m.name}」`));
                    }
                  }}
                >
                  {m.poster ? <img src={m.poster} alt={m.name} /> : <div className="ac-sb-asset-ph"><Icons.Film size={18} /></div>}
                  <span>{m.name}</span>
                  <small>{Number(m.duration || 0).toFixed(1)}s</small>
                </button>
              ))}
              {filteredSwapMedia.length === 0 && <p className="ac-ai-target-hint">{T('找不到相符素材')}</p>}
            </div>
          </div>
        </ModalDialog>
      )}
    </section>
  );
}
