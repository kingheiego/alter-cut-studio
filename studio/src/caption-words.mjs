// 字幕入面每個字幾時講：時間由句首計起，成句搬位都仲啱。
// words = { span: 句長, list: [[字, 開始, 完], …] }；改咗字或者改咗句長就對唔上，會自動作廢。
const bare = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const r3 = (n) => Math.round(n * 1000) / 1000;
const LIMIT = 120;

export function validWords(words, text, start, end) {
  const list = words?.list, span = Number(words?.span);
  if (!Array.isArray(list) || !list.length || list.length > 240 || Math.abs(span - (end - start)) > 0.03) return {};
  let last = 0; const out = [];
  for (const w of list) {
    const [t, a, b] = Array.isArray(w) ? w : [], from = Number(a), to = Number(b);
    if (typeof t !== 'string' || !(from >= last - 0.001) || !(to > from) || to > span + 0.05) return {};
    out.push([t.slice(0, 40), r3(from), r3(to)]); last = from;
  }
  return bare(out.map((w) => w[0]).join('')) === bare(text) ? { words: { span: r3(span), list: out } } : {};
}
// 辨識結果（絕對時間）→ 句內時間
export function keepWords(raw, text, start, end) {
  if (!Array.isArray(raw)) return {};
  const span = end - start, list = []; let last = 0;
  for (const [t, a, b] of raw) {
    const from = Math.max(last, Math.min(span - 0.01, Number(a) - start)), to = Math.min(span, Math.max(from + 0.01, Number(b) - start));
    list.push([String(t).trim(), r3(from), r3(to)]); last = from;
  }
  return validWords({ span, list: list.filter((w) => w[0]) }, text, start, end);
}
// 太長嘅句：喺句號、逗號或者停頓最耐嘅位分開；冇逐字時間就按空格同標點分，時間跟字數計
export function splitLongCue(cue, limit = LIMIT) {
  const text = String(cue?.text || '').replace(/\s+/g, ' ').trim(); if (text.length <= limit) return [cue];
  const timed = Array.isArray(cue.words) && cue.words.length > 1 && bare(cue.words.map((w) => w[0]).join('')) === bare(text), start = Number(cue.start) || 0, end = Number(cue.end) || start + 1.5;
  let at = 0; const parts = timed ? cue.words : (text.match(/[^\s，。！？、；：]+[\s，。！？、；：]*|[，。！？、；：]+/gu) || [text]).flatMap((s) => (s.length > limit ? s.match(new RegExp(`.{1,${limit}}`, 'gsu')) : [s])).map((s) => { const a = at; at += s.length; return [s, start + (end - start) * a / text.length, start + (end - start) * at / text.length]; });
  const join = (list) => list.map((w) => w[0]).join('').replace(/\s+/g, ' ').trim(), size = join(parts).length, want = size / Math.ceil(size / limit);
  let best = 1, top = -Infinity;
  for (let i = 1; i < parts.length; i++) {
    const left = join(parts.slice(0, i)).length; if (left > limit) break;
    const mark = /[。！？!?.]\s*$/u.test(parts[i - 1][0]) ? 40 : /[，,；;：:、]\s*$/u.test(parts[i - 1][0]) ? 24 : 0, score = mark + Math.min(1, parts[i][1] - parts[i - 1][2]) * 30 - Math.abs(left - want) * 0.5;
    if (score > top) { top = score; best = i; }
  }
  const make = (list, a, b) => ({ ...cue, start: a, end: b, text: join(list), ...(timed ? { words: list } : {}) });
  const a = parts.slice(0, best), b = parts.slice(best); if (!b.length) return [cue];
  return [make(a, start, a.at(-1)[2]), ...splitLongCue(make(b, b[0][1], end), limit)];
}
// 成條時間軸嘅逐字時間，畀跟聲效果用
export const spokenWords = (cues, track = 'T') => (cues || []).filter((c) => (c.track || 'T') === track && c.words?.list?.length).sort((a, b) => a.start - b.start).flatMap((c) => c.words.list.map(([text, a, b]) => ({ text, start: r3(c.start + a), end: r3(c.start + b), cue: c.id })));
