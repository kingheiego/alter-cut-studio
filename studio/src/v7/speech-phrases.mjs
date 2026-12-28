// 按語意分組嘅字幕：文案用 | 分組、用 *字* 標重點，時間由真實錄音嘅逐字資料嚟，唔會按字數平均攤分。
const BARE = /[\s\p{P}\p{S}]/u;
const bare = (s) => Array.from(String(s).normalize('NFKC').toLowerCase()).filter((c) => !BARE.test(c));
export function phrases(words, script, { fps = 30, hold = 0, tail = 0.35 } = {}) {
  if (!Array.isArray(words) || !words.length) throw Error('word timestamps required');
  // 將每個字詞嘅時間攤去佢自己嘅字母，分組位就算落喺詞中間都計得出
  const line = words.flatMap((w, n) => { const cs = bare(w.text), d = (w.end - w.start) / Math.max(1, cs.length); return cs.map((c, i) => ({ c, n, start: w.start + d * i, end: w.start + d * (i + 1), first: i === 0 })); });
  const said = line.map((x) => x.c).join(''), want = bare(String(script).replace(/[|*]/g, '')).join('');
  if (said !== want) throw Error('script does not match the recording');
  let at = 0; const frame = (t) => Math.round(t * fps) / fps, out = [];
  for (const raw of String(script).split('|')) {
    const text = raw.replace(/\*/g, '').trim(), count = bare(text).length; if (!count) continue;
    const strong = []; let pos = at;
    raw.split('*').forEach((part, i) => { const len = bare(part).length; if (i % 2 && len) strong.push({ text: part.trim(), start: frame(line[pos].start) }); pos += len; });
    const a = line[at], b = line[at + count - 1]; out.push({ text, start: frame(a.start), said: b.end, voice: a.start, exact: a.first, strong }); at += count;
  }
  // hold＝之後幾多組出咗先退場；0 即係下一組一到就換走。停頓耐就先收，唔會留住舊字。
  return out.map((g, i) => { const next = out[i + 1 + hold]?.start, calm = frame(g.said + tail), end = next === undefined ? calm : hold ? next : Math.min(next, Math.max(calm, g.start + 1 / fps)); return { id: `say-${i + 1}`, text: g.text, start: g.start, end: next === undefined && hold ? frame(out.at(-1).said + tail) : end, strong: g.strong, exact: g.exact, offsetFrames: Math.round((g.start - g.voice) * fps * 100) / 100 }; });
}
