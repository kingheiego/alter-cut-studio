// Small external store for the live AI theatre so the panel, timeline overlays,
// fly-in layer and editor hooks all read the same state without prop drilling.
import { useSyncExternalStore } from 'react';
import { pick, tx, fmt } from './LiveTheatreText.mjs';

const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem('alter.v5.' + k)); return v ?? d; } catch { return d; } };
const lsPut = (k, v) => { try { localStorage.setItem('alter.v5.' + k, JSON.stringify(v)); } catch {} };
export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const spectateParam = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('spectate') === '1';

let snap = {
  live: null,
  realCursor: null,
  ctx: { pid: '', lang: 0, zoom: 1, isMobile: false, media: [], fps: 30, onSeekFrame: null, onNotice: null },
  ui: {
    panelOpen: true, tab: 'log', cardQ: '', sheetOpen: false, before: false, beforeP: null,
    cursors: lsGet('ltCursors', true),
    swarmFx: reducedMotion() ? false : lsGet('ltSwarmFx', true),
    spectate: spectateParam(),
    toasts: [], busyQ: '', lastSession: '',
  },
};
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
export const getLT = () => snap;
export const setLive = (live) => { snap = { ...snap, live }; emit(); };
export const setCtx = (patch) => {
  const changed = Object.keys(patch).some((k) => snap.ctx[k] !== patch[k]);
  if (!changed) return;
  snap = { ...snap, ctx: { ...snap.ctx, ...patch } };
  emit();
};
export const setUi = (patch) => {
  const next = typeof patch === 'function' ? patch(snap.ui) : patch;
  snap = { ...snap, ui: { ...snap.ui, ...next } };
  if ('cursors' in next) lsPut('ltCursors', snap.ui.cursors);
  if ('swarmFx' in next) lsPut('ltSwarmFx', snap.ui.swarmFx);
  emit();
};
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useLT = () => useSyncExternalStore(subscribe, getLT, getLT);
/** Editor hook: the "before" project while the original-vs-edited toggle shows the original. */
export const useLiveBeforeP = () => { const s = useLT(); return s.ui.before ? s.ui.beforeP : null; };

export async function ltApi(route, body) {
  const res = await fetch('/api/live/' + route, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(j.error || 'failed');
  return j;
}

let toastSeq = 0;
export function pushToast(t) {
  const id = `t${++toastSeq}`;
  setUi((u) => ({ toasts: [...u.toasts.slice(-1), { id, ...t }] }));
  setTimeout(() => setUi((u) => ({ toasts: u.toasts.filter((x) => x.id !== id) })), t.ttl || 6500);
}
export const dismissToast = (id) => setUi((u) => ({ toasts: u.toasts.filter((x) => x.id !== id) }));

let realCursorTimer = 0;

export function startRealCursorAction({
  id = 'default',
  track = '',
  timeSec = null,
  selector = '',
  focusClipIndex = null,
  focusLayerId = '',
  focusCueId = '',
  label = '',
  detail = '',
  color = '',
} = {}) {
  if (typeof window === 'undefined' || !snap.ui.swarmFx || !snap.ui.cursors || reducedMotion()) return;
  clearTimeout(realCursorTimer);
  snap = {
    ...snap,
    realCursor: {
      id,
      track,
      timeSec,
      selector,
      focusClipIndex,
      focusLayerId,
      focusCueId,
      label,
      detail,
      color,
      phase: 'working',
      updatedAt: Date.now(),
    },
  };
  emit();
  realCursorTimer = setTimeout(() => {
    if (snap.realCursor?.id === id && snap.realCursor.phase === 'working') {
      snap = { ...snap, realCursor: null };
      emit();
    }
  }, 20000);
}

export function finishRealCursorAction(id = 'default', patch = {}) {
  if (typeof window === 'undefined' || !snap.ui.swarmFx || !snap.ui.cursors || reducedMotion()) return;
  const cur = snap.realCursor;
  const hasPatchTarget = Boolean(
    patch.track ||
      Number.isFinite(patch.timeSec) ||
      patch.selector ||
      patch.focusLayerId ||
      patch.focusCueId ||
      Number.isInteger(patch.focusClipIndex)
  );
  if (!cur && !hasPatchTarget) return;
  const base = cur && cur.id === id ? cur : cur || { id };
  snap = {
    ...snap,
    realCursor: {
      ...base,
      ...patch,
      id,
      phase: 'done',
      updatedAt: Date.now(),
    },
  };
  emit();
  clearTimeout(realCursorTimer);
  const holdMs = Number.isFinite(patch.holdMs) ? patch.holdMs : 1100;
  realCursorTimer = setTimeout(() => {
    if (!id || snap.realCursor?.id === id) {
      snap = { ...snap, realCursor: null };
      emit();
    }
  }, holdMs);
}

export function pulseRealCursorAction({
  id = 'pulse',
  track = '',
  timeSec = null,
  selector = '',
  focusClipIndex = null,
  focusLayerId = '',
  focusCueId = '',
  label = '',
  detail = '',
  color = '',
  holdMs = 2200,
} = {}) {
  if (typeof window === 'undefined' || !snap.ui.swarmFx || !snap.ui.cursors || reducedMotion()) return;
  clearTimeout(realCursorTimer);
  snap = {
    ...snap,
    realCursor: {
      id,
      track,
      timeSec,
      selector,
      focusClipIndex,
      focusLayerId,
      focusCueId,
      label,
      detail,
      color,
      phase: 'done',
      updatedAt: Date.now(),
    },
  };
  emit();
  realCursorTimer = setTimeout(() => {
    if (snap.realCursor?.id === id) {
      snap = { ...snap, realCursor: null };
      emit();
    }
  }, holdMs);
}

export function clearRealCursorAction(id) {
  clearTimeout(realCursorTimer);
  if (!id || snap.realCursor?.id === id) {
    if (snap.realCursor !== null) {
      snap = { ...snap, realCursor: null };
      emit();
    }
  }
}

export function seekSec(sec, { play = false } = {}) {
  const { ctx } = snap;
  const s = Math.max(0, Number(sec) || 0);
  ctx.onSeekFrame?.(Math.round(s * (ctx.fps || 30)));
  document.querySelector('.ac-stage-iframe')?.contentWindow?.__alterStage?.seek(s);
  window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: s } }));
  if (play) {
    const btn = () => document.querySelector('.ac-play-btn');
    setTimeout(() => {
      if (btn()?.getAttribute('aria-pressed') !== 'true') btn()?.click();
      setTimeout(() => { if (btn()?.getAttribute('aria-pressed') === 'true') btn()?.click(); }, 3600);
    }, 260);
  }
}

export function openQuestion(qid) {
  const q = snap.live?.questions?.find((x) => x.id === qid);
  if (!q) return;
  seekSec(q.timeSec);
  setUi({ cardQ: qid, sheetOpen: false });
}

export async function answer(qid, key) {
  const { ctx } = snap;
  setUi({ busyQ: qid });
  try {
    const r = await ltApi('answer', { projectId: ctx.pid, questionId: qid, key });
    if (r.state) setLive(r.state);
    setUi((u) => ({ cardQ: '', busyQ: '', before: false, toasts: u.toasts.filter((x) => x.questionId !== qid) }));
    const q = r.question;
    const opt = q?.options?.find((o) => o.key === q.answer?.key);
    pushToast({ tone: 'ok', text: `${tx(ctx.lang, 'answered', { k: q?.answer?.key || '' })}${opt ? ' · ' + pick(opt.label, ctx.lang) : ''} · ${tx(ctx.lang, key === 'ai' ? 'byAi' : 'byYou')}`, sub: tx(ctx.lang, 'undoHint'), timeSec: r.focusTimeSec });
    // Give the editor a moment to receive the project update, then preview the change.
    setTimeout(() => seekSec(Math.max(0, (r.focusTimeSec || 0) - 0.8), { play: true }), 650);
  } catch (e) {
    setUi({ busyQ: '' });
    ctx.onNotice?.(String(e.message || e));
  }
}

export async function restore(cutId) {
  const { ctx } = snap;
  const r = await ltApi('restore', cutId === 'all' ? { projectId: ctx.pid, all: true } : { projectId: ctx.pid, cutId });
  if (r.state) setLive(r.state);
  setUi({ before: false });
  return r;
}

export async function toggleBefore(on) {
  const { ctx } = snap;
  if (!on) { setUi({ before: false }); return; }
  const r = await ltApi(`before?projectId=${encodeURIComponent(ctx.pid)}`);
  if (r.p) setUi({ before: true, beforeP: r.p });
}

/** Prompt the user can paste to their external agent, following the project's multiple-choice rule. */
export function promptFor(q, idx, total) {
  const { ctx } = snap;
  const lang = ctx.lang;
  const opts = q.options.map((o) => `   ${o.key}. ${pick(o.label, lang)}${pick(o.detail, lang) ? '（' + pick(o.detail, lang) + '）' : ''}${o.key === q.appliedKey ? '  ← 目前已套用' : ''}`);
  if (lang === 0) {
    return [
      `Alter Cut 專案 ${ctx.pid} 有一個問題需要決定（問題 ${idx}/${total}，時間 ${fmt(q.timeSec)}）。`,
      '',
      `${idx}. ${pick(q.title, lang)}`,
      ...opts,
      '   D. 不知道（交給 AI 按片種選擇最穩妥好看的做法）',
      '   E. 其他（用幾個字描述你的感覺）',
      '',
      `可以直接一行回覆，例如：${idx}B`,
      `收到答案後，請用 altercut_answer_question 套用（projectId: ${ctx.pid}，questionId: ${q.id}，key 填 A/B/C，選 D 時填 ai）。`,
    ].join('\n');
  }
  return [
    `Alter Cut project ${ctx.pid} needs a decision (question ${idx}/${total}, at ${fmt(q.timeSec)}).`,
    '',
    `${idx}. ${pick(q.title, lang)}`,
    ...q.options.map((o) => `   ${o.key}. ${pick(o.label, lang)}${pick(o.detail, lang) ? ' (' + pick(o.detail, lang) + ')' : ''}${o.key === q.appliedKey ? '  <- currently applied' : ''}`),
    '   D. Not sure (let the AI pick the safest choice for this kind of video)',
    '   E. Other (describe it in a few words)',
    '',
    `Reply in one line, e.g. ${idx}B`,
    `Then apply it with altercut_answer_question (projectId: ${ctx.pid}, questionId: ${q.id}, key A/B/C, or ai for D).`,
  ].join('\n');
}
