// A reference describes relationships, not a renderer program or an instruction to insert a preset.
// Use only trusted visual cues. Never interpolate default copy, CSS, scripts or imported prompt text.
export const REFERENCE_MARK = '[STYLE-REFERENCE]';
const installed = new Map();
export function registerDesignCues(cues) {
  for (const [id,cue] of Object.entries(cues||{})) installed.set(id,cue);
}
export function isStyleRequest(text) {
  return /\[STYLE-REFERENCE\]|(?:只|僅)?(?:參考|参考|借用|借鑑|借鉴|借)[^。\n]{0,48}(?:風格|风格|排版|佈局|布局|字體|字体|構圖|构图)|(?:風格|风格|排版|佈局|布局)參考|唔好照抄|不要照搬|(?:style|layout) reference|in the style of|inspired by|雰囲気を参考|스타일을 참고/i.test(String(text));
}

const hints = {
  talk: [
    '以實際語音或指定時間分句。保留字的輕重和強調方式，按語意斷行、跟讀音換字，不照搬台詞或拍數。',
    'Retain the emphasis pattern; group words by meaning and retime to my speech or supplied cues, not the sample transcript.',
    '강조와 글자 굵기의 대비만 참고하고 실제 대사나 지정한 시간에 맞춰 의미 단위로 나누세요.',
    '強調と字の太さの関係を参考に、実際の音声や指定時刻に合わせ、意味のまとまりで改行してください。'],
  motion: [
    '辨認視線先落在哪裏、哪一層接着出現。延續標題和註腳的對齊、字重對比、留白與動作方向，按新文案調整行數和停留。',
    'Read the focal point and reveal order. Adapt alignment, type contrast, negative space and motion direction; reflow and retime for my copy.',
    '시선의 순서, 정렬, 제목과 설명의 굵기 대비, 여백과 움직임의 방향을 참고해 새 문구에 맞게 줄과 시간을 조정하세요.',
    '視線の順序、見出しと注釈の揃え方、字の太さ、余白、動きの方向を参考に、新しい原稿に合わせて改行と間を調整してください。'],
  device: [
    '保留框與內畫面的透視關係，依實際邊界重新定位四角，等比裁切。內外分層，移動時聯動。按新主體選擺位，文字放在框外留白。',
    'Keep the frame/insert perspective. Map the actual corners without stretching. Link motion but allow independent crops; place any labels in free space outside.',
    '프레임과 영상의 원근 관계를 참고해 실제 모서리에 비율을 맞추세요. 움직임은 연동하고 크롭은 분리하며 글은 바깥 여백에 두세요.',
    '枠と映像の遠近関係を参考に、実際の四隅に比率を保って配置。動きは連動、切り抜きは独立させ、文字は枠外の余白へ。'],
  background: [
    '參考明暗分區、材質和景深。按實拍光向及輪廓重構前後層，留出頭肩與手部，標題只放在可讀留白，不強加人像。',
    'Borrow light distribution, surface texture and depth. Reframe around the real silhouette and light; protect hands and headroom. Do not invent a presenter.',
    '명암과 질감, 깊이를 참고해 실제 피사체와 빛의 방향에 맞게 재구성하세요. 얼굴과 손을 가리지 말고 인물을 임의로 넣지 마세요.',
    '明暗、質感、奥行きを参考に実際の輪郭と光に合わせて再構成。顔や手を避け、人物を勝手に追加しないでください。'],
  transition: [
    '借用揭示方向、邊緣質感和加減速。按相鄰兩鏡的動作調整時長與切點；開始完整見前鏡、結束只見後鏡，中途不漏黑，不加字。',
    'Adapt reveal direction, edge texture and easing to the two shots. Start fully on A and finish fully on B, with no gaps or added text.',
    '전환 방향과 경계 질감, 가속감을 실제 두 컷에 맞추세요. 처음은 A, 끝은 B만 보이게 하고 빈 화면이나 문구를 넣지 마세요.',
    '切り替えの向き、縁の質感、緩急を実際の2カットに合わせ、最初はA、最後はBのみ。黒抜けや文字追加は避けてください。'],
  look: [
    '只借色溫、明暗曲線、顆粒與高光的感覺，按曝光重新定強度。比較原片、膚色和白位，不改取景、片速或文字。',
    'Borrow warmth, contrast, grain and highlight character only. Tune to actual exposure and skin tones. Leave framing, speed and text alone.',
    '색온도, 대비, 입자와 하이라이트만 참고해 실제 노출과 피부 톤에 맞추세요. 구도, 속도, 글자는 유지하세요.',
    '色温度、明暗、粒子、ハイライトの印象だけを実際の露出と肌色に合わせ、構図、速度、文字は変えないでください。'],
  camera: [
    '只借鏡頭的方向、速度變化和停留感，按主體移動重定焦點和幅度，避免露邊；不加字。',
    'Borrow direction, easing and pauses. Follow the real subject, limit travel to avoid empty edges, and add no text.',
    '방향과 속도감, 멈춤만 참고해 실제 피사체를 따라가며 빈 테두리나 글자를 넣지 마세요.',
    '方向、緩急、間を参考に実際の被写体に合わせて移動幅を調整し、画面端の空白や文字追加は避けてください。'],
  atmosphere: [
    '借用粒子大小、光感和疏密節奏。按畫面亮度調整方向與濃度，讓開主體和字幕，不加字。',
    'Borrow particle scale, light and density rhythm. Adapt to the real exposure and movement, keeping subjects and captions clear. No new text.',
    '입자 크기와 빛, 밀도만 참고해 실제 밝기에 맞추고 피사체와 자막을 가리지 마세요. 문구는 추가하지 마세요.',
    '粒の大きさ、光、密度を参考に実際の明るさに合わせ、被写体と字幕を避けてください。文字は追加しません。']
};

export function referenceKind(item) {
  const id = item.presetId || item.id || '';
  if (/^cam-/.test(id)) return 'camera';
  if (/^atmo-/.test(id)) return 'atmosphere';
  if (/^(mockup-|body-)/.test(id) || item.kind === 'frame') return 'device';
  if (/^(cutout-|field-|set-)/.test(id) || item.kind === 'back') return 'background';
  if (/^veil-/.test(id) || ['transition','seam','atlas','mask'].includes(item.kind) || item.treatment==='seam') return 'transition';
  if (['filter','lut','look'].includes(item.kind) || item.treatment==='lut') return 'look';
  if (item.kind === 'speaker' || item.follow) return 'talk';
  return Object.hasOwn(hints,item.category) ? item.category : 'motion';
}
export function styleBrief(item, lang = 0, cue = '') {
  const pick=(...s)=>s[lang] || s[0];
  const id=item.studyId || item.presetId || item.id;
  const title=String(item.label || item.name || item.title || id).replace(/[\r\n\t]+/g,' ').slice(0,160);
  const kind=referenceKind(item);
  return [
    `${REFERENCE_MARK} ${title} · ${id}`,
    pick('這是風格參考，ID 只供查閱。先看示範或以下設計提示，不要直接套用原效果或逐格複製。請在副本中用我的主題、素材和文案重新設計。',
      'Style reference only. Use the ID for lookup, not insertion. Study the preview or cues below; redesign a copy for my subject, media and copy. Do not clone the preset or frames.',
      '스타일 참고용입니다. ID는 조회에만 쓰세요. 미리보기나 아래 단서를 보고 제 주제, 자료, 문구로 사본에서 재구성하세요. 원본 효과를 그대로 적용하거나 복제하지 마세요.',
      'スタイルの参考用です。IDは検索専用です。見本か下の手がかりを読み、私の題材・素材・原稿で複製上に再設計し、元の効果をそのまま適用・複製しないでください。'),
    installed.get(id)||cue, pick(...hints[kind]),
    pick('按畫幅和主體重排，文字如有只用我提供的版本，保留專名、數字及引文。道具、字型和配色可換，示範品牌、數據和座標不沿用。缺必要資料先問，不猜。分層可改，保留原聲及已有字幕，預覽檢查遮擋與可讀性。',
      'Recompose for my aspect ratio and subject. Keep my wording, names, figures and quotes verbatim. Replace props, fonts and colours as needed; never reuse sample branding, values or coordinates. Ask for missing essentials. Keep layers editable, audio and captions intact; preview for occlusion and legibility.',
      '화면 비율에 맞추고 제가 준 문구, 이름, 수치와 인용은 그대로 유지하세요. 소품·서체·색은 바꿀 수 있지만 예시 브랜드나 수치, 좌표는 쓰지 마세요. 필수 정보가 없으면 먼저 물어보세요. 편집 가능한 레이어와 원음, 자막을 유지하고 가독성을 확인하세요.',
      '画角に合わせ、指定文・固有名詞・数字・引用は原文のまま。小物、書体、色は調整し、見本のブランド・数値・座標は流用しません。不足は確認し、編集可能なレイヤーと原音・字幕を保って重なりと可読性を確認してください。')
  ].filter(Boolean).join('\n');
}
