import { randomUUID } from 'node:crypto';
import { isEffect, family } from './effects.mjs';

// Only AI creation paths call this. A normal save (including ungroup) ends the run.
export function packAiEffects(previous, next, options = {}, now = Date.now()) {
  const old = new Map((previous?.p?.layers || []).map(l => [l.id,l]));
  const added = next.layers.filter(l => !old.has(l.id) && isEffect(l) && !l.componentId && !l.locked);
  if (!added.length || options.autoGroup === false) return {p:next};
  const key = String(options.effectKey || '').trim().slice(0,80);
  const actor = String(options.agent || options.actor || 'AI').slice(0,80);
  const prior = previous?.aiEffectRun;
  const join = added.length === 1 && prior && prior.actor === actor && prior.key === key &&
    now - prior.at < 90000 && now >= prior.at;
  const last = join && next.layers.find(l => l.id === prior.id && !l.locked && isEffect(l) &&
    (l.componentId || '') === prior.componentId && old.has(l.id));
  const changes = new Map();
  const label = String(options.componentName || '').trim().slice(0,64);
  const byStart = [...added].sort((a,b) => a.start-b.start);
  const batches = [];
  for (const layer of byStart) {
    // A full-length grade should not connect otherwise unrelated title sequences.
    const type = key || family(layer);
    let batch = batches.find(b => b.type === type && (key || layer.start < b.end));
    if (!batch) {
      batch = {type, end:0, members:[]};
      batches.push(batch);
    }
    batch.members.push(layer);
    batch.end = Math.max(batch.end,layer.start+layer.duration);
  }
  for (const {members} of batches) {
    const first = members[0];
    if (last && (key || (family(last) === family(first) &&
        Math.abs(last.start-first.start) <= 0.75 &&
        first.start < last.start+last.duration && last.start < first.start+first.duration))) {
      members.unshift(last);
    }
    if (members.length < 2) continue;
    const anchor = members[0];
    const componentId = anchor.componentId || `ai-${randomUUID()}`;
    const componentName = anchor.componentName || label || `AI · ${anchor.label || anchor.presetId || family(anchor)}`.slice(0,64);
    for (const member of members) changes.set(member.id,{componentId,componentName});
  }
  const layers = next.layers.map(l => changes.has(l.id) ? {...l,...changes.get(l.id)} : l);
  const result = {p:{...next,layers}};
  if (added.length === 1 || (key && changes.size)) {
    const id = added.at(-1).id;
    result.aiEffectRun = {id,actor,key,at:now,componentId:changes.get(id)?.componentId || ''};
  }
  return result;
}
