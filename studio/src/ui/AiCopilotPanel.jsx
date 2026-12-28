import React, { useMemo, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { buildAiAnnotationsPrompt } from './AnnotationListModal.jsx';

export function AiCopilotPanel({
  t,
  open,
  onClose,
  sseConnected,
  mcpPath,
  onPromptApply,
  agentLogs = [],
  targetInfo = null,
  projectId = '',
  projectName = '',
  annotations = [],
  annotateMode = false,
  onToggleAnnotateMode,
  onOpenAiModal,
  onOpenReview,
  onJumpToAnnotation,
  onDeleteAnnotation,
  onCopyPromptAndQueue,
  onOpenDeconstructTab,
  onNotice,
}) {
  const [prompt, setPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [showMcp, setShowMcp] = useState(false);
  const [lockTarget, setLockTarget] = useState(true);

  const openAnnotations = useMemo(() => annotations.filter((a) => a.status !== 'resolved'), [annotations]);

  const quickPrompts = useMemo(() => {
    if (targetInfo?.kind === 'layer') {
      return ['標題放到人物背後', '進場加彈出音效', '改成淺色簡潔風'];
    }
    if (targetInfo?.kind === 'cue') {
      return ['改成卡拉 OK 高亮', '字幕字體稍微放大', '改成無底框大字'];
    }
    return ['加推甩轉場＋氣流聲', '特寫推鏡＋暖金調', '加 1-2-3 重點標題', '全片自動配音'];
  }, [targetInfo?.kind]);

  if (!open) return null;

  const mcpJson = JSON.stringify(
    {
      mcpServers: {
        'alter-cut': {
          command: 'node',
          args: [mcpPath || 'mcp-server.mjs'],
        },
      },
    },
    null,
    2
  );

  const buildMeta = () => {
    if (!lockTarget || !targetInfo) return {};
    return {
      targetClipIndex: targetInfo.clipIndex,
      targetLayerId: targetInfo.layerId || '',
      targetCueId: targetInfo.cueId || '',
      atSec: targetInfo.timeSec,
    };
  };

  const runPrompt = async (txt) => {
    const val = (txt || prompt).trim();
    if (!val) return;
    setRunning(true);
    try {
      await onPromptApply(val, buildMeta());
    } finally {
      setRunning(false);
    }
  };

  const copyAgentBrief = () => {
    if (openAnnotations.length > 0 && !prompt.trim()) {
      const text = buildAiAnnotationsPrompt({ projectId, projectName, annotations });
      onCopyPromptAndQueue?.(text, annotations);
      return;
    }
    const reqText = prompt.trim() || '請跟進以上位置效果或節奏';
    const text = [
      `請經 alter-cut MCP 修改專案「${projectName || '未命名'}」（projectId: "${projectId || ''}"）：`,
      `- 目標：${T(targetInfo?.label || '目前播放頭')}（${Number(targetInfo?.timeSec || 0).toFixed(1)}s）`,
      ...(openAnnotations.length ? [`- 另有 ${openAnnotations.length} 項修改標註：請呼叫 \`altercut_list_annotations\` 查看截圖與位置`] : []),
      `- 要求：${reqText}`,
    ].join('\n');
    navigator.clipboard?.writeText(text);
    onNotice?.('已複製精簡指令，可貼去聊天室');
  };

  return (
    <aside className="ac-ai-drawer" aria-label={t('aiCopilot')}>
      <div className="ac-ai-head">
        <div className="ac-ai-title">
          <Icons.Crosshair size={15} />
          <h2>{t('aiCopilot')}</h2>
          {openAnnotations.length > 0 && <span className="ac-count-pill">{openAnnotations.length}</span>}
        </div>
        <button type="button" className="ac-icon-btn sm" aria-label={t('close')} title={t('close')} onClick={onClose}>
          <Icons.Close size={15} />
        </button>
      </div>

      <div className="ac-ai-scroll">
        <section className="ac-ai-block ac-ai-ann-summary">
          <div className="ac-clone-row-head">
            <span className="ac-block-label">{T('畫面標註')} ({openAnnotations.length})</span>
            <button
              type="button"
              className={`ac-ghost-btn xs ${annotateMode ? 'is-active' : ''}`}
              onClick={onToggleAnnotateMode}
            >
              <Icons.Crosshair size={12} />
              <span>{annotateMode ? T('正在框選') : T('標註畫面')}</span>
            </button>
          </div>

          {openAnnotations.length > 0 ? (
            <div className="ac-ai-ann-mini-list">
              {openAnnotations.slice(0, 4).map((a, idx) => (
                <div key={a.id} className="ac-ai-ann-mini-row">
                  <button type="button" className="ac-ai-ann-mini-jump" onClick={() => onJumpToAnnotation?.(a)}>
                    {a.thumbUrl ? (
                      <img className="ac-ai-ann-mini-thumb" src={a.thumbUrl} alt="" />
                    ) : (
                      <span className="ac-ann-num">#{idx + 1}</span>
                    )}
                    <span className="ac-ai-ann-mini-meta">
                      <strong>#{idx + 1} · {Number(a.atSec || 0).toFixed(1)}s</strong>
                      <small>{a.targetLabel}</small>
                    </span>
                  </button>
                  <button type="button" className="ac-icon-btn xs" aria-label={T('刪除標註')} onClick={() => onDeleteAnnotation?.(a.id)}>
                    <Icons.Trash size={11} />
                  </button>
                </div>
              ))}
              {openAnnotations.length > 4 && (
                <span className="ac-ai-target-hint">+{openAnnotations.length - 4}</span>
              )}
            </div>
          ) : (
            <p className="ac-ai-target-hint">{T('按左側準星工具點擊畫面即可新增截圖標註。')}</p>
          )}

          {onOpenReview && (
            <button type="button" className="ac-secondary-btn sm full" onClick={onOpenReview}>
              <Icons.Review size={13} />
              <span>{T('審片模式：逐段標要／不要')}</span>
            </button>
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ac-secondary-btn sm" style={{ flex: 1 }} onClick={onOpenAiModal}>
              <Icons.Layers size={13} />
              <span>{T('彈出管理清單')} ({annotations.length})</span>
            </button>
            {annotations.length > 0 && (
              <button
                type="button"
                className="ac-primary-btn sm"
                onClick={() => onCopyPromptAndQueue?.(buildAiAnnotationsPrompt({ projectId, projectName, annotations }), annotations)}
              >
                <Icons.Copy size={13} />
                <span>{T('複製交給 AI')}</span>
              </button>
            )}
          </div>
        </section>

        {targetInfo && (
          <section className="ac-ai-target-card">
            <div className="ac-ai-target-top">
              <span className="ac-ai-target-badge">
                <Icons.Crosshair size={12} />
                <span>{T(targetInfo.label)} · {Number(targetInfo.timeSec || 0).toFixed(1)}s</span>
              </span>
              <button
                type="button"
                className={`ac-ghost-btn xs ${lockTarget ? 'is-active' : ''}`}
                aria-pressed={lockTarget}
                onClick={() => setLockTarget((v) => !v)}
              >
                {lockTarget ? T('只改這項') : T('套用全片')}
              </button>
            </div>
          </section>
        )}

        <section className="ac-ai-block">
          <span className="ac-block-label">{T('直接輸入改法')}</span>
          <textarea
            className="ac-textarea"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={T('例如：標題放到人物後面、加推甩轉場…')}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ac-primary-btn sm" style={{ flex: 1 }} disabled={running || !prompt.trim()} onClick={() => void runPrompt()}>
              <Icons.Sparkles size={13} />
              <span>{running ? T('套用中…') : t('applyNowBtn')}</span>
            </button>
            <button type="button" className="ac-secondary-btn sm" onClick={copyAgentBrief} title={T('複製給 AI')}>
              <Icons.Copy size={13} />
              <span>{T('複製給 AI')}</span>
            </button>
          </div>
        </section>

        <section className="ac-ai-block">
          <span className="ac-block-label">{T('快速一鍵試套用')}</span>
          <div className="ac-quick-prompt-list">
            {quickPrompts.map((q0) => T(q0)).map((qp) => (
              <button
                key={qp}
                type="button"
                className="ac-quick-prompt-btn"
                onClick={() => { setPrompt(qp); void runPrompt(qp); }}
              >
                {qp}
              </button>
            ))}
          </div>
          {onOpenDeconstructTab && (
            <button type="button" className="ac-secondary-btn sm full" style={{ marginTop: 2 }} onClick={onOpenDeconstructTab}>
              <Icons.Compare size={13} />
              <span>{T('前往解構影片')}</span>
            </button>
          )}
        </section>

        <section className="ac-ai-block">
          <div className="ac-mcp-bar">
            <span className={`ac-sync-pill ${sseConnected ? 'online' : ''}`}>
              <span className="ac-dot" aria-hidden="true" />
              <span>{t('sseOnline')}</span>
            </span>
            <button type="button" className="ac-text-btn" onClick={() => setShowMcp((s) => !s)}>
              {showMcp ? t('close') : t('mcpHint')}
            </button>
          </div>
          {showMcp && (
            <div className="ac-mcp-box">
              <pre>{mcpJson}</pre>
              <button type="button" className="ac-ghost-btn sm" onClick={() => navigator.clipboard?.writeText(mcpJson)}>
                <Icons.Copy size={13} />
                <span>{t('copyMcp')}</span>
              </button>
            </div>
          )}
        </section>

        {agentLogs.length > 0 && (
          <section className="ac-ai-block">
            <span className="ac-block-label">最近同步</span>
            <div className="ac-log-list">
              {agentLogs.slice(0, 4).map((log, i) => <div key={i} className="ac-log-item">{log}</div>)}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
