# 音效與混音

## 次序

1. `altercut_plan_sound_cues` 找出切點、轉場、標題和介面彈出的位置。
2. 先用 `altercut_search_audio` 找本機已有的音效。內置音效庫是 CC0；`altercut_openverse_search`、`altercut_openverse_download` 可找其他音效，下載前看清楚授權；`altercut_earshot_synth` 可在本機合成。
3. 目前的工具本身能由文字生成音效，而使用者沒有反對，才補做欠缺的部分。沒有這個能力就用第 2 步，不可聲稱用過。
4. 新檔用 `altercut_catalog_custom_sound` 入庫，傳入 `filePath`、`projectId` 和 `at`。工具會量度最響的一點，令它對準畫面切點。分類只用：`commercial-luxury`、`transition-sfx`、`tech-ui`、`cinema-ambience`、`asmr-foley`。
5. 有人聲就用 `altercut_auto_duck_bgm` 壓低配樂。人聲要聽得清，音效不要蓋過說話。

## 交付

逐項列出時間、用了甚麼聲音、來自哪裏，以及哪些是新加入音效庫的。沒有聽過成片就照實說，只有響度數字不等於好聽。

## 指令

- `altercut audio search "<query>"`
- `altercut audio plan-cues [--project <id>]`
- `altercut audio catalog <filePath> --name "<title>" --category <分類> [--project <id> --at <秒>]`
- `altercut audio synth "<prompt>"`
- `altercut audio openverse "<query>" --download`
