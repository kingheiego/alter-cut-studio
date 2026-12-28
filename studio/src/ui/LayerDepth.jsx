// 濾鏡圖層嘅色調曲線同掃入掃出，以及「圖層夾喺邊條片軌下面」。四語次序：繁中、英、韓、日
import React from 'react';
import { say } from './CardTools.jsx';
import { Select } from './icons.jsx';
import { ValueField } from './ValueField.jsx';
import { SWEEP_FROM } from '../filter-sweep.mjs';

const TONES = [
  ['lift', ['暗位', 'Shadows', '어두운 부분', '暗部'], 0, 30, 0], ['gamma', ['中間位', 'Midtones', '중간 톤', '中間調'], 40, 250, 100], ['gain', ['光位', 'Highlights', '밝은 부분', '明部'], 50, 150, 100],
];
const RGB = [['紅', 'Red', '빨강', '赤'], ['綠', 'Green', '초록', '緑'], ['藍', 'Blue', '파랑', '青']];
const FROM = { bottom: ['由下而上', 'Bottom to top', '아래에서 위로', '下から上へ'], top: ['由上而下', 'Top to bottom', '위에서 아래로', '上から下へ'], left: ['由左至右', 'Left to right', '왼쪽에서 오른쪽', '左から右へ'], right: ['由右至左', 'Right to left', '오른쪽에서 왼쪽', '右から左へ'] };

export function FilterToneSweep({ layer, lang, onUpdateLayer, Section }) {
  const p = layer.props || {}, tone = { sat: 1, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], ...(p.tone || {}) }, sweep = { from: 'bottom', in: 0, out: 0, soft: 10, ...(p.sweep || {}) }, half = Math.max(0.1, (layer.duration || 3) / 2);
  const put = (patch) => onUpdateLayer(layer.id, { props: { ...p, ...patch } }), set = (k, i, v) => put({ tone: { ...tone, [k]: tone[k].map((x, j) => (j === i ? v / 100 : x)) } });
  return (
    <>
      <Section title={say(lang, '色調曲線', 'Tone curve', '톤 커브', 'トーンカーブ')}>
        <ValueField label={say(lang, '顏色濃度', 'Colour strength', '색 농도', '色の濃さ')} unit="%" min={0} max={200} step={1} reset={100} withSlider value={Math.round(tone.sat * 100)} onCommit={(v) => put({ tone: { ...tone, sat: v / 100 } })} />
        <ValueField label={say(lang, '層次', 'Depth', '명암 깊이', '階調')} unit="%" min={-100} max={100} step={1} reset={0} withSlider value={tone.depth || 0} onCommit={(v) => put({ tone: { ...tone, depth: v } })} />
        {TONES.map(([k, name, lo, hi, reset]) => RGB.map((c, i) => (
          <ValueField key={k + i} label={`${say(lang, ...name)} · ${say(lang, ...c)}`} min={lo} max={hi} step={0.5} reset={reset} withSlider value={Math.round(tone[k][i] * 1000) / 10} onCommit={(v) => set(k, i, v)} />
        )))}
      </Section>
      <Section title={say(lang, '掃入掃出', 'Sweep on and off', '쓸어 넣기·빼기', 'スイープで切替')}>
        <label className="ac-field"><span>{say(lang, '方向', 'Direction', '방향', '方向')}</span>
          <Select ariaLabel={say(lang, '掃過方向', 'Sweep direction', '쓸기 방향', 'スイープの方向')} value={sweep.from} onChange={(e) => put({ sweep: { ...sweep, from: e.target.value } })}>
            {Object.keys(SWEEP_FROM).map((k) => <option key={k} value={k}>{say(lang, ...FROM[k])}</option>)}
          </Select>
        </label>
        <ValueField label={say(lang, '掃入時長', 'Sweep on', '들어오는 시간', '入りの長さ')} symbol="IN" unit="s" min={0} max={half} step={0.05} reset={0} value={sweep.in} onCommit={(v) => put({ sweep: { ...sweep, in: v } })} />
        <ValueField label={say(lang, '掃出時長', 'Sweep off', '나가는 시간', '抜けの長さ')} symbol="OUT" unit="s" min={0} max={half} step={0.05} reset={0} value={sweep.out} onCommit={(v) => put({ sweep: { ...sweep, out: v } })} />
        <ValueField label={say(lang, '邊位柔化', 'Edge softness', '가장자리 부드러움', '境界のぼかし')} unit="%" min={0} max={40} step={1} reset={10} withSlider value={sweep.soft} onCommit={(v) => put({ sweep: { ...sweep, soft: v } })} />
        <ValueField label={say(lang, '前緣亮邊', 'Edge glow', '앞쪽 빛 테두리', '先端の光')} unit="%" min={0} max={100} step={1} reset={0} withSlider value={sweep.edge || 0} onCommit={(v) => put({ sweep: { ...sweep, edge: v } })} />
      </Section>
    </>
  );
}

// 得一條片軌就冇得夾，唔好顯示冇作用嘅設定
export function BetweenTracks({ layer, lang, tracks, onUpdateLayer }) {
  if (tracks < 2 && !layer.belowTrack) return null;
  return (
    <label className="ac-field"><span>{say(lang, '前後位置', 'Stacking', '앞뒤 위치', '重なり順')}</span>
      <Select ariaLabel={say(lang, '前後位置', 'Stacking', '앞뒤 위치', '重なり順')} value={String(layer.belowTrack || '')} onChange={(e) => onUpdateLayer(layer.id, { belowTrack: Number(e.target.value) || undefined })}>
        <option value="">{say(lang, '所有影片前面', 'In front of every clip', '모든 영상 앞', 'すべての映像の前')}</option>
        {Array.from({ length: Math.max(tracks, layer.belowTrack || 0) - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{say(lang, `影片軌 ${n} 後面`, `Behind video track ${n}`, `영상 트랙 ${n} 뒤`, `映像トラック ${n} の後ろ`)}</option>)}
      </Select>
    </label>
  );
}
