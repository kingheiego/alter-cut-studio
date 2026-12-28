import React from 'react';
import { T } from './tr.mjs';
import { Icons } from './icons.jsx';
import { WalkthroughButton } from './TryItYourself.jsx';

export function LiveAiBanner({
  liveAi,
  followAi,
  onToggleFollow,
  canUndo,
  onUndo,
  onDismiss,
  aiOpen = false,
}) {
  if (!liveAi) return null;
  const isBusy = liveAi.phase === 'start' || liveAi.phase === 'step';
  const stepBadge = liveAi.totalSteps > 0 && liveAi.stepIndex > 0
    ? `${liveAi.stepIndex}/${liveAi.totalSteps}`
    : '';
  const timeText = Number.isFinite(liveAi.focusTimeSec)
    ? `${liveAi.focusTimeSec.toFixed(1)}s`
    : '';

  return (
    <div
      className={`ac-ai-live-banner ${isBusy ? 'is-busy' : 'is-done'} ${aiOpen ? 'is-ai-open' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="ac-ai-live-main">
        <span className={`ac-ai-live-dot ${isBusy ? 'pulse' : ''}`} aria-hidden="true" />
        <div className="ac-ai-live-copy">
          <div className="ac-ai-live-top">
            <span className="ac-ai-live-actor">{liveAi.actor || T('AI 剪輯助手')}</span>
            {stepBadge && <span className="ac-meta-chip">{stepBadge}</span>}
            {timeText && <span className="ac-meta-chip">{T('播放頭已移至')} {timeText}</span>}
          </div>
          <p className="ac-ai-live-step">{liveAi.step}</p>
        </div>
      </div>

      <div className="ac-ai-live-actions">
        <button
          type="button"
          className={`ac-ghost-btn xs ${followAi ? 'is-active' : ''}`}
          aria-pressed={followAi}
          title={T('開啟後，AI 修改哪一秒時工作台會自動捲動並預覽該秒數')}
          onClick={onToggleFollow}
        >
          <Icons.Eye size={12} />
          <span>{followAi ? T('跟隨視角：開') : T('跟隨視角：關')}</span>
        </button>
        <WalkthroughButton />
        {canUndo && (
          <button type="button" className="ac-secondary-btn xs" onClick={onUndo}>
            <Icons.Undo size={12} />
            <span>{T('復原修改')}</span>
          </button>
        )}
        <button type="button" className="ac-icon-btn xs" aria-label={T('收起提示')} onClick={onDismiss}>
          <Icons.Close size={12} />
        </button>
      </div>
    </div>
  );
}
