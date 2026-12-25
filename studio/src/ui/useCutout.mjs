// 移除背景嘅工作：開始、問進度、寫返落片段。做緊可以繼續剪其他嘢；一次移除等於一步復原。
import { useEffect, useRef, useState } from 'react';
import { normalizeCutout } from '../cutout-clip.mjs';

export function useCutout({ p, latest, commit, notify, pid, words }) {
  const [jobs, setJobs] = useState([]), live = useRef([]), done = useRef({}), here = useRef(pid);
  done.current = { commit, notify, words }; here.current = pid;
  const put = (next) => { live.current = next; setJobs(next); };
  // 有代號就用代號認片段；冇代號嘅舊工程就用位置加素材認，唔會改錯第二段
  const isIt = (j) => (c, i) => (j.uid ? c.uid === j.uid : !c.uid && i === j.idx && c.id === j.id);
  const tag = (clip, list) => ({ uid: clip.uid, id: clip.id, idx: Math.max(0, list.indexOf(clip)) });
  const twin = (a, b) => (a.uid || b.uid ? a.uid === b.uid : a.idx === b.idx && a.id === b.id);
  const patch = (j, change) => { const now = latest.current, hit = isIt(j); done.current.commit({ ...now, clips: now.clips.map((c, i) => (hit(c, i) ? change(c) : c)) }); };
  useEffect(() => () => { live.current = []; }, []);
  useEffect(() => { put([]); }, [pid]);

  const start = async (clip) => {
    const j = { ...tag(clip, p.clips), start: clip.start, end: clip.end, progress: 0 }, project = here.current;
    put([...live.current, j]);
    const alive = () => here.current === project && live.current.some((q) => twin(q, j) && q.start === j.start && q.id === j.id);
    try {
      for (let misses = 0; alive();) {
        let r; try { r = await (await fetch('/api/clip/cutout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: j.id, start: j.start, end: j.end }) })).json(); misses = 0; } catch { if (++misses > 5) throw Error(''); }
        if (!alive()) return;
        if (r?.status === 'failed' || r?.error) throw Error(r.error || '');
        if (r?.status === 'done') {
          // 等緊嗰陣剪短咗都用得；換咗素材或者拉長咗就唔好硬套
          const c = latest.current.clips.find(isIt(j)), cutout = c && normalizeCutout({ ...r.cutout, on: true }, c);
          if (cutout) { patch(j, (q) => ({ ...q, cutout })); done.current.notify(done.current.words.ready); } else done.current.notify(done.current.words.changed);
          return;
        }
        if (r) put(live.current.map((q) => (twin(q, j) ? { ...q, progress: r.progress || 0 } : q)));
        await new Promise((ok) => setTimeout(ok, 900));
      }
    } catch (e) { if (alive()) done.current.notify(e.message || done.current.words.failed); } finally { if (here.current === project) put(live.current.filter((q) => !twin(q, j))); }
  };
  return {
    jobOf: (clip) => (clip && jobs.length ? jobs.find((j) => twin(j, tag(clip, p.clips))) : null) || null,
    stop: (clip) => put(live.current.filter((j) => !twin(j, tag(clip, p.clips)))),
    toggle: (clip) => {
      if (!clip || live.current.some((j) => twin(j, tag(clip, p.clips)))) return;
      const has = normalizeCutout(clip.cutout, clip);
      if (has) patch(tag(clip, p.clips), (q) => ({ ...q, cutout: { ...has, on: !has.on } })); else void start(clip);
    },
  };
}
