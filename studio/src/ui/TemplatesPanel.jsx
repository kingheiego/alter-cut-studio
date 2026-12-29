import React, { useEffect, useMemo, useRef, useState } from 'react';
import { displayOrder } from '../display-order.mjs';
import { ModalDialog } from './Modals.jsx';
import { buildLiveStageHtml } from '../stage.mjs';
import { initial, canvasSize } from '../model.mjs';
import { T } from './tr.mjs';
import { Icons, Select } from './icons.jsx';
import { Tool, say, FilterPillBar } from './CardTools.jsx';
import { VIDEO_TEMPLATES, applyVideoTemplate } from '../video-templates.mjs';
import { userAsset } from '../workspace-options.mjs';
import { videoAccept, pickedFiles } from '../media-import.mjs';

// 由 8 格膠卷條（每格 16:9）切出第 N 格，按原比例畫入 canvas，再用 object-fit: cover 置中裁切，唔會拉扁。
function TileFrame({ id, frame }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const tw = img.naturalWidth / 8, th = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = Math.round(tw); c.height = th;
      c.getContext('2d').drawImage(img, tw * frame, 0, tw, th, 0, 0, c.width, c.height);
      try { setSrc(c.toDataURL('image/jpeg', 0.82)); } catch {}
    };
    img.src = `/api/filmstrip/${encodeURIComponent(id)}.jpg`;
    return () => { alive = false; };
  }, [id, frame]);
  return src ? <img src={src} alt="" /> : null;
}

function TemplatePreview({ tpl, media, lang, onApply, close }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  const built = useMemo(() => {
    try {
      const p = applyVideoTemplate({ ...initial(), name: 'preview' }, tpl, media, lang, () => Math.random().toString(36).slice(2, 10));
      const urls = Object.fromEntries((media || []).map((m) => [m.id, location.origin + m.url]));
      const ratios = Object.fromEntries((media || []).map((m) => [m.id, m.width / m.height]));
      const [w, h] = canvasSize(p);
      return { html: buildLiveStageHtml(p, urls, {}, ratios, { initialTimeSec: 0 }), w, h, p };
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, [tpl, media, lang]);
  const usesSample = built?.p?.templateSlots?.some((s) => s.placeholder);
  return (
    <ModalDialog title={tpl.name[lang] || tpl.name[0]} wide close={close}>
      <div className="ac-tmplpv">
        <div className="ac-tmplpv-stage" style={{ '--tplpv-ar': built ? `${built.w} / ${built.h}` : '9 / 16', '--tplpv-w': built ? built.w / built.h : 0.5625 }}>
          {built ? (
            <iframe
              ref={ref}
              title={T('模板預覽')}
              sandbox="allow-scripts allow-same-origin"
              srcDoc={built.html}
              onLoad={() => { const s = ref.current?.contentWindow?.__alterStage; s?.seek(0); s?.setPlaying(true); }}
            />
          ) : (
            <p>{error || T('未能載入示範')}</p>
          )}
        </div>
        <div className="ac-tmplpv-info">
          <p className="ac-tmplpv-desc">{tpl.desc[lang] || tpl.desc[0]}</p>
          <ol className="ac-tmplpv-shots">
            {tpl.slots.map((s, i) => (
              <li key={s.slotId}>
                <span className="ac-tmplpv-num">{i + 1}</span>
                <span className="ac-tmplpv-shot">
                  <b>{s.label[lang] || s.label[0]}</b>
                  <small>{s.duration}s{s.caption ? ` · 「${s.caption[lang] || s.caption[0]}」` : ''}</small>
                </span>
              </li>
            ))}
          </ol>
          {usesSample && <p className="ac-tmplpv-note">{T('預覽用示範片段；套用後可逐格換成你的影片。')}</p>}
          <button type="button" className="ac-primary-btn full" onClick={() => { onApply?.(tpl); close(); }}>
            <Icons.Sparkles size={14} /><span>{T('套用這個模板')}</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}

export function TemplatesPanel({
  lang = 0,
  p,
  media = [],
  onApplyTemplate,
  onReplaceSlot,
  onImportForSlot,
  onCollapse = null,
}) {
  const [ratioFilter, setRatioFilter] = useState('all');
  const [busySlotId, setBusySlotId] = useState('');
  const [previewTpl, setPreviewTpl] = useState(null);
  const uploadRef = useRef(null);
  const targetSlotRef = useRef('');

  const ratios = [
    ['all', say(lang, '全部', 'All', '전체', 'すべて')],
    ['9:16', '9:16'],
    ['16:9', '16:9'],
    ['1:1', '1:1'],
  ];

  const activeSlots = Array.isArray(p?.templateSlots) ? p.templateSlots : [];
  const activeTpl = VIDEO_TEMPLATES.find((t) => t.id === p?.templateId) || null;
  const userPool = (media || []).filter((m) => userAsset(m) && !m.showcase);
  const curatedOrder = ['girl-talk-sofa', 'broll-serum', 'broll-flatlay', 'girl-street-golden', 'broll-cliffhouse-v', 'girl-side-wide'];
  const fallbackPool = (media || [])
    .filter((m) => curatedOrder.includes(m.id) || m.showcase || ['talk', 'food'].includes(m.id))
    .sort((a, b) => {
      const ia = curatedOrder.indexOf(a.id);
      const ib = curatedOrder.indexOf(b.id);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      return (a.showcase ? 0 : 1) - (b.showcase ? 0 : 1);
    });
  const replaceablePool = userPool.length ? userPool : fallbackPool;
  const posterPool = [...userPool, ...fallbackPool].filter((m) => Number(m.duration) > 0);

  const list = displayOrder(VIDEO_TEMPLATES).filter((tpl) => ratioFilter === 'all' || tpl.category === ratioFilter);

  const handleFileChange = async (e) => {
    const files = pickedFiles(e.target.files || []);
    e.target.value = '';
    const slotId = targetSlotRef.current;
    if (!files.length || !slotId || !onImportForSlot) return;
    setBusySlotId(slotId);
    try {
      await onImportForSlot(slotId, files[0]);
    } finally {
      setBusySlotId('');
      targetSlotRef.current = '';
    }
  };

  return (
    <section className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2>{say(lang, '一鍵短片模板', 'Video Templates', '원클릭 템플릿', '動画テンプレート')}</h2>
        {onCollapse && (
          <Tool label={T('收起側欄')} onClick={onCollapse}>
            <Icons.ChevronLeft size={14} />
          </Tool>
        )}
      </div>

      <input ref={uploadRef} type="file" hidden accept={videoAccept} onChange={handleFileChange} />

      {activeSlots.length > 0 && (
        <div className="ac-tmpl-slots-box" data-tpl-slots>
          <div className="ac-tmpl-slots-head">
            <strong>{activeTpl ? (activeTpl.name[lang] || activeTpl.name[0]) : say(lang, '目前模板素材槽', 'Template Slots', '현재 템플릿 슬롯', 'テンプレートスロット')}</strong>
            <span className="ac-meta-chip">{activeSlots.length} {say(lang, '槽位', 'slots', '슬롯', '枠')}</span>
          </div>
          <p className="ac-tmpl-slots-hint">
            {say(lang, '點擊下拉選單或上載新片即可逐格替換，原有秒數、特效與字幕會完整保留。', 'Swap any slot while keeping exact timing, FX, and captions.', '슬롯을 교체해도 타이밍과 효과, 자막은 유지됩니다.', 'スロットを差し替えても尺・効果・字幕はそのまま保持されます。')}
          </p>
          <div className="ac-tmpl-slots-list">
            {activeSlots.map((sl, idx) => {
              const asset = (media || []).find((m) => m.id === sl.assetId);
              const isBusy = busySlotId === sl.slotId;
              return (
                <div key={sl.slotId} className="ac-tmpl-slot-row" data-slot-id={sl.slotId}>
                  <div className="ac-tmpl-slot-top">
                    <div className="ac-tmpl-slot-thumb" aria-hidden="true">
                      {asset?.poster ? (
                        <img src={asset.poster} alt="" loading="lazy" />
                      ) : asset?.url ? (
                        <video src={asset.url} muted playsInline preload="metadata" />
                      ) : (
                        <Icons.Film size={14} />
                      )}
                    </div>
                    <div className="ac-tmpl-slot-meta">
                      <div className="ac-tmpl-slot-title-row">
                        <span className="ac-tmpl-slot-num">{idx + 1}</span>
                        <strong className="ac-tmpl-slot-name">{sl.label}</strong>
                      </div>
                      <div className="ac-tmpl-slot-sub">
                        <span className="ac-meta-chip">{sl.duration}s</span>
                        {sl.placeholder && (
                          <span className="ac-tmpl-slot-ph">{say(lang, '示範佔位', 'Sample', '샘플', 'サンプル')}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="ac-tmpl-slot-controls">
                    <Select
                      ariaLabel={`${sl.label} ${say(lang, '選擇素材', 'Select clip', '클립 선택', '素材選択')}`}
                      value={sl.assetId || ''}
                      onChange={(e) => {
                        const chosen = (media || []).find((m) => m.id === e.target.value);
                        if (chosen) onReplaceSlot?.(sl.slotId, chosen);
                      }}
                    >
                      {replaceablePool.map((m) => (
                        <option key={m.id} value={m.id}>{m.name || m.id}</option>
                      ))}
                    </Select>
                    <button
                      type="button"
                      className="ac-secondary-btn sm"
                      disabled={isBusy}
                      onClick={() => {
                        targetSlotRef.current = sl.slotId;
                        uploadRef.current?.click();
                      }}
                    >
                      <Icons.Upload size={13} />
                      <span>{isBusy ? say(lang, '匯入中…', 'Importing…', '가져오는 중…', '読み込み中…') : say(lang, '換入新片', 'Upload', '업로드', '差替')}</span>
                    </button>
                  </div>
                  {asset && (
                    <small className="ac-tmpl-slot-cur">
                      {say(lang, '目前：', 'Current: ', '현재: ', '現在: ')}{asset.name || asset.id}
                    </small>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <FilterPillBar lang={lang} ariaLabel={say(lang, '模板比例', 'Template aspect', '템플릿 비율', '比率')}>
        {ratios.map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            aria-pressed={ratioFilter === id}
            className={`ac-filter-pill ${ratioFilter === id ? 'active' : ''}`}
            onClick={() => setRatioFilter(id)}
          >
            {lbl}
          </button>
        ))}
      </FilterPillBar>

      <div className="ac-tmpl-list">
        {list.map((tpl, tplIdx) => {
          const totalSec = tpl.slots.reduce((s, x) => s + x.duration, 0);
          const isCurrent = p?.templateId === tpl.id;
          return (
            <article key={tpl.id} className={`ac-tmpl-card ${isCurrent ? 'is-active' : ''}`} data-template-id={tpl.id}>
              <button type="button" className={`ac-tmpl-poster is-${tpl.size}`} onClick={() => setPreviewTpl(tpl)} aria-label={`${T('預覽')}：${tpl.name[lang] || tpl.name[0]}`}>
                {tpl.slots.map((s, i) => {
                  const k = tplIdx * 3 + i;
                  const m = posterPool[k % Math.max(1, posterPool.length)];
                  const frame = (k * 3 + 1) % 8;
                  return (
                    <span key={s.slotId} className="ac-tmpl-poster-shot" style={{ flex: Math.max(0.8, s.duration) }}>
                      {m ? <TileFrame id={m.id} frame={frame} /> : null}
                      <i>{i + 1}</i>
                    </span>
                  );
                })}
                <span className="ac-tmpl-poster-play"><Icons.Play size={14} /><span>{T('預覽')}</span></span>
              </button>
              <div className="ac-tmpl-card-head">
                <span className="ac-tmpl-ratio-badge">
                  <span className={`ac-tmpl-ratio-glyph is-${tpl.size}`} aria-hidden="true" />
                  <span>{tpl.category}</span>
                </span>
                <span className="ac-meta-chip">{tpl.slots.length} {say(lang, '鏡', 'shots', '컷', 'カット')} · {totalSec.toFixed(1)}s</span>
              </div>
              <h3>{tpl.name[lang] || tpl.name[0]}</h3>
              <p>{tpl.desc[lang] || tpl.desc[0]}</p>
              <div className="ac-tmpl-rhythm-bar" aria-label={say(lang, '鏡頭節奏配置', 'Shot rhythm timeline', '샷 리듬', 'カット構成')}>
                <div className="ac-tmpl-rhythm-track">
                  {tpl.slots.map((s, i) => (
                    <div
                      key={s.slotId}
                      className={`ac-tmpl-rhythm-seg tone-${(i % 3) + 1}`}
                      style={{ flex: Math.max(0.8, s.duration) }}
                      title={`${i + 1}. ${s.label[lang] || s.label[0]} (${s.duration}s)`}
                    >
                      <span className="ac-tmpl-rhythm-num">{i + 1}</span>
                      <span className="ac-tmpl-rhythm-dur">{s.duration}s</span>
                    </div>
                  ))}
                </div>
                {(tpl.beatMarkers?.length || 0) > 0 && (
                  <div className="ac-tmpl-rhythm-beats" aria-hidden="true">
                    {tpl.beatMarkers.map((b, bi) => (
                      <i key={bi} style={{ left: `${Math.min(98, Math.max(2, (b / Math.max(1, totalSec)) * 100))}%` }} />
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="ac-primary-btn sm full"
                onClick={() => onApplyTemplate?.(tpl)}
              >
                <Icons.Sparkles size={13} />
                <span>{isCurrent ? say(lang, '重新套用此模板', 'Re-apply template', '템플릿 다시 적용', '再適用') : say(lang, '一鍵套用模板', 'Apply template', '원클릭 적용', 'テンプレート適用')}</span>
              </button>
            </article>
          );
        })}
      </div>
      {previewTpl && <TemplatePreview tpl={previewTpl} media={media} lang={lang} onApply={onApplyTemplate} close={() => setPreviewTpl(null)} />}
    </section>
  );
}
