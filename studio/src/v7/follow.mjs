// 跟聲效果共用：讀字幕嘅逐字時間，按語意分組。時間由效果開始嗰刻計起。
// voice＝有逐字時間；cue＝字幕只有句時間，句內按字數分；steady＝未有字幕，用效果自己嘅字同平均節奏。
import { langOf } from './kit.mjs';
import { cleanLines, said } from './lines.mjs';
import { cleanStyle } from './looks.mjs';
const bare = (s) => Array.from(String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ''));
const r3 = (n) => Math.round(n * 1000) / 1000;
const SIZE = { zh: [2, 7, 4], ja: [2, 8, 5], ko: [2, 9, 6], en: [2, 5, 3] };
// 唔可以做一組開頭嘅尾字、唔可以做一組收尾嘅頭字
const TAIL = { zh: /^[的了過著着嗎吧呢啊嘅咗緊喇啦呀囉哋們度得到個位次年月日元分秒倍]$/u, ja: /^(?:は|が|を|に|へ|と|も|の|で|や|か|ね|よ|から|まで|より|だけ|です|ます|でした|ました|ない|た|て|んです)$/u };
const HEAD = { zh: /^(?:把|將|同|和|與|在|喺|係|是|不|不是|是我|唔|冇|無|沒|未|很|最|更|再|就|都|也|每|一|由|從|對|被|我|你|他|她|佢|這|那|又|先|但|而|所|有|會|要|可|只|才|什麼|甚麼)$/u, en: /^(?:a|an|the|of|to|in|on|at|by|for|with|from|and|or|but|so|if|as|is|are|was|were|be|my|your|our|their|his|her|its|this|that|these|those|i|you|we|they|he|she|it|not|no|very|than|into|about|just|don't|can|will|do|one|each|every|until|because|when|while|ever|i'm|it's|you're|we're)$/i };
// 中文收尾係呢啲字，後面一定仲有嘢未講完
const OPEN = /[的把將和與在是不沒很最更再就都也每從對被又先但而所會要可只才個]$/u;
// 英文連接詞之前最好斷；代詞同小品詞唔好落單去下一組
const JOIN = /^(?:and|but|because|so|that|when|if|then|until|while|or|which|who|every)$/i, CLING = /^(?:it|them|me|us|him|over|up|out|down|off|back|away|too)\b/i;
// 日文三個假名或以上嘅詞自己開一節，呢啲助動詞就照跟前面
const AUX = /^(?:ください|でしょう|でした|ました|ません|ましょう|られる|られない|だけ|ながら|けれど|んです|のです)$/u;
// 助詞之後就係新一節：5分だけ｜やってみてください
const CASE = /(?:だけ|から|まで|より|[はがをにもへ])$/u;
// 數字同量詞要黐埋：5分、10分鐘、第一步
const DIGIT = /[\d一二三四五六七八九十百千萬万兩両半幾]$/u, COUNTER = /^(?:分鐘|分間|分|秒|小時|時間|個|天|年|月|日|週|次|回|條|步|句|人|倍|成|元|塊|円|歲|歳|集|款|つ|本|枚|%|％)/u;
const STOP = /[，,、；;：:。.！!？?…—]\s*$/u, END = /[。.！!？?…]\s*$/u;

const letters = (words) => words.flatMap((w) => { const cs = bare(w.text), d = (w.end - w.start) / Math.max(1, cs.length); return cs.map((c, i) => ({ c, start: w.start + d * i, end: w.start + d * (i + 1) })); });
const plain = (words, lang) => words.reduce((a, w) => a + ((lang === 'en' || lang === 'ko') && a ? ' ' : '') + w.text, '');
function units(text, lang) {
  if (lang === 'en' || lang === 'ko') return text.match(/\S+/gu) || [];
  const out = [], seg = [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].flatMap(({ segment: s }) => (lang === 'zh' && /^[了的過]./u.test(s) ? [s[0], s.slice(1)] : [s]));
  // 日文按文節：平假名跟住前面，漢字同片假名先開新一節
  for (const s of seg) { const last = out.at(-1), glue = last && (!bare(s).length || (DIGIT.test(last) && COUNTER.test(s)) || (/第$/u.test(last) && /^[\d一二三四五六七八九十]/u.test(s)) || (TAIL[lang].test(s) && !(lang === 'ja' && CASE.test(last) && !/^[はもがをにのでと]$/u.test(s))) || (lang === 'ja' && /^[ぁ-ゖー]/u.test(s) && !STOP.test(last) && !CASE.test(last) && (bare(s).length < 3 || AUX.test(s)))); if (glue) out[out.length - 1] += s; else out.push(s); } return out;
}
/** words＝[{text,start,end}]，回傳 [{text,start,end,words}]。停頓同標點先斷，唔拆詞，每組最少 0.25 秒。 */
export function groupSpeech(words, lang) {
  const line = letters(words), us = units(plain(words, lang), lang), n = us.length; if (!n || !line.length) return [];
  const [lo, hi, ideal] = SIZE[lang], from = [0]; us.forEach((u) => from.push(from.at(-1) + bare(u).length));
  const a = (i) => line[Math.min(from[i], line.length - 1)].start, b = (i) => line[Math.max(0, Math.min(from[i], line.length) - 1)].end, size = (i, j) => (lang === 'en' ? j - i : from[j] - from[i]);
  const cost = Array(n + 1).fill(Infinity), back = Array(n + 1).fill(0); cost[0] = 0;
  for (let j = 1; j <= n; j++) for (let i = j - 1; i >= 0; i--) {
    const m = size(i, j); if (j - i > 1 && m > hi) break; if (from[i] === from[j]) continue;
    const mark = STOP.test(us[j - 1]), pause = j < n ? a(j) - b(j) : 1, cross = us.slice(i, j - 1).filter((u) => STOP.test(u)).length, loose = j < n && !mark && ((HEAD[lang]?.test(us[j - 1].trim()) ?? false) || (lang === 'zh' && OPEN.test(us[j - 1])) || (lang === 'en' && CLING.test(us[j]))), join = j < n && lang === 'en' && JOIN.test(us[j].replace(/[\p{P}]/gu, ''));
    const c = cost[i] + Math.abs(m - ideal) * 0.5 + (m < lo ? 4 : 0) + (m > hi ? 3 : 0) + cross * 7 + (b(j) - a(i) < 0.25 ? 4 : 0) + (mark || pause >= 0.18 ? -2 : 0.6) + (loose ? 4 : 0) - (join ? 1.5 : 0);
    if (c < cost[j]) { cost[j] = c; back[j] = i; }
  }
  const out = []; for (let j = n; j > 0; j = back[j]) { const i = back[j]; out.unshift({ text: us.slice(i, j).join(lang === 'en' || lang === 'ko' ? ' ' : '').trim(), start: r3(a(i)), end: r3(b(j)), words: us.slice(i, j).map((u, k) => ({ text: u, start: r3(a(i + k)), end: r3(b(i + k + 1)) })) }); }
  return out;
}
const spread = (text, start, end, lang) => { const us = units(text, lang), len = us.map((u) => Math.max(1, bare(u).length) + (END.test(u) ? 4 : STOP.test(u) ? 2 : 0)), all = len.reduce((x, y) => x + y, 0) || 1; let at = start; return us.map((u, k) => { const d = (end - start) * len[k] / all, w = { text: u, start: at, end: at + d * 0.96 }; at += d; return w; }); };
// 每句一個重點：客人喺字幕標咗就用佢；冇就揀數字，再唔係就揀句中最實在嗰組
function mark(groups, chosen, lang) {
  const want = bare(chosen).join(''); let best = -1, top = -Infinity;
  groups.forEach((g, i) => { const t = bare(g.text).join(''), dull = g.words.filter((w) => HEAD[lang]?.test(w.text.replace(/[\p{P}\s]/gu, ''))).length / g.words.length, s = (want && t.includes(want) ? 100 : 0) + (/\d|[二三四五六七八九十百千萬兩]/u.test(g.text) ? 12 : 0) - dull * 10 + (i / groups.length) * 6; if (s > top) { top = s; best = i; } });
  groups.forEach((g, i) => { g.hero = i === best; g.asked = Boolean(want) && i === best && bare(g.text).join('').includes(want); });
}
// 一句好長就分截：每截最少兩組，喺標點位斷，每截各有一個重點
function clauses(groups) { const out = [[]]; groups.forEach((g, i) => { out.at(-1).push(g); if (STOP.test(g.text) && out.at(-1).length > 1 && groups.length - i - 1 > 1) out.push([]); }); return out; }
export function speechFor(layer, cues, fallback = '') {
  const from = Number(layer?.start) || 0, dur = Number(layer?.duration) || 4, to = from + dur, table = said(cleanLines(layer?.props?.v7?.lines)), own = table.length > 0 || layer?.props?.v7?.follow === 'own';
  const mine = own ? [] : (cues || []).filter((c) => c && c.text && (c.track || 'T') === 'T' && c.end > from + 0.05 && c.start < to - 0.05).sort((a, b) => a.start - b.start);
  let mode = mine.length ? 'voice' : 'steady', n = 0, part = 0; const groups = [];
  const add = (words, lang, chosen, more = {}) => { const run = []; let now = []; words.forEach((w, i) => { now.push(w); if (i === words.length - 1 || END.test(w.text) || words[i + 1].start - w.end > 0.45) { run.push(now); now = []; } }); for (const s of run) { const g = groupSpeech(s, lang); if (!g.length) continue; for (const c of clauses(g)) { mark(c, chosen, lang); c.forEach((x) => groups.push({ ...x, ...more, sentence: n, part })); part++; } n++; } };
  // 客人自己排嘅時間表：每行講到幾秒就幾秒，字喺嗰段時間入面逐個出
  for (const [i, x] of table.entries()) { if (x.a >= dur - 0.05) continue; const lang = langOf(x.t), off = Math.min(x.b, table[i + 1] ? Math.max(x.a + 0.3, table[i + 1].a) : x.b, dur), last = x.a + Math.max(0.2, Math.min((off - x.a) * 0.72, off - x.a - 0.25)); mode = 'lines'; add(spread(x.t.trim(), x.a, last, lang), lang, x.key || '', { line: i, off, ...(x.place ? { place: x.place } : {}), ...cleanStyle(x) }); }
  for (const c of mine) {
    const lang = langOf(c.text), timed = c.words?.list?.length; if (!timed) mode = 'cue';
    const ws = (timed ? c.words.list.map(([text, a, b]) => ({ text, start: c.start + a, end: c.start + b })) : spread(c.text, c.start, c.end, lang)).filter((w) => w.end > from + 0.02 && w.start < to - 0.02).map((w) => ({ text: w.text, start: Math.max(0, w.start - from), end: Math.min(dur, w.end - from) }));
    if (ws.length) add(ws, lang, c.highlightWord || '');
  }
  if (!groups.length && !table.length && String(fallback).trim()) { mode = 'steady'; const lang = langOf(fallback); add(spread(String(fallback).trim(), 0.15, Math.max(1, dur - 0.5), lang), lang, ''); }
  // until＝幾時退場：下一組到就換走；停頓耐過 1.2 秒先收，短停頓就留住，畫面唔會空咗
  groups.forEach((g, i) => { const next = groups[i + 1]?.start ?? dur; g.i = i; if (g.off !== undefined) { g.until = r3(groups[i + 1]?.line === g.line ? next : Math.min(g.off, next)); return; } g.until = r3(next - g.end > 1.2 && i < groups.length - 1 ? g.end + 0.9 : next); });
  return { mode, groups, sentences: n, dur };
}
// 睇某一句最啱嘅時刻（由效果開始計）：嗰組字出齊、又未開始換走
export function lineMoment(layer, i) { const g = speechFor(layer, [], '').groups.find((q) => q.line === i); return g ? r3(Math.max(g.start + 0.05, Math.min(g.until - 0.14, Math.max(g.end + 0.02, g.start + 0.35)))) : 0; }
