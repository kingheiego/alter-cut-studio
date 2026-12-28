import React from 'react';
import { T, uiLang } from './tr.mjs';
import { AC_PALETTES, AC_FONTS, AC_DOCKS, AC_MARKS, AC_SKINS, AC_PIPS, AC_COMBOS, AC_TEXT_FX, AC_TILTS, AC_FIELD_LABELS, AC_COLUMN_LABELS, acMeta, normalizeAc, acTokens, rowTime } from '../ac-components.mjs';
import { Icons, Select } from './icons.jsx';
import { ValueField } from './ValueField.jsx';

const PRIMARY_FIELDS = new Set(['title', 'subtitle', 'message', 'sender', 'price', 'originalPrice', 'badge', 'mode', 'variant', 'theme', 'accentColor']);
const COLOR_FIELDS = new Set(['accentColor']);
const SWATCHES = ['#111111', '#ffffff', '#6366f1', '#e11d48', '#f59e0b', '#10b981', '#0ea5e9', '#131c25'];
const FIELD_ENUMS = {
  theme: [['light', '淺色'], ['dark', '深色']],
  variant: [['lower-third', '名牌條'], ['brand-bug', '純角標']],
  winner: [['left', '左欄勝'], ['right', '右欄勝'], ['none', '不分勝負']],
  grid: [['on', '開'], ['off', '關']],
  demo: [['on', '開'], ['off', '關']],
};
const AC_FIELD_LABELS_SHORT = {
  mode: '模式', theme: '外觀', variant: '樣式', winner: '勝方', grid: '方格紙背景', demo: '示範介面',
  sender: '發訊者', message: '訊息', badgeText: '徽章字', price: '金額', originalPrice: '原價', badge: '徽章',
};
const MODE_ENUMS = {
  'ac-doc-recipe-card': [['card', '清單卡'], ['stickers', '編號貼紙']],
  'ac-ui-price-tag': [['tag', '價錢牌'], ['budget', '預算檔位']],
  'ac-chart-funnel': [['data', '數據'], ['merge', '素材匯聚']],
  'ac-person-role-tags': [['card', '卡片'], ['video', '影片']],
};

// 原生組件專用檢視欄：每個改動都寫入 layer.props.ac，經 onUpdateLayer 進入 commitProject（保留 ⌘Z 紀錄）。
export function AcInspector({ layer, onUpdateLayer, Section }) {
  const meta = acMeta(layer.presetId);
  if (!meta) return null;
  const ac = normalizeAc(layer.presetId, layer.props?.ac);
  const tk = acTokens(ac);
  const set = (patch) => onUpdateLayer(layer.id, { props: { ...layer.props, ac: { ...ac, ...patch } } });
  const setField = (k, v) => set({ fields: { ...ac.fields, [k]: v } });
  const setRow = (i, patch) => set({ rows: ac.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const cols = AC_COLUMN_LABELS[meta.valueKind];
  const moveRow = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= ac.rows.length) return;
    const rows = ac.rows.slice();
    [rows[i], rows[j]] = [rows[j], rows[i]];
    set({ rows });
  };
  const addRow = () => {
    if (ac.rows.length >= meta.maxRows) return;
    const last = ac.rows[ac.rows.length - 1] || { label: '', value: '' };
    set({ rows: [...ac.rows, { ...last, label: '新項目', t: null }] });
  };
  const [showAllFields, setShowAllFields] = React.useState(false);
  // 單句氣泡／名牌：逐列數據冇用或者只係後備，收埋；預算模式、食譜等用列表嘅先顯示。
  const baseId = String(layer.presetId).split('--')[0];
  const rowsVisible = !(
    baseId === 'ac-ui-client-bubble' ||
    baseId === 'ac-person-lower-third' ||
    (baseId === 'ac-ui-price-tag' && ac.fields?.mode !== 'budget')
  ) || showAllFields;
  const renderField = (k) => {
    const flbl = T(AC_FIELD_LABELS_SHORT[k] || AC_FIELD_LABELS[k] || k);
    const val = ac.fields[k] ?? '';
    const enumOpts = k === 'mode' ? MODE_ENUMS[String(layer.presetId).split('--')[0]] : FIELD_ENUMS[k];
    if (enumOpts) {
      const cur = enumOpts.some(([v]) => v === val) ? val : enumOpts[0][0];
      return (
        <div key={k} className="ac-field">
          <span>{flbl}</span>
          <div className="ac-seg-group" role="radiogroup" aria-label={flbl}>
            {enumOpts.map(([v, lbl]) => (
              <button key={v} type="button" role="radio" aria-checked={cur === v} className={`ac-seg-btn ${cur === v ? 'active' : ''}`} onClick={() => setField(k, v)}>{T(lbl)}</button>
            ))}
          </div>
        </div>
      );
    }
    if (COLOR_FIELDS.has(k)) {
      const hexOk = /^#[0-9a-f]{6}$/i.test(String(val));
      return (
        <label key={k} className="ac-field ac-color-field">
          <span>{flbl}</span>
          <span className="ac-color-row">
            <input type="color" aria-label={flbl} value={hexOk ? val : tk.acc} onChange={(e) => setField(k, e.target.value)} />
            <span className="ac-color-swatches">
              {SWATCHES.map((c) => (
                <button key={c} type="button" className={`ac-color-swatch ${String(val).toLowerCase() === c ? 'active' : ''}`} style={{ background: c }} aria-label={c} onClick={() => setField(k, c)} />
              ))}
            </span>
          </span>
        </label>
      );
    }
    const long = k === 'message' || k === 'summary';
    return (
      <label key={k} className="ac-field">
        <span>{flbl}</span>
        {long ? (
          <textarea className="ac-text-input" rows={2} value={val} onChange={(e) => setField(k, e.target.value)} />
        ) : (
          <input type="text" className="ac-text-input" value={val} onChange={(e) => setField(k, e.target.value)} />
        )}
      </label>
    );
  };
  const color = (label, key, fallback) => (
    <label className="ac-field ac-color-field">
      <span>{label}</span>
      <span className="ac-color-row">
        <input type="color" aria-label={label} value={ac[key] || fallback} onChange={(e) => set({ [key]: e.target.value })} />
        <code>{ac[key] || T('沿用色板')}</code>
        {ac[key] && (
          <button type="button" className="ac-ghost-btn xs" onClick={() => set({ [key]: '' })}>{T('還原')}</button>
        )}
      </span>
    </label>
  );

  return (
    <>
      <Section title={T('內容與數據')}>
        {(() => {
          const keys = Object.keys({ ...meta.fields, ...(ac.fields || {}) });
          const primary = keys.filter((k) => PRIMARY_FIELDS.has(k));
          const shown = showAllFields || primary.length === 0 ? keys : primary;
          const hiddenCount = keys.length - shown.length;
          return (
            <>
              {shown.map((k) => renderField(k))}
              {(hiddenCount > 0 || showAllFields) && primary.length > 0 && (
                <button type="button" className="ac-ghost-btn xs ac-ac-more" aria-expanded={showAllFields} onClick={() => setShowAllFields((v) => !v)}>
                  <Icons.MoreHorizontal size={13} />
                  <span>{showAllFields ? T('收起') : `${T('更多欄位')} · ${hiddenCount}`}</span>
                </button>
              )}
            </>
          );
        })()}
        {rowsVisible && <div className="ac-ac-rows" role="list" aria-label={T('逐列數據')}>
          {ac.rows.map((r, i) => (
            <div key={i} className="ac-ac-card" role="listitem">
              <div className="ac-ac-card-top">
                <span className="ac-ac-card-idx">#{i + 1}</span>
                <input
                  type="text"
                  className="ac-text-input ac-ac-card-name"
                  aria-label={`${T(cols[0])} ${i + 1}`}
                  placeholder={T(cols[0])}
                  value={r.label}
                  onChange={(e) => setRow(i, { label: e.target.value })}
                />
                <span className="ac-ac-row-tools">
                  <button type="button" className="ac-icon-btn xs" aria-label={T('上移')} disabled={i === 0} onClick={() => moveRow(i, -1)}><Icons.ChevronUp size={12} /></button>
                  <button type="button" className="ac-icon-btn xs" aria-label={T('下移')} disabled={i === ac.rows.length - 1} onClick={() => moveRow(i, 1)}><Icons.ChevronDown size={12} /></button>
                  <button type="button" className="ac-icon-btn xs" aria-label={T('刪除此列')} disabled={ac.rows.length <= 1} onClick={() => set({ rows: ac.rows.filter((_, j) => j !== i) })}><Icons.Trash size={12} /></button>
                </span>
              </div>
              <div className={`ac-ac-card-meta ${cols[2] ? 'has3' : ''}`}>
                <label className="ac-ac-card-field">
                  <span>{T(cols[1])}</span>
                  {meta.valueKind === 'mark' ? (
                    <Select ariaLabel={`${T(cols[1])} ${i + 1}`} value={r.value || 'none'} onChange={(e) => setRow(i, { value: e.target.value })}>
                      {Object.entries(AC_MARKS).map(([v, n]) => <option key={v} value={v}>{T(n)}</option>)}
                    </Select>
                  ) : (
                    <input type="text" className="ac-text-input" aria-label={`${T(cols[1])} ${i + 1}`} value={r.value} onChange={(e) => setRow(i, { value: e.target.value })} />
                  )}
                </label>
                {cols[2] && (
                  <label className="ac-ac-card-field">
                    <span>{T(cols[2])}</span>
                    <input type="text" className="ac-text-input" aria-label={`${T(cols[2])} ${i + 1}`} value={r.value2 ?? ''} onChange={(e) => setRow(i, { value2: e.target.value })} />
                  </label>
                )}
                <label className="ac-ac-card-field is-time">
                  <span>{T('觸發秒數')}</span>
                  <input
                    type="number"
                    className="ac-text-input ac-ac-time"
                    aria-label={uiLang() ? `Row ${i + 1} trigger time` : `第 ${i + 1} 列觸發秒數`}
                    step="0.05"
                    min="0"
                    placeholder={rowTime({ ...ac, rows: ac.rows.map((x, j) => (j === i ? { ...x, t: null } : x)) }, i).toFixed(2)}
                    value={r.t ?? ''}
                    onChange={(e) => setRow(i, { t: e.target.value === '' ? null : Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>
          ))}
          <button type="button" className="ac-secondary-btn xs" disabled={ac.rows.length >= meta.maxRows} onClick={addRow}>
            <Icons.Plus size={12} />
            <span>{uiLang() ? `Add row (max ${meta.maxRows})` : `新增一列（最多 ${meta.maxRows}）`}</span>
          </button>
        </div>}
        {rowsVisible && <div className="ac-param-grid-2">
          <ValueField label={T('首列出場')} symbol="T0" unit="s" min={0} max={10} step={0.05} reset={meta.start} value={ac.start} onCommit={(v) => set({ start: v })} />
          <ValueField label={T('逐列間隔')} symbol="Δ" unit="s" min={0.05} max={3} step={0.05} reset={meta.stagger} value={ac.stagger} onCommit={(v) => set({ stagger: v })} />
        </div>}
      </Section>

      <Section title={T('配色組合')}>
        <div className="ac-combo-grid" role="radiogroup" aria-label={T('配色組合')}>
          {Object.entries(AC_COMBOS).map(([k, c]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={ac.combo === k}
              className={`ac-combo ${ac.combo === k ? 'active' : ''}`}
              onClick={() => set({ combo: k, accent: '', cardBg: '', textColor: '' })}
              title={T(c.name)}
            >
              {k === 'auto'
                ? <i className="ac-combo-chip auto"><b /></i>
                : <i className="ac-combo-chip" style={{ background: c.paper }}><b style={{ background: c.card, borderColor: c.ink }} /><em style={{ background: c.acc }} /><u style={{ background: c.acc2 }} /></i>}
              <span>{T(c.name)}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={T('配色與材質')}>
        <div className="ac-param-grid-2">
          <label className="ac-field">
            <span>{T('卡片風格')}</span>
            <Select ariaLabel={T('卡片風格')} value={ac.skin} onChange={(e) => set({ skin: e.target.value })}>
              {Object.entries(AC_SKINS).map(([k, n]) => <option key={k} value={k}>{T(n)}</option>)}
            </Select>
          </label>
          <label className="ac-field">
            <span>{T('人物畫中畫')}</span>
            <Select ariaLabel={T('人物畫中畫')} value={ac.pip} onChange={(e) => set({ pip: e.target.value })}>
              {Object.entries(AC_PIPS).map(([k, n]) => <option key={k} value={k}>{T(n)}</option>)}
            </Select>
          </label>
        </div>
        {ac.pip !== 'none' && (
          <label className="ac-field">
            <span>{T('畫中畫名稱')}</span>
            <input type="text" className="ac-text-input" value={ac.pipName} placeholder={T('例如：主持人')} onChange={(e) => set({ pipName: e.target.value })} />
          </label>
        )}
        <details className="ac-adv">
          <summary>{T('進階：舊版主題色板')}</summary>
        <div className="ac-ac-swatches" role="radiogroup" aria-label={T('主題色板')}>
          {Object.entries(AC_PALETTES).map(([k, pal]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={ac.palette === k}
              className={`ac-ac-swatch ${ac.palette === k ? 'active' : ''}`}
              onClick={() => set({ palette: k, combo: 'auto' })}
              title={T(pal.name)}
            >
              <i style={{ background: pal.glass ? 'linear-gradient(135deg,#ffffff66,#ffffff18)' : pal.bg }}><b style={{ background: pal.acc }} /></i>
              <span>{T(pal.name)}</span>
            </button>
          ))}
        </div>
        </details>
        {color(T('主色 Accent'), 'accent', tk.acc)}
        {color(T('底卡背景'), 'cardBg', tk.bg)}
        {color(T('文字顏色'), 'textColor', tk.fg)}
        <div className="ac-param-grid-2">
          <ValueField label={T('底卡不透明度')} symbol="α" unit="%" min={0} max={100} step={1} reset={90} withSlider value={ac.cardOpacity} onCommit={(v) => set({ cardOpacity: v })} />
          <ValueField label={T('磨砂強度')} symbol="blur" unit="px" min={0} max={30} step={1} reset={6} value={ac.frost} onCommit={(v) => set({ frost: v })} />
          <ValueField label={T('邊框粗細')} symbol="B" unit="px" min={0} max={6} step={0.5} reset={1.5} value={ac.border} onCommit={(v) => set({ border: v })} />
          <ValueField label={T('陰影強度')} symbol="S" unit="%" min={0} max={100} step={1} reset={45} value={ac.shadow} onCommit={(v) => set({ shadow: v })} />
        </div>
      </Section>

      <Section title={T('字體與排版')}>
        <label className="ac-field">
          <span>{T('字體')}</span>
          <Select ariaLabel={T('字體')} value={ac.font} onChange={(e) => set({ font: e.target.value })}>
            {Object.entries(AC_FONTS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
          </Select>
        </label>
        <div className="ac-param-grid-2">
          <ValueField label={T('主標字級')} symbol="H" unit="×" min={0.5} max={2} step={0.05} reset={1} value={ac.titleScale} onCommit={(v) => set({ titleScale: v })} />
          <ValueField label={T('副標字級')} symbol="S" unit="×" min={0.5} max={2} step={0.05} reset={1} value={ac.subScale} onCommit={(v) => set({ subScale: v })} />
          <ValueField label={T('數值字級')} symbol="N" unit="×" min={0.5} max={2} step={0.05} reset={1} value={ac.valueScale} onCommit={(v) => set({ valueScale: v })} />
          <ValueField label={T('字重')} symbol="W" min={400} max={900} step={50} quantum={50} reset={800} value={ac.weight} onCommit={(v) => set({ weight: v })} />
          <ValueField label={T('卡片寬度')} symbol="W%" unit="%" min={30} max={100} step={1} reset={meta.width} value={ac.width} onCommit={(v) => set({ width: v })} />
          <ValueField label={T('安全邊距')} symbol="M" unit="%" min={0} max={20} step={0.5} reset={6} value={ac.margin} onCommit={(v) => set({ margin: v })} />
        </div>
        <div className="ac-param-grid-2">
          <ValueField label={T('字距')} symbol="Tr" unit="em" min={-0.08} max={0.4} step={0.01} reset={0} value={ac.tracking} onCommit={(v) => set({ tracking: v })} />
          <ValueField label={T('行距')} symbol="LH" unit="×" min={0.9} max={2} step={0.02} reset={1.22} value={ac.lineHeight} onCommit={(v) => set({ lineHeight: v })} />
        </div>
        <div className="ac-param-grid-2">
          <label className="ac-field">
            <span>{T('文字加工')}</span>
            <Select ariaLabel={T('文字加工')} value={ac.textFx} onChange={(e) => set({ textFx: e.target.value })}>
              {Object.entries(AC_TEXT_FX).map(([k, n]) => <option key={k} value={k}>{T(n)}</option>)}
            </Select>
          </label>
          <label className="ac-field">
            <span>{T('擺放斜度')}</span>
            <Select ariaLabel={T('擺放斜度')} value={ac.tilt} onChange={(e) => set({ tilt: e.target.value })}>
              {Object.entries(AC_TILTS).map(([k, n]) => <option key={k} value={k}>{T(n)}</option>)}
            </Select>
          </label>
        </div>
        {ac.textFx !== 'none' && color(T('加工顏色'), 'textFxColor', tk.acc)}
        {(ac.skin === 'scrap' || ac.skin === 'doodle') && (
          <label className="ac-field ac-check-field">
            <input type="checkbox" checked={ac.deco} onChange={(e) => set({ deco: e.target.checked })} />
            <span>{ac.skin === 'scrap' ? T('加膠紙裝飾') : T('加塗鴉星星與箭頭')}</span>
          </label>
        )}
        <label className="ac-field">
          <span>{T('畫面停靠位置')}</span>
          <Select ariaLabel={T('畫面停靠位置')} value={ac.dock} onChange={(e) => set({ dock: e.target.value })}>
            {Object.entries(AC_DOCKS).map(([k, [n]]) => <option key={k} value={k}>{T(n)}</option>)}
          </Select>
        </label>
      </Section>
    </>
  );
}
