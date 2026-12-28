// 文字時間表：一句一行，幾多秒出、幾多秒收、重點字、放邊。秒數由效果開始嗰刻計；冇時間表就照舊跟字幕
import { PLACES, cleanStyle } from './looks.mjs';
const r2 = (n) => Math.round(n * 100) / 100, num = (v, d) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : d);
export const MAX_LINES = 60;
// 估一句要留幾耐：中日文每秒約四隻字，英韓每秒約兩個半字
export const lineTime = (t) => { const s = String(t || '').trim(), cjk = (s.match(/[぀-ヿ㐀-鿿]/gu) || []).length, words = (s.replace(/[぀-ヿ㐀-鿿]/gu, ' ').match(/\S+/gu) || []).length; return Math.round(Math.max(1, Math.min(8, cjk / 4 + words / 2.5 + 0.4)) * 10) / 10; };
export function cleanLines(raw) {
  if (!Array.isArray(raw)) return [];
  const list = raw.slice(0, MAX_LINES).map((x) => { const t = String(x?.t ?? '').slice(0, 240), a = Math.max(0, Math.min(3600, num(x?.a, 0))), b = Math.max(a + 0.3, Math.min(3600, num(x?.b, a + lineTime(t)))), key = String(x?.key ?? '').trim().slice(0, 40); return { t, a: r2(a), b: r2(b), ...(key && t.includes(key) ? { key } : {}), ...(PLACES.includes(x?.place) ? { place: x.place } : {}), ...cleanStyle(x) }; });
  const out = list.map((x, i) => [x, i]).sort((p, q) => p[0].a - q[0].a || p[1] - q[1]).map((p) => p[0]);
  // 同一刻只出一句：撞咗時間，前面嗰句提早收
  return out.map((x, i) => (out[i + 1] && x.b > out[i + 1].a && out[i + 1].a >= x.a + 0.3 ? { ...x, b: out[i + 1].a } : x));
}
export const said = (lines) => lines.filter((x) => x.t.trim());
// 字幕 → 時間表：由跟字幕轉做自己改嗰刻，將而家見到嘅字原封不動搬過嚟
export const linesFromCues = (layer, cues) => { const from = Number(layer?.start) || 0, to = from + (Number(layer?.duration) || 0); return cleanLines((cues || []).filter((c) => c?.text && (c.track || 'T') === 'T' && c.end > from + 0.05 && c.start < to - 0.05).sort((p, q) => p.start - q.start).map((c) => ({ t: c.text, a: Math.max(0, c.start - from), b: Math.min(to, c.end) - from, key: c.highlightWord }))); };
// 加一行：放喺指定嗰秒；嗰刻已經有字，就排喺嗰句之後
export function addLine(lines, at, t = '') {
  const list = cleanLines(lines); let a = Math.max(0, num(at, 0)); for (const x of list) if (a >= x.a - 0.05 && a < x.b) a = x.b; const next = list.find((x) => x.a > a), b = next ? Math.max(a + 0.5, Math.min(a + 2, next.a)) : a + 2;
  // 新一句跟返前面嗰句嘅樣同位置，成條片先一致
  const before = list.filter((x) => x.a <= a).at(-1);
  return cleanLines([...list, { ...(before ? { place: before.place, ...cleanStyle(before) } : {}), t, a, b }]);
}
// 一行一句貼入嚟：可以寫埋秒數「3 文字」「3-5 文字」「0:03 文字」；冇寫就自動接住排。跟旁白講嘅次序
export function parseLines(text) {
  const clock = '(\\d{1,2}:\\d{1,2}(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)', re = new RegExp(`^\\s*[\\[(（【]?\\s*${clock}\\s*(?:s|秒)?\\s*(?:(?:[-–—~～]|至|到|to)\\s*${clock}\\s*(?:s|秒)?)?\\s*[\\])）】]?(?:\\s*[:：|｜,，、]\\s*|\\s+)(\\S.*)$`, 'iu'), sec = (v) => (v === undefined ? undefined : v.includes(':') ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1]) : Number(v)); let at = 0; const out = [];
  for (const row of String(text || '').split(/\r?\n/)) { if (!row.trim()) continue; const m = re.exec(row), t = (m ? m[3] : row).trim(), a = m ? sec(m[1]) : at, b = m && m[2] !== undefined ? sec(m[2]) : a + lineTime(t); out.push({ t, a, b: Math.max(a + 0.3, b) }); at = out.at(-1).b; }
  for (const [i, x] of out.entries()) if (out[i + 1] && out[i + 1].a > x.a && x.b > out[i + 1].a) x.b = out[i + 1].a;
  return cleanLines(out);
}
// 一刀剪開個效果：前截留返剪之前嘅字，後截啲字移返去由零開始
export function cutLines(props, d, side) {
  const lines = cleanLines(props?.v7?.lines); if (!lines.length) return props;
  const keep = side === 'left' ? lines.filter((x) => x.a < d - 0.05).map((x) => ({ ...x, b: Math.min(x.b, d) })) : lines.filter((x) => x.b > d + 0.05).map((x) => ({ ...x, a: Math.max(0, x.a - d), b: x.b - d }));
  return { ...props, v7: { ...props.v7, lines: keep, ...(keep.length ? {} : { follow: '' }) } };
}
export const linesEnd = (lines) => said(cleanLines(lines)).reduce((m, x) => Math.max(m, x.b), 0);
