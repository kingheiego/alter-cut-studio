// One shuffled edition, not one draw per render. Rank IDs, never indexes, labels or paths.
// Keep this browser-safe: the editor, API, gallery builder and printable books share it.
export const DISPLAY_EDITION = 'a427824506';

function rank(id, edition) {
  let h = 0x811c9dc5;
  for (const c of `${edition}:${id}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  // Avalanche adjacent suffixes such as voice-01 / voice-02.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export const assetKey = x => typeof x === 'string' ? x :
  x.studyId || x.presetId || x.add?.presetId || x.look?.filter || x.look?.transition || x.extra?.id || x.id;

export function displayOrder(items, key = assetKey, edition = DISPLAY_EDITION) {
  return items.map(item => {
    const id = String(key(item));
    return { item, id, rank: rank(id, edition) };
  }).sort((a,b) => a.rank - b.rank || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(x => x.item);
}
