import { langOf, fontFor, widthOf, inkOf, textLine, glyphs, tween, mix, DASH, draw as stroke } from './kit.mjs';
import { PLACES, setOf, toneOf } from './looks.mjs';

const f = (n) => +Number(n).toFixed(2);
const clean = (s) => String(s).replace(/[，,。.、；;：:]+$/u, '').trim();
const LIGHT = { en: /^(?:a|an|the|of|to|in|on|at|by|for|with|from|and|or|but|so|if|as|is|are|was|were|be|my|your|our|their|his|her|its|this|that|these|those|i|you|we|they|he|she|it|not|until|because|then|than|into|about|just|do|will)$/i, zh: /^[的了過著嗎吧呢啊也都就在是把我你他她它很最更又再先]$/u, ja: /^[ぁ-ん]{1,2}$/u, ko: /^.$/u };
const show = (sel, a) => `tl.fromTo(${JSON.stringify(sel)},{autoAlpha:0},{autoAlpha:1,duration:0.04,ease:"none",immediateRender:true},${f(a)});`;
const hide = (sel, at, from = 1, duration = 0.08) => `tl.fromTo(${JSON.stringify(sel)},{autoAlpha:${from}},{autoAlpha:0,duration:${duration},ease:"none",immediateRender:false},${f(at)});`;
function zones({ W, H, anchor, space, place, own, modes, need = 10 }) {
  const wide = W / H > 1.2, sq = !wide && W / H > 0.8, Z = (x, y, w, h) => ({ x: W * x / 100, y: H * y / 100, w: W * w / 100, h: H * h / 100 }), mode = place || (wide ? modes[1] : 'top'), glow = (k) => (space?.lit ? space.lit[k] : 70);
  let mine = null; if (own) { const z = Z(anchor.x, anchor.y, wide ? 42 : 84, wide ? 46 : sq ? 30 : 19); mine = { wide, mode: 'own', lit: space?.lit ? Math.max(...space.lit) : 70, up: null, low: z, mid: z }; }
  let up = null, low, mid, lit = glow(1);
  if (wide) { const s = space || { left: 48, right: 100 }, right = 100 - s.right > s.left, a = right ? s.right + 1.5 : 4, b = right ? 96 : s.left - 1.5, ok = b - a >= 22, x = (a + b) / 2, w = Math.min(46, b - a); low = ok ? Z(x, 67, w, 38) : Z(50, 82, 80, 22); up = ok ? Z(x, 28, w, 32) : null; mid = ok ? Z(x, 50, w, 64) : low; if (ok) lit = glow(right ? 3 : 2); }
  else { const room = space ? space.top - 8.2 : 0; up = room >= need ? Z(50, 7 + room / 2, 86, room) : null; if (up && mode === 'top') lit = glow(0); low = sq ? Z(50, 81, 84, 28) : Z(50, 78, 84, 19); mid = low; }
  // 客人親手揀咗上面就一定喺上面：位淺就字細啲，唔會自己跌返落去
  const room = Math.max(10, space ? space.top - 8.2 : 10), high = Z(50, 7 + room / 2, 86, room), asked = wide ? up || Z(50, 16, 80, 22) : up || high; if (!wide) { high.tight = true; if (up) up.tight = true; }
  const side = (k) => (/left$/.test(k) ? -1 : /right$/.test(k) ? 1 : 0), level = (k) => (k.startsWith('top') ? 'top' : k.startsWith('bottom') ? 'bottom' : 'middle');
  const spot = (k, hard) => { const r = level(k), s = side(k), z = r === 'top' ? (hard || s ? asked : up || low) : r === 'bottom' ? low : wide ? mid : Z(50, 50, 84, 24); if (!s) return z; const w = wide ? 43 : 58, q = wide ? Z(50, r === 'top' ? 24 : r === 'bottom' ? 76 : 50, w, r === 'middle' ? 60 : 36) : z; return { ...q, x: W * (s < 0 ? 4 + w / 2 : 96 - w / 2) / 100, w: W * w / 100 }; };
  if (place && !mine) { if (level(place) === 'top') up = asked; if (!wide) lit = glow(level(place) === 'top' ? 0 : 1); else if (side(place)) lit = glow(side(place) < 0 ? 2 : 3); }
  const at = (g) => { const k = g?.place || (mine ? 'own' : mode); return k === 'own' ? mine.low : spot(k, Boolean(g?.place || place)); };
  return mine ? { ...mine, at } : { wide, mode, lit, up, low, mid, at };
}
const shade = (id, U, c, k) => `<filter id="${id}" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="${f(U * 0.002)}" stdDeviation="${f(U * 0.003)}" flood-color="${c}" flood-opacity="${f(Math.min(1, 0.7 * k))}"/><feDropShadow dx="0" dy="${f(U * 0.003)}" stdDeviation="${f(U * 0.018)}" flood-color="${c}" flood-opacity="${f(Math.min(1, 0.6 * k))}"/></filter>`;
const DULL = /^(?:就會|就不會|不會|不再|不要|不能|需要|應該|真的|只要|不是|還是|可以|什麼|甚麼|因為|所以|如果|但是|其實|就是|已經|沒有|怎麼|怎樣|時候|覺得|知道|一個|這個|那個|很多|以前|後來|才能|不用|所有|自己|通常|可能|還沒有|還沒|還有|從來沒|從來沒有|不一定|連續|always|still|really|most|people|here|there|them|some|every)$/i;
const weigh = (x) => x.w + (/[\d二兩三四五六七八九十百千萬]/u.test(x.s) ? 20 : 0) - (DULL.test(x.s) ? 10 : 0) - (/^[ぁ-ゖー]+$/u.test(x.s) ? 8 : 0) - (/的$/u.test(x.s) ? 3 : 0);
const GROW = 0.36; // 重點字預設放大幾多
function setup({ z0, speech, R, hint, role, accent, fat, K }) {
  const all = speech.groups.map((g) => g.text).join(''), base = R(0, role), key = fontFor(base, all, hint), k = inkOf(all, key, 1), lang = langOf(all, hint), gap = ['en', 'ko'].includes(lang) ? 0.27 : 0.03, every = lang === 'en' && accent && typeof base !== 'string' && K('accent') > 0 ? Math.max(1, Math.round(3 / K('accent'))) : 0, plump = lang !== 'en' && typeof base !== 'string' && K('accent') > 0 ? { zh: [fat, 'notosanstc'], ja: ['delagothic', 'notosansjp'], ko: ['blackhansans', 'notosanskr'] } : null; if (plump) plump.en = plump[lang]; // 淨數字都跟返同一隻粗體
  // 現成字體組合：成個效果一套，或者某一句自己一套；用家喺字體欄自己揀過就跟佢
  const sets = new Map(), typeFor = (id) => { const set = setOf(id); if (!set) return null; if (!sets.has(id)) { const own = fontFor(set.role, all, hint); sets.set(id, { key: own, k: inkOf(all, own, 1), fat: K('accent') > 0 ? (lang === 'en' ? set.fat : { ...set.fat, en: set.fat[lang] }) : null }); } return sets.get(id); };
  let heroes = 0;
  const groups = speech.groups.map((g) => {
    const type = typeFor(g.font || (typeof base === 'string' ? '' : speech.look?.font)), face = type?.key || key, tone = g.tone || g.hue ? [...(toneOf(g.tone) || [])] : null; if (tone && g.hue) tone[1] = g.hue;
    const items = g.words.map((w) => ({ s: clean(w.text), start: w.start })).filter((w) => w.s).map((w) => ({ ...w, key: face, tone, finish: g.finish || speech.look?.finish || '', big: (g.size || 100) / 100, w: widthOf(w.s, face, 1), light: LIGHT[langOf(w.s, hint)].test(w.s) })); return { ...g, items, type, star: -1, end_: speech.dur }; }).filter((g) => g.items.length);
  const parts = new Map(); groups.forEach((g) => parts.set(g.part ?? g.sentence, [...(parts.get(g.part ?? g.sentence) || []), g]));
  // 差唔多咁實在嘅字，揀近句尾嗰個，因為重音多數落喺句尾
  for (const gs of parts.values()) { let top = null, at = 0; const pool = gs.some((g) => g.asked) ? gs.filter((g) => g.asked) : gs, all = pool.reduce((t, g) => t + g.items.length, 0); for (const g of pool) g.items.forEach((x, n) => { const v = weigh(x) + (++at / all) * (lang === 'en' ? 4 : 0.6); if (!x.light && !DULL.test(x.s) && (!top || v >= top.v)) top = { g, n, v }; }); if (top) top.g.star = top.n; }
  for (const { items, star, type } of groups) items.forEach((x, n) => {
    const hit = n === star, plain = type?.key || key, fatten = type ? type.fat : plump; let ink = type?.k || k; x.rel = hit ? 1 + GROW * K('key') : x.light ? (['zh', 'ja'].includes(lang) ? 0.93 : 0.88) : 1;
    if (hit && !type && every && heroes++ % every === Math.min(1, every - 1)) { x.key = fontFor({ en: accent }, x.s, 1); x.rel *= inkOf('H', key, 1).top / inkOf('H', x.key, 1).top; ink = inkOf(x.s, x.key, 1); }
    if (hit && fatten) { const own = inkOf(x.s, plain, 1); x.key = fontFor(fatten, x.s, hint); ink = inkOf(x.s, x.key, 1); x.rel *= (own.top - own.bottom) / (ink.top - ink.bottom); }
    x.rel *= x.big; x.w = widthOf(x.s, x.key, 1) * x.rel; x.top = ink.top * x.rel; x.low = ink.bottom * x.rel;
  });
  // 字邊：後面愈光，深色邊愈實，白字同彩色字先睇得清
  return { gap, groups, edge: (0.045 + 0.075 * Math.max(0, Math.min(1, (z0.lit - 15) / 40))) * K('shade') };
}
const rowOf = (row, d) => { const top = Math.max(...row.map((x) => x.top)), low = Math.min(...row.map((x) => x.low)); return { row, top, h: top - low, w: row.reduce((s, x) => s + x.w, 0) + d.gap * (row.length - 1) }; };
const lone = (r) => r.length === 1 && (r[0].light || Array.from(r[0].s).length < 2);
const splits = (g, d) => Array.from({ length: g.items.length }, (_, c) => (c ? [g.items.slice(0, c), g.items.slice(c)] : [g.items])).filter((v, c) => !c || !v.some(lone)).map((v) => v.map((r) => rowOf(r, d)));
const COME = {
  pop: (z) => ({ scale: 0.5, y: z * 0.2, dur: 0.26, ease: 'back.out(2)' }), slam: () => ({ scale: 1.8, dur: 0.2, ease: 'power3.out' }), slide: (z) => ({ x: -z * 0.9, dur: 0.26, ease: 'power3.out' }),
  blur: (z) => ({ filter: `blur(${f(z * 0.22)}px)`, scale: 1.12, dur: 0.34, ease: 'power2.out' }), rise: (z) => ({ y: z * 0.8, dur: 0.26, ease: 'power3.out' }), drop: (z) => ({ y: -z * 1.1, dur: 0.42, ease: 'bounce.out' }),
};
const coat = (c, w, o = 1, dx = 0, dy = dx) => ({ fill: c, dx, dy, extra: `stroke="${c}" stroke-width="${f(w)}" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}` });
const soft = (q, b) => ({ ...q, extra: `${q.extra} style="filter:blur(${f(b)}px)"` });
function coats(kind, hit, fill, c, size, edge) {
  if (kind === 'thick') return [coat(c[2], size * Math.max(0.13, edge * 1.9)), { fill }];
  if (!hit || !['solid', 'glow', 'double'].includes(kind)) return null;
  if (kind === 'solid') { const deep = mix(c[1], c[2], 0.52), step = size * 0.013; return [coat(c[2], size * edge * 1.3, 1, step * 6), coat(c[2], size * edge * 1.3), ...[6, 5, 4, 3, 2, 1].map((k) => coat(deep, size * 0.012, 1, step * k)), { fill }]; }
  if (kind === 'glow') return [soft(coat(c[2], size * 0.36, 0.55), size * 0.1), soft(coat(c[1], size * 0.3, 0.75), size * 0.085), soft(coat(c[1], size * 0.18), size * 0.035), coat(mix(c[1], c[2], 0.86), size * Math.max(0.13, edge * 1.3)), { fill: mix(c[1], '#ffffff', 0.8) }];
  return [coat(c[2], size * (0.27 + edge * 0.5)), coat(c[1], size * 0.25), coat(c[2], size * Math.max(0.135, edge * 1.2)), { fill: c[0] }];
}
const colourOf = (it, col) => (it.tone ? [0, 1, 2].map((k) => it.tone[k] || col[k]) : col);
function setRow({ row, first, i, x, base, size, d, S, col, star, grow, come = 'pop', plain = false }) {
  let svg = '', js = '', at = x;
  row.forEach((it, n) => {
    const id = `w${i}-${first + n}`, sel = S('.' + id), a = Math.max(0, it.start - 0.04), hit = first + n === star, own = hit && grow, z = size * it.rel, c = colourOf(it, col), fill = hit && !plain ? c[1] : c[0], stack = coats(it.finish, hit, fill, c, size * it.big, d.edge), line = `stroke="${c[2]}" stroke-width="${f(size * d.edge * Math.min(1.12 * it.big, it.rel))}" stroke-linejoin="round"`;
    js += show(sel, a);
    if ((come === 'type' || come === 'hop') && !own) {
      const list = glyphs(it.s, it.key, z, at, base).filter((g) => g.ch.trim()), step = Math.min(0.045, 0.26 / list.length), draw = ({ dx = 0, dy = 0, ...o }) => list.map((g, k) => `<g class="${id}-${k}">${textLine(g.ch, it.key, z, g.x + dx, base + dy, { fill, weight: 900, ...o })}</g>`).join('');
      svg += `<g class="${id}">${(stack || [{ extra: line }, {}]).map(draw).join('')}</g>`; js += list.map((_, k) => show(S(`.${id}-${k}`), a + k * step) + (come === 'hop' ? tween(S(`.${id}-${k}`), { y: z * 0.6 }, { y: 0, duration: 0.26, ease: 'back.out(2.6)' }, a + k * step) : '')).join('');
    } else {
      const { dur, ease, ...from } = own ? { scale: grow, dur: 0.3, ease: 'back.out(2)' } : COME[come](z), to = Object.fromEntries(Object.keys(from).map((k) => [k, k === 'scale' ? 1 : k === 'filter' ? 'blur(0px)' : 0])), o = { svgOrigin: `${f(own ? at : at + (it.w * size) / 2)} ${f(base)}`, smoothOrigin: false };
      svg += `<g class="${id}">${(stack || [{ fill, extra: `${line} paint-order="stroke"` }]).map(({ dx = 0, dy = 0, ...o }) => textLine(it.s, it.key, z, at + dx, base + dy, { weight: 900, ...o })).join('')}</g>`; js += tween(sel, { ...from, ...o }, { ...to, duration: dur, ease, ...o }, a);
    }
    at += (it.w + d.gap) * size;
  });
  return { svg, js };
}
const leave = (sel, g, last) => (last && !(g.until < g.end_ - 0.1) ? '' : hide(sel, g.until - 0.09, 1, 0.05));
const fold = (items, first, d, w, cap, h = Infinity, lead = 0.3) => { const r = rowOf(items, d); let best = { rows: [{ r, first }], z: Math.min(cap, w / r.w, h / r.h) }; if (best.z < cap * 0.72) for (let c = 1; c < items.length; c++) { if (lone(items.slice(0, c)) || lone(items.slice(c))) continue; const a = rowOf(items.slice(0, c), d), b = rowOf(items.slice(c), d), z = Math.min(cap, w / a.w, w / b.w, h / (a.h + b.h + lead)); if (z > best.z * 1.02) best = { rows: [{ r: a, first }, { r: b, first: first + c }], z }; } return best; };
const wrap = (u, U, col, K, P, { x, y, w, h }, svg, z0) => `<defs>${shade(u('sd'), U, col[2], K('shade'))}</defs>${P('panel', x, y, `<rect data-box="1" x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${f(w)}" height="${f(h)}" fill="none"/>${PLACES.map((k) => { const s = z0.at({ place: k }); return `<rect data-spot="${k}" x="${f(s.x - s.w / 2)}" y="${f(s.y - s.h / 2)}" width="${f(s.w)}" height="${f(s.h)}" fill="none"/>`; }).join('')}<g filter="url(#${u('sd')})">${svg}</g>`)}`;

function beats(g) {
  const out = []; let hold = [];
  g.items.forEach((it, n) => { hold.push({ it, n }); if (!it.light || n === g.items.length - 1 || (hold.length > 1 && g.items[n + 1].start - hold[0].it.start > 0.4)) { out.push(hold); hold = []; } });
  if (out.length > 1 && out.at(-1).every((e) => e.it.light)) out.splice(-2, 2, [...out.at(-2), ...out.at(-1)]);
  for (let k = 0; k < out.length - 1;) { if (out[k + 1][0].it.start - out[k][0].it.start < 0.32) out.splice(k, 2, [...out[k], ...out[k + 1]]); else k++; }
  return out.map((v, k) => ({ items: v.map((e) => e.it), first: v[0].n, until: out[k + 1] ? out[k + 1][0].it.start : g.until, more: k < out.length - 1 }));
}
const lines = (o) => ({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) => {
  const z0 = zones({ W, H, anchor, space, place, own, modes: ['bottom', 'middle'], need: o.need || 8.5 }), U = Math.min(W, H), q0 = z0.at(), cap = U * o.cap * (z0.wide ? 0.86 : 1) * K('size'), lead = o.lead || 0.3, d = setup({ z0, speech, R, hint, role: o.role, fat: o.fat, accent: o.accent, K: o.even ? (k) => (k === 'key' || k === 'accent' ? 0 : K(k)) : K }); let svg = '', js = '';
  d.groups.forEach((g, i) => (o.beats ? beats(g) : [{ items: g.items, first: 0, until: g.until }]).forEach((pg, n) => {
    const q = z0.at(g);
    const b = fold(pg.items, pg.first, d, q.w, cap, q.h, lead), sum = b.rows.reduce((t, e) => t + e.r.h, 0) + lead * (b.rows.length - 1), z = Math.min(b.z, q.h / sum), id = S(`.b${i}-${n}`), begin = g.items[0].start; let y = q.y - (sum * z) / 2, inner = '';
    for (const e of b.rows) {
      const x = q.x - (e.r.w * z) / 2, base = y + e.r.top * z, r = setRow({ row: o.even ? e.r.row.map((it) => ({ ...it, start: begin })) : e.r.row, first: e.first, i, x, base, size: z, come: come || o.come, d, S, col, plain: Boolean(o.mark), star: o.even ? -1 : g.star }); inner += r.svg; js += r.js; let at = x;
      e.r.row.forEach((it, k) => {
        const m = e.first + k, w = it.w * z, c = colourOf(it, col);
        if (o.even) { const from = Math.max(it.start, begin + 0.24), next = g.items[m + 1]?.start, sel = S(`.h${i}-${m}`); if (next === undefined || next > from + 0.05) { inner += `<g class="h${i}-${m}">${(coats(it.finish, true, c[1], c, z * it.big, d.edge) || [{ fill: c[1], extra: `stroke="${c[2]}" stroke-width="${f(z * d.edge * it.big)}" stroke-linejoin="round" paint-order="stroke"` }]).map(({ dx = 0, dy = 0, ...q }) => textLine(it.s, it.key, z * it.rel, at + dx, base + dy, { weight: 900, ...q })).join('')}</g>`; js += show(sel, from) + (next === undefined ? '' : hide(sel, next - 0.02, 1, 0.05)); } }
        if (o.mark && m === g.star) { const v = base + z * (langOf(it.s, hint) === 'en' ? 0.3 : 0.2), line = `d="M${f(at)} ${f(v + z * 0.03)}Q${f(at + w * 0.45)} ${f(v - z * 0.07)} ${f(at + w)} ${f(v)}" fill="none" stroke-linecap="round" ${DASH}`; inner += `<g class="u${i}"><path class="q${i}" ${line} stroke="${c[2]}" stroke-width="${f(z * (0.13 + d.edge))}"/><path class="q${i}" ${line} stroke="${c[1]}" stroke-width="${f(z * 0.13)}"/></g>`; js += show(S('.u' + i), it.start + 0.14) + stroke(S('.q' + i), it.start + 0.14, 0.3); }
        at += w + d.gap * z;
      });
      y += (e.r.h + lead) * z;
    }
    svg += `<g class="b${i}-${n}">${inner}</g>`; js += pg.more ? hide(id, pg.until - 0.06, 1, 0.05) : leave(id, g, i === d.groups.length - 1);
  }));
  return { svg: wrap(u, U, col, K, P, q0, svg, z0), js };
};

const LINE = [
  ['你不用一次改掉所有習慣，先改一個最小的，連續做七天。', 'Start with one small change, keep it for seven days, then add the next.', '한 번에 다 바꾸지 말고, 가장 작은 것 하나만 이레 동안 해 보세요.', '一度に全部変えなくて大丈夫。小さいことを一つ、七日だけ続けてみて。'],
  ['先把重點說出來，再慢慢解釋，大家才會聽到最後。', 'Say the point first, explain it after, and people will stay to the end.', '핵심을 먼저 말하고, 설명은 그다음에 하면 끝까지 들어요.', '先に結論を話して、説明はそのあと。最後まで聞いてもらえます。'],
  ['做得慢沒有關係，停下來才可惜，今天先往前走一步。', 'Going slowly is fine, stopping is the problem, so take one step today.', '느려도 괜찮아요. 멈추지만 말고 오늘 한 걸음만 가 봐요.', 'ゆっくりでも大丈夫。止まらずに、今日は一歩だけ進もう。'],
  ['客人不是嫌你貴，是還沒看懂差別，先把差別講清楚。', 'People do not mind the price, they mind not knowing why, so show them why.', '비싸서가 아니라 차이를 몰라서예요. 먼저 차이를 보여 주세요.', '高いのではなく、違いが見えないだけ。まず違いを見せましょう。'],
  ['先寫下一句話，再刪掉一半，剩下的才是重點。', 'Write one sentence, cut it in half, and keep the part that is left.', '한 문장을 쓰고 절반을 지우면, 남은 말이 핵심이에요.', '一文を書いて、半分けずる。残った言葉が大事です。'],
  ['每日寫三句，一個月之後，你會多九十個題目。', 'Write three lines a day, and next month you have ninety ideas.', '하루 세 줄씩 쓰면, 한 달 뒤엔 소재가 아흔 개예요.', '毎日三行書けば、一か月後には九十のネタになる。'],
  ['看不懂的時候，先停一停，換一個例子再講。', 'When people look lost, stop, pick another example, and say it again.', '어려워하면 잠깐 멈추고, 다른 예로 다시 말해요.', '伝わらない時は、一度止まって、別の例で話そう。'],
  ['最貴的不是器材，最貴的是你一直沒有開始。', 'The gear is not the costly part, the costly part is never starting.', '비싼 건 장비가 아니라, 시작하지 않은 시간이에요.', '高いのは機材ではなく、始めない時間です。'],
  ['慢慢講，留一點空間，重要的話自然會被記住。', 'Speak slowly, leave some room, and the important words will stay.', '천천히 말하고 여백을 두면, 중요한 말이 남아요.', 'ゆっくり話して、間を置けば、大事な言葉が残る。'],
  ['開頭三秒，先講結果，再講你怎樣做到。', 'Use the first three seconds for the result, then explain how you did it.', '처음 삼 초는 결과부터, 방법은 그다음이에요.', '最初の三秒は結果から、やり方はそのあとで。'],
  ['你不需要更多時間，你需要更少選擇，從今晚開始。', 'You do not need more time, you need fewer choices, starting tonight.', '시간이 더 필요한 게 아니라 선택을 줄여야 해요, 오늘 밤부터.', '必要なのは時間ではなく、選択を減らすこと。今夜から始めよう。'],
];
const field = (i) => [{ label: ['未有字幕時用呢句', 'Line used before captions exist', '자막이 없을 때 쓰는 문장', '字幕がない時の文'], d: LINE[i] }];

export const SCENES_M = [
  {
    id: 'v7-weight-lines', follow: true, use: 'spoken', dur: 6, colors: ['#fffaf0', '#ffab4a', '#120d0b'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['輕重兩行', 'Light Then Loud', '작게 크게', '小さく大きく'], find: '跟聲|口播|字幕|大細|兩行|spoken|captions|two lines|자막|두 줄|字幕|二行', fields: field(0),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['top', 'middle'] }), U = Math.min(W, H), cap = U * (z0.wide ? 0.12 : 0.14) * K('size'), d = setup({ z0, speech, R, hint, role: { zh: 'notosanstc', en: 'bricolage', ko: 'notosanskr', ja: 'notosansjp' }, fat: 'sweixdpearl', accent: 'rakkas', K }); let svg = '', js = '';
      d.groups.forEach((g, i) => { const q = z0.at(g), bw = q.w, bh = Math.min(q.h, U * 0.38), small = 0.64, lead = 0.3, all = splits(g, d).map((rows, c) => { const rel = !c ? [1] : g.star >= 0 && g.star < c ? [1, small] : [small, 1], tall = rows.reduce((t, r, k) => t + r.h * rel[k], 0) + (c ? lead : 0); return { rows, rel, tall, z: Math.min(cap, bh / tall, ...rows.map((r, k) => bw / (r.w * rel[k]))) }; });
        let b = all[0]; if (b.z < cap * 0.86) for (const t of all.slice(1)) if (t.z > b.z * 1.04) b = t;
        let y = q.y - (b.tall * b.z) / 2, first = 0, inner = ''; b.rows.forEach((r, k) => { const z = b.z * b.rel[k], slack = bw - r.w * z, o = setRow({ row: r.row, first, i, x: q.x - bw / 2 + slack * 0.5, base: y + r.top * z, size: z, come: come || 'slam', d, S, col, star: g.star }); inner += o.svg; js += o.js; first += r.row.length; y += r.h * z + lead * b.z; });
        svg += `<g class="b${i}">${inner}</g>`; js += leave(S('.b' + i), g, i === d.groups.length - 1); });
      return { svg: wrap(u, U, col, K, P, z0.at({ star: 0 }), svg, z0), js };
    },
  },
  {
    id: 'v7-step-words', follow: true, use: 'spoken', dur: 6, colors: ['#fff8ee', '#ff9a7a', '#140e10'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['梯級分句', 'Stair Phrases', '계단 문장', '階段フレーズ'], find: '跟聲|口播|字幕|梯級|錯落|spoken|captions|steps|staggered|자막|계단|字幕|階段', fields: field(1),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['top', 'middle'] }), U = Math.min(W, H), cap = U * 0.13 * K('size'), d = setup({ z0, speech, R, hint, role: { zh: 'sweisugar', en: 'playfair', ko: 'notoserifkr', ja: 'bizudpmincho' }, fat: 'sweigothicleg', accent: 'lobster', K }), lead = 0.34; let svg = '', js = '';
      d.groups.forEach((g, i) => { const q = z0.at(g), bw = q.w, bh = Math.min(q.h, U * 0.42), rows = g.items.map((x) => [x]); // 細字黐落隔籬，最多三級
        for (let k = 0; k < rows.length - 1;) { if (rows[k].length === 1 && rows[k][0].light) { rows[k + 1].unshift(...rows[k]); rows.splice(k, 1); } else k++; }
        const end = rows.at(-1); if (rows.length > 1 && end.length === 1 && end[0].light) rows.splice(-2, 2, [...rows.at(-2), ...end]); // 尾行唔留一個虛字
        const cjk = ['zh', 'ja'].includes(langOf(g.text, hint)), len = (r) => r.reduce((t, x) => t + Array.from(x.s).length, 0);
        for (let k = 0; cjk && k < rows.length && rows.length > 1;) { if (len(rows[k]) > 1) { k++; continue; } if (k < rows.length - 1) rows.splice(k, 2, [...rows[k], ...rows[k + 1]]); else { rows.splice(k - 1, 2, [...rows[k - 1], ...rows[k]]); k--; } }
        while (rows.length > (cjk || q.h < H * 0.14 ? 2 : 3)) { let k = 0; for (let j = 1; j < rows.length - 1; j++) if (rowOf(rows[j], d).w + rowOf(rows[j + 1], d).w <= rowOf(rows[k], d).w + rowOf(rows[k + 1], d).w) k = j; rows.splice(k, 2, [...rows[k], ...rows[k + 1]]); }
        const n = rows.length, box = rows.map((r) => rowOf(r, d)), tall = box.reduce((t, r) => t + r.h, 0) + (n - 1) * lead, most = Math.max(...box.map((r) => r.w)), z = Math.min(cap, bh / tall, bw / most), room = Math.min(bw - most * z, U * 0.09 * (n - 1) * K('step')), dir = 1, left = q.x - (most * z + room) / 2; let y = q.y - (tall * z) / 2, first = 0, inner = '';
        box.forEach((r, k) => { const p = n > 1 ? k / (n - 1) : 0.5, x = left + room * (dir > 0 ? p : 1 - p) + (dir > 0 ? 0 : (most - r.w) * z), o = setRow({ row: r.row, first, i, x, base: y + r.top * z, size: z, come: come || 'slide', d, S, col, star: g.star }); inner += o.svg; js += o.js; first += r.row.length; y += (r.h + lead) * z; });
        svg += `<g class="b${i}">${inner}</g>`; js += leave(S('.b' + i), g, i === d.groups.length - 1); });
      return { svg: wrap(u, U, col, K, P, z0.at({ star: 0 }), svg, z0), js };
    },
  },
  {
    id: 'v7-side-notes', follow: true, use: 'spoken', dur: 6, colors: ['#fffdf6', '#8fd3ff', '#0d1413'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['留白旁述', 'Side Notes', '여백 메모', '余白のメモ'], find: '跟聲|口播|字幕|留白|旁邊|橫片|spoken|captions|side space|landscape|자막|여백|字幕|余白', fields: field(2),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['bottom', 'middle'] }), U = Math.min(W, H), q0 = z0.at(), near = q0.h > H * 0.15, cap = U * 0.115 * K('size'), d = setup({ z0, speech, R, hint, role: { zh: 'chirongoroundtc', en: 'outfit', ko: 'jua', ja: 'zenmarugothicb' }, fat: 'sweixdpearl', accent: 'fraunces', K }), lead = 0.3, air = U * 0.045; let svg = '', js = '';
      const roomOf = (g) => { const q = z0.at(g); return { bw: Math.min(q.w, W * 0.82), bh: Math.min(q.h, U * (z0.wide ? 0.32 : 0.22)) }; }, boxes = d.groups.map((g) => { let best = null; const { bw, bh } = roomOf(g); splits(g, d).forEach((rows, c) => { const tall = rows.reduce((t, r) => t + r.h, 0) + (rows.length - 1) * lead, z = Math.min(cap, bh / tall, ...rows.map((r) => bw / r.w)), even = c ? Math.abs(rows[0].w - rows[1].w) : 0; if (!best || z > best.z * 1.05 || (c && best.c && z > best.z * 0.98 && even < best.even)) best = { c, rows, tall, z, even }; }); return best; });
      d.groups.forEach((g, i) => { const q = z0.at(g), x0 = q.x - roomOf(g).bw / 2, b = boxes[i], next = (d.groups[i + 1]?.place || '') === (g.place || '') ? boxes[i + 1] : null, sel = S('.b' + i), h = b.tall * b.z; let y = q.y - h / 2, first = 0, inner = '';
        for (const r of b.rows) { const o = setRow({ row: r.row, first, i, x: z0.wide ? x0 : q.x - (r.w * b.z) / 2, base: y + r.top * b.z, size: b.z, come: come || 'pop', d, S, col, star: g.star }); inner += o.svg; js += o.js; first += r.row.length; y += (r.h + lead) * b.z; }
        svg += `<g class="b${i}">${inner}</g>`;
        if (boxes[i + 1] && (!near || !next)) js += leave(sel, g, false); else if (next) { const low = q.y + h / 2, to = q.y - (next.tall * next.z) / 2 - air, o = { svgOrigin: `${f(z0.wide ? x0 : q.x)} ${f(low)}`, smoothOrigin: false }, t = g.until - 0.17; js += `tl.fromTo(${JSON.stringify(sel)},${JSON.stringify({ y: 0, scale: 1, opacity: 1, ...o })},${JSON.stringify({ y: to - low, scale: 0.6, opacity: 0.8, duration: 0.13, ease: 'power2.inOut', immediateRender: false, ...o })},${f(t)});`; if (i + 2 < d.groups.length) js += hide(sel, Math.max(g.until - 0.03, next && d.groups[i + 1].until - 0.28), 0.8, 0.1); } });
      return { svg: wrap(u, U, col, K, P, q0, svg, z0), js };
    },
  },
  {
    id: 'v7-key-stay', follow: true, use: 'spoken', dur: 6, colors: ['#fffaf0', '#ffd54a', '#120f0c'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['重點留低', 'Key Word Stays', '남는 한마디', '残るひとこと'], find: '跟聲|口播|字幕|重點|留低|spoken|captions|key word|자막|핵심|字幕|キーワード', fields: field(3),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['bottom', 'middle'], need: 17 }), U = Math.min(W, H), q0 = z0.at(), over = null, d = setup({ z0, speech, R, hint, role: { zh: 'notosanstc', en: 'archivoblack', ko: 'notosanskr', ja: 'notosansjp' }, fat: 'sweixdpearl', accent: 'yesevaone', K: (k) => (k === 'key' ? 1 : K(k)) }), all = new Map(); let svg = '', js = '';
      d.groups.forEach((g) => all.set(g.part, [...(all.get(g.part) || []), g])); const said = [...all.values()];
      said.forEach((gs, n) => { const q = z0.at(gs[0]), fit = q.tight ? Math.min(1, q.h / (U * 0.5)) : 1, small = U * 0.135 * fit * K('size'), high = U * 0.2 * fit * K('size'), air = U * 0.036 * fit, end = gs.at(-1).until, final = n === said.length - 1, h = gs.findIndex((g) => g.star >= 0), star = h < 0 ? null : gs[h].items[gs[h].star], big = star && rowOf(lone(gs[h].items.slice(0, gs[h].star)) ? gs[h].items.slice(0, gs[h].star + 1) : [star], d), z = star ? Math.min(high, q.w / big.w) : 0, tall = star ? big.h * z : 0, y0 = q.y - tall / 2 - (over ? U * 0.03 : 0), left = q.x - (star ? big.w * z : q.w * 0.6) / 2;
        const line = (items, g, first, up, until, cls) => { if (!items.length) return; const home = up && over ? over : null, b = fold(items, first, d, home ? home.w : q.w, home ? Math.min(small * 1.25, home.h * 0.9) : small), gap = b.z * 0.28, sum = b.rows.reduce((t, e) => t + e.r.h * b.z, 0) + gap * (b.rows.length - 1), k = home ? Math.min(1, home.h / sum) : 1; let y = home ? home.y - sum * k / 2 : up ? y0 - air - sum : y0 + tall + air, body = '';
          for (const e of b.rows) { const size = b.z * k, w = e.r.w * size, x = home ? home.x - w / 2 : q.x - w / 2, o = setRow({ row: e.r.row, first: e.first, i: g.i, x, base: y + e.r.top * size, size, come: come || 'rise', d, S, col, star: -1 }); body += o.svg; js += o.js; y += e.r.h * size + gap * k; }
          svg += `<g class="${cls}${g.i}">${body}</g>`; js += leave(S(`.${cls}${g.i}`), { until }, final && until === end); };
        gs.forEach((g, j) => { if (j !== h) { line(g.items, g, 0, j < h || !star, g.until, 'b'); return; } const solo = lone(g.items.slice(0, g.star)); if (!solo) line(g.items.slice(0, g.star), g, 0, true, end, 'b'); const o = setRow({ row: solo ? g.items.slice(0, g.star + 1) : [star], first: solo ? 0 : g.star, i: g.i, x: left, base: y0 + big.top * z, size: z, come: come || 'rise', d, S, col, star: g.star, grow: 0.72 }); svg += `<g class="k${g.i}">${o.svg}</g>`; js += o.js + leave(S('.k' + g.i), { until: end }, final); line(g.items.slice(g.star + 1), g, g.star + 1, false, g.until, 't'); }); });
      return { svg: wrap(u, U, col, K, P, q0, svg, z0), js };
    },
  },
  {
    id: 'v7-line-build', follow: true, use: 'spoken', dur: 6, colors: ['#fff9ec', '#7df2c8', '#15110c'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['逐行寫低', 'Line by Line', '한 줄씩 쌓기', '一行ずつ'], find: '跟聲|口播|字幕|逐行|金句|spoken|captions|quote|line by line|자막|한 줄|字幕|一行', fields: field(4),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['bottom', 'middle'], need: 13 }), U = Math.min(W, H), q0 = z0.at(), run = ['en', 'ko'].includes(langOf(speech.groups[0]?.text || '', hint)), cap = U * 0.115 * K('size'), lead = U * 0.03, most = run ? (z0.wide ? 3 : 2) : z0.wide ? 4 : 3, d = setup({ z0, speech, R, hint, role: { zh: 'chirongoroundtc', en: 'fraunces', ko: 'notoserifkr', ja: 'zenkaku' }, fat: 'sweigothicleg', accent: 'lobster', K }), all = new Map(), pages = []; let svg = '', js = '';
      d.groups.forEach((g) => all.set(g.line ?? g.sentence, [...(all.get(g.line ?? g.sentence) || []), g])); for (const gs of all.values()) { const per = Math.ceil(gs.length / Math.ceil(gs.length / most)); for (let k = 0; k < gs.length; k += per) pages.push(gs.slice(k, k + per)); }
      pages.forEach((pg, n) => { const q = z0.at(pg[0]), rows = pg.flatMap((g) => { const b = fold(g.items, 0, d, q.w, cap); return b.rows.map((e) => ({ ...e, g, z: b.z })); }).map((e, _, all) => ({ ...e, z: Math.min(...all.map((v) => v.z)) })), sum = rows.reduce((t, e) => t + e.r.h * e.z, 0) + lead * (rows.length - 1), k = Math.min(1, q.h / sum), x = q.x - Math.max(...rows.map((e) => e.r.w * e.z * k)) / 2; let y = q.y - sum * k / 2;
        for (const g of pg) { let body = ''; for (const e of rows.filter((v) => v.g === g)) { const size = e.z * k, o = setRow({ row: e.r.row, first: e.first, i: g.i, x, base: y + e.r.top * size, size, come: come || 'type', d, S, col, star: g.star }); body += o.svg; js += o.js; y += e.r.h * size + lead * k; } svg += `<g class="b${g.i}">${body}</g>`; js += leave(S('.b' + g.i), { until: pg.at(-1).until }, n === pages.length - 1); } });
      return { svg: wrap(u, U, col, K, P, q0, svg, z0), js };
    },
  },
  {
    id: 'v7-make-way', follow: true, use: 'spoken', dur: 6, colors: ['#fffdf7', '#ffa8d2', '#11100f'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['重點讓位', 'Make Way', '자리 내주기', 'ゆずる言葉'], find: '跟聲|口播|字幕|放大|讓位|spoken|captions|emphasis|grow|자막|강조|字幕|強調', fields: field(10),
    draw({ W, H, S, u, col, hint, R, P, K, anchor, speech, space, place, own, come }) {
      const z0 = zones({ W, H, anchor, space, place, own, modes: ['top', 'bottom'] }), U = Math.min(W, H), cap = U * (z0.wide ? 0.1 : 0.115) * K('size'), lead = 0.26, KK = (k) => K(k) * (k === 'key' ? 1.7 : 1), d = setup({ z0, speech, R, hint, role: { zh: 'notosanstc', en: 'montserrat', ko: 'notosanskr', ja: 'notosansjp' }, fat: 'sweigothicleg', accent: 'abril', K: KK }); let svg = '', js = '';
      d.groups.forEach((g, i) => { const q = z0.at(g), bw = q.w, bh = Math.min(q.h, U * 0.38), all = splits(g, d).map((rows) => { const tall = rows.reduce((t, r) => t + r.h, 0) + (rows.length - 1) * lead; return { rows, tall, z: Math.min(cap, bh / tall, ...rows.map((r) => bw / r.w)) }; }); let b = all[0]; if (b.z < cap * 0.8) for (const t of all.slice(1)) if (t.z > b.z * 1.08) b = t;
        let y = q.y - (b.tall * b.z) / 2, first = 0, inner = '';
        for (const r of b.rows) { const s = g.star - first, x = q.x - (r.w * b.z) / 2, base = y + r.top * b.z, o = { i, base, size: b.z, come: come || 'drop', d, S, col, star: g.star, grow: 1 / (1 + GROW * KK('key')) };
          if (s > 0 && s < r.row.length) { const pre = rowOf(r.row.slice(0, s), d).w * b.z, p = setRow({ ...o, row: r.row.slice(0, s), first, x }), rest = setRow({ ...o, row: r.row.slice(s), first: first + s, x: x + pre + d.gap * b.z }); inner += `<g class="p${i}">${p.svg}</g>${rest.svg}`; js += p.js + rest.js + tween(S('.p' + i), { x: (r.w * b.z - pre) / 2 }, { x: 0, duration: 0.16, ease: 'power2.inOut' }, Math.max(0, r.row[s].start - 0.21)); } else { const p = setRow({ ...o, row: r.row, first, x }); inner += p.svg; js += p.js; }
          first += r.row.length; y += (r.h + lead) * b.z; }
        svg += `<g class="b${i}">${inner}</g>`; js += leave(S('.b' + i), g, i === d.groups.length - 1); });
      return { svg: wrap(u, U, col, K, P, z0.at({ star: 0 }), svg, z0), js };
    },
  },
  {
    id: 'v7-one-word', follow: true, use: 'spoken', dur: 6, colors: ['#fffdf5', '#c8f558', '#10130c'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['一詞一拍', 'One Word at a Time', '한 단어씩', 'ひとことずつ'], find: '跟聲|口播|字幕|單詞|逐詞|大字|快節奏|spoken|captions|one word|fast|자막|한 단어|字幕|一語', fields: field(5),
    draw: lines({ beats: true, cap: 0.24, come: 'pop', fat: 'sweigothicleg', accent: 'bowlbyone', role: { zh: 'notosanstc', en: 'anton', ko: 'blackhansans', ja: 'delagothic' } }),
  },
  {
    id: 'v7-read-along', follow: true, use: 'spoken', dur: 6, colors: ['#fffdf8', '#6fe6f0', '#0c1316'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['讀到轉色', 'Read Along', '따라 읽기', '読み上げカラー'], find: '跟聲|口播|字幕|卡拉ok|逐字高亮|教學|spoken|captions|karaoke|highlight|자막|노래방|字幕|カラオケ', fields: field(6),
    draw: lines({ even: true, cap: 0.13, come: 'rise', role: { zh: 'chirongoroundtc', en: 'poppins', ko: 'notosanskr', ja: 'mplusrounded' } }),
  },
  {
    id: 'v7-underline', follow: true, use: 'spoken', dur: 6, colors: ['#fffaf2', '#ff6a55', '#15100e'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['重點畫線', 'Underline It', '밑줄 긋기', '下線でひとこと'], find: '跟聲|口播|字幕|底線|畫線|重點|spoken|captions|underline|자막|밑줄|字幕|下線', fields: field(7),
    draw: lines({ mark: true, need: 10, cap: 0.125, lead: 0.5, come: 'slide', fat: 'notosanstc', accent: 'bowlbyone', role: { zh: 'notosanstc', en: 'kanit', ko: 'notosanskr', ja: 'notosansjp' } }),
  },
  {
    id: 'v7-focus-in', follow: true, use: 'spoken', dur: 6, colors: ['#fffaf4', '#d6c2ff', '#120f18'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['對焦出字', 'Pull Focus', '초점 맞추기', 'ピント合わせ'], find: '跟聲|口播|字幕|對焦|模糊|故事|電影|spoken|captions|blur|cinematic|story|자막|초점|字幕|ぼかし', fields: field(8),
    draw: lines({ cap: 0.125, come: 'blur', fat: 'sweimeatball', accent: 'yesevaone', role: { zh: 'notoseriftc', en: 'abril', ko: 'notoserifkr', ja: 'shipporiminchob1' } }),
  },
  {
    id: 'v7-letter-hop', follow: true, use: 'spoken', dur: 6, colors: ['#fffdf9', '#a9b8ff', '#0f1120'], bg: 'set-linen', anchor: { x: 50, y: 78 },
    names: ['逐字跳出', 'Letter Hop', '글자 폴짝', '文字ぴょん'], find: '跟聲|口播|字幕|跳字|逐字|可愛|生活|開箱|spoken|captions|bounce|playful|vlog|자막|통통|字幕|はねる', fields: field(9),
    draw: lines({ cap: 0.13, come: 'hop', fat: 'sweixdpearl', accent: 'chango', role: { zh: 'sweibonesans', en: 'rubik', ko: 'jua', ja: 'mochiypop' } }),
  },
];
