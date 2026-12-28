// 用緊跟聲效果嘅時候，喺後面量底片邊度有空位；換咗片會自動再量。唔計入復原步驟，亦唔會打斷剪接。
import { useEffect, useRef } from 'react';
import { followsSpeech } from '../v7/index.mjs';
import { clipSpace, placeText } from '../v7/space.mjs';

export function useSpace({ p, latest, commit, pid, blocked }) {
  const asked = useRef(new Set()), now = useRef({}); now.current = { commit, blocked, pid };
  const keyOf = (c) => [c.id, c.start, c.end].join('|');
  const need = blocked || !(p.layers || []).some((l) => !l.hidden && (followsSpeech(l) || l.props?.autoPlace)) ? [] : (p.clips || []).filter((c) => !c.hidden && (c.track || 1) === 1 && !clipSpace(c));
  const sig = need.map(keyOf).join(',');
  useEffect(() => { asked.current = new Set(); }, [pid]);
  // 量到位之後，未拖過嘅文字效果自己搬去空位
  const spot = blocked ? p : placeText(p), go = spot === p ? '' : spot.layers.map((l) => [l.id, l.x, l.y, l.scale].join(':')).join(',');
  useEffect(() => { if (go && !now.current.blocked) { const doc = latest.current, next = placeText(doc); if (next !== doc) now.current.commit(next); } }, [go, pid]);
  useEffect(() => {
    if (!sig) return undefined;
    const project = pid, wait = setTimeout(async () => {
      for (const c of need) {
        const key = keyOf(c); if (asked.current.has(key)) continue; asked.current.add(key);
        let space = null; try { space = (await (await fetch('/api/clip/space', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: c.id, start: c.start, end: c.end }) })).json()).space; } catch { asked.current.delete(key); }
        if (now.current.pid !== project) return;
        if (!space) continue;
        if (now.current.blocked) { asked.current.delete(key); return; }
        const doc = latest.current; now.current.commit({ ...doc, clips: doc.clips.map((q) => (q.id === c.id && !clipSpace(q) && clipSpace({ ...q, space }) ? { ...q, space } : q)) });
      }
    }, 500);
    return () => clearTimeout(wait);
  }, [sig, pid, blocked]);
}
