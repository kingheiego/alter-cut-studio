// 每次打開編輯器產生一組本頁隨機種子：同一頁內切換分類保持穩定，下次重新打開就有新鮮感。
function createSessionSeed() {
  try {
    if (globalThis.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      return buf[0] || 0x9e3779b9;
    }
  } catch {}
  return ((Math.random() * 0xffffffff) >>> 0) || 0x9e3779b9;
}

export const SESSION_SEED = createSessionSeed();

function hashString(str, seed = SESSION_SEED) {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle(items, salt = 'default', seed = SESSION_SEED) {
  const arr = [...items];
  const rand = mulberry32(hashString(String(salt), seed));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 依優先層級與分類輪替抽出精選：確保第一頁同時涵蓋多種風格，每次重開順序都會換新。
export function pickBalancedFeatured(items, {
  limit = 24,
  keyOf = (x) => x.id,
  groupOf = () => 'other',
  tierOf = () => 1,
  salt = 'featured',
  seed = SESSION_SEED,
} = {}) {
  const byTier = new Map();
  for (const item of items) {
    const tier = tierOf(item);
    if (!byTier.has(tier)) byTier.set(tier, []);
    byTier.get(tier).push(item);
  }
  const out = [];
  const seen = new Set();
  const tiers = [...byTier.keys()].sort((a, b) => a - b);
  for (const tier of tiers) {
    const bucket = new Map();
    for (const item of byTier.get(tier)) {
      const g = groupOf(item) || 'other';
      if (!bucket.has(g)) bucket.set(g, []);
      bucket.get(g).push(item);
    }
    const groups = seededShuffle([...bucket.keys()], `${salt}:t${tier}:groups`, seed);
    const queues = groups.map((g) => seededShuffle(bucket.get(g), `${salt}:t${tier}:g:${g}`, seed));
    let round = 0;
    while (out.length < limit) {
      let took = false;
      for (const q of queues) {
        if (round < q.length) {
          const item = q[round];
          const k = keyOf(item);
          if (k && !seen.has(k)) {
            seen.add(k);
            out.push(item);
            if (out.length >= limit) break;
          }
          took = true;
        }
      }
      if (!took) break;
      round++;
    }
    if (out.length >= limit) break;
  }
  return out;
}
