// 畫布直接編輯 v7 效果：每件元素可以拖動、放大縮細、轉角度；箭嘴頭尾同繩嘅彎位有獨立控制點。
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isV7, V7_EDIT, v7Defaults, v7Scene, v7FieldLabels, cleanV7, renderV7, partRect } from '../v7/index.mjs';
import { withFlat, tx } from './pin-kit.mjs';
import { speechFor } from '../v7/follow.mjs';
import { cleanLines, addLine, linesFromCues, said } from '../v7/lines.mjs';
import { Icons } from './icons.jsx';

const HEX = /^#[0-9a-f]{6}$/i;
const r1 = (n) => Math.round(n * 10) / 10;
const RAD = Math.PI / 180;
const TX = {
  whole: ['整個效果', 'Whole effect', '효과 전체', '効果全体'],
  parts: ['逐件調整', 'Edit elements', '요소별 편집', '要素ごとに編集'],
  scale: ['拖動縮放', 'Drag to resize', '드래그하여 크기 조절', 'ドラッグで拡大縮小'],
  turn: ['拖動旋轉（按住 Shift 以 15° 對齊）', 'Drag to rotate (hold Shift for 15° steps)', '드래그하여 회전(Shift: 15° 단위)', 'ドラッグで回転（Shift で 15° 刻み）'],
  write: ['改字', 'Edit text', '글자 수정', '文字を編集'], add: ['加字', 'Add text', '글자 추가', '文字を追加'], hint: ['按 Enter 完成', 'Press Enter when done', 'Enter로 완료', 'Enter で完了'],
  pin: ['拖動端點', 'Drag this end', '끝점 드래그', '端をドラッグ'],
};
const hostOf = (doc, id) => (doc ? [...doc.querySelectorAll('.ac-stage-layer')].find((el) => el.dataset.layerId === id && el.style.display !== 'none') : null);

// 即時重畫一個圖層，唔使重新載入成個舞台；播放頭位置不變
export function previewV7(doc, layer, props, ratio) {
  const host = hostOf(doc, layer?.id), win = doc?.defaultView, sc = host?.dataset.scid, old = sc && doc.getElementById(`${sc}-v7`);
  if (!old || !win?.gsap) return;
  const before = win.__timelines?.[sc], at = before ? before.time() : 0;
  const r = renderV7({ id: layer.presetId, sc, lines: props.items, lang: props.lang ?? 0, ratio, opacity: Number(layer.opacity ?? 1), props, accent: HEX.test(String(props.accent || '')) ? props.accent : '', speech: said(cleanLines(props.v7?.lines)).length ? speechFor({ ...layer, props }, [], '') : layer.speech, space: layer.space, dur: Number(layer.duration) || 0 });
  if (!r) return;
  const box = doc.createElement('div');
  box.innerHTML = r.html;
  old.replaceWith(box.firstElementChild);
  const tl = win.gsap.timeline({ paused: true });
  new win.Function('tl', 'gsap', r.gsapScript)(tl, win.gsap);
  tl.time(at);
  before?.kill();
  win.__timelines[sc] = tl;
}

export function V7PartOverlay({ iframe, surface, layer, ratio, lang = 0, isMobile = false, whole, setWhole, update, plane = null, onDistort = null, cues = [], playSec = 0, onSeek = () => {} }) {
  const [view, setView] = useState({ parts: [], pins: [] }), [sel, setSel] = useState(''), [hud, setHud] = useState('');
  const g = useRef(null), root = useRef(null), latest = useRef(layer);
  latest.current = layer;
  // 四角變形：量度同計算全部喺攤平嘅平面入面做，畫出嚟先再轉返畫面位置
  const planeRef = useRef(plane);
  planeRef.current = plane;
  const mapNow = () => { const s = surface.current?.getBoundingClientRect(); return s && planeRef.current ? planeRef.current(s.width, s.height) : null; };
  const flat = (fn) => (planeRef.current ? withFlat(iframe.current?.contentDocument, fn) : fn());
  const onPlane = (x, y) => { const m = mapNow(); return m ? m.from(x, y) : { x, y }; };
  const id = layer.presetId, ed = V7_EDIT[id], sc = v7Scene(id), labels = v7FieldLabels(id, lang), x = (k) => TX[k][lang] || TX[k][1];
  const doc = () => iframe.current?.contentDocument, nameOf = (k) => { const p = ed.parts.find((q) => q[0] === k); return p?.[2]?.[lang] || labels[p?.[1]] || k; };
  const pick = (k, tell = true) => { setSel(k); if (tell) window.dispatchEvent(new CustomEvent('ac-v7-part', { detail: { layerId: layer.id, part: k, from: 'canvas' } })); };

  // 播頭嗰句如果自己揀咗位置，控制框就跟去嗰個位
  const clock = useRef(0); clock.current = playSec - (Number(layer.start) || 0);
  const lineNow = () => cleanLines(latest.current.props?.v7?.lines).findIndex((q) => clock.current >= q.a - 0.01 && clock.current < q.b), spotNow = () => (sc.follow ? cleanLines(latest.current.props?.v7?.lines)[lineNow()]?.place || '' : '');
  // 跟住舞台實際畫面量度每件元素
  useEffect(() => {
    let raf, last = '';
    const loop = () => {
      const host = hostOf(doc(), layer.id), svg = host?.querySelector('svg[id$="-v7"]');
      const spot = spotNow(), box = (el) => { const b = (spot && el.querySelector(`[data-spot="${spot}"]`)?.getBoundingClientRect()) || partRect(el); return { x: r1(b.left), y: r1(b.top), w: r1(b.width), h: r1(b.height) }; };
      const next = svg ? flat(() => ({
        parts: [...svg.querySelectorAll('[data-part]')].map((el) => ({ k: el.dataset.part, ...box(el) })).filter((b) => b.w > 2 || b.h > 2).sort((a, b) => b.w * b.h - a.w * a.h),
        pins: [...svg.querySelectorAll('[data-pin]')].map((el) => { const b = box(el); return { k: el.dataset.pin, x: b.x + b.w / 2, y: b.y + b.h / 2 }; }),
      })) : { parts: [], pins: [] };
      // 工具條盡量放喺畫布外面，唔遮住任何元素
      const o = surface.current?.getBoundingClientRect(), vp = (surface.current?.closest('.ac-stage-canvas-slot') || surface.current?.closest('.ac-stage-viewport'))?.getBoundingClientRect();
      const m = mapNow();
      if (m) Object.assign(next, { css: m.css, W: o.width, H: o.height });
      next.dock = !o || !vp || isMobile ? 'top' : vp.right - o.right >= 130 ? 'side' : vp.bottom - o.bottom >= 44 ? 'below' : 'top';
      const key = JSON.stringify(next);
      if (key !== last) { last = key; setView(next); }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [layer.id, id, whole]);

  useEffect(() => {
    const onPart = (e) => { if (e.detail?.layerId === layer.id && e.detail.from !== 'canvas') { setSel(e.detail.part); setWhole(false); } };
    const onTap = (e) => {
      if (e.detail?.layerId !== layer.id) return;
      const at = onPlane(e.detail.x, e.detail.y), host = hostOf(doc(), layer.id), hit = host && flat(() => [...host.querySelectorAll('[data-part]')].map((el) => ({ k: el.dataset.part, b: partRect(el) }))).filter(({ b }) => at.x >= b.left - 5 && at.x <= b.right + 5 && at.y >= b.top - 5 && at.y <= b.bottom + 5).sort((a, b) => a.b.width * a.b.height - b.b.width * b.b.height)[0];
      if (hit) pick(hit.k);
    };
    const onPreview = (e) => { if (e.detail?.layerId === layer.id) previewV7(doc(), latest.current, e.detail.props || latest.current.props || {}, ratio); };
    window.addEventListener('ac-v7-part', onPart); window.addEventListener('ac-v7-tap', onTap); window.addEventListener('ac-v7-preview', onPreview);
    return () => { window.removeEventListener('ac-v7-part', onPart); window.removeEventListener('ac-v7-tap', onTap); window.removeEventListener('ac-v7-preview', onPreview); };
  }, [layer.id, ratio]);

  const node = (k) => hostOf(doc(), layer.id)?.querySelector(`[data-part="${k}"]`);
  const begin = (k) => flat(() => {
    const el = node(k); if (!el) return null;
    const spot = spotNow(), at = spot && el.querySelector(`[data-spot="${spot}"]`); let props = latest.current.props || {};
    // 拖一句自己揀咗位嘅字：由佢而家個位拖起，放手之後佢就跟新位置
    if (at) { const i = lineNow(), num = (n) => Number(at.getAttribute(n)); el.dataset.cx = num('x') + num('width') / 2; el.dataset.cy = num('y') + num('height') / 2; const { anchorX, anchorY, ...rest } = props; props = { ...rest, v7: { ...props.v7, lines: cleanLines(props.v7.lines).map((q, j) => { if (j !== i) return q; const { place, ...free } = q; return free; }) } }; }
    const v = cleanV7(id, props.v7), e = v.parts?.[k] || {}, vb = el.ownerSVGElement.viewBox.baseVal, b = partRect(el);
    return { k, props, v, e, W: vb.width, H: vb.height, inv: el.parentNode.getScreenCTM().inverse(), kind: ed.parts.find((p) => p[0] === k)?.[3] || '', cx: b.left + b.width / 2, cy: b.top + b.height / 2, px: Number(el.dataset.cx), py: Number(el.dataset.cy), fixed: el.dataset.fx === '1' };
  });
  const withPart = (s, patch) => ({ ...s.props, v7: cleanV7(id, { ...s.v, parts: { ...s.v.parts, [s.k]: { ...s.e, ...patch } } }) });
  const vec = (s, dx, dy) => ({ x: ((s.inv.a * dx + s.inv.c * dy) / s.W) * 100, y: ((s.inv.b * dx + s.inv.d * dy) / s.H) * 100 });
  const moved = (s, dx, dy, pin = '') => {
    const d = vec(s, dx, dy), e = s.e, off = (n, a) => r1((e[n] || 0) + a);
    if (pin) return { p: withPart(s, { [`${pin}x`]: off(`${pin}x`, d.x / s.gain), [`${pin}y`]: off(`${pin}y`, d.y / s.gain) }), t: `${r1(d.x)}% · ${r1(d.y)}%` };
    if (s.kind === 'anchor') { const at = sc.follow ? { x: (s.px / s.W) * 100, y: (s.py / s.H) * 100 } : sc.anchor, a = { anchorX: Math.max(2, Math.min(98, r1(Number(s.props.anchorX ?? at.x) + d.x))), anchorY: Math.max(2, Math.min(98, r1(Number(s.props.anchorY ?? at.y) + d.y))) }; return { p: { ...s.props, ...a }, t: `X ${a.anchorX}% · Y ${a.anchorY}%` }; }
    if (s.kind === 'ends') return { p: withPart(s, { ax: off('ax', d.x), ay: off('ay', d.y), bx: off('bx', d.x), by: off('by', d.y) }), t: `${r1(d.x)}% · ${r1(d.y)}%` };
    if (s.kind === 'bend') return { p: withPart(s, { ax: off('ax', d.x / 0.75), ay: off('ay', d.y / 0.75) }), t: `${r1(d.x)}% · ${r1(d.y)}%` };
    return { p: withPart(s, { x: off('x', d.x), y: off('y', d.y) }), t: `X ${off('x', d.x)}% · Y ${off('y', d.y)}%` };
  };
  // 縮放同旋轉都圍住元素嘅視覺中心，唔會愈拉愈走位
  const reshaped = (s, size, turn) => {
    const patch = { s: Math.round(size), r: r1(turn) };
    if (!s.kind) {
      const q = { x: ((s.e.x || 0) / 100) * s.W, y: ((s.e.y || 0) / 100) * s.H }, base = { x: s.px - (s.fixed ? q.x : 0), y: s.py - (s.fixed ? q.y : 0) };
      const V = { x: s.inv.a * s.cx + s.inv.c * s.cy + s.inv.e, y: s.inv.b * s.cx + s.inv.d * s.cy + s.inv.f }, d = { x: V.x - base.x - q.x, y: V.y - base.y - q.y };
      const z0 = (s.e.s ?? 100) / 100, a0 = -(s.e.r || 0) * RAD, l = { x: (d.x * Math.cos(a0) - d.y * Math.sin(a0)) / z0, y: (d.x * Math.sin(a0) + d.y * Math.cos(a0)) / z0 }, z = patch.s / 100, a = patch.r * RAD;
      patch.x = r1(((V.x - base.x - z * (l.x * Math.cos(a) - l.y * Math.sin(a))) / s.W) * 100);
      patch.y = r1(((V.y - base.y - z * (l.x * Math.sin(a) + l.y * Math.cos(a))) / s.H) * 100);
    }
    return { p: withPart(s, patch), t: `${patch.s}% · ${patch.r}°` };
  };

  const down = (e, k, mode, pin = '') => {
    if (e.button !== 0 || layer.locked) return;
    e.stopPropagation(); e.preventDefault();
    if (sel !== k) pick(k);
    const s = begin(k); if (!s) return;
    const o = surface.current.getBoundingClientRect();
    g.current = { ...s, mode, pin, gain: pin && s.kind === 'bend' ? 0.75 : 1, sx: e.clientX, sy: e.clientY, ox: o.left, oy: o.top, from: onPlane(e.clientX - o.left, e.clientY - o.top), moved: false };
    root.current.setPointerCapture(e.pointerId);
    e.currentTarget.focus?.({ preventScroll: true });
  };
  const drag = (e) => {
    const s = g.current; if (!s) return;
    e.stopPropagation();
    const dx = e.clientX - s.sx, dy = e.clientY - s.sy;
    if (!s.moved && Math.hypot(dx, dy) < 3) return;
    s.moved = true;
    let out;
    const to = onPlane(e.clientX - s.ox, e.clientY - s.oy);
    if (s.mode === 'move') out = moved(s, to.x - s.from.x, to.y - s.from.y, s.pin);
    else {
      const a = { x: s.from.x - s.cx, y: s.from.y - s.cy }, b = { x: to.x - s.cx, y: to.y - s.cy };
      if (s.mode === 'scale') out = reshaped(s, Math.max(20, Math.min(400, (s.e.s ?? 100) * (Math.hypot(b.x, b.y) / Math.max(6, Math.hypot(a.x, a.y))))), s.e.r || 0);
      else { let t = (s.e.r || 0) + (Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)) / RAD; t = ((t + 540) % 360) - 180; out = reshaped(s, s.e.s ?? 100, e.shiftKey ? Math.round(t / 15) * 15 : t); }
    }
    s.next = out.p; setHud(out.t);
    previewV7(doc(), latest.current, out.p, ratio);
  };
  const stop = (e) => {
    const s = g.current; if (!s) return;
    e.stopPropagation(); g.current = null; setHud('');
    if (s.moved && s.next && e.type !== 'pointercancel') update(layer.id, { props: s.next });
    else if (s.moved) previewV7(doc(), latest.current, latest.current.props || {}, ratio);
    else if (s.mode === 'move' && !s.pin) {
      const { x: px, y: py } = onPlane(e.clientX - s.ox, e.clientY - s.oy), hit = view.parts.filter((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h).at(-1);
      if (hit && hit.k !== s.k) pick(hit.k);
    }
  };
  const keys = (e, k) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    const s = begin(k), step = e.shiftKey ? 10 : 2; if (s) update(layer.id, { props: moved(s, dir[0] * step, dir[1] * step).p });
  };

  // 直接喺畫布改字：口播效果改播頭嗰句，其他效果改揀中嗰件元素嘅字
  const [write, setWrite] = useState(null), start = Number(layer.start) || 0, len = Number(layer.duration) || 0, now = Math.max(0, Math.min(len, playSec - start)), follow = Boolean(sc.follow);
  const base = v7Defaults(id, layer.props?.lang ?? 0), items = base.map((d, i) => layer.props?.items?.[i] ?? d);
  const table = () => { const own = cleanLines(layer.props?.v7?.lines); if (own.length) return own; const heard = linesFromCues(layer, cues); return heard.length ? heard : cleanLines([{ t: items[0], a: 0, b: Math.max(1, len - 0.2) }]); };
  const near = (list) => { const i = list.findIndex((q) => now >= q.a - 0.01 && now < q.b); return i >= 0 ? i : list.reduce((m, q, k) => (Math.abs(q.a - now) < Math.abs(list[m].a - now) ? k : m), 0); };
  const fieldOf = (k) => { const n = ed.parts.find((q) => q[0] === k)?.[1]; return Number.isInteger(n) ? n : -1; };
  const withText = (w, text) => { const props = latest.current.props || {}; return w.lines ? { ...props, v7: cleanV7(id, { ...props.v7, follow: '', lines: w.lines.map((q, i) => (i === w.i ? { ...q, t: text } : q)).filter((q, i) => i !== w.i || q.t.trim() || w.typing) }) } : { ...props, items: items.map((q, i) => (i === w.i ? text : q)) }; };
  const openWrite = (k = sel) => { if (layer.locked) return; if (follow) { const lines = table(), i = near(lines); setWrite({ lines, i, text: lines[i].t, was: lines[i].t, k: 'panel' }); return; } const i = fieldOf(k); if (i >= 0) setWrite({ i, text: items[i], was: items[i], k }); };
  const addWrite = () => { if (layer.locked) return; const own = cleanLines(layer.props?.v7?.lines), lines = addLine(own.length ? own : linesFromCues(layer, cues), now), i = lines.findIndex((q) => !q.t.trim()); if (i < 0) return; const end = lines[i].b + 0.1; onSeek(start + lines[i].a + 0.05); setWrite({ lines, i, text: '', was: null, k: 'panel', need: end > len ? end : 0 }); };
  const typing = (text) => { setWrite((w) => ({ ...w, text })); previewV7(doc(), latest.current, withText({ ...write, typing: true }, text), ratio); };
  const closeWrite = (keep) => { const w = write; if (!w) return; setWrite(null); if (keep && w.text !== w.was && (w.text.trim() || w.was !== null)) update(layer.id, { ...(w.need ? { duration: Math.round(w.need * 100) / 100 } : {}), props: withText(w, w.text) }); else previewV7(doc(), latest.current, latest.current.props || {}, ratio); };
  // 得一件元素嘅效果（口播字幕）一揀中就即刻可以拖、可以改字，唔使再撳多下
  useEffect(() => { setWrite(null); setSel(ed.parts.length === 1 ? ed.parts[0][0] : ''); }, [layer.id, id]);

  const cur = view.parts.find((p) => p.k === sel), pins = view.pins.filter((p) => p.k.startsWith(`${sel}:`));
  // 細元素嘅控制框要撐大，否則四個角會遮住元素本身，拖唔郁
  const least = isMobile ? 92 : 48, fr = cur && { w: Math.max(cur.w, least), h: Math.max(cur.h, least) };
  if (fr) { fr.x = cur.x - (fr.w - cur.w) / 2; fr.y = cur.y - (fr.h - cur.h) / 2; }
  // 元素大過畫布時，控制框收返入畫布，四個角先永遠掂得到
  const box = surface.current, edge = 10;
  if (fr && box?.clientWidth) {
    const x0 = Math.max(fr.x, edge), y0 = Math.max(fr.y, edge), x1 = Math.min(fr.x + fr.w, box.clientWidth - edge), y1 = Math.min(fr.y + fr.h, box.clientHeight - edge);
    if (x1 - x0 > 24 && y1 - y0 > 24) { fr.x = x0; fr.y = y0; fr.w = x1 - x0; fr.h = y1 - y0; }
  }
  // 變形圖層：框同點擊區跟住平面斜，控制點保持正常大細
  const map = view.css ? mapNow() : null;
  const at = (x, y) => (map ? map.to(x, y) : { x, y });
  const within = (q) => (map && box ? { left: Math.max(edge, Math.min(box.clientWidth - edge, q.x)), top: Math.max(edge, Math.min(box.clientHeight - edge, q.y)) } : { left: q.x, top: q.y });
  const onPlaneBox = (children) => (map ? <div className="ac-v7-plane" style={{ width: view.W, height: view.H, transform: view.css }}>{children}</div> : children);
  const slot = isMobile ? surface.current?.closest('.ac-stage-viewport')?.querySelector('[data-part-bar]') : null, note = hud || (!whole && cur ? nameOf(sel) : '');
  const bar = (
    <div className={`ac-v7-bar ${slot ? 'in-strip' : `dock-${view.dock || 'top'}`}`} role="group" aria-label={x('whole')} onPointerDown={(e) => e.stopPropagation()}>
      {note && !(follow && !hud) && <span>{note}</span>}
      {!whole && (follow || fieldOf(sel) >= 0) && <button type="button" data-v7-write onClick={() => openWrite()}>{x('write')}</button>}
      {follow && <button type="button" data-v7-add onClick={addWrite}>{x('add')}</button>}
      {!follow && <button type="button" aria-pressed={!whole} onClick={() => setWhole(false)}>{x('parts')}</button>}
      {!follow && <button type="button" aria-pressed={whole} onClick={() => setWhole(true)}>{x('whole')}</button>}
      {onDistort && <button type="button" className="ac-v7-distort" data-pin-open="bar" onClick={onDistort}><Icons.Distort size={13} />{tx('distort')}</button>}
    </div>
  );
  const turnAt = !fr || fr.y >= 40 ? '' : box && fr.y + fr.h > box.clientHeight - 40 ? 'inside' : 'below';
  return (
    <div ref={root} className={`ac-v7-overlay ${isMobile ? 'is-mobile' : ''}`} onPointerMove={drag} onPointerUp={stop} onPointerCancel={stop} onDoubleClick={(e) => { if (e.target.closest?.('.ac-v7-bar,.ac-v7-write')) { e.stopPropagation(); return; } if (whole || !(follow || fieldOf(sel) >= 0)) return; e.stopPropagation(); openWrite(); }}>
      {onPlaneBox(<>
        {!whole && !write && view.parts.map((p) => (
          <button key={p.k} type="button" data-v7-zone={p.k} aria-label={nameOf(p.k)} aria-pressed={p.k === sel} className={`ac-v7-zone ${p.k === sel ? 'active' : ''}`}
            style={{ left: p.x - Math.max(0, (16 - p.w) / 2), top: p.y - Math.max(0, (16 - p.h) / 2), width: Math.max(p.w, 16), height: Math.max(p.h, 16) }} onPointerDown={(e) => down(e, p.k, 'move')} onKeyDown={(e) => keys(e, p.k)} />
        ))}
        {!whole && cur && (
          <div className="ac-v7-frame" style={{ left: fr.x, top: fr.y, width: fr.w, height: fr.h }}>
            {!map && ['tl', 'tr', 'bl', 'br'].map((h) => <i key={h} data-v7-scale={h} className={`ac-v7-handle ${h}`} title={x('scale')} onPointerDown={(e) => down(e, sel, 'scale')} />)}
            {!map && <i data-v7-turn="1" className={`ac-v7-handle turn ${turnAt}`} title={x('turn')} onPointerDown={(e) => down(e, sel, 'turn')} />}
          </div>
        )}
      </>)}
      {map && !whole && cur && ['tl', 'tr', 'bl', 'br'].map((h) => <i key={h} data-v7-scale={h} className="ac-v7-handle" style={{ ...within(at(fr.x + (h[1] === 'r' ? fr.w : 0), fr.y + (h[0] === 'b' ? fr.h : 0))), cursor: 'nwse-resize' }} title={x('scale')} onPointerDown={(e) => down(e, sel, 'scale')} />)}
      {map && !whole && cur && <i data-v7-turn="1" className="ac-v7-handle turn is-free" style={within(at(fr.x + fr.w / 2, fr.y - 24))} title={x('turn')} onPointerDown={(e) => down(e, sel, 'turn')} />}
      {!whole && pins.map((p) => <i key={p.k} data-v7-pin={p.k} className="ac-v7-handle pin" style={within(at(p.x, p.y))} title={x('pin')} onPointerDown={(e) => down(e, sel, 'move', p.k.split(':')[1])} />)}
      {slot ? createPortal(bar, slot) : bar}
      {write && (() => {
        const p = view.parts.find((q) => q.k === write.k), W = box?.clientWidth || 300, H = box?.clientHeight || 500, w = Math.min(W - 16, Math.max(200, p ? p.w + 24 : 0)), mid = p ? p.x + p.w / 2 : W / 2, top = p ? (p.y + p.h + 78 < H ? p.y + p.h + 10 : p.y - 74) : H * 0.14;
        return (
          <div className="ac-v7-write" style={{ left: Math.max(8, Math.min(W - w - 8, mid - w / 2)), top: Math.max(8, Math.min(H - 72, top)), width: w }} onPointerDown={(e) => e.stopPropagation()}>
            <textarea rows={1} autoFocus maxLength={follow ? 240 : 120} aria-label={x('write')} value={write.text} onFocus={(e) => e.target.select()} onChange={(e) => typing(e.target.value)} onBlur={() => closeWrite(true)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.nativeEvent.isComposing) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); closeWrite(true); } else if (e.key === 'Escape') { e.preventDefault(); closeWrite(false); } }} />
            <small>{x('hint')}</small>
          </div>);
      })()}
    </div>
  );
}
export const isV7Layer = (layer) => Boolean(layer && isV7(layer.presetId));
