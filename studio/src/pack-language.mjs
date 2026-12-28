import {langs} from './i18n.mjs';
// Keep pack/category identity stable. Portable manifests may supply their own
// translated fields; an unknown name remains its original, not a guessed label.
export const localeKey=n=>langs[n]||langs[0];
const rows=`Film Burns|底片漏光|필름 번|フィルムバーン
Dust and Scratches|塵點與刮痕|먼지와 스크래치|ほこりと傷
Film Assets|底片元素|필름 요소|フィルム素材
Film Frames 16x9|16:9 底片片框|16:9 필름 프레임|16:9 フィルム枠
Film Frames 4x3|4:3 底片片框|4:3 필름 프레임|4:3 フィルム枠
Film Frames Vertical 9x16|9:16 直幅片框|9:16 세로 프레임|9:16 縦型フィルム枠
Film Grains|底片顆粒|필름 그레인|フィルム粒子
Film Transitions|底片轉場|필름 전환|フィルムトランジション
Noises|活動噪紋|움직이는 노이즈|動くノイズ
Balloons|氣球|풍선|風船
Blaster|科幻發射聲|블래스터|ブラスター
Book Drops|書本落下|책 낙하|本の落下
Bubble|氣泡|거품|泡
Camera Shots|相機快門|셔터|カメラシャッター
Chains|金屬鏈條|사슬|鎖
Characters Children|兒童人聲|어린이 목소리|子どもの声
Characters Crowd|人群聲|군중|群衆
Characters Female|女聲|여성 음성|女性の声
Characters Male|男聲|남성 음성|男性の声
Cinematic|電影音效|시네마틱|シネマ効果音
Clock|鐘錶|시계|時計
Cloth|布料|천|布
Coins|硬幣|동전|硬貨
Data|數據聲|데이터|データ音
Doors|門扉開關|문|ドア
Errors|錯誤提示|오류음|エラー音
Fire|火焰|불|火
Fireworks|煙花|불꽃놀이|花火
Glitch|故障雜訊|글리치|グリッチ
Horns|鳴號|경적|警笛
Human Eating|進食|먹는 소리|食事音
Ice|冰塊|얼음|氷
Keyboard|鍵盤|키보드|キーボード
Leather|皮革|가죽|革
Markers|記號筆|마커|マーカー
Mouse|滑鼠|마우스|マウス
Notification|通知聲|알림음|通知音
Package Drops|包裹落地|상자 낙하|荷物の落下
Paper|紙張|종이|紙
Pencils|鉛筆|연필|鉛筆
Pens|原子筆|펜|ペン
Pops|彈出聲|팝 소리|ポップ音
Realistic Ambience|環境實景聲|현장 환경음|環境音
Snow|雪地|눈|雪
Tear|撕裂|찢는 소리|破れる音
Toilet|洗手間|화장실|トイレ
UI Clicks|介面點擊|UI 클릭|UIクリック
Water|水聲|물소리|水音
Whooshes|掠過聲|휙 소리|風切り音
Zip|拉鏈|지퍼|ファスナー`;
const dict=Object.fromEntries(rows.split('\n').map(x=>{const [en,zh,ko,ja]=x.split('|');return [en,[zh,en,ko,ja]]}));
export function catName(c,lang=0){return (c?.names?.[localeKey(lang)]||dict[c?.name||c]?.[lang]||c?.name||(c==null?'':String(c)))}
const packs={'alter-cut-film-lab':['舊底片工房','Film Lab','필름 공방','フィルム工房'],'alter-cut-film-noise':['活動噪紋','Film Noise','필름 노이즈','フィルムノイズ'],'alter-cut-sound-lab':['音效工房','Sound Lab','효과음 공방','効果音工房']};
export function packName(p,lang=0){return p.names?.[localeKey(lang)]||(packs[p.id]?'Alter Cut · '+packs[p.id][lang]:p.name)}
const film=[['dust-and-scratches','塵點與刮痕','Dust & Scratches','먼지와 스크래치','ほこりと傷'],['film-transition','底片轉場','Film transition','필름 전환','フィルムトランジション'],['film-burns','漏光','Film burn','필름 번','フィルムバーン'],['film-assets','底片元素','Film element','필름 요소','フィルム素材'],['film-grain','底片顆粒','Film grain','필름 그레인','フィルム粒子'],['film-frame','片框','Film frame','필름 프레임','フィルム枠'],['film-perfs','齒孔','Film perforations','필름 천공','パーフォレーション'],['noise','活動噪紋','Film noise','필름 노이즈','フィルムノイズ']];
export function itemName(e,lang=0){
 const supplied=e.names?.[localeKey(lang)];if(supplied)return supplied;
 const f=film.find(f=>e.key.startsWith(f[0]+'-'));if(f){const vals=e.key.slice(f[0].length+1).replaceAll('vertical',['直幅','vertical','세로','縦'][lang]).replaceAll('-',' ');return f[lang+1]+' '+vals}
 if(e.kind==='sound'&&dict[e.category]){let source=e.name.replaceAll('_',' ');return lang===1?source:`${catName(e.category,lang)} · ${source}`}
 return e.name;
}
export function installGuide(folder,lang=0){
 const target=folder.trim()?JSON.stringify(folder.trim()):['我提供的素材包','the pack I provide','내가 제공한 팩','私が提供した素材パック'][lang];
 return [
 `請幫我加入 ${target}。如是 ZIP，先列出包內檔案，安全解壓到我指定的永久資料夾（本機或私人 NAS）；不要覆蓋既有版本、執行包內腳本或刪除原檔。找到 altercut-pack.json 後，用 altercut_install_pack_folder，folder 傳該資料夾的絕對路徑。回報包名、版本、每類就緒及預期數量，再用 altercut_search_pack_assets 以一款素材名稱讀回 ID 和用法。只登記素材；不要改我的時間軸。沒有路徑先問我。`,
 `Add ${target}. If it is a ZIP, inspect it and safely extract into my chosen permanent local or NAS directory. Do not overwrite existing versions, execute scripts, delete originals or edit my timeline. Find altercut-pack.json and call altercut_install_pack_folder with its parent directory's absolute path as folder. Report name, version and ready/expected totals by category, then look up one item with altercut_search_pack_assets to verify its ID and recipe. Ask for the location if missing.`,
 `${target}을 추가해 주세요. ZIP은 먼저 내용을 확인하고 내가 지정한 로컬 또는 NAS 폴더에 안전하게 해제하세요. 기존 버전 덮어쓰기, 스크립트 실행, 원본 삭제, 타임라인 수정은 하지 마세요. altercut-pack.json의 상위 폴더 절대 경로를 folder로 altercut_install_pack_folder에 전달하세요. 이름·버전·분류별 수량을 보고하고 altercut_search_pack_assets로 항목 하나의 ID와 사용법을 확인하세요. 경로가 없으면 먼저 물어보세요.`,
 `${target} を追加してください。ZIP の内容を確認し、指定したローカルまたは NAS の保存先に安全に展開してください。既存版の上書き、スクリプトの実行、原本削除、タイムラインの変更は不要です。altercut-pack.json の親ディレクトリの絶対パスを folder として altercut_install_pack_folder を実行し、名前、版、分類別の使用可能数と予定数を報告してください。altercut_search_pack_assets で項目を一つ検索し ID と使い方を確認してください。場所が不明なら先に質問してください。`][lang];
}
