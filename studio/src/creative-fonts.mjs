import { V7_FONTS } from './font-library-v7.mjs';
import { missingGlyphs, FONT_COVERAGE } from './font-coverage.mjs';
// Upstream releases repackaged as WOFF2 (compression only; same glyphs and metrics). License text and pinned sources: public/type/LICENSES.txt
const files = {
  "pen": "luoyan.woff2",
  "note": "JasonHandwriting3.woff2",
  "cut": "JasonHandwriting4.woff2",
  "bubble": "pop.woff2",
  "round": "huninn.woff2",
  "ink": "caveat.woff2",
  "script": "pacifico.woff2",
  "puff": "rubikbubbles.woff2",
  "rush": "fugazone.woff2",
  "iansui": "iansui.woff2",
  "cubic11": "cubic11.woff2",
  "zenmaru": "zenmaru.woff2",
  "zenkaku": "zenkaku.woff2",
  "delagothic": "delagothic.woff2",
  "mochiypop": "mochiypop.woff2",
  "yuseimagic": "yuseimagic.woff2",
  "kleeone": "kleeone.woff2",
  "shippori": "shippori.woff2",
  "kaisei": "kaisei.woff2",
  "rampart": "rampart.woff2",
  "wenkaitc": "wenkaitc.woff2",
  "inter": "inter.woff2",
  "jakarta": "jakarta.woff2",
  "spacegrotesk": "spacegrotesk.woff2",
  "outfit": "outfit.woff2",
  "sora": "sora.woff2",
  "bricolage": "bricolage.woff2",
  "syne": "syne.woff2",
  "bebas": "bebas.woff2",
  "anton": "anton.woff2",
  "oswald": "oswald.woff2",
  "archivoblack": "archivoblack.woff2",
  "bangers": "bangers.woff2",
  "righteous": "righteous.woff2",
  "pressstart": "pressstart.woff2",
  "silkscreen": "silkscreen.woff2",
  "playfair": "playfair.woff2",
  "cormorant": "cormorant.woff2",
  "dmserif": "dmserif.woff2",
  "cinzel": "cinzel.woff2",
  "abril": "abril.woff2",
  "fraunces": "fraunces.woff2",
  "lora": "lora.woff2",
  "jetbrains": "jetbrains.woff2",
  "firacode": "firacode.woff2",
  "spacemono": "spacemono.woff2",
  "ibmplexmono": "ibmplexmono.woff2",
  "specialelite": "specialelite.woff2",
  "permanent": "permanent.woff2",
  "dancing": "dancing.woff2",
  "satisfy": "satisfy.woff2",
  "shadows": "shadows.woff2",
  "notosanstc": "notosanstc.woff2",
  "notoseriftc": "notoseriftc.woff2",
  // v6.10.0 新增 28 款商用安全開源字體（總計 82 款）
  "yujisyuku": "yujisyuku.woff2",
  "yujiboku": "yujiboku.woff2",
  "kaiseiharuno": "kaiseiharuno.woff2",
  "kaiseiopti": "kaiseiopti.woff2",
  "zenoldmincho": "zenoldmincho.woff2",
  "zenkurenaido": "zenkurenaido.woff2",
  "hachimaru": "hachimaru.woff2",
  "pottaone": "pottaone.woff2",
  "rocknroll": "rocknroll.woff2",
  "reggaeone": "reggaeone.woff2",
  "dotgothic16": "dotgothic16.woff2",
  "kiwimaru": "kiwimaru.woff2",
  "bodonimoda": "bodonimoda.woff2",
  "italiana": "italiana.woff2",
  "prata": "prata.woff2",
  "unbounded": "unbounded.woff2",
  "climatecrisis": "climatecrisis.woff2",
  "leaguegothic": "leaguegothic.woff2",
  "monoton": "monoton.woff2",
  "rubikmono": "rubikmono.woff2",
  "staatliches": "staatliches.woff2",
  "sacramento": "sacramento.woff2",
  "kaushan": "kaushan.woff2",
  "rocksalt": "rocksalt.woff2",
  "majormono": "majormono.woff2",
  "vt323": "vt323.woff2",
  "audiowide": "audiowide.woff2",
  "cinzeldeco": "cinzeldeco.woff2",
  // v6.11.0 新增 50 款商用安全字體（總計 132 款實裝字體）
  "yujimai": "yujimai.woff2",
  "zenmarugothicb": "zenmarugothicb.woff2",
  "zenantique": "zenantique.woff2",
  "zenantiquesoft": "zenantiquesoft.woff2",
  "shipporiminchob1": "shipporiminchob1.woff2",
  "bizudpgothic": "bizudpgothic.woff2",
  "bizudpmincho": "bizudpmincho.woff2",
  "trainone": "trainone.woff2",
  "stick": "stick.woff2",
  "newtegomin": "newtegomin.woff2",
  "kosugimaru": "kosugimaru.woff2",
  "sawarabimincho": "sawarabimincho.woff2",
  "mplusrounded": "mplusrounded.woff2",
  "mplus1p": "mplus1p.woff2",
  "lxgwwenkaitc": "lxgwwenkaitc.woff2",
  "cactusclassical": "cactusclassical.woff2",
  "chocolatesans": "chocolatesans.woff2",
  "archivo": "archivo.woff2",
  "barlowcondensed": "barlowcondensed.woff2",
  "bebasneue": "bebasneue.woff2",
  "blackops": "blackops.woff2",
  "bungee": "bungee.woff2",
  "bungeeshade": "bungeeshade.woff2",
  "chivo": "chivo.woff2",
  "comfortaa": "comfortaa.woff2",
  "crimsonpro": "crimsonpro.woff2",
  "ebgaramond": "ebgaramond.woff2",
  "fjallaone": "fjallaone.woff2",
  "gloriahallelujah": "gloriahallelujah.woff2",
  "greatvibes": "greatvibes.woff2",
  "indieflower": "indieflower.woff2",
  "josefinsans": "josefinsans.woff2",
  "kanit": "kanit.woff2",
  "lobster": "lobster.woff2",
  "marcellus": "marcellus.woff2",
  "montserrat": "montserrat.woff2",
  "orbitron": "orbitron.woff2",
  "patrickhand": "patrickhand.woff2",
  "playball": "playball.woff2",
  "poiretone": "poiretone.woff2",
  "poppins": "poppins.woff2",
  "quicksand": "quicksand.woff2",
  "raleway": "raleway.woff2",
  "rubik": "rubik.woff2",
  "russoone": "russoone.woff2",
  "shrikhand": "shrikhand.woff2",
  "teko": "teko.woff2",
  "yesevaone": "yesevaone.woff2",
  "luckiestguy": "luckiestguy.woff2",
  "dmsans": "dmsans.woff2"
};
for (const f of V7_FONTS) files[f.id] = f.file;
export const typeLabels = {
  "pen": "辰宇落雁體 · 細筆",
  "note": "清松手寫 3 · 呆萌",
  "cut": "清松手寫 4 · POP",
  "bubble": "大波浪圓體 · 粗體",
  "round": "jf open 粉圓",
  "ink": "Caveat ＋ 落雁",
  "script": "Pacifico ＋ 清松 3",
  "puff": "Rubik Bubbles ＋ 大波浪",
  "rush": "Fugaz One ＋ 清松 4",
  "iansui": "芫荽 Iansui · 硬筆楷書",
  "cubic11": "俐方體 11 · 復古像素",
  "zenmaru": "Zen Maru · 溫潤圓體",
  "zenkaku": "Zen Kaku · 俐落角黑",
  "delagothic": "Dela Gothic · 極粗海報",
  "mochiypop": "Mochiy Pop · 活力卡通",
  "yuseimagic": "Yusei Magic · 馬克筆",
  "kleeone": "Klee One · 教科書手寫",
  "shippori": "Shippori · 電影明朝",
  "kaisei": "Kaisei Decol · 優雅襯線",
  "rampart": "Rampart One · 立體陰影",
  "wenkaitc": "霞鶩文楷 TC · 文藝手書",
  "inter": "Inter · 俐落無襯線",
  "jakarta": "Plus Jakarta · 商業品牌",
  "spacegrotesk": "Space Grotesk · 科技感",
  "outfit": "Outfit · 圓潤幾何",
  "sora": "Sora · 未來視覺",
  "bricolage": "Bricolage · 設計個性",
  "syne": "Syne · 先鋒潮流",
  "bebas": "Bebas Neue · 電影海報",
  "anton": "Anton · 極粗衝擊",
  "oswald": "Oswald · 窄身標題",
  "archivoblack": "Archivo Black · 重磅",
  "bangers": "Bangers · 漫畫爆發",
  "righteous": "Righteous · 復古未來",
  "pressstart": "Press Start 2P · 街機",
  "silkscreen": "Silkscreen · 點陣",
  "playfair": "Playfair Display · 時尚",
  "cormorant": "Cormorant · 奢華優雅",
  "dmserif": "DM Serif · 雜誌封面",
  "cinzel": "Cinzel · 史詩電影",
  "abril": "Abril Fatface · 復古粗襯線",
  "fraunces": "Fraunces · 柔美襯線",
  "lora": "Lora · 經典閱讀",
  "jetbrains": "JetBrains Mono · 工程",
  "firacode": "Fira Code · 等寬",
  "spacemono": "Space Mono · 數據",
  "ibmplexmono": "IBM Plex Mono · 紀錄片",
  "specialelite": "Special Elite · 打字機",
  "permanent": "Permanent Marker · 塗鴉",
  "dancing": "Dancing Script · 浪漫",
  "satisfy": "Satisfy · 復古簽名",
  "shadows": "Shadows · 隨筆手寫",
  "notosanstc": "思源黑體 TC · 現代標準",
  "notoseriftc": "思源宋體 TC · 人文雜誌"
};
export const FONT_CATEGORIES = [
  '全部','中文黑體／宋體','中文圓體／海報','中文手寫','英文無襯線','英文襯線／雜誌','英文海報／個性','等寬／科技','英文手寫'
];
export const fontMeta = [
  {
    "id": "pen",
    "file": "luoyan.woff2",
    "label": "辰宇落雁體 · 細筆",
    "group": "中文手寫",
    "lang": "zh",
    "sample": "手寫落雁"
  },
  {
    "id": "note",
    "file": "JasonHandwriting3.woff2",
    "label": "清松手寫 3 · 呆萌",
    "group": "中文手寫",
    "lang": "zh",
    "sample": "日常筆記"
  },
  {
    "id": "cut",
    "file": "JasonHandwriting4.woff2",
    "label": "清松手寫 4 · POP",
    "group": "中文手寫",
    "lang": "zh",
    "sample": "活潑字幕"
  },
  {
    "id": "bubble",
    "file": "pop.woff2",
    "label": "大波浪圓體 · 粗體",
    "group": "中文圓體／海報",
    "lang": "zh",
    "sample": "醒目標題"
  },
  {
    "id": "round",
    "file": "huninn.woff2",
    "label": "jf open 粉圓",
    "group": "中文圓體／海報",
    "lang": "zh",
    "sample": "溫潤圓體"
  },
  {
    "id": "ink",
    "file": "caveat.woff2",
    "label": "Caveat ＋ 落雁",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Hand Note"
  },
  {
    "id": "script",
    "file": "pacifico.woff2",
    "label": "Pacifico ＋ 清松 3",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Sunny Day"
  },
  {
    "id": "puff",
    "file": "rubikbubbles.woff2",
    "label": "Rubik Bubbles ＋ 大波浪",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "BUBBLE"
  },
  {
    "id": "rush",
    "file": "fugazone.woff2",
    "label": "Fugaz One ＋ 清松 4",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "SPEED"
  },
  {
    "id": "iansui",
    "file": "iansui.woff2",
    "label": "芫荽 Iansui · 硬筆楷書",
    "group": "中文圓體／海報",
    "lang": "zh",
    "sample": "影像敘事"
  },
  {
    "id": "cubic11",
    "file": "cubic11.woff2",
    "label": "俐方體 11 · 復古像素",
    "group": "中文圓體／海報",
    "lang": "zh",
    "sample": "像素復古"
  },
  {
    "id": "zenmaru",
    "file": "zenmaru.woff2",
    "label": "Zen Maru · 溫潤圓體",
    "group": "中文圓體／海報",
    "lang": "ja",
    "sample": "優しい映像"
  },
  {
    "id": "zenkaku",
    "file": "zenkaku.woff2",
    "label": "Zen Kaku · 俐落角黑",
    "group": "中文黑體／宋體",
    "lang": "ja",
    "sample": "洗練された黒"
  },
  {
    "id": "delagothic",
    "file": "delagothic.woff2",
    "label": "Dela Gothic · 極粗海報",
    "group": "中文圓體／海報",
    "lang": "ja",
    "sample": "衝撃見出し"
  },
  {
    "id": "mochiypop",
    "file": "mochiypop.woff2",
    "label": "Mochiy Pop · 活力卡通",
    "group": "中文圓體／海報",
    "lang": "ja",
    "sample": "ポップ動画"
  },
  {
    "id": "yuseimagic",
    "file": "yuseimagic.woff2",
    "label": "Yusei Magic · 馬克筆",
    "group": "中文手寫",
    "lang": "ja",
    "sample": "手書きメモ"
  },
  {
    "id": "kleeone",
    "file": "kleeone.woff2",
    "label": "Klee One · 教科書手寫",
    "group": "中文手寫",
    "lang": "ja",
    "sample": "物語の記録"
  },
  {
    "id": "shippori",
    "file": "shippori.woff2",
    "label": "Shippori · 電影明朝",
    "group": "中文黑體／宋體",
    "lang": "ja",
    "sample": "静謐な余韻"
  },
  {
    "id": "kaisei",
    "file": "kaisei.woff2",
    "label": "Kaisei Decol · 優雅襯線",
    "group": "中文黑體／宋體",
    "lang": "ja",
    "sample": "華やかな扉"
  },
  {
    "id": "rampart",
    "file": "rampart.woff2",
    "label": "Rampart One · 立體陰影",
    "group": "中文圓體／海報",
    "lang": "ja",
    "sample": "立体ロゴ"
  },
  {
    "id": "wenkaitc",
    "file": "wenkaitc.woff2",
    "label": "霞鶩文楷 TC · 文藝手書",
    "group": "中文手寫",
    "lang": "zh",
    "sample": "文藝散文氣息"
  },
  {
    "id": "inter",
    "file": "inter.woff2",
    "label": "Inter · 俐落無襯線",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Clean Editorial"
  },
  {
    "id": "jakarta",
    "file": "jakarta.woff2",
    "label": "Plus Jakarta · 商業品牌",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Brand Studio"
  },
  {
    "id": "spacegrotesk",
    "file": "spacegrotesk.woff2",
    "label": "Space Grotesk · 科技感",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Future Tech"
  },
  {
    "id": "outfit",
    "file": "outfit.woff2",
    "label": "Outfit · 圓潤幾何",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Modern Reel"
  },
  {
    "id": "sora",
    "file": "sora.woff2",
    "label": "Sora · 未來視覺",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Next Gen"
  },
  {
    "id": "bricolage",
    "file": "bricolage.woff2",
    "label": "Bricolage · 設計個性",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "Bold Craft"
  },
  {
    "id": "syne",
    "file": "syne.woff2",
    "label": "Syne · 先鋒潮流",
    "group": "英文無襯線",
    "lang": "en",
    "sample": "AVANT GARDE"
  },
  {
    "id": "bebas",
    "file": "bebas.woff2",
    "label": "Bebas Neue · 電影海報",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "CINEMA TITLE"
  },
  {
    "id": "anton",
    "file": "anton.woff2",
    "label": "Anton · 極粗衝擊",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "BIG IMPACT"
  },
  {
    "id": "oswald",
    "file": "oswald.woff2",
    "label": "Oswald · 窄身標題",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "HEADLINE"
  },
  {
    "id": "archivoblack",
    "file": "archivoblack.woff2",
    "label": "Archivo Black · 重磅",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "BREAKING"
  },
  {
    "id": "bangers",
    "file": "bangers.woff2",
    "label": "Bangers · 漫畫爆發",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "BOOM POW!"
  },
  {
    "id": "righteous",
    "file": "righteous.woff2",
    "label": "Righteous · 復古未來",
    "group": "英文海報／個性",
    "lang": "en",
    "sample": "RETRO WAVE"
  },
  {
    "id": "pressstart",
    "file": "pressstart.woff2",
    "label": "Press Start 2P · 街機",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "LEVEL UP"
  },
  {
    "id": "silkscreen",
    "file": "silkscreen.woff2",
    "label": "Silkscreen · 點陣",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "PIXEL UI"
  },
  {
    "id": "playfair",
    "file": "playfair.woff2",
    "label": "Playfair Display · 時尚",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Editorial"
  },
  {
    "id": "cormorant",
    "file": "cormorant.woff2",
    "label": "Cormorant · 奢華優雅",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Luxury Film"
  },
  {
    "id": "dmserif",
    "file": "dmserif.woff2",
    "label": "DM Serif · 雜誌封面",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Cover Story"
  },
  {
    "id": "cinzel",
    "file": "cinzel.woff2",
    "label": "Cinzel · 史詩電影",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "EPIC SAGA"
  },
  {
    "id": "abril",
    "file": "abril.woff2",
    "label": "Abril Fatface · 復古粗襯線",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Evening Mood"
  },
  {
    "id": "fraunces",
    "file": "fraunces.woff2",
    "label": "Fraunces · 柔美襯線",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Warm Story"
  },
  {
    "id": "lora",
    "file": "lora.woff2",
    "label": "Lora · 經典閱讀",
    "group": "英文襯線／雜誌",
    "lang": "en",
    "sample": "Novel Quote"
  },
  {
    "id": "jetbrains",
    "file": "jetbrains.woff2",
    "label": "JetBrains Mono · 工程",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "CODE 2026"
  },
  {
    "id": "firacode",
    "file": "firacode.woff2",
    "label": "Fira Code · 等寬",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "DEV LOG"
  },
  {
    "id": "spacemono",
    "file": "spacemono.woff2",
    "label": "Space Mono · 數據",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "DATA 01"
  },
  {
    "id": "ibmplexmono",
    "file": "ibmplexmono.woff2",
    "label": "IBM Plex Mono · 紀錄片",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "TIME 00:15"
  },
  {
    "id": "specialelite",
    "file": "specialelite.woff2",
    "label": "Special Elite · 打字機",
    "group": "等寬／科技",
    "lang": "en",
    "sample": "CASE #04"
  },
  {
    "id": "permanent",
    "file": "permanent.woff2",
    "label": "Permanent Marker · 塗鴉",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Street Vibe"
  },
  {
    "id": "dancing",
    "file": "dancing.woff2",
    "label": "Dancing Script · 浪漫",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Love Notes"
  },
  {
    "id": "satisfy",
    "file": "satisfy.woff2",
    "label": "Satisfy · 復古簽名",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Signature"
  },
  {
    "id": "shadows",
    "file": "shadows.woff2",
    "label": "Shadows · 隨筆手寫",
    "group": "英文手寫",
    "lang": "en",
    "sample": "Daily Vlog"
  },
  {
    "id": "notosanstc",
    "file": "notosanstc.woff2",
    "label": "思源黑體 TC · 現代標準",
    "group": "中文黑體／宋體",
    "lang": "zh",
    "sample": "現代清晰黑體"
  },
  {
    "id": "notoseriftc",
    "file": "notoseriftc.woff2",
    "label": "思源宋體 TC · 人文雜誌",
    "group": "中文黑體／宋體",
    "lang": "zh",
    "sample": "電影人文宋體"
  },
  {"id":"yujisyuku","file":"yujisyuku.woff2","label":"柚子書法 · 典雅毛筆","group":"中文書法／毛筆","lang":"zh","sample":"行雲流水書法"},
  {"id":"yujiboku","file":"yujiboku.woff2","label":"柚子粗墨 · 豪邁書道","group":"中文書法／毛筆","lang":"zh","sample":"大氣磅礴墨韻"},
  {"id":"kaiseiharuno","file":"kaiseiharuno.woff2","label":"解星春野 · 古風明朝","group":"日系雜誌明體","lang":"zh","sample":"古風詩意物語"},
  {"id":"kaiseiopti","file":"kaiseiopti.woff2","label":"解星優雅 · 精品襯線","group":"日系雜誌明體","lang":"zh","sample":"優雅雜誌封面"},
  {"id":"zenoldmincho","file":"zenoldmincho.woff2","label":"禪意明朝 · 經典書卷","group":"日系雜誌明體","lang":"zh","sample":"靜謐電影序章"},
  {"id":"zenkurenaido","file":"zenkurenaido.woff2","label":"禪意紅 · 溫柔手寫","group":"中文手寫／圓體","lang":"zh","sample":"日常手寫筆記"},
  {"id":"hachimaru","file":"hachimaru.woff2","label":"八丸手繪 · 可愛泡泡","group":"中文手寫／圓體","lang":"zh","sample":"可愛探店日常"},
  {"id":"pottaone","file":"pottaone.woff2","label":"圓胖招牌 · 趣味海報","group":"中文海報粗體","lang":"zh","sample":"爆款吸睛大字"},
  {"id":"rocknroll","file":"rocknroll.woff2","label":"搖滾街頭 · 漫畫衝擊","group":"中文海報粗體","lang":"zh","sample":"高能反轉瞬間"},
  {"id":"reggaeone","file":"reggaeone.woff2","label":"雷鬼潮流 · 鋒利張力","group":"中文海報粗體","lang":"zh","sample":"潮流態度宣言"},
  {"id":"dotgothic16","file":"dotgothic16.woff2","label":"點陣黑體 · 復古像素","group":"像素／復古字體","lang":"zh","sample":"復古電玩時代"},
  {"id":"kiwimaru","file":"kiwimaru.woff2","label":"奇異果圓體 · 清新柔和","group":"中文手寫／圓體","lang":"zh","sample":"週末慢活提案"},
  {"id":"bodonimoda","file":"bodonimoda.woff2","label":"Bodoni Moda · 時尚雜誌","group":"英文時尚襯線","lang":"en","sample":"STREET EDIT"},
  {"id":"italiana","file":"italiana.woff2","label":"Italiana · 極細奢華","group":"英文時尚襯線","lang":"en","sample":"ATELIER"},
  {"id":"prata","file":"prata.woff2","label":"Prata · 古典電影襯線","group":"英文時尚襯線","lang":"en","sample":"CINEMA 35"},
  {"id":"unbounded","file":"unbounded.woff2","label":"Unbounded · 前衛寬體","group":"英文海報展示","lang":"en","sample":"FUTURE LAB"},
  {"id":"climatecrisis","file":"climatecrisis.woff2","label":"Climate Crisis · 超粗潮牌","group":"英文海報展示","lang":"en","sample":"BOLD DROP"},
  {"id":"leaguegothic","file":"leaguegothic.woff2","label":"League Gothic · 電影窄體","group":"英文海報展示","lang":"en","sample":"THE STORY"},
  {"id":"monoton","file":"monoton.woff2","label":"Monoton · 霓虹雙線","group":"霓虹／復古字體","lang":"en","sample":"NEON NIGHT"},
  {"id":"rubikmono","file":"rubikmono.woff2","label":"Rubik Mono · 積木標題","group":"英文海報展示","lang":"en","sample":"TOP PICKS"},
  {"id":"staatliches","file":"staatliches.woff2","label":"Staatliches · 包浩斯海報","group":"英文海報展示","lang":"en","sample":"ISSUE 2026"},
  {"id":"sacramento","file":"sacramento.woff2","label":"Sacramento · 優雅簽名","group":"英文手寫","lang":"en","sample":"Signature"},
  {"id":"kaushan","file":"kaushan.woff2","label":"Kaushan Script · 刷筆活力","group":"英文手寫","lang":"en","sample":"Creator Life"},
  {"id":"rocksalt","file":"rocksalt.woff2","label":"Rock Salt · 粗獷馬克筆","group":"英文手寫","lang":"en","sample":"STREET ART"},
  {"id":"majormono","file":"majormono.woff2","label":"Major Mono · 幾何等寬","group":"等寬／科技","lang":"en","sample":"SYS 2026"},
  {"id":"vt323","file":"vt323.woff2","label":"VT323 · 終端像素","group":"像素／復古字體","lang":"en","sample":"BOOT_SEQ"},
  {"id":"audiowide","file":"audiowide.woff2","label":"Audiowide · 賽博寬字","group":"等寬／科技","lang":"en","sample":"CYBER 808"},
  {"id":"cinzeldeco","file":"cinzeldeco.woff2","label":"Cinzel Deco · 史詩雕花","group":"英文時尚襯線","lang":"en","sample":"CHAPTER I"},
  {"id":"yujimai","file":"yujimai.woff2","label":"柚子舞書 · 飄逸行書","group":"中文書法／毛筆","lang":"zh","sample":"光影行雲流水"},
  {"id":"zenmarugothicb","file":"zenmarugothicb.woff2","label":"禪意圓黑 · 厚實可愛","group":"中文手寫／圓體","lang":"zh","sample":"元氣探店日常"},
  {"id":"zenantique","file":"zenantique.woff2","label":"禪意古籍 · 復古鉛字","group":"日系雜誌明體","lang":"zh","sample":"復古電影誌"},
  {"id":"zenantiquesoft","file":"zenantiquesoft.woff2","label":"禪意柔古 · 溫潤書卷","group":"日系雜誌明體","lang":"zh","sample":"質感生活美學"},
  {"id":"shipporiminchob1","file":"shipporiminchob1.woff2","label":"Shippori B1 · 電影粗明","group":"日系雜誌明體","lang":"zh","sample":"年度精選篇章"},
  {"id":"bizudpgothic","file":"bizudpgothic.woff2","label":"BIZ UDP 黑體 · 簡報極清","group":"中文黑體／宋體","lang":"zh","sample":"高效商業簡報"},
  {"id":"bizudpmincho","file":"bizudpmincho.woff2","label":"BIZ UDP 明朝 · 商務雜誌","group":"中文黑體／宋體","lang":"zh","sample":"深度人物專欄"},
  {"id":"trainone","file":"trainone.woff2","label":"Train One · 雙線立體海報","group":"中文海報粗體","lang":"zh","sample":"視覺衝擊大字"},
  {"id":"stick","file":"stick.woff2","label":"Stick · 直線趣味風格","group":"中文手寫／圓體","lang":"zh","sample":"輕鬆短影音"},
  {"id":"newtegomin","file":"newtegomin.woff2","label":"New Tegomin · 書信手寫","group":"中文手寫／圓體","lang":"zh","sample":"寫給未來的你"},
  {"id":"kosugimaru","file":"kosugimaru.woff2","label":"小杉圓體 · 日系清新","group":"中文手寫／圓體","lang":"zh","sample":"週末慢活計畫"},
  {"id":"sawarabimincho","file":"sawarabimincho.woff2","label":"早蕨明朝 · 清麗散文","group":"日系雜誌明體","lang":"zh","sample":"清晨城市散步"},
  {"id":"mplusrounded","file":"mplusrounded.woff2","label":"M PLUS 圓體 · 極粗醒目","group":"中文海報粗體","lang":"zh","sample":"三個核心秘訣"},
  {"id":"mplus1p","file":"mplus1p.woff2","label":"M PLUS 1p · 超粗現代黑","group":"中文海報粗體","lang":"zh","sample":"爆款留存公式"},
  {"id":"lxgwwenkaitc","file":"lxgwwenkaitc.woff2","label":"霞鶩文楷粗體 · 精裝書感","group":"中文手寫／圓體","lang":"zh","sample":"職人創作筆記"},
  {"id":"cactusclassical","file":"cactusclassical.woff2","label":"仙人掌古典明朝 · 台港雜誌","group":"中文黑體／宋體","lang":"zh","sample":"優雅人文雜誌"},
  {"id":"chocolatesans","file":"chocolatesans.woff2","label":"巧克力經典黑 · 港台現代","group":"中文黑體／宋體","lang":"zh","sample":"俐落現代標題"},
  {"id":"archivo","file":"archivo.woff2","label":"Archivo · 報紙頭條黑","group":"英文海報展示","lang":"en","sample":"HEADLINE"},
  {"id":"barlowcondensed","file":"barlowcondensed.woff2","label":"Barlow Condensed · 電影窄黑","group":"英文海報展示","lang":"en","sample":"TRAILER 2026"},
  {"id":"bebasneue","file":"bebasneue.woff2","label":"Big Shoulders · 修長海報","group":"英文海報展示","lang":"en","sample":"DIRECTOR CUT"},
  {"id":"blackops","file":"blackops.woff2","label":"Black Ops · 軍事模版","group":"英文海報展示","lang":"en","sample":"MISSION 01"},
  {"id":"bungee","file":"bungee.woff2","label":"Bungee · 都市霓虹招牌","group":"霓虹／復古字體","lang":"en","sample":"NIGHT SIGN"},
  {"id":"bungeeshade","file":"bungeeshade.woff2","label":"Bungee Shade · 3D陰影","group":"霓虹／復古字體","lang":"en","sample":"3D POP"},
  {"id":"chivo","file":"chivo.woff2","label":"Chivo Black · 銳利商務","group":"英文現代無襯線","lang":"en","sample":"GROWTH LAB"},
  {"id":"comfortaa","file":"comfortaa.woff2","label":"Comfortaa · 幾何圓潤","group":"英文現代無襯線","lang":"en","sample":"soft minimal"},
  {"id":"crimsonpro","file":"crimsonpro.woff2","label":"Crimson Pro · 古典文學","group":"英文時尚襯線","lang":"en","sample":"Editorial"},
  {"id":"ebgaramond","file":"ebgaramond.woff2","label":"EB Garamond · 歐式經典","group":"英文時尚襯線","lang":"en","sample":"Classic Film"},
  {"id":"fjallaone","file":"fjallaone.woff2","label":"Fjalla One · 北歐海報","group":"英文海報展示","lang":"en","sample":"NORDIC EDIT"},
  {"id":"gloriahallelujah","file":"gloriahallelujah.woff2","label":"Gloria · 手繪塗鴉","group":"英文手寫","lang":"en","sample":"Fun Notes!"},
  {"id":"greatvibes","file":"greatvibes.woff2","label":"Great Vibes · 浪漫花體","group":"英文手寫","lang":"en","sample":"Golden Hour"},
  {"id":"indieflower","file":"indieflower.woff2","label":"Indie Flower · 輕鬆日記","group":"英文手寫","lang":"en","sample":"My Travel Log"},
  {"id":"josefinsans","file":"josefinsans.woff2","label":"Josefin Sans · 復古幾何","group":"英文現代無襯線","lang":"en","sample":"STUDIO VIBE"},
  {"id":"kanit","file":"kanit.woff2","label":"Kanit · 運動科技斜體","group":"英文現代無襯線","lang":"en","sample":"FAST MOTION"},
  {"id":"lobster","file":"lobster.woff2","label":"Lobster · 美式復古招牌","group":"英文手寫","lang":"en","sample":"Retro Diner"},
  {"id":"marcellus","file":"marcellus.woff2","label":"Marcellus · 羅馬碑文","group":"英文時尚襯線","lang":"en","sample":"LUXURY"},
  {"id":"montserrat","file":"montserrat.woff2","label":"Montserrat · 萬用時尚黑","group":"英文現代無襯線","lang":"en","sample":"MODERN"},
  {"id":"orbitron","file":"orbitron.woff2","label":"Orbitron · 科幻飛船HUD","group":"等寬／科技","lang":"en","sample":"AI SYSTEM"},
  {"id":"patrickhand","file":"patrickhand.woff2","label":"Patrick Hand · 漫畫手寫","group":"英文手寫","lang":"en","sample":"Quick Tip"},
  {"id":"playball","file":"playball.woff2","label":"Playball · 復古草書","group":"英文手寫","lang":"en","sample":"Summer Days"},
  {"id":"poiretone","file":"poiretone.woff2","label":"Poiret One · 裝飾藝術","group":"英文時尚襯線","lang":"en","sample":"ART DECO"},
  {"id":"poppins","file":"poppins.woff2","label":"Poppins · 現代幾何粗體","group":"英文現代無襯線","lang":"en","sample":"CREATOR"},
  {"id":"quicksand","file":"quicksand.woff2","label":"Quicksand · 輕盈現代圓","group":"英文現代無襯線","lang":"en","sample":"clean vlog"},
  {"id":"raleway","file":"raleway.woff2","label":"Raleway · 極簡精品","group":"英文現代無襯線","lang":"en","sample":"MINIMAL"},
  {"id":"rubik","file":"rubik.woff2","label":"Rubik · 圓角現代介面","group":"英文現代無襯線","lang":"en","sample":"UI MOTION"},
  {"id":"russoone","file":"russoone.woff2","label":"Russo One · 電競硬派","group":"英文海報展示","lang":"en","sample":"PRO LEVEL"},
  {"id":"shrikhand","file":"shrikhand.woff2","label":"Shrikhand · 復古斜體","group":"霓虹／復古字體","lang":"en","sample":"Groovy!"},
  {"id":"teko","file":"teko.woff2","label":"Teko · 極窄衝擊字","group":"英文海報展示","lang":"en","sample":"REELS PRO"},
  {"id":"yesevaone","file":"yesevaone.woff2","label":"Yeseva One · 華麗襯線","group":"英文時尚襯線","lang":"en","sample":"FASHION"},
  {"id":"luckiestguy","file":"luckiestguy.woff2","label":"Luckiest Guy · 漫畫立體","group":"英文海報展示","lang":"en","sample":"POW! POP!"},
  {"id":"dmsans","file":"dmsans.woff2","label":"DM Sans · 頂級現代無襯線","group":"英文現代無襯線","lang":"en","sample":"CLEAN TYPE"}
];
fontMeta.push(...V7_FONTS);
// 全部已安裝字體都可以揀，唔再只係頭 54 款
for (const f of fontMeta) if (!Object.hasOwn(typeLabels, f.id)) typeLabels[f.id] = f.label;
export const FONT_COUNT = fontMeta.length;
const pairs = {
  ink:'pen',script:'note',puff:'bubble',rush:'cut',
  inter:'round',jakarta:'round',spacegrotesk:'round',outfit:'round',sora:'round',bricolage:'round',syne:'bubble',
  bebas:'delagothic',anton:'delagothic',oswald:'zenkaku',archivoblack:'delagothic',bangers:'bubble',righteous:'bubble',
  playfair:'shippori',cormorant:'shippori',dmserif:'kaisei',cinzel:'shippori',abril:'kaisei',fraunces:'wenkaitc',lora:'wenkaitc',
  jetbrains:'round',firacode:'round',spacemono:'round',ibmplexmono:'round',specialelite:'kleeone',pressstart:'cubic11',silkscreen:'cubic11',
  permanent:'yuseimagic',dancing:'pen',satisfy:'pen',shadows:'note',
};
const GROUP_CLASS = { '中文手寫':'hand','中文手寫／圓體':'hand','英文手寫':'hand','中文圓體／海報':'round','中文海報粗體':'heavy','英文海報／個性':'heavy','英文海報展示':'heavy','霓虹／復古字體':'heavy','中文黑體／宋體':'gothic','英文無襯線':'gothic','英文現代無襯線':'gothic','等寬／科技':'gothic','英文襯線／雜誌':'serif','英文時尚襯線':'serif','日系雜誌明體':'serif','中文書法／毛筆':'brush','像素／復古字體':'pixel' };
const CLASS_OF = { iansui:'hand',cubic11:'pixel',delagothic:'heavy',rampart:'heavy',pressstart:'pixel',silkscreen:'pixel',shippori:'serif',kaisei:'serif',notoseriftc:'serif',bizudpmincho:'serif',cactusclassical:'serif',zenmarugothicb:'round',kosugimaru:'round',mplusrounded:'round',lxgwwenkaitc:'brush',orbitron:'gothic',sacramento:'hand',greatvibes:'serif' };
const classIndex = new Map(fontMeta.map((f) => [f.id, CLASS_OF[f.id] || ({ script:'serif',black:'serif',tech:'gothic',mono:'gothic',deco:'round' })[f.cls] || f.cls || GROUP_CLASS[f.group] || 'gothic']));
export const fontClass = (k) => classIndex.get(k) || 'gothic';
// 每種風格喺三種語言嘅齊字替補；次序就係優先次序
const SUBS = {
  heavy: { zh:['notosanstc'], ja:['delagothic','notosansjp'], ko:['blackhansans','notosanskr'] },
  gothic:{ zh:['notosanstc'], ja:['notosansjp'], ko:['notosanskr'] },
  serif: { zh:['notoseriftc'], ja:['shipporiminchob1','notoserifjp'], ko:['songmyung','notoserifkr'] },
  round: { zh:['chirongoroundtc'], ja:['zenmarugothicb','notosansjp'], ko:['jua','notosanskr'] },
  hand:  { zh:['note','iansui','lxgwmarkergothic'], ja:['yuseimagic','notosansjp'], ko:['nanumpenscript','notosanskr'] },
  brush: { zh:['lxgwwenkaitc'], ja:['yujiboku','notoserifjp'], ko:['nanumbrushscript','notoserifkr'] },
  pixel: { zh:['cubic11'], ja:['dotgothic16','notosansjp'], ko:['dohyeon','notosanskr'] },
};
const LAST = { zh:'notosanstc', ja:'notosansjp', ko:'notosanskr' };
const HAN = /[\u3400-\u9fff]/u, KANA = /[\u3041-\u30ff]/u, HANGUL = /[\uac00-\ud7a3\u3131-\u318e]/u;
const pick = (cls, lang, text) => (SUBS[cls] || SUBS.gothic)[lang].find((k) => !missingGlyphs(k, lang === 'ko' ? text.replace(/[\u3400-\u9fff]/gu, '') : text)) || LAST[lang];
// 按實際文字決定用邊款字體：齊字就用原本嗰款；有缺字就成款換走，避免一行字入面粗幼唔一
export function fontsForText(key, text = '') {
  const c = FONT_COVERAGE[key]; const t = String(text);
  if (!c) return [key];
  const cjk = c.z !== -1 || c.j !== -1, han = HAN.test(t), kana = KANA.test(t), hangul = HANGUL.test(t);
  const hole = cjk && (han || kana) && Boolean(missingGlyphs(key, t.replace(/[\uac00-\ud7a3\u3131-\u318e]/gu, '')));
  const out = hole ? [] : [key];
  if ((han || kana) && (!cjk || hole)) out.push(pick(fontClass(key), kana ? 'ja' : 'zh', t.replace(/[\uac00-\ud7a3\u3131-\u318e]/gu, '')));
  if (hangul && c.k === -1) out.push(pick(fontClass(key), 'ko', t));
  return [...new Set(out)];
}
// 將一段 CSS／HTML 入面所有 ACFace_ 字體，按畫面文字換成齊字組合
// 有啲效果寫咗檔名（huninn）而唔係字體代號（round）
const byStem = Object.fromEntries(Object.entries(files).map(([k, f]) => [f.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]/g, ''), k]));
const real = (k) => Object.hasOwn(files, k) ? k : byStem[k] || k;
export const fitFonts = (code, text = '') => String(code).replace(/(['"]?)ACFace_([a-z0-9]+)\1/g, (_, q, k) => fontsForText(real(k), text).map((v) => `${q}ACFace_${v}${q}`).join(','));
export const facesIn = (code) => [...new Set([...String(code).matchAll(/ACFace_([a-z0-9]+)/g)].map((m) => m[1]))].filter((k) => Object.hasOwn(files, k));
const ids = (k) => Object.hasOwn(files, k) ? [...new Set([k, pairs[k], FONT_COVERAGE[k]?.s.includes('zh') ? '' : (SUBS[fontClass(k)] || SUBS.gothic).zh[0], 'round'].filter(Boolean))] : [];
export const creativeStack = (k) => ids(k).length ? [...ids(k).map((v) => 'ACFace_' + v), 'CutGothic', 'sans-serif'].join(',') : '';
export const captionStack = (k) => creativeStack(k) || (k === 'serif'
  ? `'AlterLora', 'CutMing', 'Songti TC', serif`
  : k === 'mono' ? `'AlterMono', ui-monospace, Menlo, monospace`
  : `'AlterInter', 'CutGothic', 'PingFang TC', sans-serif`);
export const usedTypes = (p) => [...new Set([p.captionStyle?.font, ...(p.layers || []).filter((l) => !l.hidden).flatMap((l) => [l.props?.typeface, l.props?.design?.font, l.props?.ac?.font, l.props?.lookFont])].flatMap(ids))];
export function typeCSS(base, keys = Object.keys(files)) {
  return keys.map((k) => `@font-face{font-family:ACFace_${k};src:url('${base}${files[k]}') format('${files[k].endsWith('ttf') ? 'truetype' : 'woff2'}');font-weight:100 900;font-display:block;}`).join('\n');
}
export const typeFiles = (keys) => keys.length ? [...new Set([...keys.map((k) => files[k]).filter(Boolean), 'LICENSES.txt', 'LICENSES-v7.txt'])] : [];
