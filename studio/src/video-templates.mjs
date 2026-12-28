import { userAsset } from './workspace-options.mjs';

export const VIDEO_TEMPLATES = [
  {
    id: 'tpl-unbox-3beat',
    size: 'tall',
    category: '9:16',
    name: ['3 拍開箱卡點', '3-Beat Unboxing Cut', '3비트 언박싱 컷', '3ビート開封カット'],
    desc: ['開場大字＋3 鏡卡點＋輕快鼓點配樂，開箱／產品必用', 'Kinetic hook + 3 beat-synced shots + upbeat pulse', '오프닝 자막 + 3비트 컷 + 업비트 음악', 'オープニング文字＋3ビートカット＋BGM'],
    look: 'clean',
    audio: { url: '/assets/studio-pulse.wav', label: '開箱節拍', duration: 7.5 },
    beatMarkers: [0.5, 1.3, 2.1, 2.9, 3.7, 4.5, 5.3, 6.1, 6.9],
    slots: [
      { slotId: 'slot-1', label: ['開場吸睛鏡頭', 'Hook Shot', '후킹 샷', 'フック映像'], duration: 2.1, transition: 'cut', filter: 'none', caption: ['3 秒看出關鍵分別', 'Watch this 3-second shift', '3초 만에 확인하는 차이', '3秒でわかる決定的な差'] },
      { slotId: 'slot-2', label: ['細節特寫展示', 'Detail Close-Up', '디테일 클로즈업', 'ディテール接写'], duration: 2.7, transition: 'flash-cut', filter: 'vivid', caption: ['把質感與功能一次拍清', 'Every tactile detail in focus', '디테일과 기능을 한눈에', '質感と機能を一目で伝える'] },
      { slotId: 'slot-3', label: ['上身／實測結尾', 'Result & CTA', '실사용 결과', '使用結果とまとめ'], duration: 2.7, transition: 'zoom-through', filter: 'none', caption: ['立即收藏這組配搭思路', 'Save this setup for your next shoot', '지금 저장하고 바로 활용하세요', '保存して次の撮影に活かそう'] },
    ],
    fxLayers: [
      { presetId: 'tm-text-slam', kind: 'mofast', label: '節奏開場大字', start: 0.1, duration: 2.0, track: 'FX' },
    ],
  },
  {
    id: 'tpl-talking-3act',
    size: 'tall',
    category: '9:16',
    name: ['痛點→反轉→乾貨口播', 'Hook-Turn-Value Talking', '훅-반전-핵심 토킹', 'フック・反転・結論トーク'],
    desc: ['三幕口播黃金結構：高保留開場＋數據對比＋總結金句', '3-act talking-head framework with hook pill and step card', '3막 토킹 구조: 훅 + 반전 + 핵심 정리', '3幕トーク構成：フック＋転換＋結論'],
    look: 'clean',
    audio: { url: '/assets/studio-coffee.wav', label: '口播輕配樂', duration: 10.5 },
    beatMarkers: [0.6, 1.8, 3.0, 4.2, 5.4, 6.6, 7.8, 9.0],
    slots: [
      { slotId: 'slot-1', label: ['第 1 幕：提出痛點', 'Act 1: Pain Point', '1막: 문제 제기', '第1幕：課題提起'], duration: 3.0, transition: 'cut', caption: ['為什麼影片開頭 3 秒總是沒人看？', 'Why do viewers swipe away in 3 seconds?', '왜 첫 3초에 이탈할까요?', 'なぜ最初の3秒で離脱される？'] },
      { slotId: 'slot-2', label: ['第 2 幕：反轉解法', 'Act 2: The Fix', '2막: 해결 전환', '第2幕：解決策'], duration: 4.0, transition: 'slide-left', caption: ['問題不在畫質，而是節奏慢了半拍', 'It is pacing, not camera gear', '화질이 아니라 반 박자 느린 템포가 원인입니다', '原因は画質ではなくテンポの遅れです'] },
      { slotId: 'slot-3', label: ['第 3 幕：行動結論', 'Act 3: Takeaway', '3막: 핵심 요약', '第3幕：まとめ'], duration: 3.5, transition: 'cut', caption: ['試下頭兩秒直接切入重點畫面', 'Lead with your strongest frame first', '첫 2초에 핵심 장면부터 보여주세요', '冒頭2秒に一番強い画を置こう'] },
    ],
    fxLayers: [
      { presetId: 'tm-highlighter', kind: 'mofast', label: '開場重點筆刷', start: 0.15, duration: 2.4, track: 'FX' },
    ],
  },
  {
    id: 'tpl-food-vlog',
    size: 'tall',
    category: '9:16',
    name: ['探店美食節奏快剪', 'Food & Lifestyle Fast Cut', '푸드·브이로그 컷', 'グルメ高速カット'],
    desc: ['4 格短平快鏡頭配暖色調，適合探店／Vlog／開餐記錄', '4 crisp rhythmic clips with warm tone for food & lifestyle', '따뜻한 톤의 4컷 리듬 브이로그', '暖色系4カットのテンポ良いVlog構成'],
    look: 'warm',
    audio: { url: '/assets/studio-spark.wav', label: '輕快探店', duration: 8.0 },
    beatMarkers: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5],
    slots: [
      { slotId: 'slot-1', label: ['門面／環境入鏡', 'Establishing Shot', '매장 전경', '外観・雰囲気'], duration: 2.0, transition: 'cut', caption: ['週末去試呢間新開小店', 'Checking out this hidden spot', '주말에 다녀온 신상 맛집', '週末に見つけた注目スポット'] },
      { slotId: 'slot-2', label: ['主角上菜特寫', 'Hero Dish Shot', '대표 메뉴 컷', 'メインアップ'], duration: 2.0, transition: 'cross-fade', caption: ['第一口就已經好驚喜', 'First bite steals the show', '첫 입부터 확실한 포인트', '一口目から驚きのおいしさ'] },
      { slotId: 'slot-3', label: ['拉絲／淋醬動態', 'Action Pour Shot', '액션 클로즈업', 'シズル感カット'], duration: 2.0, transition: 'flash-cut', caption: ['留意質地與光澤', 'Look at that texture up close', '윤기와 식감을 그대로 담기', 'このツヤと食感を間近で'] },
      { slotId: 'slot-4', label: ['總結評分畫面', 'Verdict Shot', '총평 컷', 'まとめカット'], duration: 2.0, transition: 'cut', caption: ['下次會再回頭！', 'Definitely coming back again', '다음에 또 오고 싶은 곳', 'また来たくなる一軒！'] },
    ],
    fxLayers: [
      { presetId: 'v7-crayon-point', kind: 'mofast', label: '重點標註', start: 2.1, duration: 2.0, track: 'FX' },
    ],
  },
  {
    id: 'tpl-before-after',
    size: 'tall',
    category: '9:16',
    name: ['前後對比大反轉', 'Before / After Contrast', '비포·애프터 반전', 'ビフォーアフター比較'],
    desc: ['極簡雙槽反差：前段冷調鋪陳＋閃白過場＋後段高光結果', 'Sharp 2-shot contrast with crisp transition & reveal', '전후 대비를 극대화하는 2슬롯 템플릿', '前後比較を際立たせる2スロット構成'],
    look: 'clean',
    audio: { url: '/assets/studio-drift.wav', label: '節奏推進', duration: 6.5 },
    beatMarkers: [0.5, 1.5, 2.5, 3.0, 4.0, 5.0, 6.0],
    slots: [
      { slotId: 'slot-1', label: ['Before：調整前原貌', 'Before Shot', '수정 전 (Before)', '調整前 (Before)'], duration: 3.0, transition: 'cut', filter: 'silver', caption: ['調整前：畫面暗淡、節奏鬆散', 'Before: flat pacing and dull frame', '조정 전: 밋밋한 화면과 템포', '調整前：少し単調な印象'] },
      { slotId: 'slot-2', label: ['After：定格反轉成品', 'After Reveal', '수정 후 (After)', '調整後 (After)'], duration: 3.5, transition: 'flash-cut', filter: 'vivid', caption: ['調整後：一秒抓住視覺焦點', 'After: crisp focus and punchy tone', '조정 후: 시선을 바로 사로잡는 톤', '調整後：一目で惹きつける仕上がり'] },
    ],
    fxLayers: [
      { presetId: 'tm-split-flap', kind: 'mofast', label: '對比切換文字', start: 2.8, duration: 2.2, track: 'FX' },
    ],
  },
  {
    id: 'tpl-cinema-wide',
    size: 'wide',
    category: '16:9',
    name: ['橫屏電影感預告', '16:9 Cinema Trailer', '16:9 시네마 예고편', '16:9 シネマ予告'],
    desc: ['16:9 寬銀幕故事三鏡：遠景定調 → 中景情緒 → 高潮留白', '3-shot cinematic widescreen pacing with atmospheric bed', '16:9 와이드 시네마 3컷 구성', '16:9ワイド画面の3カット映画調'],
    look: 'noir',
    audio: { url: '/assets/studio-drift.wav', label: '電影氛圍', duration: 9.0 },
    beatMarkers: [0.8, 2.0, 3.2, 4.4, 5.6, 6.8, 8.0],
    slots: [
      { slotId: 'slot-1', label: ['遠景氛圍定調', 'Wide Establishing', '와이드 분위기', 'ワイド導入'], duration: 3.0, transition: 'cross-fade', caption: ['故事從呢個安靜瞬間開始', 'Every story starts in a quiet moment', '이야기는 조용한 순간에서 시작됩니다', '物語は静かな一瞬から始まる'] },
      { slotId: 'slot-2', label: ['人物情緒推進', 'Subject Motion', '인물 감정선', '人物フォーカス'], duration: 3.0, transition: 'cross-fade', caption: ['每一步都係選擇', 'Every step leaves a mark', '모든 선택이 장면을 바꿉니다', 'すべての選択が次を決める'] },
      { slotId: 'slot-3', label: ['片尾定格留白', 'Final Hero Frame', '엔딩 히어로 컷', 'ラスト余韻'], duration: 3.0, transition: 'dip-black', caption: ['未完待續 · 敬請期待', 'To be continued', '다음 이야기로 이어집니다', '次回へ続く'] },
    ],
    fxLayers: [
      { presetId: 'tm-tracking-in', kind: 'mofast', label: '電影字幕條', start: 0.3, duration: 2.5, track: 'FX' },
    ],
  },
  {
    id: 'tpl-data-square',
    size: 'square',
    category: '1:1',
    name: ['方片知識數據卡', '1:1 Data Explainer', '1:1 데이터 카드', '1:1 データ解説'],
    desc: ['1:1 雙槽知識懶人包，適合 Threads／IG 圖文轉短片', 'Clean 1:1 explainer layout for insights and stats', '정보 요약에 최적화된 1:1 2슬롯 템플릿', '情報発信向けの1:1解説テンプレート'],
    look: 'clean',
    audio: { url: '/assets/studio-coffee.wav', label: '知識節拍', duration: 7.5 },
    beatMarkers: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5],
    slots: [
      { slotId: 'slot-1', label: ['核心觀點畫面', 'Core Insight Clip', '핵심 인사이트 컷', '結論シーン'], duration: 3.5, transition: 'cut', caption: ['這組數據證明了一件事', 'One metric changes the whole plan', '이 데이터 하나가 방향을 바꿉니다', 'この数字がすべてを物語る'] },
      { slotId: 'slot-2', label: ['實例補充畫面', 'Example Proof Clip', '사례 보충 컷', '事例シーン'], duration: 4.0, transition: 'slide-left', caption: ['跟住以下 3 步實作就夠', 'Apply these steps right away', '아래 순서대로 바로 적용해 보세요', 'あとは実践に移すだけ'] },
    ],
    fxLayers: [
      { presetId: 'v7-step-trail', kind: 'mofast', label: '步驟節點卡', start: 0.2, duration: 3.2, track: 'FX' },
    ],
  },
];

function makeSlotUid(idx) {
  return `tpls-${Date.now().toString(36).slice(-4)}-${idx + 1}`;
}

export function applyVideoTemplate(p, tpl, media = [], lang = 0, uidFn = null) {
  if (!tpl) return p;
  const userPool = (media || []).filter((m) => userAsset(m) && !m.showcase);
  const curatedOrder = ['girl-talk-sofa', 'broll-serum', 'broll-flatlay', 'girl-street-golden', 'broll-cliffhouse-v', 'girl-side-wide'];
  const samplePool = (media || [])
    .filter((m) => curatedOrder.includes(m.id) || m.showcase || ['talk', 'food'].includes(m.id))
    .sort((a, b) => {
      const ia = curatedOrder.indexOf(a.id);
      const ib = curatedOrder.indexOf(b.id);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      return (a.showcase ? 0 : 1) - (b.showcase ? 0 : 1);
    });
  const allPool = userPool.length ? userPool : samplePool.length ? samplePool : (media || []);

  if (!allPool.length) {
    throw Error(lang ? 'No video footage available to fill template slots.' : '目前沒有任何可用影片素材填入模板');
  }

  let cursor = 0;
  const clips = [];
  const templateSlots = [];
  const captionCues = [];

  tpl.slots.forEach((sl, idx) => {
    const picked = userPool[idx] || userPool[idx % Math.max(1, userPool.length)] || allPool[idx % allPool.length];
    const isPlaceholder = !userPool[idx];
    const dur = Math.max(0.5, Math.min(Number(picked.duration || sl.duration), sl.duration));
    const slotUid = uidFn ? uidFn() : makeSlotUid(idx);
    clips.push({
      id: picked.id,
      uid: slotUid,
      track: 1,
      at: Math.round(cursor * 100) / 100,
      start: 0,
      end: Math.round(dur * 100) / 100,
      transition: sl.transition || 'cut',
      filter: sl.filter || 'none',
    });
    templateSlots.push({
      slotId: sl.slotId,
      label: sl.label[lang] || sl.label[0],
      duration: Math.round(dur * 100) / 100,
      clipUid: slotUid,
      assetId: picked.id,
      placeholder: isPlaceholder,
    });
    captionCues.push({
      id: `tpl-cue-${idx + 1}`,
      start: Math.round((cursor + 0.1) * 100) / 100,
      end: Math.round((cursor + Math.max(0.8, dur - 0.15)) * 100) / 100,
      text: sl.caption?.[lang] || sl.caption?.[0] || sl.label[0],
      style: 'pill',
    });
    cursor += dur;
  });

  const layers = (tpl.fxLayers || []).map((fx, i) => ({
    id: `tpl-fx-${i + 1}-${Date.now().toString(36).slice(-3)}`,
    kind: fx.kind || 'mofast',
    presetId: fx.presetId,
    label: fx.label,
    track: fx.track || 'FX',
    start: fx.start,
    duration: Math.min(fx.duration, Math.max(1, cursor - fx.start)),
    props: { theme: 'dark', lang },
  }));

  if (tpl.audio?.url) {
    const cleanId = tpl.audio.url.split('/').pop().replace(/\.\w+$/, '');
    layers.push({
      id: `tpl-sfx-${Date.now().toString(36).slice(-3)}`,
      kind: 'sfx',
      presetId: cleanId,
      label: tpl.audio.label || cleanId,
      audioUrl: tpl.audio.url,
      track: 'A1',
      start: 0,
      duration: Math.round(cursor * 100) / 100,
      gainDb: -4,
    });
  }

  return {
    ...p,
    size: tpl.size || p.size,
    look: tpl.look || p.look,
    customCanvas: undefined,
    mediaIds: [...new Set([...(p.mediaIds || []), ...clips.map((c) => c.id)])],
    hiddenAssets: (p.hiddenAssets || []).filter((id) => !clips.some((c) => c.id === id)),
    clips,
    layers,
    captionCues,
    beatMarkers: [...(tpl.beatMarkers || [])].filter((b) => b <= cursor),
    templateId: tpl.id,
    templateSlots,
  };
}

export function replaceTemplateSlot(p, slotId, asset) {
  if (!p || !asset) return p;
  const slots = Array.isArray(p.templateSlots) ? p.templateSlots : [];
  const slotIdx = slots.findIndex((s) => s.slotId === slotId);
  if (slotIdx < 0) return p;
  const slot = slots[slotIdx];
  const clips = [...(p.clips || [])];
  let clipIdx = clips.findIndex((c) => c.uid && c.uid === slot.clipUid);
  if (clipIdx < 0 && clips[slotIdx]) clipIdx = slotIdx;
  if (clipIdx < 0) return p;

  const oldClip = clips[clipIdx];
  const targetDur = Math.max(0.4, Math.min(Number(asset.duration || slot.duration), Number(slot.duration || oldClip.end - oldClip.start || 3)));
  const newUid = oldClip.uid || makeSlotUid(slotIdx);
  clips[clipIdx] = {
    ...oldClip,
    id: asset.id,
    uid: newUid,
    start: 0,
    end: Math.round(targetDur * 100) / 100,
    person: undefined,
    gradeLabel: undefined,
  };

  const nextSlots = slots.map((s, idx) => (idx === slotIdx ? {
    ...s,
    clipUid: newUid,
    assetId: asset.id,
    placeholder: false,
    duration: Math.round(targetDur * 100) / 100,
  } : s));

  // Recompute contiguous slot timestamps so shorter replacements never leave black gaps
  let cursor = 0;
  const cueWindowByNum = new Map();
  nextSlots.forEach((s, idx) => {
    let ci = clips.findIndex((c) => c.uid && c.uid === s.clipUid);
    if (ci < 0 && clips[idx]) ci = idx;
    if (ci < 0) return;
    const dur = Math.max(0.4, Math.round((Number(clips[ci].end) - Number(clips[ci].start)) * 100) / 100);
    const startAt = Math.round(cursor * 100) / 100;
    clips[ci] = { ...clips[ci], at: startAt };
    nextSlots[idx] = { ...nextSlots[idx], duration: dur };
    cueWindowByNum.set(`tpl-cue-${idx + 1}`, { start: startAt, dur });
    cursor += dur;
  });
  const totalDur = Math.round(cursor * 100) / 100;
  const nextCues = (p.captionCues || []).map((cue) => {
    const win = cueWindowByNum.get(cue.id);
    if (!win) return cue;
    return {
      ...cue,
      start: Math.round((win.start + 0.1) * 100) / 100,
      end: Math.round((win.start + Math.max(0.35, win.dur - 0.15)) * 100) / 100,
    };
  });
  const nextLayers = (p.layers || []).map((l) => (
    String(l.id || '').startsWith('tpl-sfx-')
      ? { ...l, start: 0, duration: Math.max(0.4, totalDur) }
      : l
  ));

  return {
    ...p,
    mediaIds: [...new Set([...(p.mediaIds || []), asset.id])],
    hiddenAssets: (p.hiddenAssets || []).filter((id) => id !== asset.id),
    clips,
    layers: nextLayers,
    captionCues: nextCues,
    templateSlots: nextSlots,
  };
}
