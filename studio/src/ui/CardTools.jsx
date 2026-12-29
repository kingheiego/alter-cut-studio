import React, { useEffect, useState } from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { promptFor } from '../creative-brief.mjs';
import { createPortal } from 'react-dom';

export const say = (lang, ...names) => names[lang] || names[0];
// 面板搜尋格：全局搜尋可以帶住關鍵字打開面板
export function usePanelQuery(page) {
  const [q, setQ] = useState(() => { const w = typeof window !== 'undefined' && window.__acPanelQuery; if (w?.page === page) { window.__acPanelQuery = null; return w.q; } return ''; });
  useEffect(() => { const on = (e) => { if (e.detail.page === page) { window.__acPanelQuery = null; setQ(e.detail.q); } }; window.addEventListener('ac-panel-query', on); return () => window.removeEventListener('ac-panel-query', on); }, [page]);
  return [q, setQ];
}
export { useFxDensity, fxGridDensityClass, FxDensityButton, FilterPillBar } from './FxShelfTools.jsx';

export const canHoverFine = () => (
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches
);

export const isTouchPrimary = () => (
  typeof window !== 'undefined' &&
  (window.innerWidth <= 820 || !canHoverFine())
);

export function Tool({ label, kbd, side = 'bottom', children, ...props }) {
  const [pos, show] = useState(null);
  const tip = (e) => {
    if (!canHoverFine()) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (side === 'right') {
      show({
        side: 'right',
        x: Math.min(innerWidth - 16, r.right + 10),
        y: Math.min(innerHeight - 20, Math.max(20, r.top + r.height / 2)),
      });
      return;
    }
    show({
      side: 'bottom',
      x: Math.min(innerWidth - 96, Math.max(96, r.x + r.width / 2)),
      y: r.bottom + 34 < innerHeight ? r.bottom + 5 : r.top - 28,
    });
  };
  return (
    <>
      <button
        type="button"
        {...props}
        aria-label={kbd ? `${label} (${kbd})` : label}
        onMouseEnter={tip}
        onMouseLeave={() => show(null)}
        onPointerDown={(e) => { show(null); props.onPointerDown?.(e); }}
        onClick={(e) => { show(null); props.onClick?.(e); }}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) tip(e); }}
        onBlur={() => show(null)}
        data-tip={label}
        className={'ac-tool ' + (props.className || '')}
      >
        {children}
      </button>
      {pos &&
        createPortal(
          <span role="tooltip" className={`ac-tip ${pos.side === 'right' ? 'is-right' : ''}`} style={{ left: pos.x, top: pos.y }}>
            {label}
            {kbd ? ` · ${kbd}` : ''}
          </span>,
          document.body
        )}
    </>
  );
}

export function Prompt({ item, lang = 0, preview, iconOnly = false }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const name = ['sfx','media'].includes(item.kind) ? say(lang,'提示詞','Prompt','프롬프트','プロンプト') :
    say(lang, '風格參考指令', 'Style reference', '스타일 참고', 'スタイル参考');
  const sendToAiQueue = async () => {
    setSending(true);
    try {
      const pid = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('project') || '' : '';
      const r = await fetch('/api/ai-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'prompt-card',
          projectId: pid,
          summary: `${item.label || item.presetId || '效果'} · ${name}`,
          promptText: promptFor(item,lang),
          annotationsCount: 0,
        }),
      });
      if (!r.ok) throw Error('queue_failed');
      setMessage(say(lang, '已送入 AI 待辦佇列，在聊天室說「按剛才選擇的效果製作」即可', 'Queued for your AI agent', 'AI 대기열에 추가됨', 'AIキューに送信しました'));
    } catch {
      setMessage(say(lang, '送出失敗，請改用複製', 'Send failed, please copy', '전송 실패', '送信失敗'));
    } finally {
      setSending(false);
    }
  };
  return (
    <>
      <Tool
        label={`${name} · ${item.label}`}
        className={iconOnly ? 'ac-card-action-pill ac-prompt-action' : 'ac-prompt-action'}
        onClick={(e) => {
          e.stopPropagation();
          setMessage('');
          setOpen(true);
        }}
      >
        <Icons.FileCode size={13} />
      </Tool>
      {open && (
        <ModalDialog title={`${name} · ${item.label}`} close={() => setOpen(false)} wide>
          <div onClick={(e) => e.stopPropagation()} style={{ padding: '14px 16px' }}>
            <textarea className="ac-prompt-text" readOnly aria-label={name} value={promptFor(item,lang)} />
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {preview && (
                <a className="ac-secondary-btn sm" href={preview} download={`${item.presetId}.mp4`}>
                  <Icons.Download size={13} />
                  <span>{say(lang, '下載示範 MP4', 'Download demo MP4', '데모 MP4 다운로드', 'デモMP4保存')}</span>
                </a>
              )}
              <button
                type="button"
                className="ac-primary-btn sm"
                disabled={sending}
                onClick={() => void sendToAiQueue()}
              >
                <Icons.Sparkles size={13} />
                <span>{sending ? say(lang, '送出中…', 'Sending…', '전송 중…', '送信中…') : say(lang, '送入 AI 待辦（免貼上）', 'Send to AI queue', 'AI 대기열로 보내기', 'AIキューに送る')}</span>
              </button>
              <button
                type="button"
                className="ac-secondary-btn sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(promptFor(item,lang));
                    setMessage(say(lang, '已複製', 'Copied', '복사됨', 'コピー済み'));
                  } catch {
                    const el = document.querySelector('dialog[open] .ac-prompt-text');
                    el?.focus();
                    el?.select();
                    setMessage(say(lang, '請按 ⌘C 或 Ctrl+C', 'Press ⌘C or Ctrl+C', '⌘C 또는 Ctrl+C', '⌘C または Ctrl+C'));
                  }
                }}
              >
                <Icons.Copy size={13} />
                <span>{say(lang, '複製提示詞', 'Copy prompt', '프롬프트 복사', 'プロンプトをコピー')}</span>
              </button>
              <span role="status" className="ac-meta-chip">{message}</span>
            </div>
          </div>
        </ModalDialog>
      )}
    </>
  );
}
