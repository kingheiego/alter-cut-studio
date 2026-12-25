import React from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { isVagueAnnotationComment } from '../model.mjs';

export function buildAiAnnotationsPrompt({ projectId, projectName, annotations = [] }) {
  const openItems = annotations.filter((a) => a.status !== 'resolved');
  const list = openItems.length ? openItems : annotations;
  return [
    `請經 alter-cut MCP 處理 Alter Cut Studio 專案「${projectName || '未命名'}」（projectId: "${projectId || ''}"）的 ${list.length} 項修改標註。`,
    `請先呼叫 \`altercut_list_annotations\`（內含每項停頓秒數畫面截圖、元素框、時段及評語），每改一步呼叫 \`altercut_report_live_step\` 同步舞台，完成後呼叫 \`altercut_resolve_annotation\`。`,
    ...list.slice(0, 5).map((a, idx) => `#${idx + 1} ${Number(a.atSec || 0).toFixed(1)}s ${a.targetLabel}：${a.comment}`),
  ].join('\n');
}

export function AnnotationListModal({
  open,
  close,
  projectId = '',
  projectName = '',
  annotations = [],
  onUpdateAnnotation,
  onDeleteAnnotation,
  onJumpToAnnotation,
  onStartAnnotateMode,
  onCopyPromptAndQueue,
}) {
  if (!open) return null;

  const sorted = [...annotations].sort((a, b) => (a.atSec || 0) - (b.atSec || 0));
  const openCount = sorted.filter((a) => a.status !== 'resolved').length;

  return (
    <ModalDialog title={`修改標註（${openCount} 項待處理）`} close={close} wide>
      <div className="ac-ann-modal">
        <div className="ac-ann-modal-top">
          <div className="ac-clone-pills">
            <span className="ac-meta-chip">共 {sorted.length} 項</span>
            <span className="ac-meta-chip">待處理 {openCount} 項</span>
          </div>
          <button
            type="button"
            className="ac-secondary-btn sm"
            onClick={() => {
              close();
              onStartAnnotateMode?.();
            }}
          >
            <Icons.Crosshair size={13} />
            <span>新增畫面標註</span>
          </button>
        </div>

        {sorted.length === 0 ? (
          <div className="ac-ann-empty">
            <Icons.Crosshair size={20} />
            <strong>暫時沒有修改標註</strong>
            <span>按畫布左側準星按鈕，點擊想修改的位置即可記錄該秒截圖與評語。</span>
          </div>
        ) : (
          <div className="ac-ann-list">
            {sorted.map((ann, idx) => {
              const vague = ann.vague || isVagueAnnotationComment(ann.comment);
              const isResolved = ann.status === 'resolved';
              return (
                <article key={ann.id} className={`ac-ann-card ac-ann-visual-card ${isResolved ? 'is-resolved' : ''}`}>
                  <button
                    type="button"
                    className="ac-ann-thumb-btn"
                    title="跳轉舞台到該秒畫面"
                    onClick={() => {
                      close();
                      onJumpToAnnotation?.(ann);
                    }}
                  >
                    {ann.thumbUrl ? (
                      <img src={ann.thumbUrl} alt={`${Number(ann.atSec || 0).toFixed(1)}s 標註截圖`} />
                    ) : (
                      <div className="ac-ann-thumb-fallback">
                        <Icons.Film size={18} />
                        <span>{Number(ann.atSec || 0).toFixed(1)}s</span>
                      </div>
                    )}
                    <span className="ac-ann-thumb-tc">{Number(ann.atSec || 0).toFixed(1)}s</span>
                  </button>

                  <div className="ac-ann-card-body">
                    <div className="ac-ann-card-head">
                      <div className="ac-ann-card-left">
                        <span className="ac-ann-num">#{idx + 1}</span>
                        <strong className="ac-ann-target">{ann.targetLabel}</strong>
                        {vague && !isResolved && (
                          <span className="ac-ann-vague-tag" title="AI 會先用選擇題了解你喜好">
                            待選方向
                          </span>
                        )}
                      </div>

                      <div className="ac-ann-card-actions">
                        <button
                          type="button"
                          className={`ac-ghost-btn xs ${isResolved ? 'is-active' : ''}`}
                          onClick={() => onUpdateAnnotation?.(ann.id, { status: isResolved ? 'open' : 'resolved' })}
                        >
                          <Icons.Check size={12} />
                          <span>{isResolved ? '已完成' : '待處理'}</span>
                        </button>
                        <button
                          type="button"
                          className="ac-icon-btn xs"
                          aria-label="刪除此標註"
                          title="刪除此標註"
                          onClick={() => onDeleteAnnotation?.(ann.id)}
                        >
                          <Icons.Trash size={12} />
                        </button>
                      </div>
                    </div>

                    <div className="ac-ann-range-row">
                      <span>時段</span>
                      <input
                        type="number"
                        aria-label={`標註 ${idx + 1} 開始秒數`}
                        step="0.1"
                        min="0"
                        value={ann.rangeStart}
                        onChange={(e) => onUpdateAnnotation?.(ann.id, { rangeStart: Number(e.target.value) })}
                      />
                      <span>–</span>
                      <input
                        type="number"
                        aria-label={`標註 ${idx + 1} 結束秒數`}
                        step="0.1"
                        min="0"
                        value={ann.rangeEnd}
                        onChange={(e) => onUpdateAnnotation?.(ann.id, { rangeEnd: Math.max(Number(ann.rangeStart || 0), Number(e.target.value)) })}
                      />
                      <span>s</span>
                      <span className="ac-ann-coord">({Math.round(ann.xPct ?? 50)}%, {Math.round(ann.yPct ?? 50)}%)</span>
                    </div>

                    <textarea
                      aria-label={`標註 ${idx + 1} 評論內容`}
                      className="ac-textarea ac-ann-comment-input"
                      rows={2}
                      value={ann.comment}
                      onChange={(e) => onUpdateAnnotation?.(ann.id, { comment: e.target.value })}
                    />
                    {ann.resolutionNote && (
                      <p className="ac-ann-res-note">{ann.resolutionNote}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="ac-ann-modal-foot">
          <div className="ac-ann-foot-btns" style={{ marginLeft: 'auto' }}>
            <button type="button" className="ac-secondary-btn sm" onClick={close}>關閉</button>
            <button
              type="button"
              className="ac-primary-btn sm"
              disabled={sorted.length === 0}
              onClick={() => {
                const promptText = buildAiAnnotationsPrompt({ projectId, projectName, annotations: sorted });
                onCopyPromptAndQueue?.(promptText, sorted);
              }}
            >
              <Icons.Copy size={13} />
              <span>複製交給 AI（{openCount || sorted.length} 項）</span>
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
