import React, { useMemo, useState } from 'react';
import { T } from './tr.mjs';
import { Icons, Select } from './icons.jsx';
import { Tool, say } from './CardTools.jsx';
import { cuesToSrt, srtToCues } from '../srt.mjs';
import { defaultCaptionStyle, normalizeCaptionStyle, normalizeCaptionTracks } from '../model.mjs';
import { typeLabels } from '../creative-fonts.mjs';
import {displayOrder} from '../display-order.mjs';
import { startRealCursorAction, finishRealCursorAction, clearRealCursorAction } from './LiveTheatreStore.mjs';
import { buildTranscriptSegments, applyTranscriptCut } from '../transcript-cut.mjs';

const CAPTION_MOTIONS = ['off', 'rail', 'type', 'pop', 'glitch', 'star'];

const fmtTimecode = (sec) => {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return `${String(m).padStart(2, '0')}:${rem}`;
};

export function CaptionsPanel({
  lang = 0,
  t,
  p,
  media = [],
  curClip,
  curTime = 0,
  analyzing = false,
  selectedCueId = null,
  onAnalyzeClip,
  onAutoCaptions,
  onImportSrtCues,
  onAddCue,
  onUpdateCue,
  onDeleteCue,
  onSelectCue,
  onReplaceCues,
  onPatchClip,
  onPatchProject,
  onCommitProject = null,
  onSeekSec,
  onNotice,
  onCollapse = null,
}) {
  const [showCapTools, setShowCapTools] = useState(false);
  const [subTab, setSubTab] = useState('cues');
  const [q, setQ] = useState('');
  const [capLang, setCapLang] = useState('auto');
  const [capEngine, setCapEngine] = useState('auto');
  const [autoBusy, setAutoBusy] = useState(false);
  const [capInfoOpen, setCapInfoOpen] = useState(false);
  const [srtDropOver, setSrtDropOver] = useState(false);
  const [insertAtHead, setInsertAtHead] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState('T');
  const [tcRows, setTcRows] = useState(() => buildTranscriptSegments(p, lang).rows);
  const cues = Array.isArray(p?.captionCues) ? p.captionCues : [];
  const capTracks = useMemo(() => normalizeCaptionTracks(p?.captionTracks, p?.captionStyle), [p?.captionTracks, p?.captionStyle]);
  const currentTrackObj = capTracks.find((x) => x.id === activeTrackId) || capTracks[0];
  const currentTrackId = currentTrackObj?.id || 'T';
  const patchTrackStyle = (partial) => {
    const nextTracks = capTracks.map((tr) => (tr.id === currentTrackId ? { ...tr, style: normalizeCaptionStyle({ ...tr.style, ...partial }) } : tr));
    const nextMain = nextTracks.find((tr) => tr.id === 'T')?.style || normalizeCaptionStyle({ ...p?.captionStyle, ...partial });
    onPatchProject?.({ captionTracks: nextTracks, ...(currentTrackId === 'T' ? { captionStyle: nextMain } : {}) });
  };
  const addSubtitleTrack = () => {
    if (capTracks.length >= 6) return;
    const nextId = `T${capTracks.length + 1}`;
    const yPct = Math.max(12, Math.min(88, (p?.captionStyle?.yPct ?? 86) - 10 * capTracks.length));
    const newTrack = { id: nextId, label: `字幕軌 ${nextId}`, style: normalizeCaptionStyle({ ...(p?.captionStyle || defaultCaptionStyle()), yPct }) };
    onPatchProject?.({ captionTracks: [...capTracks, newTrack] });
    setActiveTrackId(nextId);
  };

  const tcSig = `${lang}:${(p?.clips || []).length}:${cues.length}:${cues.map((c) => `${c.start}-${c.end}`).join(',')}`;
  React.useEffect(() => {
    setTcRows(buildTranscriptSegments(p, lang).rows);
  }, [tcSig]);

  const tcOrigDur = tcRows.reduce((m, r) => Math.max(m, r.end), 0);
  const tcKept = tcRows.filter((r) => r.keep && r.end > r.start);
  const tcKeptDur = tcKept.reduce((s, r) => s + (r.end - r.start), 0);
  const tcRemovedCount = tcRows.filter((r) => !r.keep).length;
  const capStyle = useMemo(
    () => normalizeCaptionStyle(currentTrackObj?.style || p?.captionStyle || defaultCaptionStyle()),
    [currentTrackObj, p?.captionStyle],
  );
  const activeMotion = curClip?.caption || p?.caption || 'off';
  const hasAnyAudioSource = useMemo(() => {
    const hasClipAudio = (p?.clips || []).some((c) => {
      if (c.muted || c.hidden || c.detached) return false;
      const a = media.find((m) => m.id === c.id);
      return a ? a.audio !== false : true;
    });
    const hasLayerAudio = (p?.layers || []).some((l) => l.kind === 'sfx' && !l.muted && !l.hidden);
    return hasClipAudio || hasLayerAudio;
  }, [p?.clips, p?.layers, media]);

  const handleImportSrtFile = async (f) => {
    if (!f) return;
    const offset = insertAtHead ? curTime : 0;
    const parsed = srtToCues(await f.text(), capStyle.style || 'pill', offset);
    if (!parsed.length) {
      onNotice?.(say(lang, '讀不到 .SRT / .VTT 字幕時間碼', 'No valid SRT cues found', '자막을 찾지 못함', '字幕が見つかりません'));
      return;
    }
    if (onImportSrtCues) {
      onImportSrtCues(parsed, { replace: !insertAtHead, filename: f.name });
    } else {
      const next = insertAtHead ? [...cues, ...parsed].sort((a, b) => a.start - b.start) : parsed;
      onReplaceCues?.(next);
      onNotice?.(say(lang, `已匯入 ${parsed.length} 句 .SRT 字幕`, `Imported ${parsed.length} SRT cues`, `${parsed.length}개 자막 가져옴`, `${parsed.length}件の字幕を読み込みました`));
    }
  };

  const handleRunAutoCaptions = async () => {
    if (onAutoCaptions) {
      setAutoBusy(true);
      startRealCursorAction({ id: 'auto-captions', track: 'T', timeSec: curTime || 0, selector: '.ac-cap-card, .ac-timeline [data-lane="T"]' });
      try {
        await onAutoCaptions({ language: capLang, engine: capEngine });
        finishRealCursorAction('auto-captions', { track: 'T', timeSec: 0 });
      } catch (e) {
        clearRealCursorAction('auto-captions');
        throw e;
      } finally {
        setAutoBusy(false);
      }
      return;
    }
    onAnalyzeClip?.();
  };

  const visibleCues = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return cues;
    return cues.filter((c) => String(c.text || '').toLowerCase().includes(term));
  }, [cues, q]);

  const styleCards = [
    ['pill', T('深色膠囊'), 'Aa', 'pill'],
    ['outline', T('無底描邊大字'), 'Aa', 'outline'],
    ['glass', T('磨砂毛玻璃'), 'Aa', 'glass'],
    ['editorial', T('雜誌白底卡片'), 'Aa', 'editorial'],
    ['karaoke', T('底部強調線'), 'Aa', 'karaoke'],
  ];

  const handleToggleHighlight = (cue) => {
    const txt = String(cue.text || '').trim();
    if (!txt) return;
    if (/\*[^*]+\*/.test(txt)) {
      onUpdateCue?.(cue.id, { text: txt.replace(/\*([^*]+)\*/g, '$1') });
      return;
    }
    const parts = txt.split(/\s+/);
    if (parts.length > 1) {
      parts[parts.length - 1] = `*${parts[parts.length - 1]}*`;
      onUpdateCue?.(cue.id, { text: parts.join(' ') });
    } else {
      onUpdateCue?.(cue.id, { text: `*${txt}*` });
    }
  };

  const shiftAllCues = (delta) => {
    const shifted = cues.map((c) => {
      const s = Math.max(0, Math.round((Number(c.start || 0) + delta) * 100) / 100);
      const e = Math.max(s + 0.15, Math.round((Number(c.end || 0) + delta) * 100) / 100);
      return { ...c, start: s, end: e };
    });
    onReplaceCues?.(shifted);
    onNotice?.(delta < 0 ? T('全部字幕已提前 0.2 秒') : T('全部字幕已延後 0.2 秒'));
  };

  const splitLongCues = () => {
    let changed = false;
    const out = [];
    for (const c of cues) {
      const txt = String(c.text || '').trim();
      const s = Number(c.start) || 0;
      const e = Number(c.end) || (s + 1.5);
      const dur = e - s;
      if (dur >= 0.9 && (txt.length > 16 || txt.split(/\s+/).length > 7)) {
        const mid = Math.floor(txt.length / 2);
        let splitAt = mid;
        const punc = /[，。！？、；,.!?\s]/;
        for (let off = 0; off < Math.min(8, mid - 2); off++) {
          if (punc.test(txt[mid + off])) { splitAt = mid + off + 1; break; }
          if (punc.test(txt[mid - off])) { splitAt = mid - off + 1; break; }
        }
        const a = txt.slice(0, splitAt).trim();
        const b = txt.slice(splitAt).trim();
        if (a && b) {
          const midT = Math.round((s + dur * (a.length / Math.max(1, a.length + b.length))) * 100) / 100;
          out.push({ ...c, end: midT, text: a });
          out.push({ ...c, id: `${c.id}-b-${out.length}`, start: midT, end: e, text: b });
          changed = true;
          continue;
        }
      }
      out.push(c);
    }
    if (changed) {
      onReplaceCues?.(out);
      onNotice?.(T('已自動拆分過長字幕句'));
    } else {
      onNotice?.(T('目前字幕長度適中，無需拆分'));
    }
  };

  return (
    <section className="ac-drawer-pane ac-captions-panel">
      <div className="ac-drawer-head">
        <div className="ac-cap-head-title">
          <h2>{t('railCaptions')}</h2>
          <span className="ac-count-badge">{cues.length}</span>
        </div>
        {onCollapse && (
          <Tool label={T('收起側欄')} onClick={onCollapse}>
            <Icons.ChevronLeft size={14} />
          </Tool>
        )}
      </div>

      <div className="ac-cap-tabs" role="tablist" aria-label={t('railCaptions')}>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'cues'}
          className={`ac-cap-tab ${subTab === 'cues' ? 'active' : ''}`}
          onClick={() => setSubTab('cues')}
        >
          <Icons.Captions size={13} />
          <span>{T('字幕列表')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'style'}
          className={`ac-cap-tab ${subTab === 'style' ? 'active' : ''}`}
          onClick={() => setSubTab('style')}
        >
          <Icons.Palette size={13} />
          <span>{T('樣式與動畫')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'transcript'}
          className={`ac-cap-tab ${subTab === 'transcript' ? 'active' : ''}`}
          onClick={() => setSubTab('transcript')}
        >
          <Icons.Scissors size={13} />
          <span>{say(lang, '改稿剪片', 'Text Cut', '텍스트 컷', 'テキスト編集')}</span>
        </button>
      </div>

      {subTab === 'transcript' ? (
        <div className="ac-cap-body" data-transcript-cut>
          <div className="ac-tc-summary-card">
            <div className="ac-tc-summary-row">
              <strong>{say(lang, '改字幕稿即剪片', 'Edit Text to Cut Video', '대본 수정으로 영상 컷', '字幕編集で動画カット')}</strong>
              <span className="ac-meta-chip">
                {tcOrigDur.toFixed(1)}s → {tcKeptDur.toFixed(1)}s
                {tcOrigDur > tcKeptDur + 0.05 ? ` (-${(tcOrigDur - tcKeptDur).toFixed(1)}s)` : ''}
              </span>
            </div>
            <div className="ac-tc-meter" aria-hidden="true">
              <span
                className="ac-tc-meter-fill"
                style={{ width: `${tcOrigDur > 0 ? Math.max(4, Math.min(100, (tcKeptDur / tcOrigDur) * 100)) : 100}%` }}
              />
            </div>
            <p className="ac-tc-hint">
              {say(lang, '直接改錯字，或點右側剪刀劃走不要的語句與停頓，下面時間軸會自動往前合攏。', 'Edit wording or cross out lines/silences to ripple-cut the timeline.', '오타를 수정하거나 불필요한 문장·무음을 지우면 타임라인이 자동 정렬됩니다.', '文字修正や不要な行・無音の削除でタイムラインが自動で詰まります。')}
            </p>
            <div className="ac-tc-toolbar">
              <button
                type="button"
                className="ac-secondary-btn sm"
                disabled={!tcRows.some((r) => r.kind === 'silence')}
                onClick={() => setTcRows((rs) => rs.map((r) => (r.kind === 'silence' ? { ...r, keep: false } : r)))}
              >
                {say(lang, '標記全部靜音', 'Mark silences', '무음 모두 제외', '無音をすべて除外')}
              </button>
              <button
                type="button"
                className="ac-ghost-btn sm"
                onClick={() => setTcRows(buildTranscriptSegments(p, lang).rows)}
              >
                {say(lang, '重載句段', 'Reload', '새로고침', '再読込')}
              </button>
            </div>
            <button
              type="button"
              className="ac-primary-btn sm full"
              disabled={!tcKept.length || (!tcRemovedCount && cues.every((c, idx) => tcRows.find((r) => r.id === c.id)?.text === c.text))}
              onClick={() => {
                const res = applyTranscriptCut(p, tcRows, p?.fps || 30);
                if (!res.nextDur) return;
                (onCommitProject || onPatchProject)?.(res.p);
                onNotice?.(say(lang, `已依文字稿完成剪片（${res.origDur}s → ${res.nextDur}s）`, `Applied transcript cut (${res.origDur}s → ${res.nextDur}s)`, `텍스트 컷 적용됨 (${res.origDur}s → ${res.nextDur}s)`, `テキストカット適用 (${res.origDur}s → ${res.nextDur}s)`));
              }}
            >
              <Icons.Scissors size={13} />
              <span>{say(lang, '套用刪句剪片', 'Apply Transcript Cut', '대본 컷 적용', 'テキストカットを適用')}</span>
            </button>
          </div>

          <div className="ac-tc-list">
            {tcRows.length === 0 ? (
              <p className="ac-cap-empty-note">{say(lang, '目前無片段可分析，請先加入影片。', 'Add a video clip first.', '영상을 먼저 추가하세요.', '先に動画を追加してください。')}</p>
            ) : tcRows.map((row) => {
              const isPlaying = curTime >= row.start && curTime < row.end;
              const segDur = Math.max(0, row.end - row.start).toFixed(1);
              return (
              <div key={row.id} className={`ac-tc-row ${!row.keep ? 'is-cut' : ''} ${row.kind === 'silence' ? 'is-silence' : ''} ${isPlaying ? 'is-playing' : ''}`} data-tc-row={row.id}>
                <button
                  type="button"
                  className="ac-ghost-btn xs ac-tc-time"
                  onClick={() => onSeekSec?.(row.start)}
                >
                  {fmtTimecode(row.start)}
                </button>
                {row.kind === 'silence' ? (
                  <span className="ac-tc-silence-lbl">{row.text}</span>
                ) : (
                  <input
                    type="text"
                    className="ac-text-input ac-tc-input"
                    aria-label={say(lang, '編輯句段文字', 'Edit line text', '대사 수정', 'セリフ編集')}
                    value={row.text}
                    onChange={(e) => setTcRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, text: e.target.value } : r)))}
                  />
                )}
                {!row.keep && <span className="ac-tc-cut-badge">-{segDur}s</span>}
                <button
                  type="button"
                  className={`ac-icon-btn sm ac-tc-toggle ${!row.keep ? 'is-removed' : ''}`}
                  aria-label={row.keep ? say(lang, '剪走此段', 'Cut segment', '구간 제외', 'この区間をカット') : say(lang, '還原此段', 'Restore segment', '구간 복원', 'この区間を復元')}
                  aria-pressed={!row.keep}
                  onClick={() => setTcRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, keep: !r.keep } : r)))}
                >
                  {row.keep ? <Icons.Scissors size={13} /> : <Icons.RotateCcw size={13} />}
                </button>
              </div>
              );
            })}
          </div>
        </div>
      ) : subTab === 'cues' ? (
        <div className="ac-cap-body">
          {/* Card 1: AI 聽聲看片自動上字幕 */}
          <div className="ac-cap-card">
            <div className="ac-cap-card-head">
              <b>{say(lang, 'AI 自動上字幕', 'AI Auto Captions', 'AI 자동 자막', 'AI 自動字幕')}</b>
              <button
                type="button"
                className={`ac-ds-info-btn ${capInfoOpen ? 'is-open' : ''}`}
                aria-label={T('AI 自動上字幕說明')}
                aria-expanded={capInfoOpen}
                onClick={() => setCapInfoOpen((v) => !v)}
              >
                <Icons.Info size={12} />
              </button>
            </div>
            {capInfoOpen && (
              <div className="ac-ds-info-pop" role="note">
                <div className="ac-ds-info-pop-head">
                  <b>{T('AI 聽聲看片字幕')}</b>
                  <button type="button" className="ac-tl-pop-close" aria-label={T('關閉')} onClick={() => setCapInfoOpen(false)}><Icons.Close size={11} /></button>
                </div>
                <ul>
                  <li>{T('同時聆聽時間軸內的人聲片段與配音軌，並結合影片畫面辨識用詞。')}</li>
                  <li>{T('支援自動偵測、繁體中文、廣東話口語、英文及日語。')}</li>
                  <li>{T('亦可切換為免網路的本機離線語音辨識引擎。')}</li>
                </ul>
              </div>
            )}
            <div className="ac-cap-opt-grid">
              <Select ariaLabel={T('字幕語言')} value={capLang} onChange={(e) => setCapLang(e.target.value)}>
                <option value="auto">{T('語言：自動')}</option>
                <option value="zh-Hant">{T('繁體中文')}</option>
                <option value="zh-HK">{T('廣東話口語')}</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
              </Select>
              <Select ariaLabel={T('辨識引擎')} value={capEngine} onChange={(e) => setCapEngine(e.target.value)}>
                <option value="auto">{T('AI 聽聲看片')}</option>
                <option value="whisper">{T('本機離線辨識')}</option>
              </Select>
            </div>
            <button
              type="button"
              className="ac-primary-btn sm full"
              disabled={autoBusy || analyzing || !hasAnyAudioSource}
              onClick={() => void handleRunAutoCaptions()}
            >
              <Icons.Sparkles size={13} />
              <span>{autoBusy || analyzing ? T('AI 聆聽辨識中…') : T('AI 自動聽聲上字幕')}</span>
            </button>
            {curClip && (
              <button
                type="button"
                className="ac-ghost-btn xs full"
                disabled={analyzing}
                onClick={onAnalyzeClip}
              >
                <Icons.Scissors size={12} />
                <span>{T('進階：靜音偵測與氣口粗剪')}</span>
              </button>
            )}
          </div>

          {cues.length > 0 ? (
            <div className="ac-cap-compact-row">
              <button type="button" className="ac-secondary-btn xs" onClick={() => onAddCue?.(curTime)}>
                <Icons.Plus size={12} />
                <span>{t('addCue')}</span>
              </button>
              <button
                type="button"
                className={`ac-ghost-btn xs ac-cap-more-btn ${showCapTools ? 'is-open' : ''}`}
                aria-expanded={showCapTools}
                title={T('SRT 匯入匯出、整體位移、拆長句')}
                onClick={() => setShowCapTools((v) => !v)}
              >
                <Icons.FileCode size={13} />
                <span>{T('匯入與整理')}</span>
              </button>
            </div>
          ) : null}
          {(cues.length === 0 || showCapTools) && (
            <>
          {/* Card 2: .SRT / .VTT 拖放匯入與匯出 */}
          <div
            className={`ac-cap-dropzone ${srtDropOver ? 'is-over' : ''}`}
            title={T('支援直接拖放 .SRT / .VTT 檔案至此或時間軸 T 軌')}
            onDragOver={(e) => {
              e.preventDefault();
              setSrtDropOver(true);
            }}
            onDragLeave={() => setSrtDropOver(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setSrtDropOver(false);
              const f = Array.from(e.dataTransfer?.files || []).find((x) => /\.(srt|vtt|txt)$/i.test(x.name || ''));
              if (f) await handleImportSrtFile(f);
            }}
          >
            <div className="ac-cap-action-row">
              <label className="ac-secondary-btn xs ac-cap-upload-btn">
                <Icons.Upload size={12} />
                <span>{say(lang, '匯入 .SRT', 'Import .SRT', 'SRT 가져오기', 'SRT読込')}</span>
                <input
                  type="file"
                  accept=".srt,.vtt,text/plain"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) await handleImportSrtFile(f);
                  }}
                />
              </label>
              <button
                type="button"
                className="ac-secondary-btn xs"
                disabled={!cues.length}
                onClick={() => {
                  const blob = new Blob([cuesToSrt(cues)], { type: 'application/x-subrip' });
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = `${(p?.name || 'alter-cut').replace(/[\\/:*?"<>|]+/g, '_')}.srt`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                }}
              >
                <Icons.Download size={12} />
                <span>{say(lang, '匯出 .SRT', 'Export .SRT', 'SRT 내보내기', 'SRT書出')}</span>
              </button>
              {cues.length === 0 && (
                <button type="button" className="ac-ghost-btn xs" onClick={() => onAddCue?.(curTime)}>
                  <Icons.Plus size={12} />
                  <span>{t('addCue')}</span>
                </button>
              )}
            </div>
            <div className="ac-cap-srt-foot" style={{ justifyContent: 'flex-end' }}>
              <label className="ac-cap-offset-chk">
                <input type="checkbox" role="switch" checked={insertAtHead} onChange={(e) => setInsertAtHead(e.target.checked)} />
                <span>{T('從播放頭插入')}</span>
              </label>
            </div>
          </div>

              {cues.length > 0 && (
            <div className="ac-cap-batch-bar">
              <button type="button" className="ac-ghost-btn xs" onClick={() => shiftAllCues(-0.2)}>-0.2s</button>
              <button type="button" className="ac-ghost-btn xs" onClick={() => shiftAllCues(0.2)}>+0.2s</button>
              <button type="button" className="ac-ghost-btn xs" onClick={splitLongCues}>{T('拆長句')}</button>
              <button type="button" className="ac-ghost-btn xs" onClick={() => onReplaceCues?.([])}>{T('清空')}</button>
            </div>
          )}
            </>
          )}

          {cues.length > 4 && (
            <div className="ac-search-row">
              <Icons.Search size={13} />
              <input
                type="search"
                className="ac-search-input"
                aria-label={t('search')}
                placeholder={T('搜尋字幕內容')}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}

          {visibleCues.length === 0 ? (
            <div className="ac-cap-empty">
              <Icons.Captions size={22} />
              <p>{T('尚未有字幕，可自動生成、匯入 SRT 或在目前播放頭新增一句')}</p>
              <button type="button" className="ac-secondary-btn sm" onClick={() => onAddCue?.(curTime)}>
                <Icons.Plus size={13} />
                <span>{T('在目前位置新增字幕')}</span>
              </button>
            </div>
          ) : (
            <div className="ac-cues-list">
              {visibleCues.map((cue, idx) => {
                const isLiveAt = curTime >= Number(cue.start) && curTime < Number(cue.end);
                return (
                  <div
                    key={cue.id}
                    data-cue-id={cue.id}
                    className={`ac-cap-cue-card ${selectedCueId === cue.id ? 'selected' : ''} ${isLiveAt ? 'is-live' : ''}`}
                    onClick={() => {
                      onSelectCue?.(cue.id);
                      onSeekSec?.(Number(cue.start) + 0.02);
                    }}
                  >
                    <div className="ac-cap-cue-head">
                      <span className="ac-cap-cue-idx">#{idx + 1}</span>
                      <span className="ac-cap-cue-tc">
                        {fmtTimecode(cue.start)} – {fmtTimecode(cue.end)}
                      </span>
                      <div className="ac-cap-cue-btns">
                        <button
                          type="button"
                          className="ac-ghost-btn xs"
                          title={T('重點詞標記')}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleHighlight(cue);
                          }}
                        >
                          {T('重點詞標記')}
                        </button>
                        <button
                          type="button"
                          className="ac-icon-btn xs"
                          aria-label={t('delete')}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCue?.(cue.id);
                          }}
                        >
                          <Icons.Trash size={11} />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      className="ac-cap-textarea"
                      value={cue.text}
                      placeholder={T('可用 *星號* 標示重點高亮詞…')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onUpdateCue?.(cue.id, { text: e.target.value })}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="ac-cap-body">
          <div className="ac-cap-section">
            <h3 className="ac-cap-sec-title">{T('外觀風格')}</h3>
            <div className="ac-cap-style-grid">
              {styleCards.map(([id, lbl, sample, kind]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={capStyle.style === id}
                  className={`ac-cap-style-card ${capStyle.style === id ? 'active' : ''}`}
                  onClick={() => patchTrackStyle({ style: id })}
                >
                  <span className={`ac-cap-style-preview is-${kind}`}>{sample}</span>
                  <small>{lbl}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="ac-cap-section">
            <h3 className="ac-cap-sec-title">{T('字幕入場動畫')}</h3>
            <div className="ac-cap-motion-grid">
              {CAPTION_MOTIONS.map((cap) => (
                <button
                  key={cap}
                  type="button"
                  aria-pressed={activeMotion === cap}
                  className={`ac-seg-btn ${activeMotion === cap ? 'active' : ''}`}
                  onClick={() => onPatchClip?.({ caption: cap })}
                >
                  {t(cap)}
                </button>
              ))}
            </div>
          </div>

          <div className="ac-cap-section">
            <h3 className="ac-cap-sec-title">{say(lang, '字幕軌道與雙語樣式', 'Subtitle Tracks & Style', '자막 트랙과 스타일', '字幕トラックとスタイル')}</h3>
            <div className="ac-cap-track-bar">
              {capTracks.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  className={`ac-seg-btn ${currentTrackId === tr.id ? 'active' : ''}`}
                  onClick={() => setActiveTrackId(tr.id)}
                >
                  {tr.label || tr.id}
                </button>
              ))}
              {capTracks.length < 6 && (
                <button type="button" className="ac-ghost-btn xs" onClick={addSubtitleTrack}>
                  + {say(lang, '新增軌', 'Add Track', '트랙 추가', '追加')}
                </button>
              )}
            </div>
            {capTracks.length > 1 && (
              <label className="ac-toggle-row" style={{ margin: '6px 0' }}>
                <span>{say(lang, '同步鎖定所有字幕軌樣式（保留各自高度）', 'Lock style across subtitle tracks', '모든 자막 트랙 스타일 동기화', '全字幕トラックのスタイルを同期')}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={Boolean(p?.syncSubtitleTracks)}
                  onChange={(e) => onPatchProject?.({ syncSubtitleTracks: e.target.checked })}
                />
              </label>
            )}
            <label className="ac-field">
              <span>{T('字幕字體')}</span>
              <Select
                ariaLabel={T('字幕字體')}
                value={capStyle.font || 'sans'}
                onChange={(e) => patchTrackStyle({ font: e.target.value })}
              >
                <option value="sans">{T('現代無襯線 Inter')}</option>
                <option value="serif">{T('電影襯線 Lora')}</option>
                <option value="mono">{T('科技等寬 Mono')}</option>
                {displayOrder(Object.entries(typeLabels),x=>x[0]).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </Select>
            </label>
            <div className="ac-speed-slider-row">
              <span>{T('字級比例')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('字級比例')}
                min="20"
                max="240"
                value={capStyle.sizePct}
                onChange={(e) => patchTrackStyle({ sizePct: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.sizePct}%</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{T('垂直高度')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('垂直高度')}
                min="8"
                max="92"
                value={capStyle.yPct}
                onChange={(e) => patchTrackStyle({ yPct: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.yPct}%</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{T('底框透明度')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('底框透明度')}
                min="0"
                max="100"
                value={capStyle.bgOpacity}
                onChange={(e) => patchTrackStyle({ bgOpacity: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.bgOpacity}%</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{T('描邊粗細')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('描邊粗細')}
                min="0"
                max="12"
                step="0.5"
                value={capStyle.strokeWidth ?? 0}
                onChange={(e) => patchTrackStyle({ strokeWidth: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.strokeWidth ?? 0}px</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{say(lang, '陰影不透明度', 'Shadow Opacity', '그림자 투명도', '影の不透明度')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('陰影不透明度')}
                min="0"
                max="100"
                value={capStyle.shadowOpacity ?? 75}
                onChange={(e) => patchTrackStyle({ shadowOpacity: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.shadowOpacity ?? 75}%</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{T('陰影模糊')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('陰影模糊')}
                min="0"
                max="40"
                value={capStyle.shadowBlur ?? 8}
                onChange={(e) => patchTrackStyle({ shadowBlur: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.shadowBlur ?? 8}px</span>
            </div>
            <div className="ac-speed-slider-row">
              <span>{say(lang, '陰影垂直位移', 'Shadow Offset Y', '그림자 세로 오프셋', '影Yオフセット')}</span>
              <input
                type="range"
                className="ac-range"
                aria-label={T('陰影垂直位移')}
                min="-24"
                max="24"
                value={capStyle.shadowDist ?? 2}
                onChange={(e) => patchTrackStyle({ shadowDist: Number(e.target.value) })}
              />
              <span className="ac-mono-val">{capStyle.shadowDist ?? 2}px</span>
            </div>
            <div className="ac-cap-motion-grid" style={{ marginTop: 6 }}>
              <button type="button" className={`ac-seg-btn ${capStyle.bold !== false ? 'active' : ''}`} onClick={() => patchTrackStyle({ bold: capStyle.bold === false })}>{T('粗體 B')}</button>
              <button type="button" className={`ac-seg-btn ${capStyle.italic ? 'active' : ''}`} onClick={() => patchTrackStyle({ italic: !capStyle.italic })}>{T('斜體 I')}</button>
              <button type="button" className={`ac-seg-btn ${capStyle.underline ? 'active' : ''}`} onClick={() => patchTrackStyle({ underline: !capStyle.underline })}>{T('底線 U')}</button>
              <button type="button" className={`ac-seg-btn ${capStyle.direction === 'vertical' ? 'active' : ''}`} onClick={() => patchTrackStyle({ direction: capStyle.direction === 'vertical' ? 'horizontal' : 'vertical' })}>{capStyle.direction === 'vertical' ? T('直排') : T('橫排')}</button>
            </div>
            <div className="ac-cap-color-row">
              <label>
                <span>{T('文字顏色')}</span>
                <span className="ac-color-pill">
                  <input
                    type="color"
                    aria-label={T('文字顏色')}
                    value={capStyle.textColor || '#ffffff'}
                    onChange={(e) => patchTrackStyle({ textColor: e.target.value })}
                  />
                  <code>{(capStyle.textColor || '#ffffff').toUpperCase()}</code>
                </span>
              </label>
              <label>
                <span>{T('描邊顏色')}</span>
                <span className="ac-color-pill">
                  <input
                    type="color"
                    aria-label={T('描邊顏色')}
                    value={capStyle.strokeColor || '#000000'}
                    onChange={(e) => patchTrackStyle({ strokeColor: e.target.value })}
                  />
                  <code>{(capStyle.strokeColor || '#000000').toUpperCase()}</code>
                </span>
              </label>
              <label>
                <span>{T('重點高亮色')}</span>
                <span className="ac-color-pill">
                  <input
                    type="color"
                    aria-label={T('重點高亮色')}
                    value={capStyle.accentColor || '#818cf8'}
                    onChange={(e) => patchTrackStyle({ accentColor: e.target.value })}
                  />
                  <code>{(capStyle.accentColor || '#818cf8').toUpperCase()}</code>
                </span>
              </label>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
