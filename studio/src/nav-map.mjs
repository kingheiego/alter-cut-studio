// 工具入口表：左側工具列、手機底部同全局搜尋共用。次序：繁中、英、韓、日。
// 所有功能都要直接見到，唔准再有「更多」呢類收埋功能嘅入口。cut＝前面加一條分隔線；頁面代號沿用舊版。
export const NAV_GROUPS = [
  { id: 'media', icon: 'Film', label: ['素材', 'Media', '미디어', '素材'], pages: [
    { id: 'media', label: ['我的素材', 'My media', '내 미디어', 'マイ素材'] },
    { id: 'screen', label: ['螢幕錄影', 'Screen', '화면 녹화', '画面録画'] },
  ] },
  { id: 'captions', icon: 'Captions', label: ['字幕', 'Captions', '자막', '字幕'], pages: [
    { id: 'captions', label: ['字幕', 'Captions', '자막', '字幕'] },
  ] },
  { id: 'sound', icon: 'Music', label: ['聲音', 'Sound', '사운드', 'サウンド'], pages: [
    { id: 'music', label: ['音樂', 'Music', '음악', '音楽'] },
    { id: 'audio', label: ['音效', 'SFX', '효과음', '効果音'] },
    { id: 'voice', label: ['旁白', 'Voice-over', '내레이션', 'ナレーション'] },
    { id: 'original', label: ['原聲', 'Clip audio', '원본 소리', '元の音声'] },
  ] },
  { id: 'effects', icon: 'Sparkles', label: ['效果', 'Effects', '효과', '効果'], pages: [
    { id: 'reels', label: ['內建', 'Built in', '기본', '内蔵'] },
    { id: 'stickers', label: ['貼圖', 'Stickers', '스티커', 'ステッカー'] },
    { id: 'extra-packs', label: ['素材包', 'Packs', '팩', 'パック'] },
  ] },
  { id: 'templates', icon: 'Grid', cut: true, label: ['模板', 'Templates', '템플릿', 'ひな形'], tip: ['選一個版型，換上自己的影片', 'Pick a layout and drop in your clips', '레이아웃을 고르고 내 영상으로 교체', '型を選んで自分の動画に差し替え'], pages: [{ id: 'templates', label: ['短片模板', 'Templates', '템플릿', 'テンプレート'] }] },
  { id: 'storyboard', icon: 'Board', label: ['AI 分鏡', 'Storyboard', '스토리보드', '絵コンテ'], tip: ['先看 A／B／C 方案，批准後才剪接', 'Compare A/B/C options before editing', 'A/B/C 안을 보고 승인한 뒤 편집', 'A／B／C 案を確認してから編集'], pages: [{ id: 'storyboard', label: ['AI 分鏡', 'Storyboard', '스토리보드', '絵コンテ'] }] },
  { id: 'deconstruct', icon: 'Compare', label: ['解構影片', 'Breakdown', '영상 분석', '動画分析'], tip: ['拆解參考影片的鏡頭與節奏', 'Break down the shots and pacing of a reference', '참고 영상의 컷과 리듬 분석', '参考動画のカットとテンポを分析'], pages: [{ id: 'deconstruct', label: ['解構影片', 'Deconstruct', '영상 분석', '動画を分析'] }] },
  { id: 'decision', icon: 'Clock', label: ['開頭體檢', 'Hook', '도입 점검', '冒頭確認'], tip: ['檢查頭三秒，並找出最佳鏡頭', 'Check the first 3 seconds and find your best shots', '첫 3초를 점검하고 좋은 컷 찾기', '冒頭 3 秒を確認し、良いカットを探す'], pages: [{ id: 'decision', label: ['開頭體檢', 'Hook check', '도입부 점검', '冒頭チェック'] }] },
  { id: 'brands', icon: 'Star', label: ['品牌庫', 'Brand', '브랜드', 'ブランド'], tip: ['標誌、顏色與字幕樣式存一次就夠', 'Save your logo, colours and caption style once', '로고·색상·자막 스타일을 한 번만 저장', 'ロゴ・色・字幕スタイルを一度だけ保存'], pages: [{ id: 'brands', label: ['品牌庫', 'Brand kit', '브랜드', 'ブランド'] }] },
];
// These command IDs still exist in keyboard search and saved mobile shortcuts.
export const shelfRoute = id => ({transitions:'transition', filters:'look', mockups:'scene'})[id];
export const groupOf = (page) => NAV_GROUPS.find((g) => g.id === page || g.pages.some((q) => q.id === (shelfRoute(page) ? 'reels' : page))) || NAV_GROUPS[0];

// 手機預覽頁底部快捷列。on＝預設顯示，其餘可以喺「調整按鈕」加返。
export const MOBILE_TOOLS = [
  { id: 'add-media', on: 1, icon: 'FilmPlus', accent: true, label: ['加素材', 'Add media', '미디어 추가', '素材追加'], tip: ['瀏覽或從手機加入影片素材', 'Browse or add clips from your phone', '휴대폰에서 영상 추가', 'スマホから動画を追加'] },
  { id: 'captions', on: 1, icon: 'Captions', label: ['字幕', 'Captions', '자막', '字幕'], tip: ['新增、修改及調整字幕', 'Add and edit captions', '자막 추가 및 편집', '字幕の追加と編集'] },
  { id: 'audio', on: 1, icon: 'Music', label: ['聲音', 'Sound', '사운드', 'サウンド'], tip: ['音樂、音效、旁白與原聲', 'Music, SFX, voice-over and clip audio', '음악, 효과음, 내레이션, 원본 소리', '音楽・効果音・ナレーション・元の音声'] },
  { id: 'effects', on: 1, icon: 'Sparkles', label: ['效果', 'Effects', '효과', '効果'], tip: ['標題、貼圖、轉場與濾鏡', 'Titles, stickers, transitions and filters', '제목, 스티커, 전환, 필터', 'タイトル・ステッカー・切り替え・フィルター'] },
  { id: 'split', on: 1, icon: 'Scissors', label: ['分割', 'Split', '분할', '分割'], tip: ['在播放頭位置一分為二', 'Cut in two at the playhead', '재생 위치에서 나누기', '再生位置で 2 つに分ける'] },
  { id: 'mute', on: 1, icon: 'VolumeMute', label: ['靜音', 'Mute', '음소거', 'ミュート'], tip: ['關閉或開啟目前片段的原聲', 'Turn the clip’s own sound off or on', '현재 클립의 원본 소리 끄기·켜기', '選択中のクリップの音を切る・戻す'] },
  { id: 'crop', on: 1, icon: 'Crop', label: ['裁剪', 'Crop', '자르기', '切り抜き'], tip: ['拉邊裁走不要的部分，隨時可以展開', 'Trim the edges. Open it up again any time', '가장자리를 잘라내고 언제든 다시 펼치기', '端を切り取り、いつでも広げ直せます'] },
  { id: 'cutout', on: 1, icon: 'Cutout', label: ['移除背景', 'Cut out', '배경 제거', '背景削除'], tip: ['留低人物，換過背景或加陰影', 'Keep the person, change what is behind, add a shadow', '인물만 남기고 배경 교체·그림자 추가', '人物だけを残し、背景を替えたり影を付けたり'] },
  { id: 'distort', on: 1, icon: 'Distort', label: ['四角變形', 'Distort', '모서리 왜곡', '四隅変形'], tip: ['將文字、圖片或影片貼上牆面和地面', 'Place text, pictures or video on a wall or floor', '글자·이미지·영상을 벽이나 바닥에 붙이기', '文字・画像・動画を壁や床に合わせる'] },
  { id: 'search', on: 1, icon: 'Search', label: ['全部功能', 'All tools', '모든 기능', 'すべての機能'], tip: ['看齊所有功能，或用日常說法搜尋', 'See every tool, or search in plain words', '모든 기능을 보거나 평소 말로 검색', 'すべての機能を見る、普段の言葉で探す'] },
  { id: 'upload-video', icon: 'Upload', label: ['匯入影片', 'Import video', '영상 가져오기', '動画を読み込む'], tip: ['直接開啟手機相簿或檔案', 'Open your photo library or files', '사진 앱이나 파일 열기', '写真またはファイルを開く'] },
  { id: 'rough-cut', icon: 'Wand', label: ['剪走停頓', 'Cut pauses', '무음 제거', '無音カット'], tip: ['自動剪走口播停頓並配上字幕', 'Remove pauses in speech and add captions', '말 사이 공백을 자르고 자막 추가', '話の間を詰めて字幕を付ける'] },
  { id: 'voice', icon: 'Mic', label: ['旁白', 'Voice-over', '내레이션', 'ナレーション'], tip: ['把文字變成旁白', 'Turn text into a voice-over', '글을 내레이션으로 변환', '文字をナレーションに変換'] },
  { id: 'transitions', icon: 'Transition', label: ['轉場', 'Transitions', '전환', '切り替え'], tip: ['鏡頭推拉、閃白與過渡', 'Pushes, flashes and wipes', '밀기, 플래시, 와이프', 'プッシュ・フラッシュ・ワイプ'] },
  { id: 'filters', icon: 'Palette', label: ['濾鏡', 'Filters', '필터', 'フィルター'], tip: ['一按改變整體色調', 'Change the overall look in one tap', '한 번에 전체 색감 변경', '全体の色味をワンタップで変更'] },
  { id: 'packs', icon: 'Package', label: ['素材包', 'Packs', '팩', 'パック'], tip: ['已安裝的標題、遮罩與擴充包', 'Installed titles, mattes and add-ons', '설치한 제목·매트·확장 팩', '追加したタイトル・マット・拡張パック'] },
  { id: 'mockups', icon: 'Smartphone', label: ['裝置', 'Devices', '기기', 'デバイス'], tip: ['手機、電腦外框與氛圍粒子', 'Phone and laptop frames, particles', '휴대폰·노트북 프레임, 입자 효과', 'スマホ・PC フレームと粒子'] },
  { id: 'screen', icon: 'Laptop', label: ['螢幕錄影', 'Screen', '화면 녹화', '画面録画'], tip: ['人像鏡頭、放大與點擊效果', 'Camera bubble, zooms and click effects', '얼굴 카메라, 확대, 클릭 효과', 'カメラ・ズーム・クリック効果'] },
  { id: 'storyboard', icon: 'Grid', label: ['AI 分鏡', 'Storyboard', '스토리보드', '絵コンテ'], tip: ['先看 A／B／C 方案再剪接', 'Compare A/B/C options before editing', 'A/B/C 안을 보고 편집', 'A／B／C 案を見てから編集'] },
  { id: 'decision', icon: 'Sliders', label: ['開頭體檢', 'Hook check', '도입부 점검', '冒頭チェック'], tip: ['檢查頭三秒的吸引力', 'Check how strong the first 3 seconds are', '첫 3초의 힘 점검', '冒頭 3 秒の強さを確認'] },
];
const IDS = MOBILE_TOOLS.map((x) => x.id), OFF = MOBILE_TOOLS.filter((x) => !x.on).map((x) => x.id);
// v2：以前十五粒掣全部排出嚟。未改過排列嘅人直接用新預設；自己排過嘅保留原有設定。
export function normalizeMobileTools(raw) {
  const custom = raw?.v === 2 || raw?.hidden?.length;
  const saved = custom && Array.isArray(raw?.order) ? raw.order.filter((id) => IDS.includes(id)) : [];
  const added = IDS.filter((id) => !saved.includes(id));
  const hidden = custom && Array.isArray(raw?.hidden) ? raw.hidden.filter((id) => IDS.includes(id)) : OFF;
  return { v: 2, order: [...saved, ...added], hidden };
}
