import { canvasSize, clipSpeedOf, lengthOf } from './model.mjs';
import { placement } from './edit-geometry.mjs';
import { createLayerFromDrag } from './drag-bus.mjs';
import { buildLiveStageHtml } from './stage.mjs';
import { mediaSlotSpec } from './presets-taxonomy.mjs';

const originBase = () => (typeof window !== 'undefined' && window.location ? window.location.origin : '');

/** Compute a clean 2.4s-3.0s preview window anchored right at the current playhead. */
export function computePreviewWindow(p, curTime = 0, isTransitionKind = false, itemDuration = 3.0) {
  const fps = p?.fps || 30;
  const totalDur = Math.max(0, lengthOf(p || { clips: [] }) / fps);
  const loopDur = isTransitionKind
    ? 2.4
    : Math.max(1.8, Math.min(3.2, Number(itemDuration) || 3.0));
  const raw = Math.max(0, Number(curTime) || 0);
  const anchor = totalDur > 0 && raw > Math.max(0, totalDur - 0.8)
    ? Math.max(0, totalDur - loopDur)
    : raw;
  return {
    t0: Math.round(anchor * 100) / 100,
    loopDur: Math.round(loopDur * 100) / 100,
    isTransitionKind,
  };
}

/** Extract a non-destructive 0..loopDur timeline slice from project p starting at t0. */
export function sliceProjectForCardPreview(p, t0, loopDur, media = [], isTransitionKind = false) {
  const safeP = p || { clips: [] };
  const entries = placement(safeP);
  const tEnd = t0 + loopDur;

  const overlapping = entries.filter((e) => e.at < tEnd && (e.at + e.duration) > t0);
  let slicedClips = [];

  if (overlapping.length > 0) {
    slicedClips = overlapping.map((e, idx) => {
      const rate = clipSpeedOf(e.clip, safeP);
      const visStart = Math.max(t0, e.at);
      const visEnd = Math.min(tEnd, e.at + e.duration);
      const srcOffset = Math.max(0, visStart - e.at) * rate;
      const srcSpan = Math.max(0.2, visEnd - visStart) * rate;
      return {
        ...e.clip,
        uid: e.clip.uid || `prev-${idx}`,
        track: e.track,
        at: Math.max(0, Math.round((visStart - t0) * 1000) / 1000),
        start: Math.round(((Number(e.clip.start) || 0) + srcOffset) * 1000) / 1000,
        end: Math.round(((Number(e.clip.start) || 0) + srcOffset + srcSpan) * 1000) / 1000,
        muted: true,
      };
    });
  } else if (entries.length > 0) {
    const nearest = entries[entries.length - 1];
    const rate = clipSpeedOf(nearest.clip, safeP);
    const maxSpan = Math.min(loopDur, nearest.duration);
    const startSec = Number(nearest.clip.start) || 0;
    slicedClips = [
      {
        ...nearest.clip,
        uid: 'prev-0',
        track: 1,
        at: 0,
        start: startSec,
        end: Math.round((startSec + maxSpan * rate) * 1000) / 1000,
        muted: true,
      },
    ];
  } else {
    const fallbackId = media.find((m) => m.id)?.id || 'talk';
    slicedClips = [
      {
        id: fallbackId,
        uid: 'prev-fallback',
        track: 1,
        at: 0,
        start: 0,
        end: loopDur,
        fit: 'cover',
        muted: true,
      },
    ];
  }

  // Ensure transition / matte / seam cards always have a mid-preview cut at 1.2s using user footage.
  const mainTrack = slicedClips.filter((c) => (c.track || 1) === 1);
  if (isTransitionKind && mainTrack.length < 2 && slicedClips.length > 0) {
    const first = mainTrack[0] || slicedClips[0];
    const cutAt = Math.round((loopDur * 0.5) * 1000) / 1000;
    const rate = clipSpeedOf(first, safeP);
    const firstStart = Number(first.start) || 0;
    const firstMid = Math.round((firstStart + cutAt * rate) * 1000) / 1000;
    const nextEntry = entries.find((e) => e.at > t0 && e.clip.id !== first.id);
    const second = nextEntry
      ? {
          ...nextEntry.clip,
          uid: 'prev-cut-b',
          track: 1,
          at: cutAt,
          start: Number(nextEntry.clip.start) || 0,
          end: Math.round(((Number(nextEntry.clip.start) || 0) + (loopDur - cutAt) * clipSpeedOf(nextEntry.clip, safeP)) * 1000) / 1000,
          muted: true,
        }
      : {
          ...first,
          uid: 'prev-cut-b',
          track: 1,
          at: cutAt,
          start: firstMid,
          end: Math.max(firstMid + 0.5, Number(first.end) || (firstMid + cutAt)),
          muted: true,
        };
    slicedClips = [
      { ...first, track: 1, at: 0, start: firstStart, end: Math.max(firstStart + 0.4, firstMid), muted: true },
      second,
      ...slicedClips.filter((c) => (c.track || 1) > 1),
    ];
  }

  const slicedCues = (safeP.captionCues || [])
    .filter((c) => Number(c.end) > t0 && Number(c.start) < tEnd)
    .map((c) => ({
      ...c,
      start: Math.max(0, Math.round((Number(c.start) - t0) * 100) / 100),
      end: Math.min(loopDur, Math.round((Number(c.end) - t0) * 100) / 100),
    }))
    .filter((c) => c.end > c.start);

  return {
    ...safeP,
    clips: slicedClips,
    layers: [],
    captionCues: slicedCues,
    muted: true,
  };
}

/** Build a live non-destructive preview stage document for any effect, look, mockup, or extra pack card. */
export async function buildCardLivePreview({
  p,
  curTime = 0,
  media = [],
  urls = {},
  ratios = {},
  item = null,
  packItem = null,
}) {
  const kind = packItem ? packItem.kind : (item?.treatment || item?.kind || 'fx');
  const isTransitionKind = ['transition', 'matte', 'seam'].includes(kind) || Boolean(packItem?.reveal);
  let { t0, loopDur } = computePreviewWindow(p, curTime, isTransitionKind, packItem?.duration || item?.duration || 3.0);
  if(packItem?.reveal){
    const entries=placement(p);
    const cuts=entries.filter(b=>b.track===1&&entries.some(a=>a.track===1&&a.idx!==b.idx&&Math.abs(a.at+a.duration-b.at)<.017));
    const nearest=cuts.sort((a,b)=>Math.abs(a.at-curTime)-Math.abs(b.at-curTime))[0];
    if(nearest&&Math.abs(nearest.at-curTime)<loopDur){
      t0=Math.max(0,nearest.at-loopDur/2);
      loopDur=Math.min(loopDur,nearest.at+nearest.duration-t0);
    }
  }
  const slicedP = sliceProjectForCardPreview(p, t0, loopDur, media, isTransitionKind);
  const baseOrigin = originBase();
  const extraUrls = {};
  let finalP = slicedP;

  if (packItem) {
    extraUrls[packItem.id] = `${baseOrigin}/extra/${packItem.id}/asset`;
    if (packItem.kind === 'lut') {
      finalP = {
        ...slicedP,
        clips: slicedP.clips.map((c) => ({ ...c, look: 'warm', filter: 'film-stock' })),
      };
    } else {
      const entries=placement(slicedP);
      const cut=packItem.reveal&&entries.find(b=>entries.some(a=>a.idx!==b.idx&&a.track===b.track&&Math.abs(a.at+a.duration-b.at)<.017));
      const cutAt = cut ? cut.at : isTransitionKind ? Math.round((loopDur * 0.5) * 100) / 100 : 0;
      const clipIndex = cut ? cut.idx : isTransitionKind ? Math.min(1, Math.max(0, slicedP.clips.length - 1)) : 0;
      const res = await fetch('/api/extra-packs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p: slicedP, assetId: packItem.id, at: cutAt, clipIndex }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.p) {
        throw new Error(data?.error || '未能產生實片預覽');
      }
      finalP = {
        ...data.p,
        clips: (data.p.clips || []).map((c) => ({ ...c, muted: true })),
        muted: packItem.kind === 'sound' ? false : true,
      };
    }
  } else if (item) {
    if (kind === 'filter') {
      finalP = {
        ...slicedP,
        clips: slicedP.clips.map((c) => ({ ...c, filter: item.presetId })),
      };
    } else if (kind === 'transition') {
      finalP = {
        ...slicedP,
        clips: slicedP.clips.map((c, idx) => (idx === 1 ? { ...c, transition: item.presetId } : c)),
      };
    } else if (kind === 'personal' || ['overlay', 'seam', 'lut'].includes(item.treatment)) {
      const treatment = item.treatment || 'overlay';
      if (treatment === 'lut') {
        finalP = {
          ...slicedP,
          clips: slicedP.clips.map((c) => ({ ...c, look: 'warm', filter: 'film-stock' })),
        };
      } else {
        extraUrls[item.presetId] = `${baseOrigin}/personal/${item.presetId}`;
        finalP = {
          ...slicedP,
          clips: [
            ...slicedP.clips,
            {
              id: item.presetId,
              uid: 'prev-personal',
              track: 2,
              at: 0,
              start: 0,
              end: Math.min(loopDur, Number(item.duration) || loopDur),
              blend: 'screen',
              muted: true,
            },
          ],
          videoTracks: Math.max(2, slicedP.videoTracks || 1),
        };
      }
    } else {
      const layer = createLayerFromDrag({ ...item, duration: loopDur }, 0);
      const mainIds = slicedP.clips.map((c) => c.id).filter(Boolean);
      const spec = mediaSlotSpec?.[item.presetId];
      if ((spec || layer.props?.mockup) && !(layer.props?.slotMedia?.length)) {
        const pool = [...new Set([...mainIds, ...(p?.clips || []).map((c) => c.id).filter(Boolean)])];
        const needed = Math.max(1, Number(spec?.defaultCount) || 1);
        const filled = Array.from({ length: needed }, (_, i) => pool[i % Math.max(1, pool.length)] || 'talk');
        layer.props = {
          ...layer.props,
          slotMedia: filled,
          ...(layer.props?.mockup ? { mockup: { ...layer.props.mockup, mediaId: filled[0] || mainIds[0] || 'talk' } } : {}),
        };
      }
      finalP = { ...slicedP, layers: [layer] };
    }
  }

  const personUrls = {};
  for (const c of p?.clips || []) {
    if (c.person) personUrls[c.id] = `${baseOrigin}/fxmedia/${c.person}`;
  }
  const mergedUrls = { ...urls, ...extraUrls };
  for (const c of finalP.clips || []) {
    if (!mergedUrls[c.id] && c.id) {
      mergedUrls[c.id] = c.id.startsWith('pack-')
        ? `${baseOrigin}/extra/${c.id}/asset`
        : c.id.startsWith('local-')
          ? `${baseOrigin}/personal/${c.id}`
          : `${baseOrigin}/showcase-media/${c.id}.mp4`;
    }
  }

  const [w, h] = canvasSize(finalP);
  const html = buildLiveStageHtml(finalP, mergedUrls, personUrls, ratios);
  return {
    html,
    startSec: t0,
    duration: loopDur,
    aspect: `${w} / ${h}`,
    isTransitionKind,
  };
}
