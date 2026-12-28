const panel = ['panel', null, ['成組字', 'Word group', '글자 묶음', '文字のまとまり'], 'anchor'];
const size = ['size', ['字大細', 'Text size', '글자 크기', '文字の大きさ'], 50, 160, 100], shade = ['shade', ['字後陰影', 'Text shadow', '글자 그림자', '文字の影'], 0, 150, 100];
const key = ['key', ['重點字放大', 'Key word growth', '강조 글자 확대', '強調文字の拡大'], 0, 250, 100], accent = ['accent', ['重點字轉字體（0 係唔轉）', 'Key word font change (0 is off)', '강조 글꼴 바꾸기 (0은 끔)', '強調の書体替え（0でなし）'], 0, 300, 100];
const colors = [['字', 'Text', '글자', '文字'], ['重點字', 'Key word', '강조 글자', '強調の文字'], ['陰影', 'Shadow', '그림자', '影']];
export const EDIT_M = {
  'v7-weight-lines': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-step-words': {
    colors, parts: [panel], knobs: [size, key, accent, ['step', ['每級錯開幾多', 'Step distance', '계단 간격', '段のずらし幅'], 0, 200, 100], shade],
  },
  'v7-side-notes': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-key-stay': {
    colors, parts: [panel], knobs: [size, accent, shade],
  },
  'v7-line-build': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-make-way': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-one-word': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-read-along': {
    colors: [colors[0], ['讀到嗰個詞', 'Word being read', '읽는 단어', '読んでいる語'], colors[2]], parts: [panel], knobs: [size, shade],
  },
  'v7-underline': {
    colors: [colors[0], ['底線', 'Underline', '밑줄', '下線'], colors[2]], parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-focus-in': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
  'v7-letter-hop': {
    colors, parts: [panel], knobs: [size, key, accent, shade],
  },
};
