import { placement, frameTime } from './edit-geometry.mjs';

export function estimateBpmFromBeats(beats = []) {
  if (!Array.isArray(beats) || beats.length < 3) return null;
  const diffs = [];
  for (let i = 1; i < beats.length; i++) {
    const d = Number(beats[i]) - Number(beats[i - 1]);
    if (d >= 0.25 && d <= 2.0) diffs.push(d);
  }
  if (!diffs.length) return null;
  diffs.sort((a, b) => a - b);
  const med = diffs[Math.floor(diffs.length / 2)];
  let bpm = 60 / med;
  while (bpm < 65) bpm *= 2;
  while (bpm > 175) bpm /= 2;
  return Math.round(bpm);
}

/**
 * Align or slice V1 timeline clips to detected beatMarkers.
 * @param {object} p - Current project document
 * @param {Array} media - Media catalog items with duration
 * @param {object} opts - { beatMarkers, everyBeat, mode, fps }
 */
export function autoCutClipsToBeats(p, media = [], opts = {}) {
  const fps = Math.max(1, Number(opts.fps || p?.fps || 30));
  const everyBeat = Math.max(1, Math.min(8, Number(opts.everyBeat) || 2));
  const mode = opts.mode === 'snap' ? 'snap' : 'cut';
  const rawBeats = (Array.isArray(opts.beatMarkers) && opts.beatMarkers.length ? opts.beatMarkers : p?.beatMarkers) || [];
  const beats = [...new Set(rawBeats.map((b) => Math.round(Number(b) * 100) / 100).filter((n) => Number.isFinite(n) && n > 0.08))]
    .sort((a, b) => a - b);

  if (beats.length < 2) {
    return { p, cutsApplied: 0, reason: 'no_beats' };
  }

  const assetsMap = new Map((media || []).map((m) => [m.id, m]));
  const entries = placement(p).filter((e) => (e.track || 1) === 1 && !e.clip.hidden).sort((a, b) => a.at - b.at);
  const otherClips = (p.clips || []).filter((c) => (c.track || 1) !== 1 || c.hidden);

  if (!entries.length) {
    return { p, cutsApplied: 0, reason: 'no_clips' };
  }

  const totalV1End = entries[entries.length - 1].at + entries[entries.length - 1].duration;
  // Extrapolate beat grid ticks when audio beat list ends before video timeline
  const workingBeats = [...beats];
  if (workingBeats.length >= 3 && workingBeats[workingBeats.length - 1] < totalV1End - 0.5) {
    const diffs = [];
    for (let i = 1; i < workingBeats.length; i++) {
      const d = workingBeats[i] - workingBeats[i - 1];
      if (d >= 0.2 && d <= 2.0) diffs.push(d);
    }
    diffs.sort((a, b) => a - b);
    const step = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 0.6;
    let t = workingBeats[workingBeats.length - 1] + step;
    while (t < totalV1End - 0.18 && workingBeats.length < 512) {
      workingBeats.push(Math.round(t * 100) / 100);
      t += step;
    }
  }

  const grid = [0];
  for (let i = 0; i < workingBeats.length; i++) {
    if (i % everyBeat === 0) {
      const t = frameTime(workingBeats[i], fps);
      if (t >= totalV1End - 0.18) break;
      if (t - grid[grid.length - 1] >= 0.25) grid.push(t);
    }
  }
  if (totalV1End - grid[grid.length - 1] >= 0.18) {
    grid.push(frameTime(totalV1End, fps));
  }

  if (grid.length < 2) {
    return { p, cutsApplied: 0, reason: 'no_intervals' };
  }

  if (mode === 'snap') {
    let cursor = 0;
    const snapped = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const asset = assetsMap.get(e.clip.id);
      const maxEnd = asset ? asset.duration : Math.max(e.clip.end, e.clip.start + 60);
      const rate = e.rate || 1;
      const desiredEnd = cursor + e.duration;
      let nearestBeat = desiredEnd;
      let bestDist = Infinity;
      for (const b of grid) {
        if (b <= cursor + 0.25) continue;
        const d = Math.abs(b - desiredEnd);
        if (d < bestDist) { bestDist = d; nearestBeat = b; }
      }
      const clampedDur = Math.max(0.25, Math.min((maxEnd - e.clip.start) / rate, nearestBeat - cursor));
      const newEnd = Math.min(maxEnd, frameTime(e.clip.start + clampedDur * rate, fps));
      snapped.push({
        ...e.clip,
        track: 1,
        at: frameTime(cursor, fps),
        end: newEnd,
      });
      cursor = frameTime(cursor + (newEnd - e.clip.start) / rate, fps);
    }
    return {
      p: { ...p, beatMarkers: beats, clips: [...snapped, ...otherClips] },
      cutsApplied: snapped.length,
      firstBeatSec: grid[1] ?? beats[0],
    };
  }

  const uidMake = (i) => `bc-${Date.now().toString(36).slice(-4)}-${i}`;
  const outClips = [];
  let cursor = 0;

  if (entries.length === 1) {
    const base = entries[0];
    const asset = assetsMap.get(base.clip.id);
    const maxMediaEnd = asset ? asset.duration : base.clip.end;
    const rate = base.rate || 1;
    let srcOffset = base.clip.start;
    for (let i = 0; i < grid.length - 1; i++) {
      const segDur = Math.max(0.25, grid[i + 1] - grid[i]);
      if (srcOffset + 0.25 > maxMediaEnd) break;
      const nextSrcEnd = Math.min(maxMediaEnd, srcOffset + segDur * rate);
      const actualDur = (nextSrcEnd - srcOffset) / rate;
      if (actualDur < 0.2) break;
      outClips.push({
        ...base.clip,
        uid: i === 0 && base.clip.uid ? base.clip.uid : uidMake(i),
        track: 1,
        at: frameTime(cursor, fps),
        start: Math.round(srcOffset * 1000) / 1000,
        end: Math.round(nextSrcEnd * 1000) / 1000,
        transition: 'cut',
      });
      cursor = frameTime(cursor + actualDur, fps);
      srcOffset = nextSrcEnd;
    }
  } else {
    const mediaCursor = new Map();
    for (let i = 0; i < grid.length - 1; i++) {
      const base = entries[i % entries.length];
      const asset = assetsMap.get(base.clip.id);
      const maxMediaEnd = asset ? asset.duration : base.clip.end;
      const rate = base.rate || 1;
      const segDur = Math.max(0.25, grid[i + 1] - grid[i]);
      const prevOff = mediaCursor.get(base.idx) ?? base.clip.start;
      const startAt = prevOff + 0.25 <= maxMediaEnd ? prevOff : base.clip.start;
      const nextEnd = Math.min(maxMediaEnd, startAt + segDur * rate);
      const actualDur = (nextEnd - startAt) / rate;
      if (actualDur < 0.2) continue;
      outClips.push({
        ...base.clip,
        uid: i < entries.length && base.clip.uid ? base.clip.uid : uidMake(i),
        track: 1,
        at: frameTime(cursor, fps),
        start: Math.round(startAt * 1000) / 1000,
        end: Math.round(nextEnd * 1000) / 1000,
        transition: 'cut',
      });
      mediaCursor.set(base.idx, nextEnd);
      cursor = frameTime(cursor + actualDur, fps);
    }
  }

  if (!outClips.length) {
    return { p, cutsApplied: 0, reason: 'clip_too_short' };
  }

  return {
    p: { ...p, beatMarkers: beats, clips: [...outClips, ...otherClips] },
    cutsApplied: outClips.length,
    firstBeatSec: grid[1] ?? beats[0],
  };
}
