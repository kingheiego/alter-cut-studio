import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { say } from './CardTools.jsx';
import { canvasSize } from '../model.mjs';
import { placement } from '../edit-geometry.mjs';
import { buildLiveStageHtml } from '../stage.mjs';

function shortPlan(p, entries) {
  const first = entries[0].at, firstEnd = first + 1.7;
  const change = entries.find((e) => e.at >= firstEnd);
  const windows = change
    ? [[first, firstEnd], [change.at, change.at + Math.min(1.8, change.duration)]]
    : [[first, Math.min(first + 3.5, Math.max(...entries.map((e) => e.at + e.duration)))]];
  const seen = (a, b) => windows.some(([lo, hi]) => a < hi && b > lo);
  return {
    windows,
    recipe: {
      ...p,
      muted: true,
      clips: entries.filter((e) => seen(e.at, e.at + e.duration)).map((e) => ({ ...e.clip, at: e.at, muted: true, detached: true })),
      layers: (p.layers || []).filter((l) => l.kind !== 'sfx' && !l.hidden && seen(l.start, l.start + l.duration)),
    },
  };
}

export function ProjectPreview({ projectId = '', hasServerPreview = false, isColdStub = false, isCloud = false, lang = 0, p, assets, active, onTapPreview = null }) {
  const entries = useMemo(() => placement(p).filter((e) => !e.clip.hidden && assets.has(e.clip.id)).sort((a, b) => a.at - b.at || b.track - a.track || b.idx - a.idx), [p, assets]);
  const first = entries[0], asset = assets.get(first?.clip.id);
  const serverPoster = projectId && hasServerPreview ? `/api/projects/${encodeURIComponent(projectId)}/poster.jpg` : '';
  const serverVideo = projectId && hasServerPreview ? `/api/projects/${encodeURIComponent(projectId)}/preview.mp4` : '';
  const poster = serverPoster || (isColdStub ? '' : (asset?.poster || (['talk', 'food'].includes(asset?.id) ? `/assets/${asset.id}.jpg` : asset?.showcase ? `/showcase-media/${asset.id}.jpg` : '')));
  const host = useRef(null), player = useRef(null), clock = useRef(null);
  const [visible, setVisible] = useState(false), [running, setRunning] = useState(false), [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => { setPosterFailed(false); }, [poster]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '120px' });
    if (host.current) io.observe(host.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    setRunning(false);
    if (!active || !visible) return;
    const t = setTimeout(() => setRunning(true), 160);
    return () => clearTimeout(t);
  }, [active, visible]);

  // Prefer lightweight server-generated highlight MP4 (faststart ~100-420KB) so cards work even when raw GB media are not on this computer yet.
  const useLiveIframe = Boolean(!serverVideo && active && visible && running && asset);
  const preview = useMemo(() => {
    if (!useLiveIframe) return null;
    const { windows, recipe } = shortPlan(p, entries), urls = {}, ratios = {};
    for (const [id, a] of assets) { urls[id] = a.url; ratios[id] = a.width / a.height; }
    return { windows, html: buildLiveStageHtml(recipe, urls, {}, ratios) };
  }, [useLiveIframe, assets, entries, p]);
  useEffect(() => () => clearTimeout(clock.current), [preview]);

  const start = () => {
    const stage = player.current?.contentWindow?.__alterStage; if (!stage || !preview) return;
    player.current.contentDocument.querySelectorAll('audio,video').forEach((el) => { el.muted = true; });
    clearTimeout(clock.current);
    const playWindow = (i) => {
      const [a, b] = preview.windows[i];
      stage.seek(a); stage.setPlaying(true);
      clock.current = setTimeout(() => {
        stage.setPlaying(false);
        if (i + 1 < preview.windows.length) playWindow(i + 1);
        else stage.seek(preview.windows[0][0]);
      }, (b - a) * 1000);
    };
    playWindow(0);
  };

  const [w, h] = canvasSize(p);
  const ratioLabel = w > h ? (Math.abs(w / h - 16 / 9) < 0.08 ? '16:9' : `${w}:${h}`) : h > w ? (Math.abs(h / w - 16 / 9) < 0.08 ? '9:16' : `${w}:${h}`) : '1:1';
  const fw = w >= h ? 46 : Math.max(24, Math.round(38 * (w / Math.max(1, h))));
  const fh = h >= w ? 38 : Math.max(24, Math.round(46 * (h / Math.max(1, w))));
  const showEmpty = (!poster || posterFailed) && !asset;

  return (
    <div className={`ac-project-preview ${showEmpty ? 'is-empty' : ''}`} ref={host} aria-label="工程畫面預覽">
      {poster && !posterFailed ? (
        <img src={poster} alt="" loading="lazy" onError={() => setPosterFailed(true)} />
      ) : asset && visible ? (
        <video muted playsInline preload="metadata" src={`${asset.url}#t=${Math.max(0.04, first.clip.start || 0)}`} aria-hidden="true" />
      ) : (
        <div className="ac-project-preview-empty">
          {showEmpty && (
            <div className="ac-empty-blueprint" aria-hidden="true">
              <svg width={fw + 12} height={fh + 12} viewBox={`0 0 ${fw + 12} ${fh + 12}`} fill="none">
                <rect x="6" y="6" width={fw} height={fh} rx="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2.5" opacity="0.72" />
                <path d={`M6 6L${fw + 6} ${fh + 6}M${fw + 6} 6L6 ${fh + 6}`} stroke="currentColor" strokeWidth="0.9" opacity="0.2" />
              </svg>
              <span className="ac-empty-ratio-chip">{ratioLabel}</span>
            </div>
          )}
          <span>{asset ? T('載入預覽…') : (isColdStub || isCloud) ? say(lang, '雲端工程（點開同步）', 'Cloud project (click to sync)', '클라우드 프로젝트 (열어 동기화)', 'クラウド案件（開いて同期）') : T('尚未加入影片')}</span>
        </div>
      )}
      {serverVideo && visible && running && (
        <video
          className="ac-project-preview-clip"
          src={serverVideo}
          muted
          loop
          playsInline
          autoPlay
          aria-hidden="true"
        />
      )}
      {preview && (
        <iframe
          key={preview.html}
          ref={player}
          title="靜音剪接預覽"
          style={{ width: `${100 * Math.min(1, w / h)}%`, height: `${100 * Math.min(1, h / w)}%` }}
          sandbox="allow-scripts allow-same-origin"
          srcDoc={preview.html}
          onLoad={start}
        />
      )}
      {serverVideo && (
        <button
          type="button"
          className="ac-preview-tap-pill"
          aria-label={active ? '停止預覽' : '預覽片段'}
          onClick={(e) => { e.stopPropagation(); onTapPreview?.(); }}
        >
          {active ? '預覽中' : '預覽'}
        </button>
      )}
    </div>
  );
}
