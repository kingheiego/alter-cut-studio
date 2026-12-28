# 口播跟聲文字

適用於有人對鏡頭說話的影片。字和時間都由影片自己的字幕帶動，換片不用逐個字重新對時。

## 做法

1. `altercut_auto_captions` 上字幕。語音辨識會記下每個字的時間；只有句子時間的舊字幕也能用，會按字數分配。
2. 校對字幕文字。改字或改句長之後，該句的逐字時間會作廢，退回按句分配；所以先校對內容，再加效果。
3. 用 `altercut_set_text_lines` 加入一個跟聲效果，只填 `projectId` 和 `presetId`，長度會自動覆蓋整段說話。效果已經顯示的句子，普通字幕會自動讓開；想兩樣都要，設定 `props.v7.captions: true`。
4. 用 `altercut_view_frame` 看有重點字的一刻，再匯出檢查。

## 揀哪一款

| 效果 | 代號 | 適合 |
|---|---|---|
| 重點留低 | `v7-key-stay` | 每句只想觀眾記一個詞 |
| 一詞一拍 | `v7-one-word` | 節奏快的開場，一次一個大字 |
| 重點讓位 | `v7-make-way` | 開場、要突出一個詞 |
| 讀到轉色 | `v7-read-along` | 教學、長句，整組字先出，讀到哪個詞就轉色 |
| 梯級分句 | `v7-step-words` | 步驟、節奏較快的說話 |
| 逐字跳出 | `v7-letter-hop` | 輕鬆、生活、開箱 |
| 輕重兩行 | `v7-weight-lines` | 觀點、金句，前半句細、後半句大 |
| 重點畫線 | `v7-underline` | 講解，重點詞下面畫一筆 |
| 逐行寫低 | `v7-line-build` | 清單、完整一句的金句 |
| 對焦出字 | `v7-focus-in` | 說故事、語氣較靜 |
| 留白旁述 | `v7-side-notes` | 橫片，人物旁邊有空位 |

每款有自己的重點色、字體和出字方式。不要整批影片都用同一款。

## 指定文字和秒數

使用者說「第幾秒出甚麼字」，或影片沒有旁白時，用 `altercut_set_text_lines` 寫入時間表：

`{ projectId, layerId, lines: [{ t: '先做十分鐘', a: 3, b: 5, key: '十分鐘', place: 'top' }] }`

- `t` 是文字，`a` 是第幾秒出現，`b` 是第幾秒消失，都由效果開始計。不寫 `b` 就按字數留足時間。
- `key` 是重點字，必須是句中的字。`place` 是這一句的位置，不寫就自動找空位。
- 每次寫入會取代全部句子，所以要連同保留的句子一起寫。先用 `altercut_get_studio_state` 讀出現有句子。
- 不填 `layerId` 會新增一個效果。`lines: []` 會改回跟著字幕。
- `presetId` 換款式，`come` 換出字方式：`pop` 彈出、`slam` 壓落、`slide` 滑入、`rise` 升起、`drop` 跌落、`type` 打字、`blur` 對焦、`hop` 逐字跳。
- 同一刻只顯示一句。時間重疊時，前一句會提早離場，回覆的 `notes` 會寫明。
- 回覆的 `lookAt` 是每句最適合檢查的一刻，逐句用 `altercut_view_frame` 看。

使用者在編輯器也可以改同一份時間表，或複製提示交給你。改之前先讀最新內容，不要用舊稿覆蓋。

## 現成選擇

用 `altercut_set_text_lines` 可以直接套用。寫在外層會改整個效果；寫在 `lines` 的某一句，只改那一句。`look` 只限整個效果，會一次過設定字體、配色、大小和特效字；同時寫的 `font`、`tone`、`finish`、`size` 會優先。

- `look`：`fresh` 清爽口播、`loud` 大聲開場、`warm` 親切分享、`press` 雜誌專訪、`sale` 優惠快訊、`night` 夜晚霓虹、`vlog` 生活日常、`lesson` 教學重點、`story` 慢慢講故事、`bright` 淺色畫面。
- `font`：`clean`、`heavy`、`round`、`serif`、`contrast`、`playful`、`poster`、`story`。
- `tone`：`sun`、`lime`、`mint`、`sky`、`lilac`、`pink`、`peach`、`orange`、`white`、`gold`，以及用於光亮畫面的深色字 `ink`、`navy`。單獨一句可用 `hue` 自訂重點色。
- `finish`：`none` 乾淨、`thick` 粗邊、`solid` 立體、`glow` 發光、`double` 雙邊。
- `size`：百分比，100 是標準。

同一條片以一個組合為主，只在真正要強調的一兩句另選樣式。

## 圖層寫法

`{ kind: 'fx', track: 'FX', presetId: 'v7-key-stay', start, duration, props: { lang, v7: { place, come, lines, knobs, colors, fonts } } }`

- `lang`：0 繁中、1 英文、2 韓文、3 日文。
- `place`：不填就自動找空位；也可指定九個位置：`top-left`、`top`、`top-right`、`left`、`middle`、`right`、`bottom-left`、`bottom`、`bottom-right`。
- `knobs`：`size` 字的大小、`key` 重點字放大、`accent` 重點字轉字體（0 是不轉）、`shade` 陰影。每款有的項目不同，沒有的會被略去。
- 指定重點字：在該句字幕填 `highlightWord`。不填就由工具在句中挑最實在的詞。
- 工具會量度人物位置並避開面部。片段有關鍵影格、四角變形或翻轉時不會估算，要自己指定 `place` 並看畫面。

## 畫面守則

- 字要和後面的畫面有明顯對比。工具會按底片光暗加深字邊；改了顏色就要重新看畫面。
- 字不加框、底板或標籤。全部打橫，不直排、不打斜。
- 正文只用一隻易讀字體；只有整個重點詞可以轉另一隻較粗的字體。同一個英文字不可混用字體。
- 不用幼細字體。中文字要一眼認得。
- 同一條片的字留在同一個位置，或上或下，不要兩邊跳。一行或兩行都可以，兩行可以細一點。
- 一次留住幾個字，講完才換下一組；舊字要先離場。
- 不同影片可以用不同效果和位置，不必統一。
