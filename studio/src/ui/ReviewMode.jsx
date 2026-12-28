import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { T } from './tr.mjs';
import { lengthOf } from '../model.mjs';
import { placement } from '../edit-geometry.mjs';
import { buildLiveStageHtml } from '../stage.mjs';
import { userAsset } from '../workspace-options.mjs';
import {
  PROJECT_KEY, applyMark, normalizeMark, normalizeReviewDoc, reviewStats, keepRangesOf,
  buildReviewPrompt, fmtSec, hasReviewContent,
} from '../review-marks.mjs';

// 審片模式：揀時段 → 要／不要／加註 → 一次過交給 AI。
// 媒體項目用原素材秒數；「目前剪輯版本」用時間軸秒數。

const VERDICT_LABEL = { keep: '要', drop: '不要', note: '註' };
const clientId = `rv-${Math.random().toString(36).slice(2, 9)}`;

function useReviewDoc(projectId, open) {
  const [doc, setDoc] = useState(() => normalizeReviewDoc(null, projectId));
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState('');
  const timer = useRef(0);
  const latest = useRef(doc);
  latest.current = doc;

  useEffect(() => {
    if (!open || !projectId) return undefined;
    let alive = true;
    setLoaded(false);
    const load = () => fetch(`/api/review/${encodeURIComponent(projectId)}`)
      .then((r) => r.json())
      .then((d) => { if (alive) { setDoc(normalizeReviewDoc(d, projectId)); setLoaded(true); } })
      .catch(() => { if (alive) setLoaded(true); });
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('review', (e) => {
      try {
        const x = JSON.parse(e.data);
        if (x.projectId === projectId && x.clientId !== clientId && x.updatedAt > (latest.current.updatedAt || 0)) load();
      } catch { /* ignore */ }
    });
    return () => { alive = false; es.close(); };
  }, [open, projectId]);

  const flush = useCallback(async (next) => {
    setSaveState('saving');
    try {
      const r = await fetch('/api/review/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, doc: next, clientId }),
      });
      if (!r.ok) throw Error('save');
      setSaveState('saved');
    } catch { setSaveState('error'); }
  }, [projectId]);

  const update = useCallback((fn) => {
    setDoc((cur) => {
      const next = { ...fn(cur), updatedAt: Date.now() };
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(next), 350);
      return next;
    });
  }, [flush]);

  useEffect(() => () => clearTimeout(timer.current), []);
  return { doc, update, loaded, saveState };
}

// 預覽：媒體用 <video>；剪輯版本用同一套舞台 HTML（iframe），兩者都提供相同的控制介面。
function ReviewPlayer({ item, p, urls, ratios, playerRef, onTime, onPlaying }) {
  const videoRef = useRef(null);
  const frameRef = useRef(null);
  const isProject = item.kind === 'project';
  const stageHtml = useMemo(() => (isProject ? buildLiveStageHtml(p, urls, {}, ratios, { initialTimeSec: 0 }) : ''), [isProject, p, urls, ratios]);
  const [w, h] = useMemo(() => {
    if (isProject) { const s = (p.customCanvas || null); return s || ({ tall: [9, 16], wide: [16, 9], square: [1, 1], portrait: [4, 5], classic: [4, 3], classicTall: [3, 4], cinema: [21, 9] }[p.size] || [9, 16]); }
    return [item.width || 16, item.height || 9];
  }, [isProject, p, item]);

  useEffect(() => {
    if (isProject) {
      const state = { playing: false };
      playerRef.current = {
        seek: (s) => frameRef.current?.contentWindow?.__alterStage?.seek(s),
        play: (flag) => { state.playing = flag; frameRef.current?.contentWindow?.__alterStage?.setPlaying(flag); onPlaying(flag); },
        isPlaying: () => state.playing,
      };
      const onMsg = (ev) => {
        if (ev.source !== frameRef.current?.contentWindow) return;
        if (ev.data?.type === 'alter-stage-time' && Number.isFinite(ev.data.time)) onTime(ev.data.time);
      };
      window.addEventListener('message', onMsg);
      return () => window.removeEventListener('message', onMsg);
    }
    playerRef.current = {
      seek: (s) => { const v = videoRef.current; if (v) v.currentTime = s; },
      play: (flag) => { const v = videoRef.current; if (!v) return; if (flag) v.play().catch(() => {}); else v.pause(); },
      isPlaying: () => !!videoRef.current && !videoRef.current.paused,
    };
    return undefined;
  }, [isProject, item.key]);

  return (
    <div className="ac-rv-player" style={{ aspectRatio: `${w} / ${h}` }}>
      {isProject ? (
        <iframe ref={frameRef} title={T('目前剪輯版本')} className="ac-rv-frame" srcDoc={stageHtml} sandbox="allow-scripts allow-same-origin" />
      ) : (
        <video
          key={item.key}
          ref={videoRef}
          src={item.url}
          playsInline
          preload="auto"
          onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)}
          onSeeked={(e) => onTime(e.currentTarget.currentTime)}
          onPlay={() => onPlaying(true)}
          onPause={() => onPlaying(false)}
          onClick={(e) => { const v = e.currentTarget; if (v.paused) v.play().catch(() => {}); else v.pause(); }}
        />
      )}
    </div>
  );
}

function RangeStrip({ item, duration, time, sel, marks, activeId, onSeek, onSelect, onPickMark }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const pct = (s) => `${(Math.max(0, Math.min(duration, s)) / duration) * 100}%`;
  const secAt = (clientX) => {
    const r = ref.current.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration * 10) / 10;
  };
  return (
    <div
      ref={ref}
      className="ac-rv-strip"
      role="slider"
      tabIndex={0}
      aria-label={T('拖曳選取時段')}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration * 10) / 10}
      aria-valuenow={Math.round(time * 10) / 10}
      style={item.strip ? { backgroundImage: `url(${item.strip})` } : undefined}
      onPointerDown={(e) => {
        if (e.target.closest('.ac-rv-mark')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const s = secAt(e.clientX);
        drag.current = { from: s, moved: false };
        onSeek(s);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const s = secAt(e.clientX);
        if (!drag.current.moved && Math.abs(s - drag.current.from) < 0.2) return;
        drag.current.moved = true;
        onSelect({ start: Math.min(drag.current.from, s), end: Math.max(drag.current.from, s) });
        onSeek(s);
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      {(item.segments || []).map((g, i) => (
        <span
          key={i}
          className="ac-rv-seg"
          aria-hidden="true"
          style={{
            left: pct(g.at), width: `calc(${pct(g.at + g.dur)} - ${pct(g.at)})`,
            backgroundImage: `url(${g.strip})`,
            backgroundSize: `${(g.srcDur / Math.max(0.05, g.end - g.start)) * 100}% 100%`,
            backgroundPosition: `${g.srcDur - (g.end - g.start) > 0.01 ? (g.start / (g.srcDur - (g.end - g.start))) * 100 : 0}% 0`,
          }}
        />
      ))}
      {marks.map((m) => (
        <button
          key={m.id}
          type="button"
          className={`ac-rv-mark is-${m.verdict} ${activeId === m.id ? 'is-active' : ''}`}
          style={{ left: pct(m.start), width: `calc(${pct(m.end)} - ${pct(m.start)})` }}
          title={`${fmtSec(m.start)}–${fmtSec(m.end)} ${T(VERDICT_LABEL[m.verdict])}${m.note ? `：${m.note}` : ''}`}
          aria-label={`${fmtSec(m.start)}–${fmtSec(m.end)} ${T(VERDICT_LABEL[m.verdict])}`}
          onClick={() => onPickMark(m)}
        >
          {m.verdict === 'keep' ? <Icons.Check size={12} /> : m.verdict === 'drop' ? <Icons.Close size={12} /> : <Icons.Chat size={11} />}
        </button>
      ))}
      {sel && <div className="ac-rv-sel" style={{ left: pct(sel.start), width: `calc(${pct(sel.end)} - ${pct(sel.start)})` }} aria-hidden="true" />}
      <div className="ac-rv-head" style={{ left: pct(time) }} aria-hidden="true" />
    </div>
  );
}

export function ReviewMode({ open, close, projectId, p, media = [], urls = {}, ratios = {}, initialKey = '', onCopyPrompt }) {
  const { doc, update, loaded, saveState } = useReviewDoc(projectId, open);
  const [scope, setScope] = useState('project');
  const [curKey, setCurKey] = useState(initialKey || PROJECT_KEY);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState(null);
  const [activeId, setActiveId] = useState('');
  const [msg, setMsg] = useState('');
  const playerRef = useRef(null);
  const noteRef = useRef(null);

  useEffect(() => { if (open) setCurKey(initialKey || PROJECT_KEY); }, [open, initialKey]);

  const projectIds = useMemo(() => {
    const s = new Set(p.mediaIds || []);
    for (const c of p.clips || []) s.add(c.id);
    return s;
  }, [p.mediaIds, p.clips]);
  const projectLen = lengthOf(p) / (p.fps || 30);

  const items = useMemo(() => {
    const list = [];
    if ((p.clips || []).length) {
      const durOf = Object.fromEntries(media.map((m) => [m.id, Number(m.duration) || 0]));
      const segments = placement(p).filter((e) => e.track === 1 && durOf[e.clip.id]).map((e) => ({
        at: e.at, dur: e.duration, start: Number(e.clip.start) || 0, end: Number(e.clip.end) || 0, srcDur: durOf[e.clip.id], strip: `/api/filmstrip/${e.clip.id}.jpg`,
      }));
      const firstPoster = media.find((m) => m.id === p.clips[0]?.id)?.poster;
      list.push({ key: PROJECT_KEY, kind: 'project', name: T('目前剪輯版本'), duration: projectLen, folder: '', segments, poster: firstPoster });
    }
    for (const m of media) {
      if (!userAsset(m) || (p.hiddenAssets || []).includes(m.id)) continue;
      if (scope === 'project' && !projectIds.has(m.id)) continue;
      list.push({
        key: `media:${m.id}`, kind: 'media', mediaId: m.id, name: m.name || m.id, duration: Number(m.duration) || 0,
        url: m.url, poster: m.poster, folder: m.folder || '', width: m.width, height: m.height, strip: `/api/filmstrip/${m.id}.jpg`,
      });
    }
    return list;
  }, [media, scope, projectIds, p.clips, p.hiddenAssets, projectLen]);

  const cur = items.find((i) => i.key === curKey) || items[0];
  const curItem = cur ? doc.items[cur.key] : null;
  const marks = curItem?.marks || [];
  const active = marks.find((m) => m.id === activeId) || null;
  const duration = Math.max(0.1, cur?.duration || 0.1);

  useEffect(() => { setSel(null); setActiveId(''); setTime(0); setPlaying(false); setMsg(''); }, [cur?.key]);

  const patchItem = (key, fn) => {
    const base = items.find((i) => i.key === key);
    update((d) => {
      const prev = d.items[key] || { key, kind: base?.kind || 'media', name: base?.name || '', duration: base?.duration || 0, marks: [], summary: '' };
      const next = fn({ ...prev, name: base?.name || prev.name, duration: base?.duration || prev.duration });
      return {
        ...d,
        items: { ...d.items, [key]: { ...next, updatedAt: Date.now() } },
        order: d.order.includes(key) ? d.order : [...d.order, key],
      };
    });
  };

  const seek = (s) => { setTime(s); playerRef.current?.seek(s); };
  const togglePlay = () => { const pl = playerRef.current; if (!pl) return; pl.play(!pl.isPlaying()); };

  const setIn = () => { setActiveId(''); setSel((s) => ({ start: time, end: s && s.end > time + 0.1 ? s.end : Math.min(duration, time + 2) })); };
  const setOut = () => { setActiveId(''); setSel((s) => ({ start: s && s.start < time - 0.1 ? s.start : Math.max(0, time - 2), end: time })); };

  const decide = (verdict) => {
    if (!cur) return;
    if (active) {
      patchItem(cur.key, (it) => ({ ...it, marks: it.marks.map((m) => (m.id === active.id ? { ...m, verdict } : m)) }));
      if (verdict === 'note') requestAnimationFrame(() => noteRef.current?.focus());
      return;
    }
    const range = sel || { start: Math.max(0, time - 1), end: Math.min(duration, time + 1) };
    const mark = normalizeMark({ ...range, verdict }, duration);
    patchItem(cur.key, (it) => ({ ...it, marks: applyMark(it.marks, mark) }));
    setSel(null);
    setActiveId(mark.id);
    if (verdict === 'note') requestAnimationFrame(() => noteRef.current?.focus());
  };

  const removeMark = (id) => {
    patchItem(cur.key, (it) => ({ ...it, marks: it.marks.filter((m) => m.id !== id) }));
    if (activeId === id) setActiveId('');
  };

  const editMark = (id, patch) => patchItem(cur.key, (it) => ({ ...it, marks: it.marks.map((m) => (m.id === id ? normalizeMark({ ...m, ...patch }, duration) : m)) }));

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.isComposing || e.target.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); togglePlay(); }
      else if (k === 'i') { e.preventDefault(); setIn(); }
      else if (k === 'o') { e.preventDefault(); setOut(); }
      else if (k === '1') { e.preventDefault(); decide('keep'); }
      else if (k === '2') { e.preventDefault(); decide('drop'); }
      else if (k === '3') { e.preventDefault(); decide('note'); }
      else if ((k === 'backspace' || k === 'delete') && activeId) { e.preventDefault(); removeMark(activeId); }
      else if (k === 'arrowleft') { e.preventDefault(); seek(Math.max(0, time - (e.shiftKey ? 1 : 0.1))); }
      else if (k === 'arrowright') { e.preventDefault(); seek(Math.min(duration, time + (e.shiftKey ? 1 : 0.1))); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const reviewedCount = Object.values(doc.items).filter(hasReviewContent).length;
  const groups = items.reduce((acc, it) => {
    const g = it.kind === 'project' ? '' : it.folder;
    (acc[g] = acc[g] || []).push(it);
    return acc;
  }, {});
  const keepPreview = curItem ? keepRangesOf({ ...curItem, duration }) : [];
  const keptSec = keepPreview.reduce((n, r) => n + r.end - r.start, 0);

  const copy = async () => {
    const text = buildReviewPrompt({ projectId, projectName: p.name, doc });
    try { await navigator.clipboard.writeText(text); } catch { /* fallback below */ }
    onCopyPrompt?.(text, reviewedCount);
    setMsg(T('已複製，貼到 AI 聊天即可'));
  };

  return (
    <ModalDialog title={T('審片模式')} close={close} fullscreen>
      <div className="ac-rv">
        <aside className="ac-rv-list" aria-label={T('審片清單')}>
          <div className="ac-rv-scope" role="tablist">
            <button type="button" role="tab" aria-pressed={scope === 'project'} onClick={() => setScope('project')}>{T('本專案')}</button>
            <button type="button" role="tab" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>{T('全部素材')}</button>
          </div>
          {items.length === 0 && <p className="ac-rv-empty">{T('先匯入影片，再開審片模式')}</p>}
          {Object.entries(groups).map(([folder, list]) => (
            <div key={folder || '_'} className="ac-rv-group">
              {folder && <h4><Icons.Folder size={12} /> {folder}</h4>}
              {list.map((it) => {
                const st = reviewStats(doc.items[it.key]);
                return (
                  <button
                    key={it.key}
                    type="button"
                    className={`ac-rv-item ${cur?.key === it.key ? 'is-current' : ''}`}
                    aria-pressed={cur?.key === it.key}
                    onClick={() => setCurKey(it.key)}
                  >
                    <span className="ac-rv-thumb">
                      {it.poster ? <img src={it.poster} alt="" loading="lazy" /> : it.kind === 'project' ? <Icons.Timeline size={16} /> : <Icons.Film size={16} />}
                    </span>
                    <span className="ac-rv-item-text">
                      <b>{it.name}</b>
                      <small>
                        {fmtSec(it.duration)}
                        {st.keep > 0 && <em className="is-keep"><Icons.Check size={10} />{st.keep}</em>}
                        {st.drop > 0 && <em className="is-drop"><Icons.Close size={10} />{st.drop}</em>}
                        {st.note > 0 && <em className="is-note"><Icons.Chat size={10} />{st.note}</em>}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <section className="ac-rv-main">
          {cur ? (
            <>
              <ReviewPlayer item={cur} p={p} urls={urls} ratios={ratios} playerRef={playerRef} onTime={setTime} onPlaying={setPlaying} />

              <div className="ac-rv-transport">
                <button type="button" className="ac-rv-play" onClick={togglePlay} aria-label={playing ? T('暫停') : T('播放')}>
                  {playing ? <Icons.Pause size={16} /> : <Icons.Play size={16} />}
                </button>
                <span className="ac-rv-tc">{fmtSec(time)} / {fmtSec(duration)}</span>
                <button type="button" className="ac-rv-io" onClick={setIn} title={T('以播放位置作起點') + ' (I)'}>{T('起點')}</button>
                <button type="button" className="ac-rv-io" onClick={setOut} title={T('以播放位置作終點') + ' (O)'}>{T('終點')}</button>
                {(sel || active) && (
                  <span className="ac-rv-range">
                    <input type="number" step="0.1" min="0" max={duration} aria-label={T('開始秒數')}
                      value={(active || sel).start}
                      onChange={(e) => { const v = Number(e.target.value); if (active) editMark(active.id, { start: v }); else setSel((s) => ({ ...s, start: v })); }} />
                    <span>–</span>
                    <input type="number" step="0.1" min="0" max={duration} aria-label={T('結束秒數')}
                      value={(active || sel).end}
                      onChange={(e) => { const v = Number(e.target.value); if (active) editMark(active.id, { end: v }); else setSel((s) => ({ ...s, end: v })); }} />
                    <span>s</span>
                  </span>
                )}
                {sel && !active && (
                  <button type="button" className="ac-rv-clear" onClick={() => setSel(null)}>{T('取消選取')}</button>
                )}
              </div>

              <RangeStrip
                item={cur}
                duration={duration}
                time={time}
                sel={active ? null : sel}
                marks={marks}
                activeId={activeId}
                onSeek={seek}
                onSelect={(r) => { setActiveId(''); setSel(r); }}
                onPickMark={(m) => { setSel(null); setActiveId(m.id); seek(m.start); }}
              />
              <p className="ac-rv-hint">
                {active
                  ? `${T('已選')} ${fmtSec(active.start)}–${fmtSec(active.end)}${T('：')}${T('按下方按鈕更改判斷，或刪除此段')}`
                  : sel
                    ? `${T('已選')} ${fmtSec(sel.start)}–${fmtSec(sel.end)}${T('：')}${T('按「要」「不要」或「加註」')}`
                    : T('在膠卷條上拖曳選取一段（或用「起點」「終點」），再按「要」「不要」或「加註」。')}
              </p>

              <div className="ac-rv-verdicts" role="group" aria-label={T('判斷')}>
                <button type="button" className={`ac-rv-v is-keep ${active?.verdict === 'keep' ? 'is-on' : ''}`} aria-pressed={active?.verdict === 'keep'} onClick={() => decide('keep')}>
                  <Icons.Check size={18} /><span>{T('要')}</span><kbd>1</kbd>
                </button>
                <button type="button" className={`ac-rv-v is-drop ${active?.verdict === 'drop' ? 'is-on' : ''}`} aria-pressed={active?.verdict === 'drop'} onClick={() => decide('drop')}>
                  <Icons.Close size={18} /><span>{T('不要')}</span><kbd>2</kbd>
                </button>
                <button type="button" className={`ac-rv-v is-note ${active?.verdict === 'note' ? 'is-on' : ''}`} aria-pressed={active?.verdict === 'note'} onClick={() => decide('note')}>
                  <Icons.Chat size={17} /><span>{T('加註')}</span><kbd>3</kbd>
                </button>
                {active && (
                  <button type="button" className="ac-rv-v is-remove" onClick={() => removeMark(active.id)}>
                    <Icons.Trash size={16} /><span>{T('刪除此段')}</span>
                  </button>
                )}
              </div>
              {active && (
                <input
                  ref={noteRef}
                  className="ac-rv-note"
                  placeholder={T('（選填）這段有甚麼問題？例如：動作不合理、穿崩')}
                  value={active.note || ''}
                  maxLength={400}
                  onChange={(e) => patchItem(cur.key, (it) => ({ ...it, marks: it.marks.map((m) => (m.id === active.id ? { ...m, note: e.target.value } : m)) }))}
                />
              )}
            </>
          ) : (
            <p className="ac-rv-empty">{loaded ? T('先匯入影片，再開審片模式') : T('載入中…')}</p>
          )}
        </section>

        <aside className="ac-rv-side" aria-label={T('標記與總結')}>
          <h3>{T('這段的標記')} <span>{marks.length}</span></h3>
          {marks.length === 0 ? (
            <p className="ac-rv-empty sm">{T('未有標記')}</p>
          ) : (
            <ul className="ac-rv-marks">
              {marks.map((m) => (
                <li key={m.id} className={`is-${m.verdict} ${activeId === m.id ? 'is-active' : ''}`}>
                  <button type="button" className="ac-rv-mark-row" onClick={() => { setSel(null); setActiveId(m.id); seek(m.start); }}>
                    <span>{T(VERDICT_LABEL[m.verdict])}</span>
                    <b>{fmtSec(m.start)} – {fmtSec(m.end)}</b>
                    {m.note && <small>{m.note}</small>}
                  </button>
                  <button type="button" className="ac-rv-x" aria-label={T('刪除此段')} onClick={() => removeMark(m.id)}>
                    <Icons.Close size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {cur && curItem?.marks?.some((m) => m.verdict !== 'note') && (
            <p className="ac-rv-keepinfo">{T('按標記保留')} {fmtSec(keptSec)} / {fmtSec(duration)}</p>
          )}
          {cur && (
            <label className="ac-rv-field">
              <span>{T('這段的總結（選填）')}</span>
              <textarea
                rows={2}
                maxLength={1200}
                placeholder={T('例如：開頭太慢，結尾那個鏡頭最好')}
                value={curItem?.summary || ''}
                onChange={(e) => patchItem(cur.key, (it) => ({ ...it, summary: e.target.value }))}
              />
            </label>
          )}
          <label className="ac-rv-field">
            <span>{T('整體結論（給 AI）')}</span>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder={T('例如：不要的全部剪走，其餘接起來')}
              value={doc.globalNote}
              onChange={(e) => update((d) => ({ ...d, globalNote: e.target.value }))}
            />
          </label>
          <div className="ac-rv-foot">
            <span className="ac-rv-save" role="status">
              {saveState === 'saving' ? T('儲存中…') : saveState === 'error' ? T('未能儲存') : saveState === 'saved' ? T('已自動儲存') : ''}
            </span>
            <button type="button" className="ac-primary-btn" disabled={!reviewedCount && !doc.globalNote} onClick={copy}>
              <Icons.Copy size={14} />
              <span>{T('交給 AI')}{T('（')}{reviewedCount}{T('）')}</span>
            </button>
            {msg && <span className="ac-rv-msg" role="status">{msg}</span>}
          </div>
        </aside>
      </div>
    </ModalDialog>
  );
}
