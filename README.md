# Alter Cut Studio 7.1.7, free edition

A video editor for short social videos. It runs on your own computer, and there is no account to create.

- Edit on a full timeline: trim, split, speed, keyframes, captions and several audio tracks.
- Effects → Built in: 212 free items in five categories — 31 caption styles, 58 type and motion presets, 44 transitions, 51 scenes and backgrounds, and 28 filter presets. Search by name or ID. Fonts (273) and sound effects (320) are separate.
- 「效果 → 內建」共 212 款：口播字幕 31、排字動態 58、轉場 44、場景與背景 51、濾鏡預設 28。裝置框在「場景與背景」，可按名稱或代號搜尋。貼圖及另裝素材包各有獨立分頁。
- Change the words, colours, fonts and position of every effect. Drag and resize the parts on the canvas.
- Export MP4 in 9:16, 16:9 or 1:1, with no watermark.
- Work in English, 繁體中文, 한국어 or 日本語.
- Let an AI tool edit with you through MCP. You see each change on the timeline and can undo it.
- **Codex × OpenAI Sound Custom SFX Vault**: When connected to Codex (or ChatGPT with OpenAI Sound), the AI automatically scans your cuts and motion graphics, generates bespoke copyright-free stereo sound effects across 5 creator categories, measures transient peaks for millisecond beat-sync, ducks background levels, and permanently archives every new sound into your local **Custom SFX Vault (`專屬音效庫`)**.

## Install

You need Node.js 22.19 or later and FFmpeg (with ffprobe). Get this project with `git clone` or **Code → Download ZIP**, then open a terminal in its folder:

```bash
node setup.mjs   # installs the parts it needs and renders a 3-second test video
npm start        # starts the editor and opens it in your browser (or double-click start-windows.bat on Windows)
```

On macOS, `brew install node ffmpeg` installs both. On Windows, use `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg`. If `first-render.mp4` plays, everything works.

Text can sit behind a person on Windows, macOS and Linux. The cut-out runs on your computer.

If your AI tool can use a terminal, you can ask it instead:

> Install Alter Cut Studio from the official download at https://alter-cut-scenes.egow.workers.dev/download/alter-cut.zip in my workspace. Run `node setup.mjs`, show me `first-render.mp4`, then start the editor. In Effects → Built in, find `voice-04` and preview it without changing my project.

> 請從 https://alter-cut-scenes.egow.workers.dev/download/alter-cut.zip 下載至我的工作區，解壓後執行 `node setup.mjs`，讓我查看 `first-render.mp4`。啟動剪輯器，於「效果 → 內建」搜尋 `voice-04` 並預覽，先不要改動工程。

## What leaves your computer

Nothing, until you turn on an online feature:

- **Sound search** sends your search words to Openverse.
- **Your own Gemini key** lets captions send the soundtrack and a few still frames to Google.
- **Your own ElevenLabs or Fish Audio key** sends the script, or the recording you choose, to that service.
- **An AI tool you connect** can read the project you open with it.

## Address and port

The editor opens at `http://127.0.0.1:48173`, which only your own computer can reach. If another program already uses that port, the editor picks a free one and remembers it. To choose your own:

```bash
npm start -- --port 50000   # any number from 10000 to 59999; remembered
npm start -- --wifi         # also lets phones on the same Wi-Fi open it; use only on a network you trust
```

## Update

The editor tells you when a new version is out. Say this to your AI tool, or run it yourself in this folder:

> Update Alter Cut Studio with `npm run update` and tell me the new version.

Your projects, media, packs and settings stay as they are. If an update fails, the previous version is restored.

## Install asset packs (`.acpack`)

Theme packs are signed `.acpack` files. You do **not** need to reinstall the editor:

1. Open Alter Cut Studio → click **Effects → Packs (效果 → 素材包)**.
2. Drag and drop the `.acpack` file into the panel (or click **Add Pack** and pick the file).
3. The new effects appear in your Effects library right away—ready for canvas editing and MP4 export.

If you use an AI assistant connected via MCP, just say:

> Install this Alter Cut effect pack: `/path/to/theme-pack.acpack`

## 繁體中文｜安裝與使用指南

剪短影音用的桌面工具，在你自己的電腦運作，不用開帳戶。除非你自己開啟網上搜尋音效、加入 Gemini、ElevenLabs 或 Fish Audio 的密鑰，或者連接 AI 工具，否則影片和聲音都不會離開你的電腦。

### 快速安裝（三步）

1. 先安裝 **Node.js 22.19 或以上** 以及 **FFmpeg**（macOS 執行 `brew install node ffmpeg`；Windows 執行 `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg`）。
2. 在此資料夾執行 `node setup.mjs`：自動安裝依賴、檢查 MCP 並輸出一條 3 秒測試片 `first-render.mp4`。
3. 直接執行 `npm start`（或 `node start.mjs`；Windows 用家亦可直接雙擊 `start-windows.bat`），就會自動打開瀏覽器開始剪片。

### 網址和連接埠

剪輯器預設在 `http://127.0.0.1:48173` 打開，只有你自己的電腦連得到。如果這個連接埠已被其他程式使用，會自動改用另一個並記住。想自己指定：

- `npm start -- --port 50000`：可用 10000 至 59999，之後會記住。
- `npm start -- --wifi`：同一個 Wi-Fi 的手機也可以打開，只應在信得過的網絡使用。

### 更新版本

有新版時，剪輯器會直接提示。把這句貼給你的 AI 就可以，或者自己在此資料夾執行：

> 幫我用 `npm run update` 更新 Alter Cut Studio，完成後告訴我新版本。

工程、素材、素材包和設定都會保留；更新失敗會自動還原舊版。

### 加入主題素材包（`.acpack`）

主題素材包是簽名 `.acpack` 檔，不用重裝編輯器：

1. 打開 Alter Cut Studio → 左側選 **效果 → 素材包**。
2. 直接把 `.acpack` 檔案拖入面板（或按「加入素材包」選取檔案）。
3. 匯入完成後新效果會即時出現在效果庫，可直接拉上時間軸改字、改色與匯出 MP4。
4. 亦可在已連接 MCP 的 AI 工具直接講：「幫我安裝這個素材包：`<檔案路徑>`」。

### 搭配 AI 工具使用（含 Codex × OpenAI Sound 專屬音效庫自動卡點）

本包附帶 `skills/altercut`（剪輯與 MCP 操作）及 `skills/alter-creator`（拉片解構與分鏡）兩套官方技能，可放進支援 Agent Skills 的工具（如 Codex、Claude Code、Antigravity）配合 `studio/mcp-server.mjs` 使用。

- **如果你使用 Codex（支援原生 OpenAI Sound）**：剪片或加動態效果時，AI 會自動以 `altercut_plan_sound_cues` 掃描畫面切點與視覺特效，優先重用你本機的 **「專屬音效庫」**；遇到庫內未有的重點聲音時，會即場調用 **OpenAI Sound** 按五大創作者分類（商業高級感、短片轉場、科技 UI 互動、影視環境氛圍、解壓與 ASMR 擬音）生成零版權顧慮的立體聲音效，經 `altercut_catalog_custom_sound` 量度瞬態峰值精準卡點、自動命名分類並永久入庫——每剪一條片，都在自動累積屬於你自己的專屬音效庫。

## If a browser cannot run

Export normally uses Chromium. Where that is blocked, the editor falls back to FFmpeg and lists any effects it could not draw. To try that mode, run `node setup.mjs --ffmpeg-fallback`.

## Licence

The free edition is open source under the GNU AGPL, version 3 or later, with a permission to combine it with GSAP. See `LICENSE` and `NOTICE`. GSAP itself is not open source; it keeps its own terms.

The videos you make are yours, including paid work. Fonts, sounds and libraries keep their own licences, listed in `THIRD_PARTY_LICENSES.md`.

More effects are sold separately as asset packs. The editor works fully without them. Browse the theme packs at https://alter-cut-scenes.egow.workers.dev/packs.
