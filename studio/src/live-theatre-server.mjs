// Live AI theatre: server-side session state, HTTP routes and SSE pushes.
// Every mutation broadcasts `live-state` (full snapshot without the "before" project)
// and transient visuals go out as `live-fx` (insert fly-ins, toasts, flashes).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { applyOps, computeSummary, cutPositionSec, CUT_REASONS, AGENT_COLORS, fmtTime } from './live-theatre-core.mjs';

const STEP_STATUS = ['pending', 'active', 'waiting', 'done', 'error', 'skipped'];
const LANGS = ['zh', 'en', 'ko', 'ja'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : undefined);
const sid = (v, fb) => (typeof v === 'string' && /^[\w-]{1,48}$/.test(v) ? v : fb);
// Text fields accept a plain string or a { zh, en, ko, ja } map so demos can run in four languages.
const txt = (v, max = 160) => {
  if (typeof v === 'string') return v.slice(0, max);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of LANGS) if (typeof v[k] === 'string') o[k] = v[k].slice(0, max);
    return Object.keys(o).length ? o : '';
  }
  return '';
};
const plain = (v) => (typeof v === 'string' ? v : v?.zh || v?.en || '');
const trackKey = (v) => (typeof v === 'string' && /^(FX|T|V(?:[1-9]|1\d|2[0-4])|A(?:[1-9]|1\d|2[0-4]))$/.test(v) ? v : '');

export function createLiveTheatre({ stateDir, readProject, writeProject, checked, broadcast, json }) {
  const dir = path.join(stateDir, 'live-theatre');
  fs.mkdirSync(dir, { recursive: true });
  const sessions = new Map();
  const locks = new Map();
  let seq = 0;
  const newId = () => `${Date.now().toString(36)}${(++seq).toString(36)}`;
  const fileOf = (pid) => path.join(dir, `${pid}.json`);

  const load = (pid) => {
    if (sessions.has(pid)) return sessions.get(pid);
    let s = null;
    try { if (fs.existsSync(fileOf(pid))) s = JSON.parse(fs.readFileSync(fileOf(pid), 'utf8')); } catch {}
    if (s) sessions.set(pid, s);
    return s;
  };
  const fresh = (pid) => ({
    id: `live-${newId()}`, projectId: pid, title: '', status: 'idle', startedAt: Date.now(), updatedAt: Date.now(),
    steps: [], agents: {}, questions: [], cuts: [], marks: [], statusLine: '', summaryNote: '', summaryOverrides: {}, summaryShown: false, before: null,
  });
  const ensure = (pid) => {
    let s = load(pid);
    if (!s) { s = fresh(pid); sessions.set(pid, s); }
    return s;
  };
  const persist = (s) => {
    s.updatedAt = Date.now();
    fsp.writeFile(fileOf(s.projectId), JSON.stringify(s)).catch(() => {});
  };
  // Serialise project writes per project so concurrent agents never clobber each other.
  const withLock = async (pid, fn) => {
    const prev = locks.get(pid) || Promise.resolve();
    let release;
    const cur = new Promise((r) => (release = r));
    locks.set(pid, prev.then(() => cur));
    await prev;
    try { return await fn(); } finally { release(); }
  };
  const readP = async (pid) => {
    try { return (await readProject(pid)).p; } catch { return null; }
  };

  const snapshot = async (s, curP) => {
    const p = curP || (await readP(s.projectId));
    const { before, ...rest } = s;
    return {
      ...rest,
      hasBefore: !!before,
      cuts: s.cuts.map((c) => { const at = p ? cutPositionSec(p, c) : c.edAt; return { ...c, atSec: at, timeText: fmtTime(at) }; }).sort((a, b) => a.atSec - b.atSec),
      summary: computeSummary(before || p, p, s),
    };
  };
  const push = async (s, curP) => {
    persist(s);
    const snap = await snapshot(s, curP);
    broadcast('live-state', snap);
    return snap;
  };
  const fx = (s, payload) => broadcast('live-fx', { projectId: s.projectId, id: `fx-${newId()}`, ts: Date.now(), ...payload });

  const agentOf = (s, name, extra = {}) => {
    const key = String(name || 'AI').slice(0, 24);
    if (!s.agents[key]) {
      const n = Object.keys(s.agents).length;
      s.agents[key] = { name: key, label: txt(extra.label || key, 24), role: String(extra.role || '').slice(0, 24), color: /^#[0-9a-f]{6}$/i.test(extra.color || '') ? extra.color : AGENT_COLORS[n % AGENT_COLORS.length], status: 'idle', target: null, task: '' };
    } else if (extra.label) s.agents[key].label = txt(extra.label, 24);
    return s.agents[key];
  };

  // Derive fly-in visuals from timeline ops when the agent did not describe them.
  const insertsFromOps = (ops, p) => {
    const out = [];
    for (const op of ops || []) {
      if (op?.op === 'addCue' && op.cue) out.push({ kind: 'caption', track: 'T', timeSec: Number(op.cue.start) || 0, label: op.cue.text, targetId: op.cue.id });
      else if (op?.op === 'addLayer' && op.layer) {
        const sfx = op.layer.kind === 'sfx';
        out.push({ kind: sfx ? 'sound' : 'effect', track: sfx ? (op.layer.track || 'A1') : 'FX', timeSec: Number(op.layer.start) || 0, label: op.layer.label || op.layer.presetId, targetId: op.layer.id });
      } else if (op?.op === 'addClip' && op.clip) {
        const t = Number(op.clip.track) || 1;
        out.push({ kind: t >= 2 ? 'broll' : 'clip', track: `V${t}`, timeSec: Number(op.clip.at) || 0, label: op.label || op.clip.id, assetId: op.clip.id });
      }
    }
    return out.slice(0, 6);
  };

  const commitOps = async (s, ops, meta = {}) => {
    if (!Array.isArray(ops) || !ops.length) return { p: null, added: [], restored: [] };
    return withLock(s.projectId, async () => {
      const doc = await readProject(s.projectId);
      if (!s.before) s.before = doc.p;
      const res = applyOps(doc.p, ops, { cuts: s.cuts, newId });
      const p = checked(res.p);
      const saved = await writeProject({ ...doc, p, agent: meta.agent || doc.agent || 'Alter Cut AI', updatedAt: Date.now() });
      broadcast('project-updated', {
        projectId: saved.id, project: saved, source: 'live-theatre',
        ...(Number.isFinite(meta.focusTimeSec) ? { focusTimeSec: meta.focusTimeSec } : {}),
      });
      return { p: saved.p, added: res.added, restored: res.restored };
    });
  };

  const normStep = (st, idx) => ({
    id: sid(st?.id, `s${idx + 1}`),
    label: txt(st?.label || st?.step || `Step ${idx + 1}`, 120),
    detail: txt(st?.detail || '', 200),
    agent: String(st?.agent || '').slice(0, 24),
    status: STEP_STATUS.includes(st?.status) ? st.status : 'pending',
    range: null, notes: [], startedAt: 0, doneAt: 0,
  });

  const normOption = (o, i) => ({
    key: String(o?.key || 'ABCDE'[i] || `O${i}`).slice(0, 2).toUpperCase(),
    label: txt(o?.label || '', 90),
    detail: txt(o?.detail || '', 160),
    ops: Array.isArray(o?.ops) ? o.ops.slice(0, 24) : o?.patch && typeof o.patch === 'object' ? [{ op: 'patch', patch: o.patch }] : [],
    focusTimeSec: num(o?.focusTimeSec),
  });

  const answerQuestion = async (s, q, key, by) => {
    if (q.status === 'answered') return { already: true, question: q };
    let pick = key;
    if (key === 'ai') pick = q.recommendedKey || q.defaultKey;
    if (key === 'keep' || !pick) pick = q.defaultKey;
    const opt = q.options.find((o) => o.key === pick) || q.options[0];
    const focus = Number.isFinite(opt.focusTimeSec) ? opt.focusTimeSec : q.timeSec;
    let p = null;
    if (opt.key !== q.appliedKey && opt.ops.length) ({ p } = await commitOps(s, opt.ops, { agent: by === 'user' ? '你' : 'AI', focusTimeSec: focus }));
    q.status = 'answered';
    q.answer = { key: opt.key, by: key === 'ai' ? 'ai' : by, at: Date.now() };
    q.appliedKey = opt.key;
    const step = s.steps.find((x) => x.status === 'waiting' && !s.questions.some((y) => y.status !== 'answered' && y.stepId === x.id) && x.id === q.stepId);
    if (step) { step.status = 'done'; step.doneAt = Date.now(); }
    if (!s.questions.some((y) => y.status !== 'answered')) {
      if (s.status === 'waiting') s.status = 'done';
      if (s.status === 'done') s.statusLine = '';
      const rv = s.steps.find((x) => x.status === 'waiting');
      if (rv) { rv.status = 'done'; rv.doneAt = Date.now(); }
    }
    fx(s, { kind: 'answered', questionId: q.id, timeSec: focus, track: q.track || '' });
    const snap = await push(s, p);
    return { ok: true, question: q, focusTimeSec: focus, changedTimeline: !!p, state: snap };
  };

  const routes = {
    async 'GET /api/live/state'(u) {
      const pid = u.searchParams.get('projectId');
      const s = load(pid);
      return s ? snapshot(s) : { projectId: pid, status: 'none', steps: [], agents: {}, questions: [], cuts: [], marks: [] };
    },
    async 'GET /api/live/before'(u) {
      const s = load(u.searchParams.get('projectId'));
      return { p: s?.before || null };
    },
    async 'GET /api/live/answers'(u) {
      const pid = u.searchParams.get('projectId');
      const since = Number(u.searchParams.get('since') || 0);
      const waitSec = Math.min(60, Math.max(0, Number(u.searchParams.get('waitSec') || 0)));
      const pick = () => (load(pid)?.questions || []).filter((q) => q.status === 'answered' && (q.answer?.at || 0) > since);
      const t0 = Date.now();
      while (!pick().length && Date.now() - t0 < waitSec * 1000) await sleep(400);
      const qs = load(pid)?.questions || [];
      return {
        answered: pick().map((q) => ({ id: q.id, title: plain(q.title), timeSec: q.timeSec, answer: q.answer, option: plain(q.options.find((o) => o.key === q.answer.key)?.label) })),
        open: qs.filter((q) => q.status !== 'answered').map((q) => ({ id: q.id, title: plain(q.title), timeSec: q.timeSec, defaultKey: q.defaultKey })),
        now: Date.now(),
      };
    },
    async 'POST /api/live/plan'(d) {
      const pid = d.projectId;
      await readProject(pid);
      const old = load(pid);
      const s = d.reset === false && old ? old : fresh(pid);
      sessions.set(pid, s);
      s.title = txt(d.title || '', 80);
      s.status = 'running';
      s.startedAt = Date.now();
      s.summaryShown = false;
      s.before = (await readP(pid)) || s.before;
      if (Array.isArray(d.steps)) s.steps = d.steps.slice(0, 20).map(normStep);
      for (const a of Array.isArray(d.agents) ? d.agents.slice(0, 6) : []) agentOf(s, a.name, a);
      s.statusLine = txt(d.statusLine || '', 140);
      return { ok: true, sessionId: s.id, state: await push(s) };
    },
    async 'POST /api/live/step'(d) {
      const s = ensure(d.projectId);
      if (s.status !== 'running') { s.status = 'running'; }
      let st = s.steps.find((x) => x.id === d.stepId);
      if (!st) { st = normStep({ id: d.stepId || `s${s.steps.length + 1}`, label: d.label || d.step || '', agent: d.agent }, s.steps.length); s.steps.push(st); }
      if (d.label || d.step) st.label = txt(d.label || d.step, 120);
      if (d.detail !== undefined) st.detail = txt(d.detail, 200);
      if (d.agent) { st.agent = String(d.agent).slice(0, 24); agentOf(s, d.agent); }
      const status = STEP_STATUS.includes(d.status) ? d.status : d.phase === 'done' ? 'done' : d.phase === 'error' ? 'error' : 'active';
      if (status === 'active' && !st.startedAt) st.startedAt = Date.now();
      if (status === 'done' && st.status !== 'done') {
        st.doneAt = Date.now();
        if (st.range) s.marks.push({ id: `m-${newId()}`, timeSec: st.range.start, label: st.label, agent: st.agent });
      }
      st.status = status;
      if (d.range && Number.isFinite(Number(d.range.start))) st.range = { start: Number(d.range.start), end: Math.max(Number(d.range.start) + 0.1, Number(d.range.end) || 0), track: trackKey(d.range.track) };
      if (d.note) st.notes = [...st.notes, txt(d.note, 140)].slice(-4);
      if (d.statusLine !== undefined) s.statusLine = txt(d.statusLine, 140);
      if (st.agent) {
        const ag = agentOf(s, st.agent);
        ag.status = status === 'done' ? 'idle' : 'working';
        ag.task = st.label;
        if (d.cursor) ag.target = { timeSec: num(d.cursor.timeSec) ?? 0, track: trackKey(d.cursor.track) || 'V1', label: txt(d.cursor.label || '', 60) };
      }
      const focus = num(d.focusTimeSec);
      const { p } = await commitOps(s, d.ops, { agent: st.agent, focusTimeSec: focus });
      const inserts = (Array.isArray(d.inserts) ? d.inserts : d.insert ? [d.insert] : insertsFromOps(d.ops, p)).slice(0, 6);
      inserts.forEach((ins, i) => fx(s, {
        kind: 'insert', stepId: st.id, agent: st.agent, delay: i * 260,
        insert: { kind: ['broll', 'caption', 'effect', 'sound', 'clip', 'sticker'].includes(ins.kind) ? ins.kind : 'effect', track: trackKey(ins.track) || 'FX', timeSec: num(ins.timeSec) ?? 0, label: txt(ins.label || '', 60), assetId: sid(ins.assetId, ''), targetId: String(ins.targetId || '').slice(0, 48) },
      }));
      if (Number.isFinite(focus)) fx(s, { kind: 'focus', stepId: st.id, timeSec: focus });
      return { ok: true, step: st, state: await push(s, p) };
    },
    async 'POST /api/live/cursor'(d) {
      const s = ensure(d.projectId);
      const ag = agentOf(s, d.agent, { color: d.color, label: d.agentLabel });
      ag.target = { timeSec: num(d.timeSec) ?? 0, track: trackKey(d.track) || 'V1', label: txt(d.label || '', 60) };
      if (d.task !== undefined) ag.task = txt(d.task, 80);
      ag.status = ['idle', 'working', 'done'].includes(d.status) ? d.status : 'working';
      return { ok: true, agent: ag, state: await push(s) };
    },
    async 'POST /api/live/ask'(d) {
      const s = ensure(d.projectId);
      const options = (Array.isArray(d.options) ? d.options : []).slice(0, 4).map(normOption);
      if (options.length < 2) throw Error('format');
      const defaultKey = options.some((o) => o.key === d.defaultKey) ? d.defaultKey : options[0].key;
      const q = {
        id: sid(d.id, `q-${newId()}`), stepId: sid(d.stepId, ''), agent: String(d.agent || '').slice(0, 24),
        timeSec: num(d.timeSec) ?? 0, track: trackKey(d.track), title: txt(d.title || d.question || '', 120), detail: txt(d.detail || '', 240),
        options, defaultKey, recommendedKey: options.some((o) => o.key === d.recommendedKey) ? d.recommendedKey : defaultKey,
        appliedKey: d.alreadyApplied === false ? '' : defaultKey, status: 'open', answer: null, createdAt: Date.now(),
      };
      s.questions = [...s.questions.filter((x) => x.id !== q.id), q].slice(-20);
      const st = s.steps.find((x) => x.id === q.stepId);
      if (st && st.status !== 'done') st.status = 'waiting';
      fx(s, { kind: 'toast', tone: 'question', questionId: q.id, timeSec: q.timeSec, text: txt(d.toast || '', 120) || { zh: `${fmtTime(q.timeSec)}：${plain(q.title)}，請選擇`, en: `${fmtTime(q.timeSec)}: ${q.title?.en || plain(q.title)} - choose` } });
      return { ok: true, question: q, state: await push(s) };
    },
    async 'POST /api/live/answer'(d) {
      const s = load(d.projectId);
      const q = s?.questions.find((x) => x.id === d.questionId);
      if (!q) throw Error('missing');
      return answerQuestion(s, q, String(d.key || 'keep'), d.by === 'agent' ? 'agent' : 'user');
    },
    async 'POST /api/live/cuts'(d) {
      const s = ensure(d.projectId);
      const list = (Array.isArray(d.cuts) ? d.cuts : []).slice(0, 60);
      let p = null, added = [];
      if (d.apply === false) {
        for (const c of list) {
          const cut = { id: sid(c.id, `cut-${newId()}`), sourceId: String(c.sourceId || ''), srcStart: Number(c.srcStart), srcEnd: Number(c.srcEnd), track: Number(c.track) || 1, rate: Number(c.rate) || 1, edAt: Number(c.atSec) || 0, dur: Math.max(0, (Number(c.srcEnd) - Number(c.srcStart)) / (Number(c.rate) || 1)), reason: CUT_REASONS.includes(c.reason) ? c.reason : 'other', label: txt(c.label || '', 120), restored: false };
          if (!cut.sourceId || !(cut.srcEnd > cut.srcStart)) throw Error('range');
          s.cuts.push(cut); added.push(cut);
        }
      } else {
        // Cut from the end of the source backwards so earlier source ranges stay addressable.
        const ops = list.map((c) => ({ op: 'cutRange', ...c, label: txt(c.label || '', 120) })).sort((a, b) => (a.sourceId === b.sourceId ? b.srcStart - a.srcStart : 0));
        ({ p, added } = await commitOps(s, ops, { agent: d.agent, focusTimeSec: num(d.focusTimeSec) }));
      }
      added.forEach((c, i) => fx(s, { kind: 'cut', cutId: c.id, delay: i * 140 }));
      return { ok: true, cuts: added, state: await push(s, p) };
    },
    async 'POST /api/live/restore'(d) {
      const s = load(d.projectId);
      if (!s) throw Error('missing');
      const ids = d.all ? s.cuts.filter((c) => !c.restored).map((c) => c.id).reverse() : [d.cutId];
      const { p, restored } = await commitOps(s, ids.map((cutId) => ({ op: 'restoreCut', cutId })), { agent: '你' });
      return { ok: true, restored: restored.map((c) => c.id), state: await push(s, p) };
    },
    async 'POST /api/live/summary'(d) {
      const s = ensure(d.projectId);
      if (d.note !== undefined) s.summaryNote = txt(d.note, 200);
      if (d.overrides && typeof d.overrides === 'object') {
        for (const k of ['cuts', 'captionsAdded', 'effectsAdded', 'brollAdded', 'soundsAdded']) if (Number.isFinite(Number(d.overrides[k]))) s.summaryOverrides[k] = Number(d.overrides[k]);
      }
      if (d.done !== false) {
        s.status = s.questions.some((q) => q.status !== 'answered') ? 'waiting' : 'done';
        for (const st of s.steps) if (st.status === 'active') { st.status = 'done'; st.doneAt = Date.now(); }
        for (const a of Object.values(s.agents)) { a.status = 'done'; a.task = ''; }
      }
      s.summaryShown = true;
      if (d.statusLine !== undefined) s.statusLine = txt(d.statusLine, 140);
      const snap = await push(s);
      fx(s, { kind: 'summary' });
      return { ok: true, summary: snap.summary, state: snap };
    },
    async 'POST /api/live/toast'(d) {
      const s = ensure(d.projectId);
      fx(s, { kind: 'toast', tone: d.tone || 'info', text: txt(d.text || '', 120), timeSec: num(d.timeSec), questionId: sid(d.questionId, ''), cutId: sid(d.cutId, '') });
      return { ok: true };
    },
    async 'POST /api/live/reset'(d) {
      sessions.delete(d.projectId);
      await fsp.rm(fileOf(d.projectId), { force: true }).catch(() => {});
      broadcast('live-state', { projectId: d.projectId, status: 'none', steps: [], agents: {}, questions: [], cuts: [], marks: [] });
      return { ok: true };
    },
  };

  return {
    // Returns true when the request was handled.
    async handle(req, res, r, u, data) {
      if (!r.startsWith('/api/live/')) return false;
      const fn = routes[`${req.method} ${r}`];
      if (!fn) return false;
      const pid = req.method === 'GET' ? u.searchParams.get('projectId') : data?.projectId;
      if (!/^[a-zA-Z0-9_-]{3,80}$/.test(String(pid || ''))) throw Error('missing');
      json(res, await fn(req.method === 'GET' ? u : data || {}));
      return true;
    },
  };
}
