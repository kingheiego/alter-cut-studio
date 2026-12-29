// 樣式：現成組合、九個位置、字體組合、配色、大細、特效字。可以改成個效果，亦可以只改播放頭嗰句
import React, { useState } from 'react';
import {displayOrder} from '../display-order.mjs';
import { cleanLines } from '../v7/lines.mjs';
import { LOOKS, FONT_SETS, TONES, SIZES, FINISHES, PLACES, PLACE_NAMES, toneOf } from '../v7/looks.mjs';
const TX = {
  title: ['樣式', 'Style', '스타일', 'スタイル'], all: ['整個效果', 'Whole effect', '효과 전체', '効果全体'], one: ['只改第 {n} 句', 'Only line {n}', '{n}번째 줄만', '{n}行目だけ'],
  look: ['現成組合', 'Ready-made looks', '추천 조합', 'おすすめの組み合わせ'], place: ['位置', 'Position', '위치', '位置'], auto: ['自動找空位', 'Find free space', '빈 곳 자동 찾기', '空きを自動で探す'], follow: ['跟整個效果', 'Same as whole effect', '전체와 같게', '全体と同じ'],
  font: ['字體組合', 'Font pair', '글꼴 조합', 'フォントの組み合わせ'], made: ['原本字體', 'Original font', '기본 글꼴', '元のフォント'], tone: ['配色', 'Colours', '색 조합', '配色'], hue: ['自選重點色', 'Own key colour', '강조색 직접 선택', '強調色を選ぶ'],
  size: ['字大細', 'Text size', '글자 크기', '文字の大きさ'], finish: ['重點字特效', 'Key word effect', '강조 글자 효과', '強調文字の効果'], clear: ['這句還原', 'Reset this line', '이 줄 되돌리기', 'この行を元に戻す'],
};
const CODE = ['zh', 'en', 'ko', 'ja'];
export function TextLooks({ layer, v, sc, lang, Section, playSec, saveLines, saveWhole }) {
  const x = (k) => TX[k][lang] || TX[k][1], name = (q) => q.names[lang] || q.names[1], lines = v.lines || [], now = Math.max(0, playSec - (Number(layer.start) || 0)), hit = lines.findIndex((q) => now >= q.a - 0.01 && now < q.b), i = hit >= 0 ? hit : lines.reduce((m, q, k) => (Math.abs(q.a - now) < Math.abs(lines[m].a - now) ? k : m), 0);
  const [only, setOnly] = useState(false), one = only && lines.length > 0, q = lines[i] || {};
  const whole = { place: v.place || '', font: v.font || '', tone: TONES.find((t) => t.c.every((c, k) => c === (v.colors?.[k] || sc.colors[k]).toLowerCase()))?.id || '', size: v.knobs?.size ?? 100, finish: v.finish || '' };
  const cur = one ? { place: q.place || '', font: q.font || '', tone: q.hue ? '' : q.tone || '', size: q.size || 100, finish: q.finish === 'none' ? '' : q.finish || whole.finish } : whole;
  const set = (patch) => {
    if (one) { saveLines(cleanLines(lines.map((o, k) => (k === i ? { ...o, ...patch, ...(patch.tone ? { hue: undefined } : {}) } : o)))); return; }
    const { tone, size, font, place, ...rest } = patch;
    saveWhole({ ...rest, ...(place !== undefined ? { place } : {}), ...(font !== undefined ? { font, fonts: [] } : {}), ...(tone ? { colors: toneOf(tone) } : {}), ...(size ? { knobs: { ...v.knobs, size } } : {}) }, place !== undefined);
  };
  const row = (k, list) => <div className="ac-look-row" role="group" aria-label={x(k)}>{list.map((o) => <button key={o.id} type="button" aria-pressed={cur[k] === o.id} onClick={() => set({ [k]: o.id })}>{name(o)}</button>)}</div>;
  const card = (kind, o, on, pick) => <button key={o.id} type="button" data-look={`${kind}:${o.id}`} className="ac-look-card" aria-pressed={on} onClick={pick}><img src={`/assets/${kind}-${CODE[lang] || 'en'}-${o.id}.jpg?v=2`} alt="" loading="lazy" decoding="async" /><span>{name(o)}</span></button>;
  return (
    <Section tab={x('title')} rank={0.7} title={x('title')} defaultOpen>
      <div className="ac-looks">
        {lines.length > 0 && <div className="ac-lines-mode" role="group" aria-label={x('title')}><button type="button" aria-pressed={!one} onClick={() => setOnly(false)}>{x('all')}</button><button type="button" data-look-one aria-pressed={one} onClick={() => setOnly(true)}>{x('one').replace('{n}', i + 1)}</button></div>}
        <h4>{x('look')}</h4>
        <div className="ac-look-cards">{displayOrder(LOOKS).map((o) => card('look', o, ['font', 'tone', 'size', 'finish'].every((k) => cur[k] === o[k]), () => set({ font: o.font, tone: o.tone, size: o.size, finish: o.finish })))}</div>
        <h4>{x('place')}</h4>
        <div className="ac-look-place">
          <div className="ac-look-grid" role="group" aria-label={x('place')}>{PLACES.map((k) => <button key={k} type="button" data-look={`place:${k}`} aria-pressed={cur.place === k} aria-label={PLACE_NAMES[k][lang]} title={PLACE_NAMES[k][lang]} onClick={() => set({ place: k })}><i /></button>)}</div>
          <button type="button" className="ac-look-auto" aria-pressed={!cur.place} onClick={() => set({ place: '' })}>{x(one ? 'follow' : 'auto')}</button>
        </div>
        <h4>{x('font')}</h4>
        <div className="ac-look-cards">{displayOrder(FONT_SETS).map((o) => card('type', o, cur.font === o.id, () => set({ font: cur.font === o.id ? '' : o.id })))}</div>
        <h4>{x('tone')}</h4>
        <div className="ac-look-tones" role="group" aria-label={x('tone')}>{displayOrder(TONES).map((o) => <button key={o.id} type="button" data-look={`tone:${o.id}`} aria-pressed={cur.tone === o.id} aria-label={name(o)} title={name(o)} onClick={() => set({ tone: o.id })}><i style={{ background: o.c[0], borderColor: o.c[2] }} /><i style={{ background: o.c[1], borderColor: o.c[2] }} /></button>)}</div>
        {one && <label className="ac-look-hue"><span>{x('hue')}</span><input type="color" aria-label={x('hue')} value={q.hue || toneOf(q.tone)?.[1] || v.colors?.[1] || sc.colors[1]} onChange={(e) => set({ hue: e.target.value })} /></label>}
        <h4>{x('size')}</h4>{row('size', SIZES)}
        <h4>{x('finish')}</h4>{row('finish', displayOrder(FINISHES))}
        {one && <button type="button" className="ac-secondary-btn sm" onClick={() => saveLines(cleanLines(lines.map((o, k) => (k === i ? { t: o.t, a: o.a, b: o.b, key: o.key } : o))))}>{x('clear')}</button>}
      </div>
    </Section>
  );
}
