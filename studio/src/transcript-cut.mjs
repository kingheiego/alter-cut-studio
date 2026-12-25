import { placement, frameTime } from './edit-geometry.mjs';

const trSeg = (lang, zh, en, ko, ja) => [zh, en, ko, ja][Number(lang) || 0] || zh;

export function buildTranscriptSegments(p, lang = 0) {
  const entries = placement(p).filter((e) => !e.clip.hidden).sort((a, b) => a.at - b.at);
  const totalDur = entries.reduce((m, e) => Math.max(m, e.at + e.duration), 0);
  const rawCues = Array.isArray(p?.captionCues)
    ? [...p.captionCues].filter((c) => Number(c.end) > Number(c.start)).sort((a, b) => Number(a.start) - Number(b.start))
    : [];

  if (!rawCues.length && entries.length) {
    // Fallback draft segments from timeline shots so text-cutting works even before full ASR captions
    const segs = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.duration <= 4.5) {
        segs.push({
          id: `draft-${i + 1}`,
          kind: 'draft',
          start: Math.round(e.at * 100) / 100,
          end: Math.round((e.at + e.duration) * 100) / 100,
          text: e.clip.text || `${trSeg(lang, '片段段落', 'Shot segment', '샷 구간', 'クリップ区間')} ${String(segs.length + 1).padStart(2, '0')}`,
          keep: true,
        });
      } else {
        let cur = e.at;
        while (cur < e.at + e.duration - 0.3) {
          const end = Math.min(e.at + e.duration, cur + 3.0);
          segs.push({
            id: `draft-${i + 1}-${segs.length + 1}`,
            kind: 'draft',
            start: Math.round(cur * 100) / 100,
            end: Math.round(end * 100) / 100,
            text: `${trSeg(lang, '片段段落', 'Shot segment', '샷 구간', 'クリップ区間')} ${String(segs.length + 1).padStart(2, '0')}`,
            keep: true,
          });
          cur = end;
        }
      }
    }
    return { rows: segs, totalDur, hasRealCaptions: false };
  }

  const rows = [];
  let cursor = 0;
  for (let i = 0; i < rawCues.length; i++) {
    const c = rawCues[i];
    const s = Math.max(cursor, Number(c.start) || 0);
    const e = Math.max(s + 0.15, Number(c.end) || s + 1);
    if (s - cursor >= 0.45) {
      rows.push({
        id: `sil-${i}-${Math.round(cursor * 100)}`,
        kind: 'silence',
        start: Math.round(cursor * 100) / 100,
        end: Math.round(s * 100) / 100,
        text: `[${trSeg(lang, '靜音停頓', 'Silence', '무음 구간', '無音')} ${(s - cursor).toFixed(1)}s]`,
        keep: true,
      });
    }
    rows.push({
      id: c.id || `cue-${i + 1}`,
      kind: 'cue',
      cue: c,
      start: Math.round(s * 100) / 100,
      end: Math.round(e * 100) / 100,
      text: String(c.text || ''),
      keep: true,
    });
    cursor = Math.max(cursor, e);
  }
  if (totalDur - cursor >= 0.5) {
    rows.push({
      id: `sil-end-${Math.round(cursor * 100)}`,
      kind: 'silence',
      start: Math.round(cursor * 100) / 100,
      end: Math.round(totalDur * 100) / 100,
      text: `[${trSeg(lang, '片尾靜音', 'Tail silence', '끝 무음', '末尾無音')} ${(totalDur - cursor).toFixed(1)}s]`,
      keep: true,
    });
  }
  return { rows, totalDur, hasRealCaptions: true };
}

export function applyTranscriptCut(p, rows = [], fps = 30) {
  const safeFps = Math.max(1, Number(fps || p?.fps || 30));
  const keptRows = (rows || []).filter((r) => r.keep && Number(r.end) > Number(r.start) + 0.05)
    .sort((a, b) => a.start - b.start);

  if (!keptRows.length) {
    return { p, origDur: 0, nextDur: 0, removedCount: 0, reason: 'nothing_kept' };
  }

  const entries = placement(p);
  const origDur = entries.reduce((m, e) => Math.max(m, e.at + e.duration), 0);
  const sortedRows = [...(rows || [])].filter((r) => Number(r.end) > Number(r.start) + 0.05).sort((a, b) => a.start - b.start);

  // Merge adjacent kept intervals while preserving natural micro-pauses (<0.46s) and leading/trailing frames
  const merged = [];
  for (const r of keptRows) {
    const prev = merged[merged.length - 1];
    const hasRemovedBetween = prev
      ? sortedRows.some((x) => !x.keep && x.end > prev.end + 0.02 && x.start < r.start - 0.02)
      : false;
    if (prev && (r.start <= prev.end + 0.05 || (!hasRemovedBetween && r.start - prev.end < 0.46))) {
      prev.end = Math.max(prev.end, r.end);
    } else {
      merged.push({ start: r.start, end: r.end });
    }
  }
  if (merged.length && sortedRows[0]?.keep && merged[0].start > 0 && merged[0].start < 0.45) {
    merged[0].start = 0;
  }
  const lastSorted = sortedRows[sortedRows.length - 1];
  if (merged.length && lastSorted?.keep && origDur - merged[merged.length - 1].end > 0 && origDur - merged[merged.length - 1].end < 0.5) {
    merged[merged.length - 1].end = origDur;
  }

  let newCursor = 0;
  const spans = merged.map((m) => {
    const dur = Math.max(0.1, m.end - m.start);
    const out = { oldStart: m.start, oldEnd: m.end, newStart: newCursor, dur };
    newCursor += dur;
    return out;
  });

  const nextClips = [];
  const uidSet = new Set();

  for (const e of entries) {
    const rate = e.rate || 1;
    for (let si = 0; si < spans.length; si++) {
      const sp = spans[si];
      const oStart = Math.max(e.at, sp.oldStart);
      const oEnd = Math.min(e.at + e.duration, sp.oldEnd);
      if (oEnd - oStart < 0.08) continue;
      const newAt = frameTime(sp.newStart + (oStart - sp.oldStart), safeFps);
      const newMediaStart = Math.round((e.clip.start + (oStart - e.at) * rate) * 1000) / 1000;
      const newMediaEnd = Math.round((e.clip.start + (oEnd - e.at) * rate) * 1000) / 1000;
      if (newMediaEnd - newMediaStart < 1 / safeFps) continue;
      let clipUid = e.clip.uid || `tc-${e.idx}-${si}`;
      while (uidSet.has(clipUid)) clipUid = `${clipUid}-${si}`;
      uidSet.add(clipUid);
      nextClips.push({
        ...e.clip,
        uid: clipUid,
        track: e.track,
        at: newAt,
        start: newMediaStart,
        end: newMediaEnd,
      });
    }
  }

  const mapTime = (t) => {
    for (const sp of spans) {
      if (t >= sp.oldStart - 0.02 && t <= sp.oldEnd + 0.02) {
        return sp.newStart + Math.max(0, Math.min(sp.dur, t - sp.oldStart));
      }
    }
    return null;
  };

  const nextCues = [];
  for (let i = 0; i < keptRows.length; i++) {
    const r = keptRows[i];
    if (r.kind === 'silence') continue;
    const text = String(r.text || '').trim();
    if (!text) continue;
    const ns = mapTime(r.start);
    const ne = mapTime(r.end);
    if (ns !== null && ne !== null && ne > ns + 0.08) {
      nextCues.push({
        ...(r.cue || {}),
        id: r.cue?.id || `tc-cue-${i + 1}`,
        start: Math.round(ns * 100) / 100,
        end: Math.round(ne * 100) / 100,
        text,
        style: r.cue?.style || p.captionStyle?.style || 'pill',
      });
    }
  }

  const nextLayers = [];
  for (const l of (p.layers || [])) {
    if (l.kind === 'sfx') {
      nextLayers.push({
        ...l,
        start: Math.min(Number(l.start) || 0, Math.max(0, newCursor - 0.3)),
        duration: Math.max(0.4, Math.min(Number(l.duration) || newCursor, Math.max(0.4, newCursor))),
      });
      continue;
    }
    const ns = mapTime(Number(l.start) || 0);
    if (ns !== null) {
      nextLayers.push({ ...l, start: Math.round(ns * 100) / 100 });
    }
  }

  const removedCount = (rows || []).filter((r) => !r.keep).length;
  return {
    p: {
      ...p,
      clips: nextClips.length ? nextClips : p.clips,
      captionCues: nextCues,
      layers: nextLayers,
    },
    origDur: Math.round(origDur * 10) / 10,
    nextDur: Math.round(newCursor * 10) / 10,
    removedCount,
  };
}
