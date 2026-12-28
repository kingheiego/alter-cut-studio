// Screen-kit scene builder: one implementation shared by the live stage iframe and
// the HyperFrames export so the preview and the MP4 match. Pure string output,
// every animation is a seekable GSAP tween on the composition timeline `tl`.
import { recordingPieces, tlToSrc, spanToTl, smoothCursor } from './screen-kit.mjs';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f2 = (n) => Math.round(n * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const J = JSON.stringify;

export const WALLPAPERS = {
  aurora: 'radial-gradient(120% 90% at 12% 10%,#7c3aed 0%,transparent 55%),radial-gradient(110% 90% at 90% 20%,#06b6d4 0%,transparent 55%),radial-gradient(120% 120% at 60% 110%,#f472b6 0%,transparent 60%),#0f172a',
  dusk: 'radial-gradient(90% 80% at 80% 0%,#fb923c 0%,transparent 60%),radial-gradient(120% 100% at 0% 100%,#6d28d9 0%,transparent 65%),linear-gradient(160deg,#1e1b4b,#312e81)',
  mint: 'radial-gradient(100% 80% at 0% 0%,#a7f3d0 0%,transparent 60%),radial-gradient(100% 90% at 100% 100%,#bae6fd 0%,transparent 60%),#ecfeff',
  graphite: 'radial-gradient(90% 70% at 50% 0%,#3f3f46 0%,transparent 70%),linear-gradient(180deg,#18181b,#09090b)',
  sunset: 'linear-gradient(135deg,#f59e0b 0%,#ef4444 45%,#be185d 100%)',
  ocean: 'radial-gradient(110% 90% at 100% 0%,#38bdf8 0%,transparent 60%),linear-gradient(200deg,#1d4ed8,#0c4a6e)',
  paper: 'radial-gradient(80% 70% at 20% 10%,#fff7ed 0%,transparent 70%),linear-gradient(180deg,#f5f5f4,#e7e5e4)',
  blueprint: 'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px) 0 0/32px 32px,linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px) 0 0/32px 32px,linear-gradient(180deg,#1e3a8a,#172554)',
};

export function backgroundCss(fr) {
  if (fr.source === 'gradient') return `linear-gradient(${fr.angle}deg,${fr.from},${fr.to})`;
  if (fr.source === 'solid') return fr.color;
  if (fr.source === 'wallpaper') return WALLPAPERS[fr.wallpaper] || WALLPAPERS.aurora;
  if (fr.source === 'none') return '#000';
  return '#0b0b12';
}

// Geometry of the screen frame inside a w x h canvas (px).
export function frameLayout(sk, w, h) {
  const fr = sk.frame, pad = fr.pad;
  const ax = (w * pad.l) / 100, ay = (h * pad.t) / 100;
  const aw = Math.max(16, w * (1 - (pad.l + pad.r) / 100)), ah = Math.max(16, h * (1 - (pad.t + pad.b) / 100));
  const rr = (sk.recW || 16) / (sk.recH || 9);
  let fx, fy, fw, fh, pw, ph, px = 0, py = 0;
  if (fr.fit === 'crop') {
    fx = ax; fy = ay; fw = aw; fh = ah;
    if (aw / ah > rr) { pw = aw; ph = aw / rr; } else { ph = ah; pw = ah * rr; }
    px = clamp(fw / 2 - (fr.focusX / 100) * pw, fw - pw, 0);
    py = clamp(fh / 2 - (fr.focusY / 100) * ph, fh - ph, 0);
  } else {
    if (aw / ah > rr) { fh = ah; fw = ah * rr; } else { fw = aw; fh = aw / rr; }
    fx = ax + (aw - fw) / 2; fy = ay + (ah - fh) / 2; pw = fw; ph = fh;
  }
  const radius = (Math.min(w, h) * fr.radius) / 100;
  return { fx, fy, fw, fh, pw, ph, px, py, radius };
}

export function cameraLayout(cam, w, h) {
  const base = (Math.min(w, h) * cam.size) / 100;
  const [aw, ah] = cam.shape === 'circle' || cam.shape === 'square' ? [1, 1] : cam.aspect.split(':').map(Number);
  const ar = aw / ah;
  const bw = base * Math.sqrt(ar), bh = base / Math.sqrt(ar);
  const m = (Math.min(w, h) * cam.margin) / 100;
  let cx, cy;
  if (cam.corner === 'custom') { cx = (cam.x / 100) * w; cy = (cam.y / 100) * h; }
  else {
    cx = cam.corner.includes('l') ? m + bw / 2 : w - m - bw / 2;
    cy = cam.corner.includes('t') ? m + bh / 2 : h - m - bh / 2;
  }
  cx = clamp(cx, bw / 2, w - bw / 2); cy = clamp(cy, bh / 2, h - bh / 2);
  const radius = cam.shape === 'circle' ? '50%' : `${f2(Math.min(bw, bh) * (cam.shape === 'rounded' ? 0.22 : 0.05))}px`;
  const cr = cam.ratio || 16 / 9;
  let vw, vh;
  if (cr > bw / bh) { vh = bh; vw = bh * cr; } else { vw = bw; vh = bw / cr; }
  vw *= cam.cropZoom; vh *= cam.cropZoom;
  const vx = clamp(bw / 2 - (cam.cropX / 100) * vw, bw - vw, 0), vy = clamp(bh / 2 - (cam.cropY / 100) * vh, bh - vh, 0);
  return { cx, cy, bw, bh, radius, vw, vh, vx, vy, left: cx - bw / 2, top: cy - bh / 2 };
}

// Zoom regions mapped to the timeline, with chaining when two regions are close.
export function zoomPlan(sk, pieces) {
  const list = [];
  for (const z of sk.zooms) {
    const span = spanToTl(pieces, z.start, z.end);
    if (span) list.push({ ...z, a: span[0], b: span[1] });
  }
  list.sort((a, b) => a.a - b.a);
  for (let i = 0; i < list.length; i++) {
    const z = list[i], next = list[i + 1];
    const len = z.b - z.a;
    z.ein = Math.min(z.easeIn, len * 0.45); z.eout = Math.min(z.easeOut, len * 0.45);
    z.chainNext = !!next && next.a <= z.b + 0.35;
  }
  return list;
}
// In crop mode the recording is already enlarged to fill the frame; scale the zoom relative to
// the full-width view so a 2x region looks the same in 16:9 and 9:16.
const effScale = (z, L) => (L.pw > L.fw * 1.05 ? Math.max(1.2, (z.scale * L.fw) / L.pw) : z.scale);
export const zoomTarget = (z, L) => {
  const s = Math.max(1, effScale(z, L));
  const tx = clamp(L.fw / 2 - L.px - s * (z.x / 100) * L.pw, L.fw - L.px - s * L.pw, -L.px);
  const ty = clamp(L.fh / 2 - L.py - s * (z.y / 100) * L.ph, L.fh - L.py - s * L.ph, -L.py);
  return { scale: s, x: f2(tx), y: f2(ty) };
};
const IDENT = { scale: 1, x: 0, y: 0 };
const tilt = (z) => ({ flat: { rotationY: 0, rotationX: 0 }, left: { rotationY: 9, rotationX: 0 }, right: { rotationY: -9, rotationX: 0 }, up: { rotationY: 0, rotationX: 8 } })[z?.tilt || 'flat'];
// power3.inOut, same curve GSAP uses, for UI-side state estimates.
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// Keyframe segments [t0, t1, from, to, zoom] used both for tweens and for UI estimates.
export function zoomSegments(plan, L) {
  const segs = [];
  let prev = null, prevEnd = 0;
  for (let i = 0; i < plan.length; i++) {
    const z = plan[i], to = zoomTarget(z, L);
    const from = prev ? zoomTarget(prev, L) : IDENT;
    const t0 = prev ? Math.max(prevEnd, Math.min(z.a, prev.b - z.ein)) : z.a;
    segs.push({ t0, t1: t0 + z.ein, from, to, z, fromZ: prev });
    if (z.chainNext) { prev = z; prevEnd = t0 + z.ein; continue; }
    segs.push({ t0: z.b - z.eout, t1: z.b, from: to, to: IDENT, z: null, fromZ: z });
    prev = null; prevEnd = z.b;
  }
  return segs;
}
export function zoomStateAt(segs, t) {
  let st = IDENT;
  for (const s of segs) {
    if (t < s.t0) break;
    if (t >= s.t1) { st = s.to; continue; }
    const k = ease((t - s.t0) / Math.max(1e-3, s.t1 - s.t0));
    return { scale: s.from.scale + (s.to.scale - s.from.scale) * k, x: s.from.x + (s.to.x - s.from.x) * k, y: s.from.y + (s.to.y - s.from.y) * k };
  }
  return st;
}

function sampleAt(sm, s) {
  if (!sm.length) return null;
  if (s <= sm[0][0]) return sm[0];
  if (s >= sm.at(-1)[0]) return sm.at(-1);
  let lo = 0, hi = sm.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sm[mid][0] <= s) lo = mid; else hi = mid; }
  const a = sm[lo], b = sm[hi], k = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
  return [s, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

const CURSOR_SVG = (color) => `<svg viewBox="0 0 24 32" width="100%" height="100%" style="display:block;overflow:visible"><path d="M2 2 L2 25 L8.2 19.6 L12.4 29.4 L16.6 27.6 L12.6 18 L21 18 Z" fill="${color}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;

function clickHtml(c, i, L) {
  const s = (L.fw * c.size) / 100, x = (c.x / 100) * L.pw, y = (c.y / 100) * L.ph;
  const id = `sk-ck-${i}`;
  const base = `position:absolute;left:${f2(x)}px;top:${f2(y)}px;width:0;height:0;visibility:hidden;pointer-events:none`;
  if (c.style === 'spotlight') {
    return `<div id="${id}" style="position:absolute;left:0;top:0;width:${f2(L.pw)}px;height:${f2(L.ph)}px;visibility:hidden;pointer-events:none;background:radial-gradient(circle at ${f2(x)}px ${f2(y)}px,transparent ${f2(s * 0.9)}px,rgba(2,6,23,.62) ${f2(s * 1.6)}px)"></div>`;
  }
  const ring = (k, extra = '') => `<i class="sk-r${k}" style="position:absolute;left:${f2(-s / 2)}px;top:${f2(-s / 2)}px;width:${f2(s)}px;height:${f2(s)}px;border-radius:50%;${extra}"></i>`;
  if (c.style === 'ripple') return `<div id="${id}" style="${base}">${ring(0, `background:${c.color};opacity:.35`)}${ring(1, `border:${f2(Math.max(2, s * 0.08))}px solid ${c.color}`)}</div>`;
  if (c.style === 'rings') return `<div id="${id}" style="${base}">${[0, 1, 2].map((k) => ring(k, `border:${f2(Math.max(2, s * 0.05))}px solid ${c.color}`)).join('')}</div>`;
  // burst: eight rays plus a core dot
  const rays = Array.from({ length: 8 }, (_, k) => `<i class="sk-ray" style="position:absolute;left:0;top:${f2(-s * 0.04)}px;width:${f2(s * 0.34)}px;height:${f2(s * 0.08)}px;border-radius:${f2(s)}px;background:${c.color};transform-origin:0 50%;transform:rotate(${k * 45}deg) translateX(${f2(s * 0.18)}px)"></i>`).join('');
  return `<div id="${id}" style="${base}">${rays}${ring(9, `width:${f2(s * 0.3)}px;height:${f2(s * 0.3)}px;left:${f2(-s * 0.15)}px;top:${f2(-s * 0.15)}px;background:${c.color}`)}</div>`;
}
function clickTweens(c, i, t) {
  const id = `#sk-ck-${i}`, d = c.duration, o = c.opacity;
  const out = [`tl.set('${id}',{visibility:'visible'},${f2(t)});tl.set('${id}',{visibility:'hidden'},${f2(t + d)});`];
  if (c.style === 'spotlight') out.push(`tl.fromTo('${id}',{opacity:0},{opacity:${o},duration:${f2(d * 0.25)},ease:'power2.out',immediateRender:false},${f2(t)});tl.to('${id}',{opacity:0,duration:${f2(d * 0.35)},ease:'power2.in'},${f2(t + d * 0.65)});`);
  if (c.style === 'ripple') out.push(`tl.fromTo('${id} .sk-r1',{scale:.25,opacity:${o}},{scale:1.7,opacity:0,duration:${f2(d)},ease:'power2.out',immediateRender:false},${f2(t)});tl.fromTo('${id} .sk-r0',{scale:.5,opacity:${f2(o * 0.5)}},{scale:.9,opacity:0,duration:${f2(d * 0.7)},ease:'power1.out',immediateRender:false},${f2(t)});`);
  if (c.style === 'rings') out.push([0, 1, 2].map((k) => `tl.fromTo('${id} .sk-r${k}',{scale:.2,opacity:${o}},{scale:${1.1 + k * 0.45},opacity:0,duration:${f2(d * 0.8)},ease:'power2.out',immediateRender:false},${f2(t + k * d * 0.12)});`).join(''));
  if (c.style === 'burst') out.push(`tl.fromTo('${id} .sk-ray',{scaleX:.2,opacity:${o}},{scaleX:1.25,opacity:0,duration:${f2(d * 0.8)},ease:'expo.out',immediateRender:false},${f2(t)});tl.fromTo('${id} .sk-r9',{scale:1.6,opacity:${o}},{scale:.6,opacity:0,duration:${f2(d * 0.5)},ease:'power2.out',immediateRender:false},${f2(t)});`);
  return out.join('');
}

function annotationHtml(a, i, L, ctx) {
  const x = (a.x / 100) * L.pw, y = (a.y / 100) * L.ph, wpx = (a.w / 100) * L.pw, hpx = (a.h / 100) * L.ph;
  const id = `sk-an-${i}`, vis = 'visibility:hidden;pointer-events:none';
  if (a.kind === 'text') {
    const fs = (a.fontSize / 100) * L.ph;
    return `<div id="${id}" style="position:absolute;left:${f2(x)}px;top:${f2(y)}px;max-width:${f2(Math.max(wpx, fs * 6))}px;${vis};padding:${f2(fs * 0.45)}px ${f2(fs * 0.7)}px;border-radius:${f2(fs * 0.55)}px;background:${a.bg};color:${a.color};font:600 ${f2(fs)}px/1.25 AlterInter,'PingFang TC','Noto Sans TC',sans-serif;box-shadow:0 ${f2(fs * 0.3)}px ${f2(fs * 1.1)}px rgba(0,0,0,.28);white-space:pre-wrap">${esc(a.text || ' ')}</div>`;
  }
  if (a.kind === 'arrow') {
    const x2 = (a.x2 / 100) * L.pw, y2 = (a.y2 / 100) * L.ph, sw = Math.max(3, L.ph * 0.008);
    const ang = Math.atan2(y2 - y, x2 - x), hl = sw * 4.2;
    const p1 = [x2 - hl * Math.cos(ang - 0.45), y2 - hl * Math.sin(ang - 0.45)], p2 = [x2 - hl * Math.cos(ang + 0.45), y2 - hl * Math.sin(ang + 0.45)];
    const len = Math.hypot(x2 - x, y2 - y);
    return `<svg id="${id}" width="${f2(L.pw)}" height="${f2(L.ph)}" style="position:absolute;left:0;top:0;overflow:visible;${vis}"><path class="sk-shaft" d="M${f2(x)} ${f2(y)} L${f2(x2 - Math.cos(ang) * hl * 0.6)} ${f2(y2 - Math.sin(ang) * hl * 0.6)}" stroke="${a.color}" stroke-width="${f2(sw)}" stroke-linecap="round" fill="none" stroke-dasharray="${f2(len)}" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))"/><path class="sk-head" d="M${f2(x2)} ${f2(y2)} L${f2(p1[0])} ${f2(p1[1])} L${f2(p2[0])} ${f2(p2[1])} Z" fill="${a.color}" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))"/></svg>`;
  }
  if (a.kind === 'image') {
    const src = ctx.fileUrl(a.imageUrl);
    if (!src) return '';
    return `<img id="${id}" src="${esc(src)}" alt="" style="position:absolute;left:${f2(x)}px;top:${f2(y)}px;width:${f2(wpx)}px;height:auto;${vis};border-radius:${f2(L.ph * 0.012)}px;box-shadow:0 8px 24px rgba(0,0,0,.25)">`;
  }
  const box = `position:absolute;left:${f2(x)}px;top:${f2(y)}px;width:${f2(wpx)}px;height:${f2(hpx)}px;${vis};overflow:hidden;border-radius:${f2(Math.min(wpx, hpx) * 0.12)}px`;
  if (a.kind === 'blur') return `<div id="${id}" style="${box};backdrop-filter:blur(${a.strength}px);-webkit-backdrop-filter:blur(${a.strength}px);background:rgba(255,255,255,.04)"></div>`;
  // pixelate: a second copy of the recording, mosaic-filtered and clipped to the region
  const cell = Math.max(3, Math.round(a.strength * 0.9));
  const vids = ctx.pieces.map((pc, k) => {
    const s0 = Math.max(pc.at, a._a), s1 = Math.min(pc.at + pc.dur, a._b);
    if (s1 - s0 < 0.05) return '';
    return ctx.video({ id: `${id}-v${k}`, start: s0, dur: s1 - s0, mstart: pc.start + (s0 - pc.at) * pc.rate, rate: pc.rate, style: `position:absolute;left:${f2(-x)}px;top:${f2(-y)}px;width:${f2(L.pw)}px;height:${f2(L.ph)}px;filter:url(#sk-px-${i})` });
  }).join('');
  return `<div id="${id}" style="${box}"><svg width="0" height="0" style="position:absolute"><filter id="sk-px-${i}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${f2(cell * 0.45)}" result="b"/><feFlood x="${f2(cell / 2)}" y="${f2(cell / 2)}" height="1" width="1"/><feComposite width="${cell}" height="${cell}"/><feTile result="a"/><feComposite in="b" in2="a" operator="in"/><feMorphology operator="dilate" radius="${f2(cell / 2)}"/></filter></svg>${vids}</div>`;
}
function annotationTweens(a, i) {
  const id = `#sk-an-${i}`, t0 = a._a, t1 = a._b, d = Math.min(0.35, (t1 - t0) / 3);
  const out = [`tl.set('${id}',{visibility:'visible'},${f2(t0)});tl.set('${id}',{visibility:'hidden'},${f2(t1)});`];
  if (a.kind === 'arrow') {
    out.push(`tl.fromTo('${id} .sk-shaft',{strokeDashoffset:${f2(9999)}},{strokeDashoffset:0,duration:${f2(d * 1.4)},ease:'power2.out',immediateRender:false},${f2(t0)});`);
    out.push(`tl.fromTo('${id} .sk-head',{opacity:0},{opacity:1,duration:.12,immediateRender:false},${f2(t0 + d)});`);
  } else if (a.kind === 'text' || a.kind === 'image') {
    out.push(`tl.fromTo('${id}',{opacity:0,y:'+=14',scale:.94},{opacity:1,y:'-=14',scale:1,duration:${f2(d)},ease:'back.out(1.6)',immediateRender:false},${f2(t0)});`);
  } else out.push(`tl.fromTo('${id}',{opacity:0},{opacity:1,duration:${f2(d * 0.6)},immediateRender:false},${f2(t0)});`);
  out.push(`tl.to('${id}',{opacity:0,duration:${f2(d * 0.7)},ease:'power1.in'},${f2(t1 - d * 0.7)});`);
  return out.join('');
}
// Arrow shafts use a 9999 dash offset start; make the dash pattern long enough.
const fixArrowDash = (html) => html.replace(/stroke-dasharray="([\d.]+)"/g, (_, l) => `stroke-dasharray="${l} 9999"`);

export function captionAnimTweens(anim, cues) {
  if (!anim || anim === 'none') return '';
  return cues.map((c, i) => {
    const sel = `.ac-cue-stack > .ac-cue-line:nth-child(${i + 1}) > span`, t = Number(c.start);
    const from = anim === 'fade' ? '{opacity:0}' : anim === 'rise' ? '{opacity:0,y:22}' : '{opacity:0,scale:.62}';
    const to = anim === 'fade' ? '{opacity:1,duration:.35,ease:"power1.out",immediateRender:false}' : anim === 'rise' ? '{opacity:1,y:0,duration:.42,ease:"power3.out",immediateRender:false}' : '{opacity:1,scale:1,duration:.38,ease:"back.out(2.2)",immediateRender:false}';
    return `tl.fromTo(${J(sel)},${from},${to},${f2(t)});`;
  }).join('');
}

/**
 * Build the scene. ctx: { w, h, mode:'stage'|'export', resolve(id)->url, fileUrl(url)->url, totalDur, cues }
 * Returns null when the project has no active screen recording.
 */
export function buildScreenKitScene(p, ctx) {
  const sk = p.screenKit;
  if (!sk || !sk.enabled || !sk.recordingId) return null;
  const pieces = recordingPieces(p);
  if (!pieces.length) return null;
  const { w, h, mode } = ctx;
  const L = frameLayout(sk, w, h);
  const recIdx = new Set(p.clips.map((c, i) => (c.id === sk.recordingId ? i : -1)).filter((i) => i >= 0));
  const gain = Math.max(0, Math.min(3.98, 10 ** ((sk.audio?.systemGain || 0) / 20)));
  const video = ({ id, src, start, dur, mstart, rate = 1, style, muted = true, extra = '' }) => {
    const s = esc(src || ctx.resolve(sk.recordingId));
    return mode === 'stage'
      ? `<video id="${id}" class="ac-stage-vid" src="${s}" data-start="${f2(start)}" data-dur="${f2(dur)}" data-mstart="${f2(mstart)}" data-rate="${rate}"${muted ? ' muted' : ''} playsinline preload="auto" style="${style}"${extra}></video>`
      : `<video id="${id}" class="clip" src="${s}" data-start="${f2(start)}" data-duration="${f2(dur)}" data-media-start="${f2(mstart)}" data-playback-rate="${rate}"${muted ? ' muted' : ''} playsinline style="${style}"${extra}></video>`;
  };
  const tw = [];
  // Visible windows of the recording (merged pieces): background, frame and cursor follow them.
  const wins = [];
  for (const pc of pieces) { const last = wins.at(-1); if (last && pc.at <= last[1] + 0.05) last[1] = Math.max(last[1], pc.at + pc.dur); else wins.push([pc.at, pc.at + pc.dur]); }
  // Initial visibility is inline (see vis0); only boundaries after t=0 become timeline sets,
  // because two zero-time sets on the same property are ambiguous when seeking to 0.
  const vis0 = wins[0][0] <= 0.02 ? 'visible' : 'hidden';
  const showIn = (sel) => {
    for (const [a, b] of wins) {
      if (a > 0.02) tw.push(`tl.set('${sel}',{visibility:'visible'},${f2(a)});`);
      tw.push(`tl.set('${sel}',{visibility:'hidden'},${f2(b)});`);
    }
  };

  // ----- background -----
  const fr = sk.frame;
  let bg = `<div id="sk-bg" style="position:absolute;inset:0;z-index:0;overflow:hidden;visibility:${vis0};background:${backgroundCss(fr)}">`;
  if (fr.source === 'image' && fr.imageUrl) bg += `<img src="${esc(ctx.fileUrl(fr.imageUrl))}" alt="" style="position:absolute;inset:-${fr.bgBlur * 2}px;width:calc(100% + ${fr.bgBlur * 4}px);height:calc(100% + ${fr.bgBlur * 4}px);object-fit:cover;filter:blur(${fr.bgBlur}px)">`;
  const bgInfo = (ctx.info && fr.videoId && ctx.info(fr.videoId)) || {};
  if (fr.source === 'video' && fr.videoId) bg += video({ id: 'sk-bgv', src: ctx.resolve(fr.videoId), start: wins[0][0], dur: Math.max(0.2, Math.min(bgInfo.duration || ctx.totalDur, ctx.totalDur - wins[0][0])), mstart: 0, style: `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.06);filter:blur(${fr.bgBlur}px)` });
  else if (fr.bgBlur && fr.source !== 'image') bg = bg.replace('overflow:hidden;', `overflow:hidden;filter:blur(${fr.bgBlur}px);`);
  bg += '</div>';
  showIn('#sk-bg');

  // ----- frame / pan / zoom -----
  const s = (Math.min(w, h) * 0.05 * fr.shadow) / 100;
  const shadowCss = fr.shadow ? `box-shadow:0 ${f2(s * 0.5)}px ${f2(s * 1.6)}px rgba(2,6,23,${f2(0.18 + (0.42 * fr.shadow) / 100)}),0 ${f2(s * 0.1)}px ${f2(s * 0.3)}px rgba(2,6,23,.18);` : '';
  const open = `<div id="sk-tilt" style="visibility:${vis0};position:absolute;left:${f2(L.fx)}px;top:${f2(L.fy)}px;width:${f2(L.fw)}px;height:${f2(L.fh)}px;z-index:1;transform-style:preserve-3d"><div id="sk-frame" style="position:absolute;inset:0;overflow:hidden;border-radius:${f2(L.radius)}px;${shadowCss}background:#000"><div id="sk-pan" style="position:absolute;left:${f2(L.px)}px;top:${f2(L.py)}px;width:${f2(L.pw)}px;height:${f2(L.ph)}px"><div id="sk-zoom" style="position:absolute;inset:0;transform-origin:0 0">`;
  showIn('#sk-tilt');

  const plan = zoomPlan(sk, pieces);
  const segs = zoomSegments(plan, L);
  const camInfo = (ctx.info && sk.camera.mediaId && ctx.info(sk.camera.mediaId)) || {};
  const cam = { ...sk.camera, ratio: camInfo.ratio || 16 / 9, dur: camInfo.duration }, camOn = cam.enabled && cam.mediaId;
  for (const sg of segs) {
    const d = f2(Math.max(0.05, sg.t1 - sg.t0));
    tw.push(`tl.fromTo('#sk-zoom',${J(sg.from)},${J({ ...sg.to, duration: d, ease: 'power3.inOut', immediateRender: false })},${f2(sg.t0)});`);
    const tf = tilt(sg.fromZ), tt = tilt(sg.z);
    if (tf.rotationX || tf.rotationY || tt.rotationX || tt.rotationY) tw.push(`tl.fromTo('#sk-tilt',${J({ ...tf, transformPerspective: 1600 })},${J({ ...tt, transformPerspective: 1600, duration: d, ease: 'power3.inOut', immediateRender: false })},${f2(sg.t0)});`);
    if (camOn && cam.zoomBehavior !== 'keep') {
      const zoomed = (z) => (z ? (cam.zoomBehavior === 'hide' ? { autoAlpha: 0, scale: 0.8 } : { autoAlpha: 1, scale: 0.68 }) : { autoAlpha: 1, scale: 1 });
      const a = zoomed(sg.fromZ), b = zoomed(sg.z);
      if (a.scale !== b.scale) tw.push(`tl.fromTo('#sk-cam-in',${J(a)},${J({ ...b, duration: d, ease: 'power3.inOut', immediateRender: false })},${f2(sg.t0)});`);
    }
  }

  // ----- recording videos: move them into the zoom container -----
  const FILL = 'left:0;top:0;width:100%;height:100%;object-fit:fill';
  const wrap = (tags) => {
    const inner = [], outer = [];
    let lastIdx = -1;
    for (const tag of tags) {
      const m = /id="(?:seam|hold|bg)-(\d+)"/.exec(tag);
      const isBlurDup = /transform:scale\(1\.14\);filter:blur\(/.test(tag);
      const idx = m ? Number(m[1]) : isBlurDup ? lastIdx : -1;
      if (m && !isBlurDup) lastIdx = idx;
      if (!recIdx.has(idx)) { outer.push(tag); continue; }
      if (isBlurDup) continue;
      // The recording fills the zoom box; the system-audio gain rides on the clip itself.
      let t = tag.replace(/inset:auto;left:[-\d.]+%;top:[-\d.]+%;width:[\d.]+%;height:[\d.]+%;transform:translate\(-50%,-50%\);object-fit:fill(?:;opacity:[\d.]+)?(?:;object-fit:cover)?/g, FILL);
      if (gain !== 1) t = t.replace(/<video /, mode === 'stage' ? `<video data-gain="${f2(gain)}" ` : `<video data-volume="${f2(gain)}" `);
      inner.push(t);
    }
    return { inner: inner.join('\n'), outer: outer.join('\n') };
  };

  // ----- annotations, clicks, cursor (recording coordinates, inside zoom) -----
  const annHtml = [], ctx2 = { ...ctx, pieces, video };
  sk.annotations.forEach((a, i) => {
    const span = spanToTl(pieces, a.start, a.end);
    if (!span) return;
    const aa = { ...a, _a: span[0], _b: span[1] };
    const html = annotationHtml(aa, i, L, ctx2);
    if (!html) return;
    annHtml.push(fixArrowDash(html));
    tw.push(annotationTweens(aa, i));
  });
  const clickHtmls = [];
  sk.clicks.forEach((c, i) => {
    const t = (() => { for (const pc of pieces) if (c.t >= pc.start && c.t <= pc.end) return pc.at + (c.t - pc.start) / pc.rate; return null; })();
    if (t === null) return;
    clickHtmls.push(clickHtml(c, i, L));
    tw.push(clickTweens(c, i, t));
  });

  let cursorHtml = '';
  const cur = sk.cursor;
  if (cur.show && cur.log.length > 1) {
    const sm = smoothCursor(cur.log, cur.smoothing);
    const ch = Math.max(12, L.ph * 0.026 * cur.size), cw = ch * 0.75;
    const ghosts = cur.motionBlur ? [0.5, 0.28] : [];
    const icon = CURSOR_SVG(cur.color);
    cursorHtml = ghosts.map((o, k) => `<div id="sk-cg${k}" style="position:absolute;left:0;top:0;width:${f2(cw)}px;height:${f2(ch)}px;margin:${f2(-ch * 0.06)}px 0 0 ${f2(-cw * 0.08)}px;opacity:0;filter:blur(${f2(1 + k)}px);pointer-events:none">${icon}</div>`).join('')
      + `<div id="sk-cur" style="visibility:${vis0};position:absolute;left:0;top:0;width:${f2(cw)}px;height:${f2(ch)}px;margin:${f2(-ch * 0.06)}px 0 0 ${f2(-cw * 0.08)}px;pointer-events:none;filter:drop-shadow(0 ${f2(ch * 0.06)}px ${f2(ch * 0.12)}px rgba(0,0,0,.35))"><div id="sk-cur-i" style="width:100%;height:100%;transform-origin:10% 8%">${icon}</div></div>`;
    const fps = 30, keys = [];
    const hist = [];
    for (const pc of pieces) {
      for (let t = pc.at; t < pc.at + pc.dur - 1e-6; t += 1 / fps) {
        const src = tlToSrc(pieces, t);
        const smp = src === null ? null : sampleAt(sm, src);
        if (!smp) continue;
        const x = smp[1] * L.pw, y = smp[2] * L.ph;
        hist.push([x, y]);
        const g1 = hist[Math.max(0, hist.length - 2)], g2 = hist[Math.max(0, hist.length - 3)];
        const v = Math.hypot(x - g1[0], y - g1[1]);
        const go = ghosts.length && v > ch * 0.18 ? Math.min(1, v / (ch * 1.6)) : 0;
        keys.push([f2(t), f2(x), f2(y), f2(go), f2(g1[0]), f2(g1[1]), f2(g2[0]), f2(g2[1])]);
      }
      hist.length = 0;
    }
    tw.push(`(function(){var K=${J(keys)};for(var i=0;i<K.length;i++){var k=K[i];tl.set('#sk-cur',{x:k[1],y:k[2]},k[0]);${ghosts.length ? "tl.set('#sk-cg0',{x:k[4],y:k[5],opacity:k[3]*.5},k[0]);tl.set('#sk-cg1',{x:k[6],y:k[7],opacity:k[3]*.28},k[0]);" : ''}}})();`);
    if (cur.bounce) {
      for (const smp of cur.log.filter((q) => q[3])) {
        const t = (() => { for (const pc of pieces) if (smp[0] >= pc.start && smp[0] <= pc.end) return pc.at + (smp[0] - pc.start) / pc.rate; return null; })();
        if (t !== null) tw.push(`tl.fromTo('#sk-cur-i',{scale:1},{scale:.74,duration:.08,ease:'power2.out',yoyo:true,repeat:1,immediateRender:false},${f2(Math.max(0, t - 0.05))});`);
      }
    }
  }

  if (cursorHtml) showIn('#sk-cur');

  // Crop mode: optionally pan the window so the cursor stays in view.
  if (fr.fit === 'crop' && fr.followCursor && cur.log.length > 1) {
    const sm = smoothCursor(cur.log, Math.max(0.85, cur.smoothing));
    const keys = [];
    for (const pc of pieces) for (let t = pc.at; t < pc.at + pc.dur; t += 1 / 15) {
      const src = tlToSrc(pieces, t), smp = src === null ? null : sampleAt(sm, src);
      if (!smp) continue;
      const px = clamp(L.fw / 2 - smp[1] * L.pw, L.fw - L.pw, 0), py = clamp(L.fh / 2 - smp[2] * L.ph, L.fh - L.ph, 0);
      // Zoom targets assume the base pan, so hand control to the zoom while it is active.
      const k = 1 - clamp((zoomStateAt(segs, t).scale - 1) / 0.12, 0, 1);
      keys.push([f2(t), f2((px - L.px) * k), f2((py - L.py) * k)]);
    }
    tw.push(`(function(){var K=${J(keys)};for(var i=1;i<K.length;i++){tl.fromTo('#sk-pan',{x:K[i-1][1],y:K[i-1][2]},{x:K[i][1],y:K[i][2],duration:K[i][0]-K[i-1][0],ease:'none',immediateRender:false},K[i-1][0]);}})();`);
  }

  // ----- camera bubble -----
  let camHtml = '';
  if (camOn) {
    const C = cameraLayout(cam, w, h);
    // The webcam clip loops until the recording ends (short face clips are common).
    const start = cam.at, dur = Math.max(0.2, ctx.totalDur - start);
    const clipLen = Math.max(0.5, (cam.dur || ctx.totalDur + cam.offset) - cam.offset);
    const bw = (Math.min(w, h) * cam.border) / 100 * 0.4;
    const shd = cam.shadow ? `box-shadow:0 ${f2(C.bh * 0.06 * cam.shadow / 100)}px ${f2(C.bh * 0.22 * cam.shadow / 100)}px rgba(2,6,23,${f2(0.2 + 0.4 * cam.shadow / 100)});` : '';
    const origin = cam.corner === 'custom' ? '50% 50%' : `${cam.corner.includes('l') ? '0%' : '100%'} ${cam.corner.includes('t') ? '0%' : '100%'}`;
    camHtml = `<div id="sk-cam" style="position:absolute;left:${f2(C.left)}px;top:${f2(C.top)}px;width:${f2(C.bw)}px;height:${f2(C.bh)}px;z-index:40;pointer-events:none;visibility:${start <= 0.02 ? 'visible' : 'hidden'}"><div id="sk-cam-in" style="position:absolute;inset:0;transform-origin:${origin};border-radius:${C.radius};${shd}"><div style="position:absolute;inset:0;border-radius:${C.radius};overflow:hidden;background:#111">${Array.from({ length: Math.min(40, Math.ceil(dur / clipLen)) }, (_, k) => video({ id: k ? `sk-camv${k}` : 'sk-camv', src: ctx.resolve(cam.mediaId), start: start + k * clipLen, dur: Math.max(0.05, Math.min(clipLen, dur - k * clipLen)), mstart: cam.offset, muted: !cam.audio, style: `position:absolute;left:${f2(C.vx)}px;top:${f2(C.vy)}px;width:${f2(C.vw)}px;height:${f2(C.vh)}px;object-fit:fill;${cam.mirror ? 'transform:scaleX(-1);' : ''}` })).join('')}</div>${bw > 0 ? `<div style="position:absolute;inset:0;border-radius:${C.radius};box-shadow:inset 0 0 0 ${f2(bw)}px ${cam.borderColor};pointer-events:none"></div>` : ''}</div></div>`;
    tw.push(`${start > 0.02 ? `tl.set('#sk-cam',{visibility:'visible'},${f2(start)});` : ''}tl.set('#sk-cam',{visibility:'hidden'},${f2(start + dur)});`);
    if (start > 0.02) tw.push(`tl.fromTo('#sk-cam-in',{autoAlpha:0,scale:.6},{autoAlpha:1,scale:1,duration:.45,ease:'back.out(1.7)',immediateRender:false},${f2(start)});`);
  }

  tw.push(captionAnimTweens(p.captionStyle?.anim, ctx.cues || []));

  const css = `#sk-zoom .clip, #sk-zoom video{max-width:none}`;
  return {
    css,
    layout: L,
    html(tags) {
      const { inner, outer } = wrap(tags);
      return `${bg}\n${open}\n${inner}\n<div id="sk-fx" style="position:absolute;inset:0;z-index:60;pointer-events:none">${annHtml.join('\n')}\n${clickHtmls.join('\n')}\n${cursorHtml}</div>\n</div></div></div></div>\n${outer}`;
    },
    overlay: camHtml,
    tweens: tw.join('\n'),
  };
}

// Caption animation applies even without a recording.
export function captionOnlyTweens(p, cues) {
  return p.screenKit?.enabled && p.screenKit?.recordingId ? '' : captionAnimTweens(p.captionStyle?.anim, cues);
}
// Media the export must copy (camera, background video).
export function screenKitMediaIds(p) {
  const sk = p.screenKit;
  if (!sk?.enabled) return [];
  return [sk.camera?.enabled && sk.camera.mediaId, sk.frame?.source === 'video' && sk.frame.videoId].filter(Boolean);
}
// Recording clip fills its zoom box instead of the canvas.
export function screenKitClipCss(p, c) {
  const sk = p.screenKit;
  return sk?.enabled && sk.recordingId && c.id === sk.recordingId ? 'left:0;top:0;width:100%;height:100%;object-fit:fill' : '';
}

// Uploaded images (background / image annotations) the export must copy.
export function screenKitFileUrls(p) {
  const sk = p.screenKit;
  if (!sk?.enabled) return [];
  return [...new Set([sk.frame?.source === 'image' && sk.frame.imageUrl, ...(sk.annotations || []).filter((a) => a.kind === 'image').map((a) => a.imageUrl)].filter(Boolean))];
}
