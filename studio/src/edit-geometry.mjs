import {canPlaceTimeSpansOnTrack} from './timeline/intervals.mjs';
import {curvedDuration,mapTimelineToSource,sliceSpeedCurve} from './speed-curve.mjs';
import {normalizeCrop,cropCss} from './crop.mjs';
import {sampleKeyframes,baseValuesForClip} from './keyframes.mjs';
const clamp = (v, a, b, fallback) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : fallback;
export const trackNo = v => Math.round(clamp(v, 1, 24, 1));
export const frameTime = (s,fps=30) => Math.round(Math.max(0, s) * fps) / fps;
export function placement(p) {
  const ends = new Map();
  return p.clips.map((c, idx) => {
    const track = trackNo(c.track);
    const at = Number.isFinite(c.at) ? c.at : ends.get(track) || 0;
    const rate = c.clipSpeed || p.speed || 1;
    const rawDur = Math.max(0.05, Number(c.end) - Number(c.start));
    const speedDur = c.speedCurve?.enabled ? curvedDuration(c.speedCurve, rawDur, rate) : rawDur / rate;
    const duration = Math.max(1/(p.fps||30), frameTime(speedDur, p.fps||30));
    ends.set(track, Math.max(ends.get(track) || 0, at + duration));
    return { clip:c, idx, track, at, duration, rate };
  });
}
export function clipTransform(c) {
  return {
    panX: clamp(c.panX, -200, 200, 0),
    panY: clamp(c.panY, -200, 200, 0),
    zoom: clamp(c.zoom, .1, 5, 1),
    scaleX: clamp(c.scaleX, .1, 5, 1),
    scaleY: clamp(c.scaleY, .1, 5, 1),
    rotate: clamp(c.rotate, -180, 180, 0),
    fit: c.fit === 'contain' ? 'contain' : 'cover',
    flipH: Boolean(c.flipH),
    flipV: Boolean(c.flipV),
    ...(normalizeCrop(c.crop) ? { crop: normalizeCrop(c.crop) } : {}),
  };
}
export function clipStyle(c, mediaRatio, canvasRatio) {
  const { panX, panY, zoom, scaleX, scaleY, rotate, fit, flipH, flipV, crop } = clipTransform(c);
  const ratio = (mediaRatio || canvasRatio) / canvasRatio;
  const wide = fit === 'cover' ? ratio >= 1 : ratio < 1;
  const rotCss = rotate ? ` rotate(${rotate}deg)` : '';
  const flipCss = `${flipH ? ' scaleX(-1)' : ''}${flipV ? ' scaleY(-1)' : ''}`;
  return `inset:auto;left:${50 + panX}%;top:${50 + panY}%;width:${100 * (wide ? ratio : 1) * zoom * scaleX}%;height:${100 * (wide ? 1 : 1 / ratio) * zoom * scaleY}%;transform:translate(-50%,-50%)${rotCss}${flipCss};object-fit:fill${crop ? `;clip-path:${cropCss(crop, Math.min(200, Number(c.borderRadius) || 0))}` : ''}${Number.isFinite(c.packStrength) ? `;opacity:${c.packStrength}` : ''}`;
}
export function freezePositions(p) {
  return placement(p).map(({clip, at, track}) => ({...clip, at, track}));
}
export function placeSound(p,layer,preferred=layer.track||'A1'){
 const fps=p.fps||30,n=trackNo(Number(preferred.slice(1))),start=Math.round(layer.start*fps),dur=Math.max(1,Math.round(layer.duration*fps));
 const occupied=[...(p.layers||[]).filter(l=>l.kind==='sfx'&&l.id!==layer.id).map(l=>({n:Number(l.track.slice(1)),at:l.start,d:l.duration})),...placement(p).filter(c=>!c.clip.detached).map(c=>({n:c.clip.audioTrack||c.track,at:c.at,d:c.duration}))];
 const insert=occupied.some(e=>e.n===n&&Math.round(e.at*fps)<start+dur&&start<Math.round((e.at+e.d)*fps));
 const count=Math.max(n,p.audioTracks||1,p.videoTracks||1,...occupied.map(e=>e.n));
 if(insert&&count>=24)return null;
 const layers=(p.layers||[]).filter(l=>l.id!==layer.id).map(l=>insert&&l.kind==='sfx'&&Number(l.track.slice(1))>=n?{...l,track:'A'+(Number(l.track.slice(1))+1)}:l);
 const clips=insert?p.clips.map(c=>{const a=c.audioTrack||c.track||1;return !c.detached&&a>=n?{...c,audioTrack:a+1}:c}):p.clips;
 return {...p,clips,layers:[...layers,{...layer,track:'A'+n}],audioTracks:count+Number(insert)};
}
export function dropPlan(p,track,at,duration,skip=-1) {
  const fps=p.fps||30,entries=placement(p),begin=Math.round(Math.max(0,at)*fps),end=begin+Math.max(1,Math.round(duration*fps));
  const elements=entries.filter(e=>e.track===track).map(e=>({id:String(e.idx),startTime:Math.round(e.at*fps),duration:Math.round(e.duration*fps)}));
  const insert=!canPlaceTimeSpansOnTrack({track:{elements},timeSpans:[{startTime:begin,duration:end-begin,excludeElementId:skip<0?undefined:String(skip)}]});
  const count=Math.max(p.videoTracks||1,...entries.map(e=>e.track),track);
  return {at:begin/fps,track:insert?track+1:track,insert,count:count+Number(insert),
    blocked:insert && Math.max(count,p.audioTracks||1)>=24};
}
export function dropClip(p,clip,track,at,skip=-1) {
  const plan=dropPlan(p,track,at,(clip.end-clip.start)/(clip.clipSpeed||p.speed||1),skip);
  if(plan.blocked)return null;
  const clips=freezePositions(p).map(c=>({...c,...(plan.insert&&c.track>track?{track:c.track+1}:{}),...(plan.insert&&c.audioTrack>track?{audioTrack:c.audioTrack+1}:{})}));
  const next={...clip,at:plan.at,track:plan.track};
  if(skip<0)clips.push(next);else clips[skip]=next;
  const layers=plan.insert?(p.layers||[]).map(l=>{
    const n=Number(/^A(\d+)$/.exec(l.track)?.[1]||0);
    return n>track?{...l,track:'A'+(n+1)}:l;
  }):p.layers;
  return {...p,clips,layers,videoTracks:plan.count,audioTracks:Math.max(plan.count,(p.audioTracks||1)+Number(plan.insert))};
}
export function freezeMediaAt(clip, relSec, rate = 1) {
  const srcDur = Math.max(0.05, Number(clip.end) - Number(clip.start));
  const mapped = mapTimelineToSource(clip.speedCurve, srcDur, relSec, rate);
  return Math.max(0, Math.min(clip.end - 0.02, clip.start + mapped.mediaOffset));
}
export function freezeClipVisuals(clip, relSec = 0) {
  const base = baseValuesForClip(clip);
  const kf = clip.keyframes?.enabled && Array.isArray(clip.keyframes.points) && clip.keyframes.points.length
    ? sampleKeyframes(clip.keyframes, relSec, base)
    : null;
  const z = kf ? kf.scale : (clip.zoom ?? 1);
  const sx = kf ? (z > 0.01 ? Math.round((kf.scaleX / z) * 100) / 100 : 1) : (clip.scaleX ?? 1);
  const sy = kf ? (z > 0.01 ? Math.round((kf.scaleY / z) * 100) / 100 : 1) : (clip.scaleY ?? 1);
  const out = {
    panX: kf ? kf.x : (clip.panX ?? 0),
    panY: kf ? kf.y : (clip.panY ?? 0),
    zoom: z,
    scaleX: sx,
    scaleY: sy,
    rotate: kf ? kf.rotate : (clip.rotate ?? 0),
    fit: clip.fit === 'contain' ? 'contain' : 'cover',
    flipH: Boolean(clip.flipH),
    flipV: Boolean(clip.flipV),
  };
  const crop = kf?.crop || clip.crop;
  if (normalizeCrop(crop)) out.crop = normalizeCrop(crop);
  if (clip.pin) out.pin = kf?.pin ? { ...clip.pin, q: kf.pin } : clip.pin;
  if (clip.shadow) out.shadow = clip.shadow;
  const br = kf ? kf.borderRadius : clip.borderRadius;
  if (Number.isFinite(Number(br)) && Number(br) > 0) out.borderRadius = Math.round(Number(br));
  const op = kf ? kf.opacity : clip.opacity;
  if (Number.isFinite(Number(op)) && Number(op) < 1) out.opacity = Math.round(Number(op) * 100) / 100;
  if (clip.blendMode && clip.blendMode !== 'normal') out.blendMode = clip.blendMode;
  if (clip.blend === 'screen') out.blend = 'screen';
  if (clip.adjust) out.adjust = clip.adjust;
  if (clip.look && clip.look !== 'clean') out.look = clip.look;
  if (clip.filter && clip.filter !== 'none' && clip.filter !== 'posterize-time') out.filter = clip.filter;
  if (clip.mockup) out.mockup = clip.mockup;
  return out;
}
export function splitClipForFreeze(clip, cutSrcSec, relSec) {
  const srcDur = Math.max(0.05, Number(clip.end) - Number(clip.start));
  const uCut = Math.max(0.01, Math.min(0.99, (cutSrcSec - clip.start) / srcDur));
  const left = { ...clip, end: cutSrcSec };
  const right = { ...clip, start: cutSrcSec };
  if (clip.speedCurve?.enabled) {
    left.speedCurve = sliceSpeedCurve(clip.speedCurve, 0, uCut);
    right.speedCurve = sliceSpeedCurve(clip.speedCurve, uCut, 1);
  }
  if (clip.keyframes?.enabled && Array.isArray(clip.keyframes.points) && clip.keyframes.points.length) {
    const base = baseValuesForClip(clip);
    const mid = sampleKeyframes(clip.keyframes, relSec, base);
    const mkPt = (t, s, id) => ({ id, t: Math.round(t * 100) / 100, ...s, ease: 'apple-out' });
    const lPts = clip.keyframes.points.filter((pt) => pt.t < relSec - 0.02);
    lPts.push(mkPt(relSec, mid, 'kf-fzl'));
    const rPts = [mkPt(0, mid, 'kf-fzr'), ...clip.keyframes.points.filter((pt) => pt.t > relSec + 0.02).map((pt) => ({ ...pt, t: Math.round((pt.t - relSec) * 100) / 100 }))];
    left.keyframes = { ...clip.keyframes, points: lPts };
    right.keyframes = { ...clip.keyframes, points: rPts };
  }
  return { left, right };
}
