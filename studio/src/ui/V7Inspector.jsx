// v7 效果編輯面板：文字、字體、顏色、逐件擺位同細節。所有 v7 效果共用，唔使逐款寫。
import React, { useEffect, useState } from 'react';
import { V7Pictures } from './V7Pictures.jsx';
import { TextLines } from './TextLines.jsx';
import { TextLooks } from './TextLooks.jsx';
import { ValueField } from './ValueField.jsx';
import { Icons, Select } from './icons.jsx';
import { fontMeta } from '../creative-fonts.mjs';
import { displayOrder } from '../display-order.mjs';
import { missingGlyphs } from '../font-coverage.mjs';
import { METRICS } from '../v7/font-metrics.mjs';
import { COME_WAYS, V7_EDIT, v7Scene, v7Defaults, v7FieldLabels, cleanV7 } from '../v7/index.mjs';

// 四語次序：繁中、英、韓、日
const TX = {
  text: ['文字與字體', 'Text and fonts', '글자와 글꼴', '文字とフォント'],
  color: ['顏色', 'Colours', '색상', '色'],
  parts: ['元素擺位', 'Element position', '요소 배치', '要素の配置'],
  detail: ['細節與速度', 'Details and speed', '세부 및 속도', '細部と速さ'],
  language: ['文字語言', 'Text language', '글자 언어', '文字の言語'],
  original: ['原本字體', 'Original font', '기본 글꼴', '元のフォント'],
  fontOf: ['字體', 'Font', '글꼴', 'フォント'],
  reset: ['還原', 'Reset', '되돌리기', '元に戻す'],
  resetAll: ['全部還原', 'Reset everything', '모두 되돌리기', 'すべて元に戻す'],
  show: ['顯示', 'Show', '표시', '表示'],
  x: ['左右', 'Left and right', '좌우', '左右'],
  y: ['上下', 'Up and down', '상하', '上下'],
  size: ['大小', 'Size', '크기', '大きさ'],
  turn: ['角度', 'Angle', '각도', '角度'],
  speed: ['動畫速度', 'Animation speed', '애니메이션 속도', '動きの速さ'],
  pointX: ['指住位置（左右）', 'Point position (left to right)', '가리킬 위치(좌우)', '指す位置（左右）'],
  pointY: ['指住位置（上下）', 'Point position (top to bottom)', '가리킬 위치(상하)', '指す位置（上下）'],
  tail: ['起點', 'Start', '시작점', '始点'],
  head: ['終點', 'End', '끝점', '終点'],
  bend: ['彎位', 'Bend', '휘어짐', '曲がり'],
  place: ['文字放哪裡', 'Where the text goes', '글자 위치', '文字の場所'],
  auto: ['自動找空位', 'Find the free space', '빈 곳 자동 찾기', '空きを自動で探す'],
  top: ['上方', 'Top', '위', '上'], middle: ['中間', 'Middle', '가운데', '中央'], bottom: ['下方', 'Bottom', '아래', '下'],
  come: ['出字方式', 'How words arrive', '글자 등장 방식', '文字の出し方'], asMade: ['原本設計', 'As designed', '기본 디자인', '元のまま'],
  pop: ['彈出', 'Pop', '팝', 'ポップ'], slam: ['壓落', 'Slam', '쿵', 'ドン'], slide: ['滑入', 'Slide in', '미끄러짐', 'スライド'], rise: ['升起', 'Rise', '떠오름', '下から'], drop: ['跌落', 'Drop', '떨어짐', '上から'], type: ['打字', 'Type', '타자', 'タイプ'], blur: ['對焦', 'Focus in', '초점', 'ピント'], hop: ['逐字跳', 'Letter hop', '글자 폴짝', '一字ずつ'],
  follow: ['跟著字幕出字', 'Follow the captions', '자막에 맞춰 표시', '字幕に合わせる'],
  captions: ['同時保留普通字幕', 'Keep the normal captions too', '일반 자막도 표시', '通常の字幕も残す'],
  drag: ['也可以在畫面上直接拖動元素。', 'You can also drag elements on the canvas.', '화면에서 요소를 직접 끌어도 됩니다.', '画面上で要素を直接ドラッグできます。'],
};
const LANGS = ['繁體中文', 'English', '한국어', '日本語'];
const HEX = /^#[0-9a-f]{6}$/i;

function ColorRow({ name, value, changed, resetLabel, onChange, onReset }) {
  const [draft, setDraft] = useState(null);
  return (
    <div className="ac-field ac-v7-color">
      <span>{name}</span>
      <span className="ac-color-row">
        <input type="color" aria-label={name} value={value} onChange={(e) => onChange(e.target.value)} />
        <input type="text" className="ac-text-input ac-v7-hex" aria-label={`${name} HEX`} maxLength={7} value={draft ?? value}
          onChange={(e) => { const s = e.target.value; setDraft(s); if (HEX.test(s)) onChange(s); }} onBlur={() => setDraft(null)} />
        {changed && <button type="button" className="ac-ghost-btn xs" onClick={onReset}>{resetLabel}</button>}
      </span>
    </div>
  );
}

export function V7Inspector({ layer, lang = 0, onUpdateLayer, Section, children, cues = [], playSec = 0, room = Infinity, onSeek = () => {}, onListen = async () => {}, pid = '' }) {
  const id = layer.presetId, sc = v7Scene(id), ed = V7_EDIT[id], props = layer.props || {};
  const x = (k) => TX[k][lang] || TX[k][1], textLang = Number(props.lang ?? lang), v = cleanV7(id, props.v7);
  const base = v7Defaults(id, textLang), items = base.map((d, i) => props.items?.[i] ?? d), labels = v7FieldLabels(id, lang);
  const [part, setPart] = useState(ed.parts[0][0]);
  useEffect(() => { setPart(ed.parts[0][0]); }, [id, layer.id]);
  useEffect(() => {
    const on = (e) => { if (e.detail?.layerId === layer.id) setPart(e.detail.part); };
    window.addEventListener('ac-v7-part', on);
    return () => window.removeEventListener('ac-v7-part', on);
  }, [layer.id]);

  const put = (next) => onUpdateLayer(layer.id, { props: { ...props, ...next } });
  const save = (patch) => put({ v7: cleanV7(id, { ...v, ...patch }) });
  const listWith = (list, n, i, val) => Array.from({ length: n }, (_, j) => (j === i ? val : list?.[j] || ''));
  const setColor = (i, c) => { const { accent, ...rest } = props; onUpdateLayer(layer.id, { props: { ...(i === 0 ? rest : props), v7: cleanV7(id, { ...v, colors: listWith(v.colors, sc.colors.length, i, c) }) } }); };
  const setLang = (n) => { const next = v7Defaults(id, n); put({ lang: n, items: items.map((s, i) => (s === base[i] ? next[i] : s)) }); };

  const cur = ed.parts.find((p) => p[0] === part) || ed.parts[0], e = v.parts?.[cur[0]] || {}, kind = cur[3] || '';
  const partName = (p) => p[2]?.[lang] || labels[p[1]] || p[0];
  const partProps = (patch) => ({ v7: cleanV7(id, { ...v, parts: { ...v.parts, [cur[0]]: { ...e, ...patch } } }) });
  const setPartVal = (patch) => put(partProps(patch));
  // 拉滑桿時即時喺畫布見到，放手先寫入工程
  const live = (make) => (n) => window.dispatchEvent(new CustomEvent('ac-v7-preview', { detail: { layerId: layer.id, props: n === null ? null : { ...props, ...make(n) } } }));
  const field = (label, value, make, o) => <ValueField key={label} label={label} withSlider value={value} onPreview={live(make)} onCommit={(n) => put(make(n))} {...o} />;
  const choose = (k) => { setPart(k); window.dispatchEvent(new CustomEvent('ac-v7-part', { detail: { layerId: layer.id, part: k, from: 'panel' } })); };
  const anchor = sc.anchor && { x: Number(props.anchorX ?? sc.anchor.x), y: Number(props.anchorY ?? sc.anchor.y) };
  const anchorFields = anchor && (
    <>
      {field(x('pointX'), anchor.x, (n) => ({ anchorX: n }), { unit: '%', min: 2, max: 98, reset: sc.anchor.x })}
      {field(x('pointY'), anchor.y, (n) => ({ anchorY: n }), { unit: '%', min: 2, max: 98, reset: sc.anchor.y })}
    </>
  );

  // 加長到最尾嗰句完，但唔會長過條片
  const saveLines = (lines, end = 0) => { const need = Math.min(room, Math.max(Number(layer.duration) || 0, end ? Math.round((end + 0.1) * 100) / 100 : 0)); const { anchorX, anchorY, ...free } = props, moved = lines.some((q) => q.place && !(v.lines || []).some((o) => o.t === q.t && o.place === q.place)); onUpdateLayer(layer.id, { ...(need > (Number(layer.duration) || 0) ? { duration: need } : {}), props: { ...(moved ? free : props), v7: cleanV7(id, { ...v, lines, follow: '' }) } }); };
  const liveLines = (lines) => window.dispatchEvent(new CustomEvent('ac-v7-preview', { detail: { layerId: layer.id, props: { ...props, v7: cleanV7(id, { ...v, lines }) } } }));

  return (
    <>
      {sc.follow && <TextLines layer={layer} cues={cues} v={v} lang={lang} Section={Section} saveLines={saveLines} live={liveLines} playSec={playSec} onSeek={onSeek} onListen={onListen} sample={items[0]} pid={pid} />}
      {sc.follow && <TextLooks layer={layer} v={v} sc={sc} lang={lang} Section={Section} playSec={playSec} saveLines={saveLines} saveWhole={(patch, moved) => { const { anchorX, anchorY, accent, ...rest } = props; onUpdateLayer(layer.id, { props: { ...rest, ...(accent && !patch.colors ? { accent } : {}), ...(moved || anchorX === undefined ? {} : { anchorX, anchorY }), v7: cleanV7(id, { ...v, ...patch }) } }); }} />}
      <Section tab={sc.follow ? x('fontOf') : ['文字', 'Text', '글자', '文字'][lang]} rank={1} title={sc.follow ? x('fontOf') : x('text')} defaultOpen>
        {items.map((s, i) => {
          const fonts = displayOrder(fontMeta.filter((m) => METRICS[m.id] && !missingGlyphs(m.id, s)));
          const setText = (ev) => put({ items: items.map((q, j) => (j === i ? ev.target.value : q)) });
          return (
            <div key={i} className="ac-field ac-v7-text">
              {!sc.follow && <span>{labels[i]}</span>}
              {sc.follow ? null : i === 0
                ? <textarea className="ac-text-input" rows={2} maxLength={120} aria-label={labels[i]} value={s} onChange={setText} />
                : <input type="text" className="ac-text-input" maxLength={120} aria-label={labels[i]} value={s} onChange={setText} />}
              <Select ariaLabel={`${labels[i]} ${x('fontOf')}`} value={v.fonts?.[i] || ''} onChange={(ev) => save({ fonts: listWith(v.fonts, items.length, i, ev.target.value) })}>
                <option value="">{x('original')}</option>
                {fonts.map((m) => <option key={m.id} value={m.id}>{m.labels?.[lang] || m.label}</option>)}
              </Select>
            </div>
          );
        })}
        <label className="ac-field">
          <span>{x('language')}</span>
          <Select ariaLabel={x('language')} value={String(textLang)} onChange={(ev) => setLang(Number(ev.target.value))}>
            {LANGS.map((n, i) => <option key={n} value={String(i)}>{n}</option>)}
          </Select>
        </label>
      </Section>

      {sc.pics?.length > 0 && <V7Pictures key={id} sc={sc} v={v} lang={lang} save={save} live={live} Section={Section} fit={(i, patch) => ({ v7: cleanV7(id, { ...v, fit: sc.pics.map((_, j) => ({ ...v.fit?.[j], ...(j === i ? patch : {}) })) }) })} put={put} />}

      <Section tab={['顏色', 'Colour', '색상', '色'][lang]} rank={3} title={x('color')} defaultOpen>
        {sc.colors.map((d, i) => {
          const c = v.colors?.[i] || (i === 0 && HEX.test(String(props.accent || '')) ? props.accent : d);
          return <ColorRow key={i} name={ed.colors[i][lang] || ed.colors[i][1]} value={c} changed={c.toLowerCase() !== d.toLowerCase()} resetLabel={x('reset')} onChange={(n) => setColor(i, n)} onReset={() => setColor(i, '')} />;
        })}
      </Section>

      <Section tab={['擺位', 'Place', '배치', '配置'][lang]} rank={4} title={x('parts')} defaultOpen>
        {sc.follow && (
          <>
            <label className="ac-field">
              <span>{x('come')}</span>
              <Select ariaLabel={x('come')} value={v.come || ''} onChange={(ev) => save({ come: ev.target.value })}>
                {['', ...COME_WAYS].map((k) => <option key={k} value={k}>{x(k || 'asMade')}</option>)}
              </Select>
            </label>
            <label className="ac-toggle-row"><span>{x('captions')}</span><input type="checkbox" checked={v.captions === true} onChange={(ev) => save({ captions: ev.target.checked })} /></label>
          </>
        )}
        <div className="ac-v7-parts" role="group" aria-label={x('parts')}>
          {ed.parts.map((p) => (
            <button key={p[0]} type="button" aria-pressed={p[0] === cur[0]} className={`ac-v7-part ${p[0] === cur[0] ? 'active' : ''} ${v.parts?.[p[0]]?.hide ? 'is-off' : ''}`} onClick={() => choose(p[0])}>{partName(p)}</button>
          ))}
        </div>
        <label className="ac-toggle-row">
          <span>{x('show')}</span>
          <input type="checkbox" checked={!e.hide} onChange={(ev) => setPartVal({ hide: !ev.target.checked })} />
        </label>
        {kind === 'anchor' ? anchorFields : (kind === 'ends' ? [['a', 'tail'], ['b', 'head']] : kind === 'bend' ? [['a', 'bend']] : [['', '']]).flatMap(([q, n]) => ['x', 'y'].map((ax) => field([n && x(n), x(ax)].filter(Boolean).join(' · '), e[q + ax] || 0, (m) => partProps({ [q + ax]: m }), { unit: '%', min: -100, max: 100, step: 0.5, reset: 0 })))}
        {field(x('size'), e.s ?? 100, (n) => partProps({ s: n }), { unit: '%', min: 20, max: 400, reset: 100 })}
        {field(x('turn'), e.r || 0, (n) => partProps({ r: n }), { unit: '°', min: -180, max: 180, reset: 0 })}
        <p className="ac-v7-hint">{x('drag')}</p>
      </Section>

      <Section tab={['細節', 'Detail', '세부', '細部'][lang]} rank={5} title={x('detail')} defaultOpen={false}>
        {ed.knobs.map(([k, names, lo, hi, d]) => field(names[lang] || names[1], v.knobs?.[k] ?? d, (n) => ({ v7: cleanV7(id, { ...v, knobs: { ...v.knobs, [k]: n } }) }), { unit: '%', min: lo, max: hi, reset: d }))}
        {!sc.follow && <ValueField label={x('speed')} unit="%" min={25} max={300} reset={100} withSlider value={v.speed ?? 100} onCommit={(n) => save({ speed: n })} />}
        {kind !== 'anchor' && anchorFields}
        {children}
        <button type="button" className="ac-ghost-btn sm" onClick={() => { const { v7, accent, typeface, anchorX, anchorY, ...rest } = props; onUpdateLayer(layer.id, { props: { ...rest, items: base } }); }}>
          <Icons.RotateCcw size={12} />
          <span>{x('resetAll')}</span>
        </button>
      </Section>
    </>
  );
}
