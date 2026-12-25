// Live AI theatre core: pure timeline operations shared by the server and the editor UI.
// Cuts are recorded by source range so a cut can be restored exactly, in any order.
import { placement, trackNo } from './edit-geometry.mjs';
import { lengthOf } from './model.mjs';

const EPS = 0.02;
const near = (a, b, eps = EPS) => Math.abs(Number(a) - Number(b)) <= eps;
const r3 = (n) => Math.round(Number(n) * 1000) / 1000;
const rateOf = (c, p) => Number(c?.clipSpeed) || Number(p?.speed) || 1;
const hasAt = (c) => Number.isFinite(c?.at);
export const CUT_REASONS = ['pause', 'noise', 'slip', 'repeat', 'other'];
export const AGENT_COLORS = ['#6a5cf6', '#0f9f95', '#e0890b'];

// Shift timed items when a range is inserted (delta > 0 at `from`) or removed ([from, overlapEnd]).
const shiftTimed = (list, key, endKey, from, delta, overlapEnd) => {
  const map = delta > 0
    ? (x) => (x >= from - 1e-6 ? x + delta : x)
    : (x) => (x <= from ? x : x >= overlapEnd ? x + delta : from);
  return (list || []).map((it) => {
    const st = Number(it[key]) || 0;
    const en = endKey === 'duration' ? st + (Number(it.duration) || 0) : Number(it[endKey]) || 0;
    if (delta > 0 && st < from - 1e-6) return it;
    const ns = map(st);
    const ne = Math.max(ns + 0.2, delta > 0 ? en + delta : map(en));
    return endKey === 'duration' ? { ...it, [key]: r3(ns), duration: r3(ne - ns) } : { ...it, [key]: r3(ns), [endKey]: r3(ne) };
  });
};

/** Edited-timeline second where a cut currently sits (for markers and seeking). */
export function cutPositionSec(p, cut) {
  if (!p?.clips?.length || !cut) return Number(cut?.edAt) || 0;
  const pl = placement(p);
  const a = pl.find((e) => e.clip.id === cut.sourceId && e.track === (cut.track || 1) && near(e.clip.end, cut.srcStart));
  if (a) return r3(a.at + a.duration);
  const b = pl.find((e) => e.clip.id === cut.sourceId && e.track === (cut.track || 1) && near(e.clip.start, cut.srcEnd));
  if (b) return r3(b.at);
  return Number(cut.edAt) || 0;
}

function cutRange(p, op, cutId) {
  const clips = p.clips || [];
  let idx = Number.isInteger(op.clipIndex) && clips[op.clipIndex] ? op.clipIndex : -1;
  const s0 = Number(op.srcStart), e0 = Number(op.srcEnd);
  if (!Number.isFinite(s0) || !Number.isFinite(e0) || e0 - s0 < 0.04) throw Error('range');
  if (idx < 0) idx = clips.findIndex((c) => c.id === op.sourceId && c.start < e0 - EPS && c.end > s0 + EPS);
  if (idx < 0) throw Error('range');
  const c = clips[idx];
  const fps = p.fps || 30;
  const s = Math.max(c.start, s0), e = Math.min(c.end, e0);
  const rate = rateOf(c, p);
  const pl = placement(p);
  const at = pl[idx].at;
  const edStart = r3(at + (s - c.start) / rate);
  const d = (e - s) / rate;
  const left = s - c.start >= 1 / fps ? { ...c, end: r3(s) } : null;
  const right = c.end - e >= 1 / fps
    ? { ...c, start: r3(e), uid: `${String(c.uid || 'clip').slice(0, 40)}-${cutId}`.slice(0, 64), ...(hasAt(c) ? { at: edStart } : {}) }
    : null;
  const nextClips = [];
  clips.forEach((x, i) => {
    if (i === idx) { if (left) nextClips.push(left); if (right) nextClips.push(right); return; }
    if (hasAt(x) && x.at >= edStart + d - 1e-6) nextClips.push({ ...x, at: r3(x.at - d) });
    else if (hasAt(x) && x.at > edStart) nextClips.push({ ...x, at: edStart });
    else nextClips.push(x);
  });
  const next = {
    ...p,
    clips: nextClips,
    layers: shiftTimed(p.layers, 'start', 'duration', edStart, -d, edStart + d),
    captionCues: shiftTimed(p.captionCues, 'start', 'end', edStart, -d, edStart + d),
    bookmarks: (p.bookmarks || []).map((b) => (b >= edStart + d ? r3(b - d) : b)),
  };
  const cut = {
    id: cutId,
    sourceId: c.id,
    srcStart: r3(s),
    srcEnd: r3(e),
    track: trackNo(c.track),
    rate,
    edAt: edStart,
    dur: r3(d),
    reason: CUT_REASONS.includes(op.reason) ? op.reason : 'other',
    label: op.label && typeof op.label === 'object' ? op.label : String(op.label || '').slice(0, 120),
    restored: false,
  };
  return { p: next, cut };
}

function restoreCut(p, cut) {
  const clips = [...(p.clips || [])];
  const pl = placement(p);
  const tr = cut.track || 1;
  const a = clips.findIndex((c, i) => c.id === cut.sourceId && pl[i].track === tr && near(c.end, cut.srcStart));
  const b = clips.findIndex((c, i) => c.id === cut.sourceId && pl[i].track === tr && near(c.start, cut.srcEnd));
  const rate = Number(cut.rate) || 1;
  const d = (cut.srcEnd - cut.srcStart) / rate;
  let pos;
  const touched = new Set();
  if (a >= 0) pos = pl[a].at + pl[a].duration;
  else if (b >= 0) pos = pl[b].at;
  else pos = Number(cut.edAt) || 0;
  pos = r3(pos);
  if (a >= 0 && b >= 0) {
    clips[a] = { ...clips[a], end: clips[b].end };
    touched.add(clips[a]);
    clips.splice(b, 1);
  } else if (a >= 0) {
    clips[a] = { ...clips[a], end: cut.srcEnd };
    touched.add(clips[a]);
  } else if (b >= 0) {
    clips[b] = { ...clips[b], start: cut.srcStart };
    touched.add(clips[b]);
  } else {
    const fresh = { id: cut.sourceId, start: cut.srcStart, end: cut.srcEnd, track: tr };
    const sameTrackUsesAt = clips.some((c, i) => pl[i].track === tr && hasAt(c));
    if (sameTrackUsesAt) fresh.at = pos;
    let ins = clips.length;
    for (let i = 0; i < clips.length; i++) if (pl[i].track === tr && pl[i].at >= pos - 1e-6) { ins = i; break; }
    clips.splice(ins, 0, fresh);
    touched.add(fresh);
  }
  const shifted = clips.map((x) => (!touched.has(x) && hasAt(x) && x.at >= pos - 1e-6 ? { ...x, at: r3(x.at + d) } : x));
  return {
    ...p,
    clips: shifted,
    layers: shiftTimed(p.layers, 'start', 'duration', pos, d),
    captionCues: shiftTimed(p.captionCues, 'start', 'end', pos, d),
    bookmarks: (p.bookmarks || []).map((bk) => (bk >= pos ? r3(bk + d) : bk)),
  };
}

const findClip = (p, op) => {
  if (typeof op.uid === 'string') return (p.clips || []).findIndex((c) => c.uid === op.uid);
  return Number.isInteger(op.index) && p.clips?.[op.index] ? op.index : -1;
};

/**
 * Apply a list of live-theatre ops to a project.
 * ctx.cuts is the session cut list (mutated), ctx.newId() returns unique ids.
 */
export function applyOps(p0, ops, ctx = {}) {
  let p = { ...p0 };
  const cuts = ctx.cuts || [];
  const newId = ctx.newId || (() => `x${Math.random().toString(36).slice(2, 8)}`);
  const added = [], restored = [];
  for (const op of Array.isArray(ops) ? ops.slice(0, 64) : []) {
    switch (op?.op) {
      case 'cutRange': {
        const id = typeof op.id === 'string' && /^[\w-]{2,40}$/.test(op.id) && !cuts.some((c) => c.id === op.id) ? op.id : `cut-${newId()}`;
        const res = cutRange(p, op, id);
        p = res.p;
        cuts.push(res.cut);
        added.push(res.cut);
        break;
      }
      case 'restoreCut': {
        const cut = cuts.find((c) => c.id === op.cutId);
        if (!cut || cut.restored) break;
        p = restoreCut(p, cut);
        cut.restored = true;
        restored.push(cut);
        break;
      }
      case 'addClip': {
        const clip = { ...(op.clip || {}) };
        const t = trackNo(clip.track || 1);
        clip.track = t;
        const clips = [...(p.clips || [])];
        if (Number.isInteger(op.index)) clips.splice(Math.max(0, Math.min(clips.length, op.index)), 0, clip); else clips.push(clip);
        const vt = Math.max(p.videoTracks || 1, t);
        p = { ...p, clips, videoTracks: vt, audioTracks: Math.max(p.audioTracks || 1, vt) };
        break;
      }
      case 'updateClip': {
        const i = findClip(p, op);
        if (i >= 0) p = { ...p, clips: p.clips.map((c, k) => (k === i ? { ...c, ...(op.patch || {}) } : c)) };
        break;
      }
      case 'removeClip': {
        const i = findClip(p, op);
        if (i >= 0) p = { ...p, clips: p.clips.filter((_, k) => k !== i) };
        break;
      }
      case 'addLayer':
        if (op.layer) p = { ...p, layers: [...(p.layers || []).filter((l) => l.id !== op.layer.id), op.layer] };
        break;
      case 'updateLayer':
        p = { ...p, layers: (p.layers || []).map((l) => (l.id === op.id ? { ...l, ...(op.patch || {}) } : l)) };
        break;
      case 'removeLayer':
        p = { ...p, layers: (p.layers || []).filter((l) => l.id !== op.id) };
        break;
      case 'addCue':
        if (op.cue) p = { ...p, captionCues: [...(p.captionCues || []).filter((c) => c.id !== op.cue.id), op.cue].sort((x, y) => x.start - y.start) };
        break;
      case 'updateCue':
        p = { ...p, captionCues: (p.captionCues || []).map((c) => (c.id === op.id ? { ...c, ...(op.patch || {}) } : c)) };
        break;
      case 'removeCue':
        p = { ...p, captionCues: (p.captionCues || []).filter((c) => c.id !== op.id) };
        break;
      case 'set':
        if (typeof op.key === 'string' && !['schema', 'clips'].includes(op.key)) p = { ...p, [op.key]: op.value };
        break;
      case 'patch':
        if (op.patch && typeof op.patch === 'object') p = { ...p, ...op.patch };
        break;
      default:
        break;
    }
  }
  return { p, added, restored };
}

const durOf = (p) => (p ? lengthOf(p) / (p.fps || 30) : 0);
const fxCount = (p) => (p?.layers || []).filter((l) => l.kind !== 'sfx' && l.kind !== 'caption').length;
const sfxCount = (p) => (p?.layers || []).filter((l) => l.kind === 'sfx').length;
const brollCount = (p) => placement(p || { clips: [] }).filter((e) => e.track >= 2).length;

/** Change summary derived from the before snapshot and the current project. */
export function computeSummary(before, cur, session) {
  const cuts = (session?.cuts || []).filter((c) => !c.restored);
  const qs = session?.questions || [];
  const base = {
    cuts: cuts.length,
    removedSec: r3(cuts.reduce((n, c) => n + (Number(c.dur) || 0), 0)),
    durationBefore: r3(durOf(before || cur)),
    durationAfter: r3(durOf(cur)),
    captionsAdded: Math.max(0, (cur?.captionCues?.length || 0) - (before?.captionCues?.length || 0)),
    effectsAdded: Math.max(0, fxCount(cur) - fxCount(before)),
    brollAdded: Math.max(0, brollCount(cur) - brollCount(before)),
    soundsAdded: Math.max(0, sfxCount(cur) - sfxCount(before)),
    questions: qs.length,
    openQuestions: qs.filter((q) => q.status !== 'answered').length,
  };
  return { ...base, ...(session?.summaryOverrides || {}), note: session?.summaryNote || '' };
}

export const fmtTime = (sec) => {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
};
