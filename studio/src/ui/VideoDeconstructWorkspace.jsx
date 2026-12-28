import React, { useEffect, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { Icons, Select } from './icons.jsx';
import { ModalDialog } from './Modals.jsx';
import { userAsset } from '../workspace-options.mjs';

export function buildDeconstructHandoffPrompt({ refObj, mode = 'taste', projectId = '', projectName = '' }) {
  const modeGoal = mode === 'clone'
    ? '對照現有素材並用 `altercut_clone_reference_style` 按這段影片的節奏、轉場、調色、標題與音效剪出初版'
    : mode === 'rewrite'
      ? '保留鏡頭節奏結構，改寫一套適合我主題的新腳本與逐鏡提示詞（勿直接付費生片）'
      : '幫我總結這段影片的留人位與可借鏡位，再用選擇題問我喜好，決定怎樣套用到目前專案';
  return [
    `請經 alter-cut MCP 跟進已解構影片「${refObj?.title || '參考短片'}」（referenceId: "${refObj?.id || ''}"，對應專案: "${projectId || ''}" ${projectName ? `「${projectName}」` : ''}）。`,
    `重點：${modeGoal}（報告路徑：${refObj?.reportUrl || ''}）。`,
  ].join('\n');
}

export function VideoDeconstructWorkspace({
  p,
  projectId,
  media = [],
  refs = [],
  selectedRefId = '',
  onSelectRefId,
  asrStatus = null,
  asrBusy = false,
  deconstructBusy = '',
  onSetupAsr,
  onDropReference,
  onRetranscribe,
  onCheckGap,
  gapReport = null,
  onCloneToProject,
  onQueueAndCopyHandoff,
  onBackToEditor,
  onOpenMediaTab,
  onNotice,
}) {
  const selectedModel = 'large-v3-turbo';
  const [handoffMode, setHandoffMode] = useState('taste');
  const [centerTab, setCenterTab] = useState('transcript');
  const [reportOpen, setReportOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [opts, setOpts] = useState({
    applyColor: true,
    applyTransitions: true,
    applyFx: true,
    applyCaptions: true,
    applyAudio: true,
  });
  const fileRef = useRef(null);

  const selectedRef = refs.find((r) => r.id === selectedRefId) || null;
  const userClips = media.filter((m) => userAsset(m) && !m.showcase);

  const [linkText, setLinkText] = useState('');
  const [dropped, setDropped] = useState([]);
  const [goal, setGoal] = useState('rebuild');
  const [extra, setExtra] = useState('');
  const [copied, setCopied] = useState(false);
  const [dropBusy, setDropBusy] = useState(false);
  const links = linkText.split(/\s+/).map((x) => x.trim()).filter((x) => /^https?:\/\//.test(x));
  const handleFileChosen = async (file) => {
    if (!file) return;
    setDropBusy(true);
    try {
      const d = await onDropReference?.(file);
      if (d?.filePath) setDropped((prev) => [...prev, d]);
    } finally { setDropBusy(false); }
  };
  const GOALS = [
    ['rebuild', '拆解並用我的素材還原', '剪接、字卡、彈出方式、字幕、聲效、轉場全部拆出，再用我的片重建成可修改的工程'],
    ['learn', '只拆解，出分鏡報告', '列出每一刀、每句字卡和聲效位置，附原幀截圖及「重建後效果」預覽，讓我勾選'],
    ['series', '拆成系列模板', '找出可重用的結構，下集只換素材'],
  ];
  const handoffText = () => {
    const srcs = [...links.map((u) => `- 連結：${u}`), ...dropped.map((d) => `- 本機檔案：${d.filePath}（${d.name}）`)];
    const g = GOALS.find((x) => x[0] === goal);
    return [
      `請用 alter-creator 技能的「解構到還原」流程（references/reverse-and-rebuild.md）處理以下影片，並經 alter-cut MCP 在 Alter Cut Studio 專案「${p?.name || '未命名'}」（projectId: "${projectId || ''}"）中進行：`,
      ...srcs,
      `目標：${g[1]}——${g[2]}。`,
      '做法：連結由你自行下載（只限我有權分析的內容；要登入的請叫我手動下載）；由你自己看片、聽聲、讀畫面字，拆出剪接、文字圖層（位置、字高、字色、底框、彈出方式）、字幕樣式、聲效、配樂節奏及調色。',
      '還原時每個字卡、字幕、聲效、調色都要用原生圖層，不可燒入影片；款式不確定先出 2–3 個版本讓我投選。',
      '解構完用選擇題問我下一步；見到 logo 或品牌色，問我是否存入品牌庫。',
      ...(extra.trim() ? [`我的補充：${extra.trim()}`] : []),
    ].join('\n');
  };

  const avgShotDur = selectedRef?.shots?.length
    ? (Number(selectedRef.meta?.duration || 0) / selectedRef.shots.length).toFixed(1)
    : '0.0';

  const dialogueProf = selectedRef?.dialogueProfile || {};
  const dialogueSegs = Array.isArray(dialogueProf.segments) ? dialogueProf.segments : [];

  return (
    <section
      className={`ac-deconstruct-ws ${dragOver ? 'is-drag-over' : ''}`}
      aria-label={T('解構影片專屬工作區')}
      onDragOver={(e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); setDragOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false); }}
      onDrop={(e) => {
        const f = e.dataTransfer?.files?.[0];
        if (!f) return;
        e.preventDefault();
        setDragOver(false);
        handleFileChosen(f);
      }}
    >
      {dragOver && (
        <div className="ac-decon-drop-overlay" aria-hidden="true">
          <Icons.Upload size={28} />
          <strong>{T('放開即可加入這段影片')}</strong>
          <span>{T('支援 MP4、MOV、WebM、HEVC')}</span>
        </div>
      )}
      <div className="ac-decon-header">
        <div className="ac-decon-title-group">
          <span className="ac-decon-mode-pill">{T('解構影片')}</span>
        </div>

        <div className="ac-decon-header-actions">
          <button type="button" className="ac-secondary-btn sm" onClick={onBackToEditor}>
            <Icons.ChevronLeft size={14} />
            <span>{T('返回剪片介面')}</span>
          </button>
        </div>
      </div>

      <div className="ac-decon-grid">
        {/* Column 1: Visual Upload & Reference Cards */}
        <div className="ac-decon-col">
          <div className="ac-decon-card ac-decon-handoff">
            <span className="ac-block-label">{T('1. 貼上影片連結')}</span>
            <textarea
              className="ac-textarea ac-decon-links"
              rows={3}
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder={T('小紅書、TikTok、抖音、IG、YouTube、Bilibili 連結，可貼多條（每行一條）')}
              aria-label={T('影片連結')}
            />
            <div
              className={`ac-decon-dropzone ${dragOver ? 'is-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) void handleFileChosen(f); }}
            >
              <input ref={fileRef} type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.mkv,.avi" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void handleFileChosen(f); }} />
              <span>{T('或者把影片拖入這個畫面任何位置')}</span>
              <button type="button" className="ac-secondary-btn sm" disabled={dropBusy} onClick={() => fileRef.current?.click()}>
                <Icons.Upload size={13} /><span>{dropBusy ? T('加入中…') : T('選擇影片')}</span>
              </button>
            </div>
            {(links.length > 0 || dropped.length > 0) && (
              <ul className="ac-decon-srcs">
                {links.map((u) => <li key={u}><Icons.Link size={12} /><span>{u}</span></li>)}
                {dropped.map((d) => (
                  <li key={d.id}><Icons.Film size={12} /><span>{d.name}</span>
                    <button type="button" className="ac-tool" aria-label={T('移除')} title={T('移除')} onClick={() => setDropped((prev) => prev.filter((x) => x.id !== d.id))}><Icons.Close size={12} /></button>
                  </li>
                ))}
              </ul>
            )}

            <span className="ac-block-label">{T('2. 想要甚麼結果')}</span>
            <div className="ac-decon-mode-radios">
              {GOALS.map(([id, title, sub]) => (
                <label key={id} className={`ac-decon-radio-row ${goal === id ? 'active' : ''}`}>
                  <input type="radio" name="decon-goal" checked={goal === id} onChange={() => setGoal(id)} />
                  <span className="ac-decon-radio-copy"><strong>{T(title)}</strong><small>{T(sub)}</small></span>
                </label>
              ))}
            </div>
            <input className="ac-text-input" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={T('補充（選填），例如：重點學佢嘅字卡彈出方式')} aria-label={T('補充說明')} />

            <button
              type="button"
              className="ac-primary-btn full"
              disabled={!links.length && !dropped.length}
              onClick={async () => {
                const text = handoffText();
                onQueueAndCopyHandoff?.(text, { id: '', title: links[0] || dropped[0]?.name || T('參考影片') }, goal);
                setCopied(true);
                setTimeout(() => setCopied(false), 4000);
              }}
            >
              <Icons.Copy size={14} /><span>{copied ? T('已複製，貼到 AI 聊天即可') : T('3. 複製提示詞交給 AI')}</span>
            </button>
            <p className="ac-decon-note">{T('下載及分析都由你正在用的 AI 完成；Alter Cut 只負責收片和接收結果。完成後，解構結果會出現在下面「已解構紀錄」。')}</p>
          </div>

          <div className="ac-decon-card ac-decon-history-card">
            <div className="ac-clone-row-head">
              <span className="ac-block-label">{T(`已解構紀錄 (${refs.length})`)}</span>
            </div>
            {refs.length === 0 ? (
              <p className="ac-ai-target-hint">{T('暫無紀錄')}</p>
            ) : (
              <div className="ac-decon-ref-list">
                {refs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`ac-decon-ref-item ${selectedRefId === r.id ? 'active' : ''}`}
                    onClick={() => onSelectRefId?.(r.id)}
                  >
                    {r.shots?.[0]?.frameUrl ? (
                      <img className="ac-decon-ref-thumb" src={r.shots[0].frameUrl} alt="" />
                    ) : (
                      <div className="ac-decon-ref-thumb-ph"><Icons.Film size={14} /></div>
                    )}
                    <div className="ac-decon-ref-info">
                      <strong>{r.title}</strong>
                      <small>
                        {T(`${r.shots?.length || 0} 鏡`)} · {Number(r.meta?.duration || 0).toFixed(1)}s · {r.colorProfile?.filterLabel || T('自然')}
                      </small>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Visual Storyboard + Segmented Transcript / Footage Gap */}
        <div className="ac-decon-col ac-decon-col-main">
          {!selectedRef ? (
            <div className="ac-decon-empty-stage">
              <Icons.Compare size={28} />
              <h3>{T('放入短片即可自動拆解鏡頭與對白')}</h3>
            </div>
          ) : (
            <>
              <div className="ac-decon-card">
                <div className="ac-clone-row-head">
                  <div className="ac-decon-ref-headline">
                    <h3 className="ac-decon-ref-title">{selectedRef.title}</h3>
                    <div className="ac-clone-pills">
                      <span className="ac-meta-chip">{T(`${selectedRef.shots?.length || 0} 鏡`)}</span>
                      <span className="ac-meta-chip">{T(`平均 ${avgShotDur}s`)}</span>
                      <span className="ac-meta-chip">{selectedRef.colorProfile?.filterLabel || T('自然')}</span>
                      {selectedRef.captionProfile?.yPct != null && <span className="ac-meta-chip">{T(`字幕 Y=${selectedRef.captionProfile.yPct}%`)}</span>}
                    </div>
                  </div>
                  {selectedRef.reportUrl && <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <a
                      className="ac-primary-btn sm"
                      href={selectedRef.reportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icons.Maximize2 size={13} />
                      <span>{T('開啟完整拉片報告')}</span>
                    </a>
                    <button type="button" className="ac-secondary-btn sm" onClick={() => setReportOpen(true)}>
                      <Icons.FileCode size={13} />
                      <span>{T('全螢幕預覽')}</span>
                    </button>
                  </div>}
                </div>

                <div className="ac-decon-shots-grid">
                  {(selectedRef.shots || []).map((s, si) => (
                    <div key={s.id || si} className="ac-decon-shot-card">
                      {s.frameUrl && <img src={s.frameUrl} alt={s.id} loading="lazy" />}
                      <div className="ac-clone-shot-meta">
                        <strong>{s.id || s.label || ''} · {Number(s.duration ?? ((s.end ?? 0) - (s.start ?? 0))).toFixed(1)}s</strong>
                        <span>{s.roleLabel || s.label || ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ac-decon-card ac-decon-detail-card">
                <div className="ac-clone-row-head">
                  <div className="ac-decon-seg-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={centerTab === 'transcript'}
                      className={`ac-subtab-btn ${centerTab === 'transcript' ? 'active' : ''}`}
                      onClick={() => setCenterTab('transcript')}
                    >
                      {T(`對白逐字稿 (${dialogueSegs.length})`)}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={centerTab === 'gap'}
                      className={`ac-subtab-btn ${centerTab === 'gap' ? 'active' : ''}`}
                      onClick={() => setCenterTab('gap')}
                    >
                      {T('素材配對')}{gapReport ? ` (${gapReport.availableClipCount})` : ''}
                    </button>
                  </div>

                  {centerTab === 'transcript' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      {dialogueSegs.length > 0 && (
                        <button
                          type="button"
                          className="ac-ghost-btn xs"
                          onClick={() => {
                            navigator.clipboard?.writeText(dialogueProf.fullText || dialogueSegs.map((s) => s.text).join('\n'));
                            onNotice?.(T('已複製完整對白逐字稿'));
                          }}
                        >
                          <Icons.Copy size={11} />
                          <span>{T('複製逐字稿')}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      {userClips.length === 0 && (
                        <button type="button" className="ac-secondary-btn xs" onClick={onOpenMediaTab}>
                          <Icons.Upload size={11} />
                          <span>{T('匯入素材')}</span>
                        </button>
                      )}
                      <button type="button" className="ac-ghost-btn xs" onClick={() => void onCheckGap?.(selectedRef.id)}>
                        {T('重新比對')}
                      </button>
                    </div>
                  )}
                </div>

                {centerTab === 'transcript' ? (
                  dialogueSegs.length > 0 ? (
                    <div className="ac-decon-transcript-list">
                      {dialogueSegs.map((seg, idx) => (
                        <div key={idx} className="ac-decon-transcript-row">
                          <span className="ac-decon-tc">{Number(seg.start).toFixed(1)}s–{Number(seg.end).toFixed(1)}s</span>
                          <p>{seg.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="ac-ai-target-hint">
                      {dialogueProf.status === 'not-installed' ? T('安裝上方對白模型即可自動轉寫原片對白。') : T('這段影片暫時未偵測到對白。')}
                    </p>
                  )
                ) : (
                  gapReport ? (
                    <div className="ac-decon-gap-wrap">
                      <div className="ac-clone-pills" style={{ marginBottom: 8 }}>
                        <span className="ac-meta-chip">{gapReport.headline}</span>
                        <span className="ac-meta-chip">{T(`可用 ${gapReport.availableClipCount} 段 (${gapReport.availableDuration}s)`)}</span>
                        <span className="ac-meta-chip">{T(`需 ${gapReport.requiredShotsCount} 鏡 (${gapReport.requiredDuration}s)`)}</span>
                      </div>
                      <div className="ac-gap-shot-list">
                        {(gapReport.shotPlan || []).map((sp) => (
                          <div key={sp.shotId} className={`ac-gap-shot-row state-${sp.status}`}>
                            <div className="ac-gap-shot-top">
                              <strong>{sp.shotId} ({Number(sp.neededDur || 0).toFixed(1)}s)</strong>
                              <span className="ac-gap-badge">
                                {sp.status === 'matched' ? T('已配對') : sp.status === 'smart-split' ? T('切分代用') : T('待補拍')}
                              </span>
                            </div>
                            <p>{sp.note}</p>
                            {sp.aiVideoPrompt && (
                              <button
                                type="button"
                                className="ac-ghost-btn xs"
                                onClick={() => {
                                  navigator.clipboard?.writeText(sp.aiVideoPrompt);
                                  onNotice?.(T('已複製補拍提示詞'));
                                }}
                              >
                                <Icons.Copy size={11} />
                                <span>{T('複製補拍提示詞')}</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="ac-ai-target-hint">{T('正在檢查素材配對…')}</p>
                  )
                )}
              </div>
            </>
          )}
        </div>

        {/* Column 3: Concise Action Cards */}
        <div className="ac-decon-col">
          <div className="ac-decon-card">
            <span className="ac-block-label">{T('一鍵套用節奏到時間軸')}</span>
            <div className="ac-clone-checks ac-clone-checks-grid">
              {[
                ['applyTransitions', '切點與轉場'],
                ['applyColor', selectedRef?.colorProfile?.filterLabel || T('同款色調')],
                ['applyFx', '動態標題卡'],
                ['applyCaptions', dialogueSegs.length ? T('字幕＋對白') : T('字幕樣式')],
                ['applyAudio', '節拍與音效'],
              ].map(([key, label]) => (
                <label key={key} className="ac-clone-check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(opts[key])}
                    onChange={(e) => setOpts((prev) => ({ ...prev, [key]: e.target.checked }))}
                  />
                  <span>{T(label)}</span>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="ac-secondary-btn sm full"
              disabled={!selectedRef || Boolean(deconstructBusy) || !gapReport || gapReport.availableClipCount === 0}
              onClick={() => void onCloneToProject?.(selectedRef.id, opts)}
            >
              <Icons.Sparkles size={13} />
              <span>{deconstructBusy === 'clone' ? T('寫入時間軸中…') : T('套用並返回剪片')}</span>
            </button>
          </div>
        </div>
      </div>


      {reportOpen && selectedRef?.reportUrl && (
        <ModalDialog title={`${selectedRef.title} · ${T('拉片報告')}`} close={() => setReportOpen(false)} fullscreen>
          <div className="ac-ref-report-wrap">
            <div className="ac-clone-row-head">
              <span className="ac-meta-chip">{T(`${selectedRef.shots?.length || 0} 鏡`)} · {T('拉片報告')}</span>
              <a
                className="ac-primary-btn xs"
                href={selectedRef.reportUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icons.Maximize2 size={12} />
                <span>{T('在新視窗打開／列印 PDF')}</span>
              </a>
            </div>
            <iframe
              title={T('Alter Creator 參考片拉片報告')}
              className="ac-ref-report-frame"
              src={selectedRef.reportUrl}
            />
          </div>
        </ModalDialog>
      )}
    </section>
  );
}
