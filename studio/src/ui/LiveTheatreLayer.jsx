import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icons } from './icons.jsx';
import { useLT, getLT, setUi, setLive, answer, openQuestion, seekSec, dismissToast, pushToast, promptFor, pulseRealCursorAction } from './LiveTheatreStore.mjs';
import { SwarmCursorsOverlay } from './SwarmCursorsOverlay.jsx';
import { AgentTeachReplay } from './AgentTeachReplay.jsx';
import { pick, tx, fmt } from './LiveTheatreText.mjs';

const rectOf = (el) => (el ? el.getBoundingClientRect() : null);

/* ---------- choice card ---------- */
function ChoiceCard() {
  const { live, ui, ctx } = useLT();
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState(null);
  const q = live?.questions?.find((x) => x.id === ui.cardQ);
  const lang = ctx.lang;
  useLayoutEffect(() => {
    if (!q || ctx.isMobile) { setPos(null); return; }
    const place = () => {
      const pin = rectOf(document.querySelector(`[data-lt-qpin="${q.id}"]`));
      const tl = rectOf(document.querySelector('.ac-timeline'));
      if (!tl) return;
      const w = 368;
      const x = pin ? pin.left + pin.width / 2 : tl.left + tl.width / 2;
      setPos({ left: Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)), bottom: innerHeight - tl.top + 10, arrow: Math.max(18, Math.min(w - 18, x - Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)))) });
    };
    place();
    const t = setTimeout(place, 420);
    addEventListener('resize', place);
    return () => { clearTimeout(t); removeEventListener('resize', place); };
  }, [q?.id, ctx.isMobile, ctx.zoom]);
  useEffect(() => {
    if (!q) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setUi({ cardQ: '' }); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [q?.id]);
  if (!q) return null;
  const all = live.questions;
  const idx = all.findIndex((x) => x.id === q.id) + 1;
  const busy = ui.busyQ === q.id;
  const answered = q.status === 'answered';
  const copy = async () => {
    const text = promptFor(q, idx, all.length);
    window.__ltLastPrompt = text;
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };
  const style = ctx.isMobile ? undefined : pos ? { left: pos.left, bottom: pos.bottom, '--lt-arrow': `${pos.arrow}px` } : { visibility: 'hidden' };
  return (
    <div className={`lt-card ${ctx.isMobile ? 'is-sheet' : ''}`} style={style} role="dialog" aria-label={pick(q.title, lang)} data-lt-card={q.id}>
      <div className="lt-card-head">
        <span className="lt-card-k"><span className="lt-qmark">?</span>{tx(lang, 'qOf', { i: idx, n: all.length })} · {fmt(q.timeSec)}</span>
        <button type="button" className="lt-icon-btn" onClick={() => setUi({ cardQ: '' })} aria-label={tx(lang, 'close')}><Icons.Close size={13} /></button>
      </div>
      <h3 className="lt-card-title">{pick(q.title, lang)}</h3>
      {pick(q.detail, lang) && <p className="lt-card-detail">{pick(q.detail, lang)}</p>}
      <div className="lt-options">
        {q.options.map((o) => {
          const isApplied = (answered ? q.answer?.key : q.appliedKey) === o.key;
          return (
            <button
              key={o.key}
              type="button"
              className={`lt-option ${isApplied ? 'is-applied' : ''}`}
              disabled={busy || ui.busyQ === q.id}
              onClick={() => void answer(q.id, o.key)}
              data-lt-option={o.key}
            >
              <span className="lt-option-key">{o.key}</span>
              <span className="lt-option-main">
                <span className="lt-option-label">{pick(o.label, lang)}</span>
                {pick(o.detail, lang) && <span className="lt-option-detail">{pick(o.detail, lang)}</span>}
              </span>
              {isApplied ? <span className="lt-option-tag">{answered ? tx(lang, 'answered', { k: '' }).trim() : tx(lang, 'aiChoice')}</span>
                : q.recommendedKey === o.key ? <span className="lt-option-tag is-rec">{tx(lang, 'recommended')}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="lt-card-actions">
        <button type="button" className="lt-btn-primary" disabled={busy} onClick={() => void answer(q.id, 'keep')} data-lt-keep>
          <Icons.Check size={13} />{tx(lang, 'keepAi')}
        </button>
        <button type="button" className="lt-btn-secondary" disabled={busy} onClick={() => void answer(q.id, 'ai')} data-lt-letai>
          <Icons.Sparkles size={13} />{tx(lang, 'letAi')}
        </button>
        <button type="button" className="lt-btn-ghost" onClick={copy} data-lt-copy>
          <Icons.Copy size={13} />{copied ? tx(lang, 'copied') : tx(lang, 'copyPrompt')}
        </button>
      </div>
      {busy && <div className="lt-card-busy">{tx(lang, 'applying')}</div>}
    </div>
  );
}

/* ---------- toasts ---------- */
function Toasts() {
  const { ui, ctx, live } = useLT();
  const lang = ctx.lang;
  if (!ui.toasts.length) return null;
  return (
    <div className="lt-toasts" aria-live="polite">
      {ui.toasts.map((t) => {
        const clickable = t.questionId || Number.isFinite(t.timeSec) || t.cutId;
        const go = () => {
          if (t.questionId) openQuestion(t.questionId);
          else if (Number.isFinite(t.timeSec)) seekSec(t.timeSec);
          if (t.cutId) setUi({ tab: 'cuts', panelOpen: true });
          dismissToast(t.id);
        };
        return (
          <div key={t.id} className={`lt-toast is-${t.tone || 'info'}`} data-lt-toast={t.tone || 'info'}>
            <button type="button" className="lt-toast-main" onClick={clickable ? go : () => dismissToast(t.id)}>
              <span className="lt-toast-icon" aria-hidden="true">{t.tone === 'question' ? '?' : t.tone === 'ok' ? <Icons.Check size={12} /> : <Icons.Sparkles size={12} />}</span>
              <span className="lt-toast-copy">
                <span className="lt-toast-text">{pick(t.text, lang)}</span>
                {t.sub && <span className="lt-toast-sub">{pick(t.sub, lang)}</span>}
              </span>
              {clickable && <Icons.ChevronRight size={13} />}
            </button>
            <button type="button" className="lt-toast-x" aria-label={tx(lang, 'close')} onClick={() => dismissToast(t.id)}><Icons.Close size={11} /></button>
          </div>
        );
      })}
    </div>
  );
}

export function LiveTheatreLayer() {
  const { ui } = useLT();
  useEffect(() => {
    document.documentElement.classList.toggle('lt-spectating', !!ui.spectate);
  }, [ui.spectate]);
  return (
    <div className="lt-layer">
      <SwarmCursorsOverlay />
      <AgentTeachReplay />
      <ChoiceCard />
      <Toasts />
    </div>
  );
}

/* ---------- SSE bridge ---------- */
export function bindLiveTheatreEvents(es) {
  es.addEventListener('live-state', (ev) => {
    try {
      const d = JSON.parse(ev.data);
      const { ctx, live } = getLT();
      if (d.projectId !== ctx.pid) return;
      const prevSummary = live?.summaryShown;
      setLive(d.status === 'none' ? null : d);
      if (d.status === 'running' && live?.id !== d.id) {
        setUi({ panelOpen: true, tab: 'log', cardQ: '' });
      }
      if (d.summaryShown && !prevSummary) setUi({ tab: 'log' });
    } catch {}
  });
  es.addEventListener('live-fx', (ev) => {
    try {
      const d = JSON.parse(ev.data);
      if (d.projectId !== getLT().ctx.pid) return;
      if (d.kind === 'toast') pushToast({ tone: d.tone, text: d.text, timeSec: d.timeSec, questionId: d.questionId, cutId: d.cutId, ttl: d.tone === 'question' ? 9000 : 6000 });
      else if (d.kind === 'focus' && Number.isFinite(d.timeSec)) window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: d.timeSec } }));
      else {
        if (d.kind === 'insert' && d.insert) {
          pulseRealCursorAction({
            id: `lt-fx-${d.id || Date.now()}`,
            track: d.insert.track || 'V1',
            timeSec: Number.isFinite(Number(d.insert.timeSec)) ? Number(d.insert.timeSec) : 0,
            focusLayerId: d.insert.targetId || '',
          });
        }
      }
    } catch {}
  });
}
