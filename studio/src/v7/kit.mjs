// v7 效果引擎底層：四語選字、按真實字闊排版、材質同手工外形。
// 所有亂數由種子決定，舞台、預覽同匯出畫出嚟一模一樣。
import { METRICS } from './font-metrics.mjs';
import { missingGlyphs } from '../font-coverage.mjs';
import { fontsForText } from '../creative-fonts.mjs';

const HAN = /[㐀-鿿]/u, KANA = /[ぁ-ヿ]/u, HANGUL = /[가-힣]/u;
// 淨漢字分唔到中日，要靠介面語言提示（hint：0 繁中、1 英、2 韓、3 日）
export const langOf = (text, hint = 0) => {
  const t = String(text || '');
  if (HANGUL.test(t)) return 'ko';
  if (KANA.test(t)) return 'ja';
  if (HAN.test(t)) return Number(hint) === 3 ? 'ja' : 'zh';
  return 'en';
};

// 每種字體角色喺四種語言嘅選擇；頭一款優先，缺字先用下一款
const ROLES = {
  bone: { en: ['sweibonesans'], zh: ['sweibonesans'], ja: ['sweibonesans'], ko: ['sweibonesans'] },
  sugar: { en: ['abril'], zh: ['sweisugar'], ja: ['sweisugar'], ko: ['sweisugar'] },
  fan: { en: ['chango'], zh: ['sweifansans'], ja: ['sweifansans'], ko: ['sweifansans'] },
  spray: { en: ['rubikspraypaint'], zh: ['sweifansans'], ja: ['reggaeone', 'sweifansans'], ko: ['blackhansans', 'sweifansans'] },
  stitch: { en: ['chango'], zh: ['sweimeatball'], ja: ['sweimeatball'], ko: ['sweimeatball'] },
  toy: { en: ['modak'], zh: ['sweixdpearl'], ja: ['cherrybombone', 'sweixdpearl'], ko: ['sweixdpearl'] },
  dash: { en: ['fasterone'], zh: ['sweigothicleg'], ja: ['sweigothicleg'], ko: ['sweigothicleg'] },
  chalk: { en: ['londrinasolid'], zh: ['nanifont', 'note'], ja: ['yuseimagic', 'nanifont'], ko: ['nanumpenscript', 'notosanskr'] },
  pen: { en: ['permanent'], zh: ['nanifont', 'note'], ja: ['yuseimagic', 'nanifont'], ko: ['dongle', 'notosanskr'] },
  ink: { en: ['waterbrush'], zh: ['bakudai', 'lxgwwenkaitc'], ja: ['yujiboku', 'bakudai'], ko: ['eastseadokdo', 'notosanskr'] },
  heavy: { en: ['anton'], zh: ['notosanstc'], ja: ['delagothic', 'notosansjp'], ko: ['blackhansans', 'notosanskr'] },
  wide: { en: ['bowlbyone'], zh: ['notosanstc'], ja: ['delagothic', 'notosansjp'], ko: ['blackhansans', 'notosanskr'] },
  round: { en: ['chango'], zh: ['chirongoroundtc'], ja: ['zenmarugothicb', 'notosansjp'], ko: ['jua', 'notosanskr'] },
  serif: { en: ['abril'], zh: ['notoseriftc'], ja: ['shipporiminchob1', 'notosansjp'], ko: ['songmyung', 'notosanskr'] },
  fine: { en: ['instrumentserif'], zh: ['notoseriftc'], ja: ['shipporiminchob1', 'notosansjp'], ko: ['gowunbatang', 'notosanskr'] },
  italic: { en: ['instrumentserifitalic'], zh: ['lxgwwenkaitc'], ja: ['yujiboku', 'notosansjp'], ko: ['songmyung', 'notosanskr'] },
  hand: { en: ['permanent'], zh: ['note', 'lxgwmarkergothic'], ja: ['yuseimagic', 'notosansjp'], ko: ['nanumpenscript', 'notosanskr'] },
  marker: { en: ['permanent'], zh: ['lxgwmarkergothic'], ja: ['yuseimagic', 'notosansjp'], ko: ['dohyeon', 'notosanskr'] },
  pixel: { en: ['pressstart'], zh: ['cubic11'], ja: ['dotgothic16', 'notosansjp'], ko: ['dohyeon', 'notosanskr'] },
  type: { en: ['courierprimebold'], zh: ['notoseriftc'], ja: ['shipporiminchob1', 'notosansjp'], ko: ['gowunbatang', 'notosanskr'] },
  mono: { en: ['spacemono'], zh: ['notosanstc'], ja: ['notosansjp'], ko: ['notosanskr'] },
  label: { en: ['archivoblack'], zh: ['notosanstc'], ja: ['notosansjp'], ko: ['notosanskr'] },
  black: { en: ['unifrakturcook'], zh: ['notoseriftc'], ja: ['shipporiminchob1', 'notosansjp'], ko: ['songmyung', 'notosanskr'] },
  signpaint: { en: ['yesevaone'], zh: ['sweispring'], ja: ['kaiseiharuno'], ko: ['songmyung', 'notosanskr'] },
  script: { en: ['pinyonscript'], zh: ['lxgwwenkaitc'], ja: ['yujiboku', 'notosansjp'], ko: ['nanumbrushscript', 'notosanskr'] },
};
export function fontFor(role, text, hint = 0) {
  // @ 開頭＝用家自己揀嘅字體；揀完再改字而缺字，先自動換成同類齊字字體
  if (String(role)[0] === '@') { const k = role.slice(1); return missingGlyphs(k, text) ? fontsForText(k, text).at(-1) : k; }
  const lang = langOf(text, hint), list = [].concat((typeof role === 'object' ? role : ROLES[role] || ROLES.heavy)[lang]);
  const probe = lang === 'ko' ? String(text).replace(/[㐀-鿿]/gu, '') : String(text);
  return list.find((k) => !missingGlyphs(k, probe)) || list.at(-1);
}
// 數字同英文跟返指定嗰段字嘅字體，唔會喺中日韓版面多出第三隻字體；用家自己揀咗字體就照用
export const tie = (role, text, hint = 0) => (typeof role === 'string' ? role : { ...role, en: fontFor(role, text, hint) });
export const face = (key) => `ACFace_${key}`;

const metric = (key) => METRICS[key] || { w: null, c: 1000, cap: 720, t: 800, b: -60, a: 1000, d: 250 };
const advance = (m, ch) => {
  const c = ch.codePointAt(0);
  if (c >= 32 && c < 127) return m.w ? m.w[c - 32] : 600;
  return HAN.test(ch) || KANA.test(ch) || HANGUL.test(ch) || (c >= 0x3000 && c <= 0x303f) || c >= 0xff00 ? m.c : 600;
};
export const widthOf = (text, key, size, track = 0) => {
  const m = metric(key), list = Array.from(String(text));
  return list.reduce((n, ch) => n + (advance(m, ch) / 1000) * size, 0) + Math.max(0, list.length - 1) * track * size;
};
// 字嘅視覺頂同底（相對基線，向上為正），用嚟貼邊同垂直置中
export const inkOf = (text, key, size) => {
  const m = metric(key), cjk = HAN.test(text) || KANA.test(text) || HANGUL.test(text);
  return { top: ((cjk ? m.t : m.cap) / 1000) * size, bottom: ((cjk ? m.b : 0) / 1000) * size };
};
export const optic = (text, key) => { const i = inkOf(text, key, 1); return langOf(text) === 'en' ? 1 : Math.max(1, Math.min(1.4, 0.86 / Math.max(0.4, i.top - i.bottom))); };
export function fitSize(text, key, boxW, boxH = Infinity, track = 0, max = 2000) {
  const unit = widthOf(text, key, 1, track) || 1, ink = inkOf(text, key, 1);
  return Math.min(max, boxW / unit, boxH / Math.max(0.1, ink.top - ink.bottom));
}

// 斷行：中日文按詞，英韓文按空格；避免孤字，亦避免一行長一行短
const LOCALE = { zh: 'zh-Hant', ja: 'ja', ko: 'ko', en: 'en' };
const NO_END = /[「『（《【“‘([]$/u;
const NO_START = /^[，。、！？：；）」』】》…・ー,.!?:;)\]]/u;
function tokens(text, lang) {
  const t = String(text).trim().replace(/\s+/g, ' ');
  if (lang === 'en' || lang === 'ko') return t.split(' ').map((w, i) => (i ? ` ${w}` : w));
  const raw = typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter(LOCALE[lang], { granularity: 'word' }).segment(t)].map((s) => s.segment)
    : Array.from(t);
  return raw.reduce((out, w) => { if (out.length && (NO_START.test(w) || NO_END.test(out[out.length - 1]) || (lang === 'zh' && /^[杯個件次天日年月步款條張位種分秒折歲人期集章課]/u.test(w) && /[一二兩三四五六七八九十百千幾\d]$/u.test(out[out.length - 1])) || (lang === 'ja' && /^目/u.test(w) && /[一二三四五六七八九十0-9].?$/u.test(out[out.length - 1])) || (lang === 'ja' && /^[ぁ-ゖー]/u.test(w) && !/[、。！？]$/u.test(out[out.length - 1])))) out[out.length - 1] += w; else out.push(w); return out; }, []);
}
export function wrap(text, key, count, hint = 0) {
  const manual = String(text).split('\n').map((s) => s.trim()).filter(Boolean);
  if (manual.length > 1) return manual;
  const lang = langOf(text, hint), tk = tokens(text, lang), n = Math.min(count, tk.length);
  if (n <= 1) return [String(text).trim()];
  const join = (a, b) => tk.slice(a, b).join('').trim();
  const cost = (a, b) => {
    const s = join(a, b), chars = Array.from(s.replace(/[\s\p{P}]/gu, '')).length;
    const orphan = lang === 'en' ? chars < 3 : chars < 2;
    return widthOf(s, key, 1) ** 2 * (b < tk.length && /[，。、！？；：,.!?;:]$/u.test(s) ? 0.68 : 1) + (orphan ? 400 : 0);
  };
  const memo = new Map();
  const best = (from, left) => {
    const id = `${from}:${left}`;
    if (memo.has(id)) return memo.get(id);
    let out = { cost: Infinity, cuts: [] };
    if (left === 1) out = { cost: cost(from, tk.length), cuts: [tk.length] };
    else for (let i = from + 1; i <= tk.length - left + 1; i++) {
      const rest = best(i, left - 1), c = cost(from, i) + rest.cost;
      if (c < out.cost) out = { cost: c, cuts: [i, ...rest.cuts] };
    }
    memo.set(id, out);
    return out;
  };
  let at = 0;
  const out = best(0, n).cuts.map((c) => { const s = join(at, c); at = c; return s; }).filter(Boolean);
  return n > 1 && out.some((s) => Array.from(s.replace(/[\s\p{P}]/gu, '')).length < 2) ? wrap(text, key, n - 1, hint) : out;
}
// 試 1 至 maxLines 行，揀字最大嗰個排法
export function setBlock(text, role, boxW, boxH, { maxLines = 3, lead = 1.02, track = 0, hint = 0, max = 2000 } = {}) {
  const key = fontFor(role, text, hint);
  let pick = null;
  for (let n = 1; n <= maxLines; n++) {
    const lines = wrap(text, key, n, hint), ink = inkOf(text, key, 1);
    const tall = ink.top - ink.bottom + (lines.length - 1) * lead;
    const size = Math.min(max * optic(text, key), boxH / tall, ...lines.map((l) => fitSize(l, key, boxW, Infinity, track)));
    if (!pick || size > pick.size * 1.04) pick = { key, lines, size, height: tall * size, ink: { top: ink.top * size, bottom: ink.bottom * size }, step: lead * size, track };
  }
  return pick;
}

export const mix = (a, b, k) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const rnd = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const f = (n) => +Number(n).toFixed(2);

// SVG 文字：textLength 鎖死闊度，字體細微差異都唔會撐爆版面
export function textLine(text, key, size, x, y, { anchor = 'start', fill = '#111', track = 0, weight = 900, cls = '', extra = '', lock = true } = {}) {
  const w = widthOf(text, key, size, track), left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const many = Array.from(String(text)).length > 1;
  return `<text${cls ? ` class="${cls}"` : ''} x="${f(left)}" y="${f(y)}" font-family="${face(key)}" font-weight="${weight}" font-size="${f(size)}" fill="${fill}"${track ? ` letter-spacing="${f(track * size)}"` : ''}${lock && many ? ` textLength="${f(w)}" lengthAdjust="spacingAndGlyphs"` : ''} xml:space="preserve" ${extra}>${esc(text)}</text>`;
}
// 逐字擺位，俾每隻字有自己角度、顏色同出場時間
export function glyphs(text, key, size, x, y, track = 0) {
  const m = metric(key); let at = x;
  return Array.from(String(text)).map((ch, i) => { const w = (advance(m, ch) / 1000) * size, g = { ch, i, x: at, y, w, size, cx: at + w / 2, cy: y - inkOf(ch, key, size).top / 2 }; at += w + track * size; return g; });
}

// —— 外形 ——
export const path = (pts, close = true) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${close ? 'Z' : ''}`;
export function tornRect(x, y, w, h, seed = 1, { top = true, right = false, bottom = true, left = false, amp = 9, step = 18 } = {}) {
  const r = rnd(seed), pts = [];
  const side = (x0, y0, x1, y1, rough) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = rough ? Math.max(2, Math.round(len / step)) : 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let i = 0; i < n; i++) { const u = i / n, k = rough && i ? (r() - 0.5) * 2 * amp : 0; pts.push([x0 + (x1 - x0) * u + nx * k, y0 + (y1 - y0) * u + ny * k]); }
  };
  side(x, y, x + w, y, top); side(x + w, y, x + w, y + h, right); side(x + w, y + h, x, y + h, bottom); side(x, y + h, x, y, left);
  return path(pts);
}
export function burst(cx, cy, r1, r2, n, turn = 0) {
  return path(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + turn, r = i % 2 ? r2 : r1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }));
}
export const sparkle = (cx, cy, r, k = 0.13) => `M${f(cx)} ${f(cy - r)}Q${f(cx + r * k)} ${f(cy - r * k)} ${f(cx + r)} ${f(cy)}Q${f(cx + r * k)} ${f(cy + r * k)} ${f(cx)} ${f(cy + r)}Q${f(cx - r * k)} ${f(cy + r * k)} ${f(cx - r)} ${f(cy)}Q${f(cx - r * k)} ${f(cy - r * k)} ${f(cx)} ${f(cy - r)}Z`;
export function handLine(x0, y0, x1, y1, seed = 1, amp = 7, n = 7) {
  const r = rnd(seed), pts = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (r() - 0.5) * amp, y0 + ((y1 - y0) * i) / n + (r() - 0.5) * amp * 2]);
  return pts.reduce((d, [x, y], i) => { if (!i) return `M${f(x)} ${f(y)}`; const [px, py] = pts[i - 1]; return `${d}Q${f(px)} ${f(py)} ${f((px + x) / 2)} ${f((py + y) / 2)}`; }, '') + `L${f(pts[n][0])} ${f(pts[n][1])}`;
}
export function handRing(cx, cy, rx, ry, seed = 1, turns = 1.12) {
  const r = rnd(seed), n = 26, pts = Array.from({ length: n + 1 }, (_, i) => { const a = -2.2 + (i / n) * Math.PI * 2 * turns, k = 1 + (r() - 0.5) * 0.07 + (i / n) * 0.05; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
  return pts.reduce((d, [x, y], i) => { if (!i) return `M${f(x)} ${f(y)}`; const [px, py] = pts[i - 1]; return `${d}Q${f(px)} ${f(py)} ${f((px + x) / 2)} ${f((py + y) / 2)}`; }, '');
}

// —— 材質（id 要加場景前綴，避免同一畫面兩個效果撞名）——
export const defs = {
  // 紙紋：令平色位有 6–14 級亮度起伏
  paper: (id, seed = 3, amount = 0.2) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="${seed}" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${seed + 1}" result="b"/><feMerge result="n"><feMergeNode in="a"/><feMergeNode in="b"/></feMerge><feColorMatrix in="n" values="0 0 0 0 .14  0 0 0 0 .11  0 0 0 0 .08  ${amount * 1.7} ${amount * 1.7} 0 0 ${-amount * 1.15}" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="t"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/></feMerge></filter>`,
  // 油墨唔均勻：字入面有細孔
  ink: (id, seed = 5, hole = 0.42) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="${seed}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 ${9 * (1 - hole)}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`,
  // 邊緣毛糙：蠟筆、印章
  rough: (id, seed = 7, amt = 7, freq = 0.04) => `<filter id="${id}" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${amt}" xChannelSelector="R" yChannelSelector="G"/></filter>`,
  // 髹喺牆上嘅漆：大片褪色加細孔，牆身質感會透返出嚟；wear 0 至 2
  worn: (id, seed = 4, wear = 1) => `<filter id="${id}" x="-2%" y="-6%" width="104%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="${seed}" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".011 .02" numOctaves="3" seed="${seed + 5}" result="b"/><feComposite in="a" in2="b" operator="arithmetic" k1="0" k2=".5" k3=".8" k4="0" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 ${f(8.4 - 2.85 * wear)}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`,
  shadow: (id, dx = 0, dy = 10, blur = 12, a = 0.38) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${blur}" flood-color="#120c06" flood-opacity="${a}"/></filter>`,
  // 粗粒：漸變色場同相紙用，唔會見到一級級色帶
  grain: (id, seed = 6, amount = 0.5) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  ${f(amount * 1.6)} 0 0 0 ${f(-amount * 0.42)}" result="n"/><feBlend in="SourceGraphic" in2="n" mode="soft-light" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>`,
  dots: (id, color, gap = 14, r = 4.4, turn = 22) => `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><circle cx="${gap / 2}" cy="${gap / 2}" r="${r}" fill="${color}"/></pattern>`,
};

// —— 時間軸 ——
export const tween = (sel, from, to, at = 0) => `tl.fromTo(${JSON.stringify(sel)},${JSON.stringify(from)},${JSON.stringify({ ...to, immediateRender: true })},${f(at)});`;
export const move = (sel, to, at = 0) => `tl.to(${JSON.stringify(sel)},${JSON.stringify(to)},${f(at)});`;
// 線條逐筆畫出（pathLength 統一做 1）；一定要熄 autoRound，唔係 GSAP 會將 0 至 1 四捨五入，條線變咗中途彈出嚟
export const draw = (sel, at = 0, duration = 0.5, ease = 'power2.inOut') => tween(sel, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration, ease, autoRound: false }, at);
export const DASH = 'pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"';

// 畫布比例：同一款效果喺 9:16、1:1、16:9 都按實際尺寸重排，唔係縮細直度版
export const board = (ratio = 9 / 16) => (ratio >= 1 ? { W: Math.round(1080 * ratio), H: 1080 } : { W: 1080, H: Math.round(1080 / ratio) });
export const svg = (id, { W, H }, inner, opacity = 1) => `<svg id="${id}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;overflow:hidden;opacity:${opacity}">${inner}</svg>`;
