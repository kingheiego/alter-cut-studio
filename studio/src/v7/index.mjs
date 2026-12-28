// v7 效果登記：四語名稱、預設文字、用途分類，同畫面渲染入口
import { board, svg } from './kit.mjs';
import { SCENES_A } from './scenes-a.mjs';
import { EDIT_A } from './edit-a.mjs';
import { SCENES_B } from './scenes-b.mjs';
import { EDIT_B } from './edit-b.mjs';
import { SCENES_C } from './scenes-c.mjs';
import { EDIT_C } from './edit-c.mjs';
import { SCENES_D } from './scenes-d.mjs';
import { EDIT_D } from './edit-d.mjs';
import { SCENES_E } from './scenes-e.mjs';
import { EDIT_E } from './edit-e.mjs';
import { SCENES_F } from './scenes-f.mjs';
import { EDIT_F } from './edit-f.mjs';
import { SCENES_G } from './scenes-g.mjs';
import { EDIT_G } from './edit-g.mjs';
import { SCENES_H } from './scenes-h.mjs';
import { EDIT_H } from './edit-h.mjs';
import { SCENES_I } from './scenes-i.mjs';
import { EDIT_I } from './edit-i.mjs';
import { SCENES_J } from './scenes-j.mjs';
import { EDIT_J } from './edit-j.mjs';
import { SCENES_K } from './scenes-k.mjs';
import { EDIT_K } from './edit-k.mjs';
import { SCENES_L } from './scenes-l.mjs';
import { EDIT_L } from './edit-l.mjs';
import { SCENES_M } from './scenes-m.mjs';
import { EDIT_M } from './edit-m.mjs';
import { METRICS } from './font-metrics.mjs';
import { speechFor } from './follow.mjs';
import { cleanLines, said } from './lines.mjs';
import { PLACES, setOf, cleanStyle } from './looks.mjs';
import { spaceFor } from './space.mjs';

// 太貼近參考圖，唔出街：監控版式、紅底留白、書脊直排
const RETIRED = new Set();
export const V7_SCENES = [...SCENES_G, ...SCENES_H, ...SCENES_I, ...SCENES_J, ...SCENES_K, ...SCENES_L, ...SCENES_M, ...SCENES_E, ...SCENES_F, ...SCENES_C, ...SCENES_D, ...SCENES_B, ...SCENES_A.filter((s) => !RETIRED.has(s.id))];
export const V7_EDIT = { ...EDIT_A, ...EDIT_B, ...EDIT_C, ...EDIT_D, ...EDIT_E, ...EDIT_F, ...EDIT_G, ...EDIT_H, ...EDIT_I, ...EDIT_J, ...EDIT_K, ...EDIT_L, ...EDIT_M };
const MAP = new Map(V7_SCENES.map((s) => [s.id, s]));
export const isV7 = (id) => MAP.has(String(id || ''));
export const v7Scene = (id) => MAP.get(String(id || '')) || null;
// 用家想做嘅事（四語次序：繁中、英、韓、日）
export const V7_USES = {
  spoken: ['口播字幕', 'Talking captions', '말하는 자막', '話す字幕'],
  hook: ['開場吸睛', 'Hook', '오프닝', 'つかみ'], quote: ['金句觀點', 'Quote', '명언', '名言'], price: ['報價優惠', 'Price and offer', '가격과 할인', '価格とお得'],
  point: ['指住重點', 'Point it out', '콕 집기', '指さし'], chapter: ['章節分段', 'Chapter', '챕터', '章立て'], title: ['主題大字', 'Big title', '큰 제목', '大見出し'], number: ['達標數字', 'Milestone number', '달성 숫자', '達成の数字'], steps: ['教學步驟', 'Steps', '단계 설명', '手順'], compare: ['前後對比', 'Before and after', '전후 비교', '前後の比較'], cta: ['叫人行動', 'Call to action', '행동 유도', '行動を促す'],
  screen: ['分享畫面', 'Show a screen', '화면 공유', '画面を見せる'], case: ['案例', 'Case study', '사례', '事例'], product: ['產品', 'Product', '제품', '商品'], source: ['引用資料', 'Cite a source', '자료 인용', '資料の引用'], place: ['地點環境', 'Place and setting', '장소와 분위기', '場所と雰囲気'],
};
const L = (list, lang) => list[Number(lang)] ?? list[1] ?? list[0];
// 跟聲效果：字同時間都由客人自己條片嘅字幕嚟；未有字幕就用效果入面嗰句
export const followsSpeech = (l) => Boolean(MAP.get(String(l?.presetId || ''))?.follow);
export const withSpeech = (p, l) => (followsSpeech(l) ? { ...l, speech: speechFor(l, p?.captionCues, l.props?.items?.[0] ?? v7Defaults(l.presetId, l.props?.lang ?? 0)[0]), space: spaceFor(p, l) } : l);
// 效果已經寫住嗰句嘢，普通字幕就唔好再疊多一次；想兩樣都要，可以揀返保留
export const saidByEffect = (p, cue) => (cue.track || 'T') === 'T' && (p?.layers || []).some((l) => !l.hidden && followsSpeech(l) && l.props?.v7?.follow !== 'own' && !said(cleanLines(l.props?.v7?.lines)).length && !l.props?.v7?.captions && (cue.start + cue.end) / 2 >= l.start && (cue.start + cue.end) / 2 < l.start + l.duration);
// 展示次序：口播字幕行先，跟住一般場景；字多要慢慢睇嘅排後，其他舊效果最尾
export const showRank = (id) => { const s = MAP.get(String(id || '')); return !s ? 3 : s.follow ? 0 : s.late ? 2 : 1; };
export const v7Defaults = (id, lang = 0) => (MAP.get(id)?.fields || []).map((f) => L(f.d, lang));
export const v7FieldLabels = (id, lang = 0) => (MAP.get(id)?.fields || []).map((f) => L(f.label, lang));
const toPreset = (s) => ({
  id: s.id, alias: s.id.replace(/^v7-/, ''), category: `v7-${s.use}`, use: s.use, accent: s.colors[0], dur: s.dur, slots: 0, defaultBehind: false, native: true,
  defaultItems: v7Defaults(s.id, 0), labels: s.names, desc: V7_USES[s.use], anchor: s.anchor || null, bg: s.bg,
});
export const V7_PRESETS = V7_SCENES.map(toPreset);
// 效果包加入嘅場景：內置版本永遠優先；由包加入嘅，之後新版包可以更新
const FROM_PACK = new Set();
export const isFromPack = (id) => FROM_PACK.has(String(id || ''));
export function addScenes(scenes, edit) {
  for (const s of scenes || []) if (FROM_PACK.has(s?.id) && typeof s.draw === 'function' && V7_USES[s.use] && edit?.[s.id]) { const i = V7_SCENES.findIndex((q) => q.id === s.id), j = V7_PRESETS.findIndex((q) => q.id === s.id); MAP.set(s.id, s); V7_EDIT[s.id] = edit[s.id]; if (i >= 0) V7_SCENES[i] = s; if (j >= 0) Object.assign(V7_PRESETS[j], toPreset(s)); }
  const fresh = (scenes || []).filter((s) => /^v7-[a-z0-9-]{2,40}$/.test(s?.id) && !MAP.has(s.id) && typeof s.draw === 'function' && V7_USES[s.use] && edit?.[s.id]);
  for (const s of fresh) { MAP.set(s.id, s); V7_EDIT[s.id] = edit[s.id]; FROM_PACK.add(s.id); }
  V7_SCENES.unshift(...fresh);
  const made = fresh.map(toPreset); V7_PRESETS.unshift(...made); return made;
}
const pct = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v !== null && v !== undefined ? Math.max(2, Math.min(98, Number(v))) : d);
const lim = (v, lo, hi) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? undefined : Math.round(Math.max(lo, Math.min(hi, Number(v))) * 10) / 10);
// 用家放入效果嘅圖：只收示範圖，或者經過上載檢查嘅本機檔
export const cleanPic = (v) => (/^\/(?:screen-kit-files|showcase-media)\/[\w-]{3,80}\.(?:png|jpe?g|webp)$/i.test(String(v || '')) ? String(v) : '');
// 口播字幕嘅出字方式：彈出、壓落、滑入、升起、跌落、打字、對焦、逐字跳
export const COME_WAYS = ['pop', 'slam', 'slide', 'rise', 'drop', 'type', 'blur', 'hop'];
// 用家改過嘅嘢：只保留合法而又同預設唔同嘅值，工程檔唔會塞滿預設數字
export function cleanV7(id, raw) {
  const s = MAP.get(id), ed = V7_EDIT[id], r = raw && typeof raw === 'object' ? raw : {}, out = {};
  if (!s || !ed) return out;
  const colors = s.colors.map((d, i) => { const c = String(r.colors?.[i] || '').toLowerCase(); return /^#[0-9a-f]{6}$/.test(c) && c !== d ? c : ''; });
  if (colors.some(Boolean)) out.colors = colors;
  const fonts = s.fields.map((_, i) => (Object.hasOwn(METRICS, String(r.fonts?.[i] || '')) ? String(r.fonts[i]) : ''));
  if (fonts.some(Boolean)) out.fonts = fonts;
  const parts = {};
  for (const [k] of ed.parts) {
    const e = r.parts?.[k]; if (!e || typeof e !== 'object') continue;
    const p = {}, x = lim(e.x, -120, 120), y = lim(e.y, -120, 120), z = lim(e.s, 20, 400), a = lim(e.r, -180, 180);
    if (x) p.x = x; if (y) p.y = y; if (z && z !== 100) p.s = z; if (a) p.r = a; if (e.hide === true) p.hide = true;
    for (const q of ['ax', 'ay', 'bx', 'by']) { const w = lim(e[q], -150, 150); if (w) p[q] = w; }
    if (Object.keys(p).length) parts[k] = p;
  }
  if (Object.keys(parts).length) out.parts = parts;
  const knobs = {};
  for (const [k, , lo, hi, d] of ed.knobs) { const v = lim(r.knobs?.[k], lo, hi); if (v !== undefined && v !== d) knobs[k] = v; }
  if (Object.keys(knobs).length) out.knobs = knobs;
  const pics = (s.pics || []).map((q, i) => { const u = cleanPic(r.pics?.[i]); return u && u !== q.d ? u : ''; });
  if (pics.some(Boolean)) out.pics = pics;
  const fit = (s.pics || []).map((_, i) => { const e = r.fit?.[i], x = lim(e?.x, 0, 100), y = lim(e?.y, 0, 100), z = lim(e?.z, 100, 400); return { ...(x !== undefined && x !== 50 ? { x } : {}), ...(y !== undefined && y !== 50 ? { y } : {}), ...(z && z !== 100 ? { z } : {}), ...(pics[i] && Number(e?.a) >= 0.1 && Number(e.a) <= 10 ? { a: Math.round(Number(e.a) * 1000) / 1000 } : {}) }; });
  if (fit.some((e) => Object.keys(e).length)) out.fit = fit;
  const speed = lim(r.speed, 25, 300); if (speed && speed !== 100 && !s.follow) out.speed = speed;
  if (s.follow) { const lines = cleanLines(r.lines); if (lines.length) out.lines = lines; }
  if (s.follow && setOf(r.font)) out.font = r.font; if (s.follow) { const fin = cleanStyle({ finish: r.finish }).finish; if (fin && fin !== 'none') out.finish = fin; }
  if (s.follow && r.follow === 'own') out.follow = 'own'; if (s.follow && r.captions === true) out.captions = true; if (s.follow && PLACES.includes(r.place)) out.place = r.place; if (s.follow && COME_WAYS.includes(r.come)) out.come = r.come;
  return out;
}
export function renderV7({ id, sc, lines, lang = 0, ratio = 9 / 16, opacity = 1, props = {}, accent = '', speech = null, space = null, dur = 0 }) {
  const s = MAP.get(id); if (!s) return null;
  const size = board(ratio), base = v7Defaults(id, lang), given = Array.isArray(lines) ? lines : [], v = cleanV7(id, props.v7), ed = V7_EDIT[id];
  const t = base.map((d, i) => (given[i] === undefined || given[i] === null ? d : String(given[i])));
  const col = s.colors.map((c, i) => v.colors?.[i] || (i === 0 && accent ? accent : c)), n = (x) => +x.toFixed(2);
  const all = Object.hasOwn(METRICS, String(props.typeface || '')) ? String(props.typeface) : '';
  const O = (k) => ({ x: ((v.parts?.[k]?.x || 0) / 100) * size.W, y: ((v.parts?.[k]?.y || 0) / 100) * size.H });
  // 端點偏移（箭嘴頭尾、繩嘅彎位），同畀畫布量度位置用嘅隱形控制點
  const E = (k, q) => ({ x: ((v.parts?.[k]?.[`${q}x`] || 0) / 100) * size.W, y: ((v.parts?.[k]?.[`${q}y`] || 0) / 100) * size.H });
  const pin = (k, x, y) => `<circle data-pin="${k}" cx="${n(x)}" cy="${n(y)}" r="1" fill="none"/>`;
  const many = Boolean(s.follow && v.lines?.some((q) => q.place));
  // 每件元素外面包一層，用家嘅位置、大細、角度都喺呢層，唔會同動畫打交
  const P = (k, cx, cy, inner, o = {}) => {
    const e = v.parts?.[k] || {}; if (e.hide) return '';
    const q = o.fixed ? { x: 0, y: 0 } : O(k), z = many ? 1 : (e.s ?? 100) / 100;
    return `<g data-part="${k}" data-cx="${n(cx)}" data-cy="${n(cy)}"${o.fixed ? ' data-fx="1"' : ''}${q.x || q.y || e.r || z !== 1 ? ` transform="translate(${n(cx + q.x)} ${n(cy + q.y)}) rotate(${e.r || 0}) scale(${z}) translate(${n(-cx)} ${n(-cy)})"` : ''}>${inner}</g>`;
  };
  const K = (k) => ((v.knobs?.[k] ?? ed.knobs.find((x) => x[0] === k)?.[4] ?? 100) / 100) * (many && k === 'size' ? (v.parts?.panel?.s ?? 100) / 100 : 1);
  const R = (i, role) => (v.fonts?.[i] || all ? `@${v.fonts?.[i] || all}` : role);
  // 圖片位：img(次序, x, y, 闊, 高)；自動裁滿，焦點同放大由用家揀
  const src = (i) => v.pics?.[i] || s.pics?.[i]?.d || '', fit = (i) => ({ x: 50, y: 50, z: 100, a: s.pics?.[i]?.a || 1, ...v.fit?.[i] }); // a＝原圖闊除高
  const img = (i, x, y, w, h, cls = 'pic') => {
    const q = fit(i), z = q.z / 100, at = (k, a, b, c) => (k < 34 ? a : k > 66 ? c : b);
    return `<svg x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}" overflow="hidden"><image class="${cls}" data-pic="${i}" href="${src(i)}" x="${n((w - w * z) * (q.x / 100))}" y="${n((h - h * z) * (q.y / 100))}" width="${n(w * z)}" height="${n(h * z)}" preserveAspectRatio="x${at(q.x, 'Min', 'Mid', 'Max')}Y${at(q.y, 'Min', 'Mid', 'Max')} slice"/></svg>`;
  };
  const root = `${sc}-v7`, r = s.draw({ ...size, ...(s.follow ? { speech: { ...(speech || speechFor({ start: 0, duration: dur || s.dur, props }, [], t[0])), look: { font: v.font || '', finish: v.finish || '' } }, space, place: v.place || '', come: v.come || '', own: props.anchorX !== undefined || props.anchorY !== undefined } : {}), t, col, R, P, K, O, E, pin, img, src, fit, hint: Number(lang), S: (q) => q.split(',').map((x) => `#${root} ${x}`).join(','), u: (k) => `${sc}-${k}`, anchor: { x: pct(props.anchorX, s.anchor?.x ?? 50), y: pct(props.anchorY, s.anchor?.y ?? 50) } });
  const js = v.speed ? `tl.add((function(){var tl=gsap.timeline();${r.js}return tl;})().timeScale(${v.speed / 100}),0);` : r.js;
  return { html: svg(root, size, r.svg, opacity), css: '', gsapScript: js };
}
// 元素外框：有 data-box 就以佢為準（例如掃光唔計入大字嘅範圍）
export const partRect = (el) => (el.querySelector(':scope > [data-box]') || el).getBoundingClientRect();
