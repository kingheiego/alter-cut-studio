// 將所有搵得到嘅嘢排成一張清單，再按類分組。純邏輯，唔掂介面，所以可以直接用 Node 做迴歸測試。
import { FEATURES, SHELVES } from './features.mjs';
import { displayOrder } from './display-order.mjs';
import { prepare, scoreItem, conceptsOf, guessConcepts, CONCEPTS } from './search.mjs';
import { mofastPresets, cleanFxLabels, igFilters, igTransitions } from './presets-taxonomy.mjs';
import { DEVICE_PRESETS, ATMO_PRESETS } from './mockup-atmosphere.mjs';
import { itemName } from './pack-language.mjs';
import { cluster, visualPacks, soundGroups, effectFamily, zhLabel, aliases, HIDDEN } from './collections.mjs';
import { MORE } from './ui/tr-more.mjs';
import { groups as SOUND } from './audio-names.mjs';
import { isV7, v7Scene, V7_USES } from './v7/index.mjs';

export const GROUPS = {
  feature: ['功能', 'Tools', '기능', '機能'], effect: ['動態效果', 'Motion effects', '모션 효과', 'モーション効果'], sticker: ['貼圖', 'Stickers', '스티커', 'ステッカー'],
  transition: ['轉場', 'Transitions', '전환', '切り替え'], filter: ['濾鏡', 'Filters', '필터', 'フィルター'], music: ['音樂', 'Music', '음악', '音楽'], sfx: ['音效', 'Sound effects', '효과음', '効果音'], pack: ['素材包', 'Packs', '팩', 'パック'],
};
export const GROUP_PAGE = { effect: 'reels', sticker: 'stickers', transition: 'transitions', filter: 'filters', music: 'music', sfx: 'audio', pack: 'extra-packs' };
// v7 用途同概念對應，令「關注」「價錢」呢類講法直接搵到新效果
const USE_CONCEPT = { spoken: 'captions', source: 'cite', screen: 'webpage', product: 'product', place: 'location', price: 'price', quote: 'quote', steps: 'steps', cta: 'cta', title: 'title', point: 'arrow', number: 'chart', compare: 'compare' };
// 效果面板同全域搜尋用同一套標籤，兩邊結果先會一致
export const effectHints = (id) => { const s = isV7(id) ? v7Scene(id) : null; return s ? { tags: s.find ? s.find.split('|') : null, concepts: [USE_CONCEPT[s.use], ...conceptsOf(s.find)].filter(Boolean) } : {}; };
const more = (zh, lang) => (lang && MORE[zh]?.[lang - 1]) || zh;
const pick = (a, lang) => a?.[lang] || a?.[1] || a?.[0] || '';

export function buildEntries({ lang = 0, catalog = [], audio = [], stickers = [], packs = [] } = {}) {
  const out = FEATURES.map((f) => ({ id: `feat-${f.id}`, group: 'feature', icon: f.icon, title: f.name[lang] || f.name[0], sub: f.tip[lang] || f.tip[0], text: f.name.join(' '), concepts: f.k, strict: true, soft: f.soft, kbd: f.kbd, feature: f }));
  for (const m of mofastPresets) {
    if (HIDDEN.has(m.id)) continue;
    const s = isV7(m.id) ? v7Scene(m.id) : null;
    out.push({ id: `mf-${m.id}`, group: 'effect', family: effectFamily(m.id), fresh: Boolean(s), title: lang ? pick(m.labels, lang) : aliases[m.id] || zhLabel(m.labels[0]), text: `${m.labels.join(' ')} ${m.id} ${s ? V7_USES[s.use].join(' ') : ''}`, use: s?.use, ...effectHints(m.id), thumb: `mofast-${m.id}`, add: { kind: 'mofast', presetId: m.id, duration: m.dur || 3 } });
  }
  for (const c of catalog) out.push({ id: `fx-${c.id}`, group: 'effect', title: pick(cleanFxLabels[c.id] || c.label, lang), text: `${c.id} ${c.label.join(' ')} ${(cleanFxLabels[c.id] || []).join(' ')}`, thumb: `fx-${c.id}`, add: { kind: 'fx', presetId: c.id, duration: 3.2 } });
  for (const d of DEVICE_PRESETS) out.push({ id: `dev-${d.id}`, group: 'effect', title: more(d.label, lang), text: `${d.label} ${(MORE[d.label] || []).join(' ')} ${d.desc} ${d.device} mockup`, concepts: [d.device === 'iphone' ? 'phone' : 'laptop'], thumb: `device-${d.id}`, add: { kind: 'mofast', presetId: d.id, duration: 3.5, props: { mockup: { device: d.device, finish: 'titanium', camera: 'float-tilt', glare: 35, shadow: 55, url: 'altercut.studio' } } } });
  for (const a of ATMO_PRESETS) out.push({ id: `at-${a.id}`, group: 'effect', title: more(a.label, lang), text: `${a.label} ${(MORE[a.label] || []).join(' ')} ${a.desc} ${a.kind}`, concepts: ['particles'], thumb: `atmo-${a.id}`, add: { kind: 'mofast', presetId: a.id, duration: 4, props: { atmosphere: { kind: a.kind, density: 26, speed: 1, color: a.color } } } });
  for (const s of stickers) out.push({ id: `st-${s.id}`, group: 'sticker', title: s.labels?.[lang] || (lang ? s.titleEn : s.title) || s.title || s.id, text: `${(s.labels || [s.title, s.titleEn]).join(' ')} ${(s.groupLabels || [s.groupZh, s.groupEn]).join(' ')} ${s.id}`, image: s.posterUrl, add: { kind: 'mofast', preset: s.id, presetId: s.id, duration: s.duration || 3 } });
  for (const f of igFilters) out.push({ id: `flt-${f.id}`, group: 'filter', title: pick(f.labels, lang), text: `${f.labels.join(' ')} ${f.id} ${f.category || ''}`, concepts: f.category === 'mono' ? ['bw'] : null, thumb: `filter-${f.id}`, look: { filter: f.id } });
  for (const t of igTransitions) out.push({ id: `tr-${t.id}`, group: 'transition', title: pick(t.labels, lang), text: `${t.labels.join(' ')} ${t.id}`, concepts: /fade|dissolve|疊化/i.test(t.id + t.labels[0]) ? ['fade'] : null, thumb: `transition-${t.id}`, look: { transition: t.id } });
  for (const [a] of soundGroups(audio, '', '', '', lang)) out.push({ id: `aud-${a.id}`, group: a.category === 'music' ? 'music' : 'sfx', title: a.name, sub: `${Number(a.duration || 0).toFixed(1)}s`, text: [...(a.names || []), ...(SOUND[a.category] || []), ...(a.tags || []), a.id].join(' '), play: a.url, add: { kind: 'sfx', presetId: a.id, audioUrl: a.url, filename: a.filename, duration: a.duration || 0.6 } });
  for (const pk of visualPacks(packs)) for (const [it] of cluster(pk.items, (x) => x.family || x.id)) out.push({ id: `pk-${it.id}`, group: 'pack', title: (lang ? itemName(it, lang) : it.family) || itemName(it, lang), text: `${it.name} ${it.family || ''} ${it.group || ''} ${it.category || ''} ${pk.name}`, sub: pk.name, extra: it });
  return displayOrder(out);
}

// 冇結果時俾人直接揀：每個用途配一款現有效果
export const usesIn = (entries) => { const m = new Map(); for (const e of entries) if (e.use && !m.has(e.use)) m.set(e.use, e); return [...m].map(([use, e]) => ({ use, names: V7_USES[use], thumb: e.thumb })); };

export function searchAll(entries, query) {
  const found = findAll(entries, query);
  if (found.length) return found;
  // 搵唔到就估最似嘅意思；標明係估，唔當正式結果
  const seen = new Set();
  for (const id of guessConcepts(query)) for (const g of findAll(entries, CONCEPTS[id].split('|')[0])) { if (seen.has(g.id)) continue; seen.add(g.id); found.push({ ...g, guess: true }); }
  return found;
}
function findAll(entries, query) {
  const pq = prepare(query);
  if (!pq) { const map = new Map(entries.map((e) => [e.id, e])); return SHELVES.map((s) => ({ id: s.id, names: s.name, shelf: true, items: s.items.map((k) => map.get(`feat-${k}`)).filter(Boolean) })).map((g) => ({ ...g, total: g.items.length })); }
  const groups = new Map(), seen = new Set();
  const hits = entries.map((e, i) => {
    let s = scoreItem(pq, e);
    if (s && e.soft) s = Math.min(s, 66);        // 「動態效果」係退路，唔好排喺實物前面
    if (s && e.fresh) s += 3;
    return { e, i, s };
  }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
  for (const { e, s } of hits) {
    if (e.family) { const k = `${e.group}/${e.family}`; if (seen.has(k)) continue; seen.add(k); }
    if (!groups.has(e.group)) groups.set(e.group, { id: e.group, best: s + (e.group === 'feature' ? 6 : 0), items: [] });
    groups.get(e.group).items.push(e);
  }
  // 有功能完全命中時，淨係保留同樣貼近嘅功能，唔好拖一堆沾邊嘅出嚟
  const f = groups.get('feature');
  if (f && f.best >= 106) { const keep = new Set(hits.filter((h) => h.e.group === 'feature' && h.s >= 80).map((h) => h.e.id)); f.items = f.items.filter((e) => keep.has(e.id)); }
  return [...groups.values()].sort((a, b) => b.best - a.best).map((g) => ({ ...g, total: g.items.length }));
}
