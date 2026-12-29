// 由一句說話搵返使用者指明嗰款效果：先睇代號，再睇四語全名。唔會估，搵唔到就回 null。
import { mofastPresets } from './presets-taxonomy.mjs';
const privateId = () => false;
import { fold } from './search.mjs';
const flat = (s) => { const f = fold(s); return (Array.isArray(f) ? f.join('') : String(f)).replace(/\s+/g, ' ').trim(); };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function matchEffect(text, list = mofastPresets) {
  const raw = String(text || '').toLowerCase(), t = flat(text); if (!t) return null;
  const byId = list.filter((m) => new RegExp(`(^|[^a-z0-9-])${esc(m.id.toLowerCase())}(?![a-z0-9-])`).test(raw)).sort((a, b) => b.id.length - a.id.length)[0];
  if (byId) return byId;
  // 名入面有中日韓文字就搵原文；純英文要成個字中，免得「Pop」中咗「popular」。長名先贏
  const quoted = new Set([...raw.matchAll(/[「『“"']([^」』”"']{2,60})[」』”"']/g)].map((m) => flat(m[1])));
  let best = null, size = 0;
  for (const m of list) for (const label of new Set(m.labels || [])) { const n = flat(label); const own = privateId(m.id); if (n.length < 2 || n.length < size || (n.length === size && !(best && privateId(best.id) && !own))) continue; const hit = /^[\x00-\x7f]+$/.test(n) ? (n.length > 4 || t === n || quoted.has(n)) && new RegExp(`(^|[^a-z0-9])${esc(n)}(?![a-z0-9])`).test(t) : t.includes(n); if (hit) { best = m; size = n.length; } }
  return best;
}
