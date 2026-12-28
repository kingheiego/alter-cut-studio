import React, { useEffect, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { Icons } from './icons.jsx';
import { Tool, say } from './CardTools.jsx';

export function LiveCardEyeButton({ active, loading = false, label = '', lang = 0, onToggle }) {
  const txt = active
    ? say(lang, '結束實片預覽', 'Stop live preview', '실제 클립 미리보기 끄기', '実映像プレビューを終了')
    : say(lang, '用目前片段預覽效果', 'Preview on current clip', '현재 클립으로 미리보기', '現在のクリップでプレビュー');
  return (
    <Tool
      label={loading ? `${txt}…` : `${txt}${label ? ` · ${label}` : ''}`}
      className={`ac-card-action-pill ac-card-eye-btn ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onToggle?.();
      }}
    >
      {active ? <Icons.EyeOff size={13} /> : <Icons.Eye size={13} />}
    </Tool>
  );
}

export function LiveCardStage({ preview, loading = false, error = '' }) {
  const ref = useRef(null);
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startOffset = preview?.isTransitionKind ? 1.15 : 0.65;

  const handleLoad = () => {
    const win = ref.current?.contentWindow;
    if (!win?.__alterStage) return;
    if (reducedMotion) {
      win.__alterStage.seek(startOffset);
      win.__alterStage.setPlaying(false);
    } else {
      win.__alterStage.seek(0.05);
      win.__alterStage.setPlaying(true);
    }
  };

  useEffect(() => () => {
    try { ref.current?.contentWindow?.__alterStage?.setPlaying(false); } catch {}
  }, []);

  return (
    <div className="ac-card-live-wrap">
      {loading && <div className="ac-card-skeleton" role="status">{T('套用實片中…')}</div>}
      {error && !loading && <div className="ac-card-skeleton" role="status">{error}</div>}
      {preview?.html && !loading && !error && (
        <>
          <iframe
            ref={ref}
            className="ac-card-live-iframe"
            title={T('實片效果預覽')}
            sandbox="allow-scripts allow-same-origin"
            srcDoc={preview.html}
            onLoad={handleLoad}
          />
          <span className="ac-card-live-badge">{T('實片')} {Number(preview.startSec || 0).toFixed(1)}s</span>
        </>
      )}
    </div>
  );
}

export function useCardLivePreview(liveCtx) {
  const active = Boolean(liveCtx && liveCtx.activeKey && liveCtx.activeKey === liveCtx.liveKey);
  const [state, setState] = useState({ loading: false, preview: null, error: '' });

  useEffect(() => {
    if (!active) {
      setState({ loading: false, preview: null, error: '' });
      return undefined;
    }
    let cancelled = false;
    setState({ loading: true, preview: null, error: '' });
    Promise.resolve()
      .then(() => liveCtx.buildPreview())
      .then((res) => {
        if (!cancelled) setState({ loading: false, preview: res, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, preview: null, error: err?.message || T('預覽失敗') });
      });
    return () => { cancelled = true; };
  }, [active, liveCtx?.versionKey]);

  return { active, ...state };
}
