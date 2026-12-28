const rows=`whooshes|氣流掃過|Air whoosh|바람 소리|風切り音|轉場 转场 風吹 sweep swoosh
swipes|滑動|Swipe|스와이프|スワイプ|掃過 滑過 swipe
swishes-and-zips|掠過|Zip|스윽|通過音|划过 掠過 swish zip
reverse-whooshes|反向氣流|Reverse whoosh|역방향 바람|逆再生の風|倒帶 反转 reverse
impacts|衝擊|Impact|충격음|衝撃音|撞擊 撞击 打擊 hit impact
cinematic-hits|電影重擊|Cinematic hit|시네마틱 타격|映画の打撃音|重擊 重击 trailer hit
booms-and-bass|低頻重低音|Bass boom|저음|重低音|低音 bass boom
bounce-spin-zoom|彈跳與變焦|Bounce and zoom|바운스|バウンス|旋轉 弹跳 zoom
appear-and-vanish|出現與消失|Appear and vanish|등장과 소멸|出現と消失|消散 弹入 appear
shape-changes|形狀變換|Morph|형태 변화|形状変化|变形 morph
risers-and-fallers|升降音|Riser and fall|상승과 하강|上昇と下降|上升 下降 riser build
notifications|通知提示|Notification|알림|通知|提示 提醒 铃声 chime success
interface|介面點擊|Interface click|클릭|クリック|按鈕 点击 按键 click button
keyboard|鍵盤打字|Keyboard typing|키보드 타이핑|キーボード入力|键盘 打字 typing typewriter
phone|手機|Phone|전화|電話|来电 鈴聲 ring
digital|數碼故障|Digital glitch|디지털 글리치|デジタルグリッチ|數位 故障 數據 glitch
data|數據|Data|데이터|データ|数据 資料 計數 count
foley|擬音|Foley|폴리|フォーリー|拟音 生活 foley
everyday-props|日常物件|Everyday objects|생활 소품|日用品|道具 紙張 paper
mechanical|機械|Mechanical|기계|機械|机械 金屬 metal
money|金錢|Money|동전|硬貨|金钱 硬幣 coin
time|時鐘|Clock|시계|時計|时间 倒計時 tick
shimmers|閃爍光點|Shimmer|반짝임|きらめき|闪烁 sparkle twinkle
pops|氣泡彈出|Bubble pop|팝|ポップ|气泡 弹出 pop
celebration|慶祝|Celebration|축하|お祝い|庆祝 鼓掌 clap
logo-stings|片頭短音|Logo sting|로고 사운드|ロゴサウンド|片头 標誌 intro
tones|音調|Tone|음색|トーン|音色 音符 tone
writing-and-drawing|書寫繪畫|Writing and drawing|필기|筆記|书写 畫筆 畫線 pencil
commercial-luxury|商業高級感|Commercial luxury|상업 고급 사운드|コマーシャル高級音|商業廣告 高級感 品牌 質感 luxury commercial brand reveal
transition-sfx|短片轉場|Short-form transition|숏폼 전환음|ショート動画切替音|短片轉場 轉場 卡點 氣流 transition cut whoosh
tech-ui|科技 UI 互動|Tech UI interaction|테크 UI 인터랙션|テックUI操作音|科技感 UI 互動 按鈕 彈窗 介面 tech ui click hud
cinema-ambience|影視環境氛圍|Cinematic ambience|시네마틱 앰비언스|映像環境アンビエンス|影視 環境 氛圍 空間 雨聲 風聲 ambience room atmosphere
asmr-foley|解壓與 ASMR 擬音|ASMR & tactile foley|ASMR·폴리|ASMR・フォーリー|解壓 ASMR 擬音 觸感 開箱 敲擊 asmr foley tactile crisp
music|背景音樂|Background music|배경 음악|背景音楽|配樂 配乐 音乐 音樂 音楽 음악 BGM music soundtrack
custom|自訂音訊|Custom sound|사용자 오디오|カスタム音声|自定义 自訂`;
export const groups=Object.fromEntries(rows.split('\n').map(r=>{const [id,...parts]=r.split('|');return [id,parts]}));
export const beds=[
 ['studio-coffee','午後咖啡','Afternoon coffee','오후 커피','午後のコーヒー',84,'輕鬆 木琴 chill relaxed café 카페 カフェ'],
 ['studio-pulse','開箱節拍','Unboxing beat','언박싱 비트','開封ビート',112,'開箱 节拍 電子 upbeat electronic 開封 언박싱'],
 ['studio-drift','夜間漫步','Night walk','밤 산책','夜の散歩',72,'平靜 安靜 舒緩 calm ambient 夜景 잔잔한 静か'],
 ['studio-spark','輕快日誌','Bright diary','경쾌한 일기','軽快な日記',124,'活潑 vlog 明亮 輕快 lively bright 楽しい 경쾌한']
];
export const musicItems=beds.map(([id,...rest])=>({id,names:rest.slice(0,4),name:rest[1],description:rest[5],tags:[rest[5]],bpm:rest[4],category:'music',source:'builtin',duration:16*60/rest[4],filename:id+'.wav',url:'/assets/'+id+'.wav'}));
const mods=[
 ['fast','快速','Fast','빠르게','高速'],['soft','柔和','Soft','부드럽게','ソフト'],['hard','強勁','Hard','강하게','強め'],['medium','中等','Medium','중간','中程度'],['slow','緩慢','Slow','느리게','低速'],['deep','低沉','Deep','깊은','低め'],['light','輕巧','Light','가볍게','軽め'],['long','延長','Long','긴','長め'],['short','短促','Short','짧은','短め'],['bright','明亮','Bright','밝게','明るめ'],['heavy','厚重','Heavy','무겁게','重め'],['click','按下','Click','클릭','クリック'],['door','門扉','Door','문','ドア'],['metal','金屬','Metal','금속','金属'],['coin','硬幣','Coin','동전','コイン'],['error','錯誤','Error','오류','エラー'],['success','成功','Success','성공','成功']
];
export const categoryName=(id,l=0)=>(groups[id]||groups.custom)[l]||id;
export function decorateAudio(items){
 const seq={};return items.map(a=>{
  const index=(seq[a.category]=(seq[a.category]||0)+1);
  const words=(`${a.id} ${a.name}`).toLowerCase().split(/[^a-z]+/);
  const modifiers=mods.filter(m=>words.includes(m[0]));
  const names=a.names||[0,1,2,3].map(l=>l===1?a.name:`${categoryName(a.category,l)}${modifiers.length?' · '+modifiers.map(m=>m[l+1]).join(' '):''} ${String(index).padStart(2,'0')}`);
  const indexText=[...names,...(groups[a.category]||[]),...modifiers.flat(),a.name,a.filename,a.category,a.description,...(a.tags||[]),...(a.use_for||[])].join(' ').normalize('NFKC').toLowerCase();
  return {...a,names,indexText};
 });
}
export const audioMatches=(a,q)=>String(q).normalize('NFKC').toLowerCase().trim().split(/\s+/).every(term=>(a.indexText||'').includes(term));
