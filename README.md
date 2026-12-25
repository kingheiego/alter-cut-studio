# Alter Cut Studio 7.1.5, free edition

A video editor for short social videos. It runs on your own computer, and there is no account to create.

- Edit on a full timeline: trim, split, speed, keyframes, captions and several audio tracks.
- 51 motion effects, 24 transitions, 22 clearly different filter looks, 273 fonts and 320 sound effects.
- Change the words, colours, fonts and position of every effect. Drag and resize the parts on the canvas.
- Export MP4 in 9:16, 16:9 or 1:1, with no watermark.
- Work in English, 繁體中文, 한국어 or 日本語.
- Let an AI tool edit with you through MCP. You see each change on the timeline and can undo it.
- **Codex × OpenAI Sound Custom SFX Vault**: When connected to Codex (or ChatGPT with OpenAI Sound), the AI automatically scans your cuts and motion graphics, generates bespoke copyright-free stereo sound effects across 5 creator categories, measures transient peaks for millisecond beat-sync, ducks background levels, and permanently archives every new sound into your local **Custom SFX Vault (`專屬音效庫`)**.

## Install

You need Node.js 22.19 or later and FFmpeg (with ffprobe).

```bash
node setup.mjs   # installs the parts it needs and renders a 3-second test video
npm start        # starts the editor and opens http://127.0.0.1:48173 (or double-click start-windows.bat on Windows)
```

On macOS, `brew install node ffmpeg` installs both. On Windows, use `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg`. If `first-render.mp4` plays, everything works.

Text can sit behind a person on Windows, macOS and Linux. The cut-out runs on your computer.

If your AI tool can use a terminal, you can ask it instead:

> Unzip Alter Cut Studio in my workspace, run `node setup.mjs`, show me `first-render.mp4`, then start the editor and open it.

## What leaves your computer

Nothing, until you turn on an online feature:

- **Sound search** sends your search words to Openverse.
- **Your own Gemini key** lets captions send the soundtrack and a few still frames to Google.
- **Your own ElevenLabs or Fish Audio key** sends the script, or the recording you choose, to that service.
- **An AI tool you connect** can read the project you open with it.

## Install Ongoing Effect Drops & Asset Packs (`.acpack`)

New effects ship as signed `.acpack` files (ongoing effect drops or themed asset packs). You do **not** need to reinstall the editor:

1. Open Alter Cut Studio → click **Effects → Packs (效果 → 素材包)**.
2. Drag and drop the `.acpack` file into the panel (or click **Add Pack** and pick the file).
3. The new effects appear in your Effects library right away—ready for canvas editing and MP4 export.

If you use an AI assistant connected via MCP, just say:

> Install this Alter Cut effect pack: `/path/to/alter-cut-member-update-01.acpack`

## 繁體中文｜安裝與使用指南

剪短影音用的桌面工具，在你自己的電腦運作，不用開帳戶。除非你自己開啟網上搜尋音效、加入 Gemini、ElevenLabs 或 Fish Audio 的密鑰，或者連接 AI 工具，否則影片和聲音都不會離開你的電腦。

### 快速安裝（三步）

1. 先安裝 **Node.js 22.19 或以上** 以及 **FFmpeg**（macOS 執行 `brew install node ffmpeg`；Windows 執行 `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg`）。
2. 在此資料夾執行 `node setup.mjs`：自動安裝依賴、檢查 MCP 並輸出一條 3 秒測試片 `first-render.mp4`。
3. 直接執行 `npm start`（或 `node start.mjs`；Windows 用家亦可直接雙擊 `start-windows.bat`），系統會自動啟動並打開瀏覽器 http://127.0.0.1:48173 開始剪片。

### 加入持續更新效果包或獨立素材包（`.acpack`）

後續持續更新的新效果或獨立主題素材包均為簽名 `.acpack` 檔，不用重裝編輯器：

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

More effects are sold separately as asset packs. The editor works fully without them. Browse Member Ongoing Updates & Paid Standalone Theme Packs at https://alter-cut-scenes.egow.workers.dev/packs.
