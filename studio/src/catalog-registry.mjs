// Codes are display labels. The persistent key is always the asset ID.
import { displayOrder } from './display-order.mjs';

export function displayCatalog(items, prefix, weeklyMeta) {
  return assignCatalogCodes(displayOrder(mergeWeeklyDropMeta(items, weeklyMeta)), prefix);
}
export function assignCatalogCodes(items = [], prefix = 'FX') {
  return items.map((it, idx) => ({
    ...it,
    code: it.code || `${prefix}-${String(idx + 1).padStart(3, '0')}`,
  }));
}

export function tsOf(item) {
  const v = item?.addedAt ?? item?.installedAt ?? item?.createdAt ?? 0;
  if (typeof v === 'number') return v;
  const parsed = Date.parse(String(v || ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function sortNewestFirst(items = []) {
  return items
    .map((item, idx) => ({ item, idx, ts: tsOf(item), isNew: Boolean(item?.isNew || item?.releaseWeek) }))
    .sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      if (a.ts !== b.ts) return b.ts - a.ts;
      return b.idx - a.idx;
    })
    .map((x) => x.item);
}

export function isRecentItem(item, days = 14) {
  if (item?.isNew) return true;
  if (item?.releaseWeek) return true;
  const ts = tsOf(item);
  if (!ts) return false;
  return Date.now() - ts <= days * 86400 * 1000;
}

export function mergeWeeklyDropMeta(items = [], weeklyMeta = {}) {
  const byId = new Map();
  for (const drop of weeklyMeta?.drops || []) {
    const week = drop.week || '';
    const addedAt = drop.addedAt || drop.date || '';
    for (const id of drop.ids || []) {
      byId.set(id, { releaseWeek: week, addedAt, isNew: true, dropTitle: drop.title || '' });
    }
  }
  return items.map((it) => {
    const hit = byId.get(it.id) || byId.get(it.presetId) || byId.get(it.code);
    return hit ? { ...it, ...hit } : it;
  });
}
