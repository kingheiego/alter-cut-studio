import React, { useEffect, useRef, useState } from 'react';
import { Icons, Select } from './icons.jsx';
import { ModalDialog } from './Modals.jsx';
import { userAsset } from '../workspace-options.mjs';

export function ReferenceClonePanel({
  p,
  projectId,
  media = [],
  onAppliedProject,
  onNotice,
  onOpenMediaTab,
}) {
  const [refs, setRefs] = useState([]);
  const [selectedRefId, setSelectedRefId] = useState('');
  const [gapReport, setGapReport] = useState(null);
  const [sampleAssetId, setSampleAssetId] = useState('');
  const [busy, setBusy] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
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
  const samplePool = media.filter((m) => m.duration > 0.5 && m.personalKind !== 'overlay' && m.personalKind !== 'seam');

  useEffect(() => {
    fetch('/api/references')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.references?.length) {
          setRefs(d.references);
          setSelectedRefId((prev) => prev || d.references[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sampleAssetId && samplePool.length) {
      setSampleAssetId(samplePool[0].id);
    }
  }, [samplePool.length]);

  const checkGap = async (refId) => {
    if (!refId) return;
    try {
      const res = await fetch('/api/reference/check-footage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceId: refId, projectId, p }),
      });
      const d = await res.json();
      if (res.ok && d.report) setGapReport(d.report);
    } catch {}
  };

  useEffect(() => {
    if (selectedRefId) void checkGap(selectedRefId);
  }, [selectedRefId, p.clips?.length]);

  const uploadReference = async (file) => {
    if (!file) return;
    setBusy('analyze');
    try {
      const res = await fetch('/api/reference/import', {
        method: 'POST',
        headers: { 'X-File-Name': encodeURIComponent(file.name) },
        body: file,
      });
      const d = await res.json();
      if (!res.ok || !d.reference) throw Error(d.error || '無法解構參考片');
      setRefs((prev) => [d.reference, ...prev.filter((x) => x.id !== d.reference.id)]);
      setSelectedRefId(d.reference.id);
      onNotice?.(`已完成解構「${d.reference.title}」（共 ${d.reference.shots?.length || 0} 段）`);
    } catch (e) {
      onNotice?.(e.message || '參考片解構失敗');
    } finally {
      setBusy('');
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const analyzeExistingSample = async () => {
    if (!sampleAssetId) return;
    setBusy('analyze');
    try {
      const asset = samplePool.find((x) => x.id === sampleAssetId);
      const res = await fetch('/api/reference/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId: sampleAssetId, name: asset?.name || '參考樣片' }),
      });
      const d = await res.json();
      if (!res.ok || !d.reference) throw Error(d.error || '無法解構樣片');
      setRefs((prev) => [d.reference, ...prev.filter((x) => x.id !== d.reference.id)]);
      setSelectedRefId(d.reference.id);
      onNotice?.(`已拆解「${d.reference.title}」：共 ${d.reference.shots?.length || 0} 段鏡頭`);
    } catch (e) {
      onNotice?.(e.message || '解構失敗');
    } finally {
      setBusy('');
    }
  };

  const runClone = async () => {
    if (!selectedRef) return;
    setBusy('clone');
    try {
      const res = await fetch('/api/reference/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceId: selectedRef.id,
          projectId,
          p,
          options: opts,
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.p) throw Error(d.error || '仿剪失敗');
      if (d.gapReport) setGapReport(d.gapReport);
      onAppliedProject?.(d.p, d.summary);
    } catch (e) {
      onNotice?.(e.message || '無法完成仿剪');
    } finally {
      setBusy('');
    }
  };

  const copyPrompt = (text) => {
    navigator.clipboard?.writeText(text);
    onNotice?.('已複製補拍／生片提示詞');
  };

  const avgShotDur = selectedRef?.shots?.length
    ? (selectedRef.meta.duration / selectedRef.shots.length).toFixed(1)
    : '0.0';

  return (
    <div className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2>參考片逆向解構 &amp; 仿剪</h2>
      </div>

      <div className="ac-clone-box">
        <span className="ac-block-label">1. 放入你想跟著剪的 IG / 短片</span>
        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
          style={{ display: 'none' }}
          onChange={(e) => void uploadReference(e.target.files?.[0])}
        />
        <button
          type="button"
          className="ac-primary-btn sm full"
          disabled={!!busy}
          onClick={() => fileRef.current?.click()}
        >
          <Icons.Upload size={14} />
          <span>{busy === 'analyze' ? '正在分析鏡頭與節奏…' : '上傳參考影片 (.mp4 / .mov)'}</span>
        </button>

        {samplePool.length > 0 && (
          <div className="ac-clone-sample-row">
            <Select ariaLabel="從現有影片選作參考" value={sampleAssetId} onChange={(e) => setSampleAssetId(e.target.value)}>
              {samplePool.slice(0, 18).map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({Number(a.duration || 0).toFixed(1)}s)</option>
              ))}
            </Select>
            <button type="button" className="ac-secondary-btn xs" disabled={!!busy} onClick={() => void analyzeExistingSample()}>
              解構
            </button>
          </div>
        )}

        {refs.length > 1 && (
          <Select ariaLabel="已解構參考片清單" value={selectedRefId} onChange={(e) => setSelectedRefId(e.target.value)}>
            {refs.map((r) => (
              <option key={r.id} value={r.id}>{r.title} ({r.shots?.length || 0} 鏡 · {r.meta?.duration?.toFixed(1)}s)</option>
            ))}
          </Select>
        )}
      </div>

      {selectedRef && (
        <>
          <div className="ac-clone-box">
            <div className="ac-clone-row-head">
              <span className="ac-block-label">2. AI 解構結果</span>
              <button type="button" className="ac-secondary-btn xs" onClick={() => setReportOpen(true)}>
                <Icons.FileCode size={12} />
                <span>完整拉片報告</span>
              </button>
            </div>

            <div className="ac-clone-pills">
              <span className="ac-meta-chip">{selectedRef.shots?.length || 0} 段鏡頭</span>
              <span className="ac-meta-chip">平均 {avgShotDur}s/鏡</span>
              <span className="ac-meta-chip">{selectedRef.colorProfile?.filterLabel}</span>
              <span className="ac-meta-chip">字幕 Y={selectedRef.captionProfile?.yPct}%</span>
            </div>

            <ul className="ac-clone-summary-list">
              {(selectedRef.beginnerSummary || []).map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>

            <div className="ac-clone-shots-strip">
              {(selectedRef.shots || []).map((s) => (
                <div key={s.id} className="ac-clone-shot-card">
                  {s.frameUrl && <img src={s.frameUrl} alt={`${s.id} 原幀`} loading="lazy" />}
                  <div className="ac-clone-shot-meta">
                    <strong>{s.id} · {s.duration.toFixed(1)}s</strong>
                    <span>{s.roleLabel}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {gapReport && (
            <div className={`ac-clone-box ac-gap-box status-${gapReport.status}`}>
              <div className="ac-clone-row-head">
                <span className="ac-block-label">3. 你現在的素材夠不夠剪？</span>
                <button type="button" className="ac-ghost-btn xs" onClick={() => void checkGap(selectedRef.id)}>
                  重檢
                </button>
              </div>
              <p className="ac-gap-headline">{gapReport.headline}</p>
              <div className="ac-clone-pills">
                <span className="ac-meta-chip">可用素材 {gapReport.availableClipCount} 段 ({gapReport.availableDuration}s)</span>
                <span className="ac-meta-chip">需覆蓋 {gapReport.requiredShotsCount} 鏡 ({gapReport.requiredDuration}s)</span>
              </div>

              {userClips.length === 0 && (
                <button type="button" className="ac-secondary-btn xs full" onClick={onOpenMediaTab}>
                  <Icons.Upload size={12} />
                  <span>到「素材」匯入你自己拍的片</span>
                </button>
              )}

              <div className="ac-gap-shot-list">
                {(gapReport.shotPlan || []).map((sp) => (
                  <div key={sp.shotId} className={`ac-gap-shot-row state-${sp.status}`}>
                    <div className="ac-gap-shot-top">
                      <strong>{sp.shotId} ({sp.neededDur.toFixed(1)}s)</strong>
                      <span className="ac-gap-badge">
                        {sp.status === 'matched' ? '已配對' : sp.status === 'smart-split' ? '智慧切分代用' : '欠此鏡頭'}
                      </span>
                    </div>
                    <p>{sp.note}</p>
                    {sp.shootGuide && <p className="ac-gap-guide">{sp.shootGuide}</p>}
                    {sp.aiVideoPrompt && (
                      <button type="button" className="ac-ghost-btn xs" onClick={() => copyPrompt(sp.aiVideoPrompt)}>
                        <Icons.Copy size={11} />
                        <span>複製生片／補拍提示</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="ac-clone-box">
            <span className="ac-block-label">4. 非素材問題由 AI 獨立產生並同步時間軸</span>
            <div className="ac-clone-checks">
              {[
                ['applyTransitions', '鏡頭切點節奏、推拉運鏡與轉場'],
                ['applyColor', `同款色調濾鏡（${selectedRef.colorProfile?.filterLabel || '自然'}）`],
                ['applyFx', '開場吸睛動態標題（可改中文字）'],
                ['applyCaptions', `同款字幕擺位（Y=${selectedRef.captionProfile?.yPct}%）＋重點高亮`],
                ['applyAudio', '節拍標記＋轉場氣流／彈出音效'],
              ].map(([key, label]) => (
                <label key={key} className="ac-clone-check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(opts[key])}
                    onChange={(e) => setOpts((prev) => ({ ...prev, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              className="ac-primary-btn full"
              disabled={!!busy || !gapReport || gapReport.availableClipCount === 0}
              onClick={() => void runClone()}
            >
              <Icons.Sparkles size={14} />
              <span>{busy === 'clone' ? 'AI 正在逐步寫入時間軸…' : '一鍵跟參考片剪出初版'}</span>
            </button>
          </div>
        </>
      )}

      {reportOpen && selectedRef && (
        <ModalDialog title={`${selectedRef.title} · 完整拉片分鏡報告 (Alter Creator)`} close={() => setReportOpen(false)} wide>
          <div className="ac-modal-body">
            <div className="ac-clone-row-head">
              <span className="ac-meta-chip">獨立 HTML 拉片分鏡 · 含逐鏡原幀、構圖、運鏡、字幕與延伸提案</span>
              <a
                className="ac-secondary-btn xs"
                href={selectedRef.reportUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                新分頁開啟／列印 PDF
              </a>
            </div>
            <iframe
              title="Alter Creator 參考片拉片報告"
              className="ac-ref-report-frame"
              src={selectedRef.reportUrl}
            />
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
