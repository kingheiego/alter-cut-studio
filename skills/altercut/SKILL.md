---
name: altercut
description: Install or use Alter Cut Studio for local video production, register its production workspace in the user's current tool, and edit short videos with recipes, presets and audio.
---

# Alter Cut v5 Studio Skill

Use this skill when the user wants to edit IG Reels / short-form videos, run 1-prompt timeline effects, compose `Behind: Person` occlusion, or search/synthesize audio via CLI/MCP.

首次安裝或首次使用時，按 [製作工作區接入合約](references/production-workspace.md) 在使用者**目前使用的本機工具**登記一個可重開的製作 Project；再次使用先核對並重用。不要把工具原始碼目錄或 Studio 頁面內的一條影片當作宿主 Project。新製作 Project 指定使用 Alter Cut 時也走同一入口。

## Architecture
- 匯出前分清「直接播放的影片」和「可修改的工程」。未定比例才問用途（手機全屏、社交帖文或電腦橫片）。Studio 支援七個比例或自訂尺寸、24／25／30／60／120 fps；MP4、MOV 或 WebM，可選音軌。原生工程是 `.altercut.json`；不要把 MOV 說成透明或無損格式。
- **交付前實看成片。** 每個要交付的版本與畫幅，都按[成片視覺驗收](references/final-visual-review.md)檢查實際編碼檔。短片優先完整播放；只可看圖時，從成片按字幕、主體與轉場時碼抽幀，明報抽查範圍。出界、誤遮、讀不清或不應出現的畫面未修正、未再匯出及實看前，不得稱完成。只交可編輯工程時，先渲染同版本校樣；不要擅自交付或發布成片。
- 交付有剪輯改動的影片時，先給版本及播放入口，再按同一份[成片視覺驗收](references/final-visual-review.md)的「逐項重播表」匯報；每項讓使用者知道跳去哪一秒、看或聽哪裏。
- 「剪幾個版本俾我揀」或貼出比較提示詞：先讀目前工程，問全片、某場轉換或某段秒數；不知時間就請指出畫面或說話。用一問兩三例引導：「想開頭令人留低、畀人睇清產品，定想觀眾留言？」按剪接師的連貫、創作者的留人、行銷的訊息、觀眾的理解，提出有理由的選擇，不能聲稱預測成效。明確只測一軸，例如兩種調色、三種配樂、同一剪接點三種轉場；其餘不變。預設 2–4 個，多過 4 先說明額外時間／用量，明確確認才做。不要因點擊複製指引就生成。
- 以 `altercut_compare_versions` 建立候選；`axis` 和 `value` 必須用工具現有目錄；配樂用 `music`、音效用 `sound`，不可混用。每個候選寫 `why`（對該目的有何取捨）同 `watch`（哪秒看／聽甚麼）。局部調色按秒切段；節奏測試目前只接受乾淨單軌全片，不符合就解釋並提供受支援選擇。提醒在同一畫布 A/B 試看試聽、填評語、勾選後返聊天講「我揀好」。用 `altercut_read_comparison_choice` 讀回；沒有選擇不猜。選擇只記偏好，不自動改原片或匯出。
- Pure 2-screen video editor (`專案列表` -> `單一剪片工作台`) + full-screen `解構影片` workspace (`v5.6.0+`): zero Remotion, zero infinite canvas. Includes vector 3D Device Mockups & deterministic Particle Atmospheres (`v5.4.0+`) and hover-to-annotate `"AI 改"` pins (`v5.6.0+`).
- **「AI 改」畫面標註讀取與底層喜好探索性格（必守）**：使用者喺工作台標註畫面元素並要求「AI 改」時，先呼叫 `altercut_list_annotations`（或 `altercut_get_pending_requests`）讀取精確秒數、作用時段、重疊圖層類別同評語。若評語較虛無、抽象或使用者無明確想法（例如「怪怪哋」「唔好睇」「唔知點改」），**絕不盲猜亦不拋出純開放問答**——必須先了解使用者喜好，所有問題一律用編號選擇題（`1. 2. 3.`），每題固定提供 `A.`、`B.`、`C.`（三個白話無術語選項）、`D. 唔知道（交俾 AI 按片種揀最穩陣好睇嘅做法）` 同 `E. 其他（自由補充）`，並附示範俾使用者一行回覆（例如 `1B 2C 3我覺得節奏想快少少 4D`）。改動時配合 `altercut_report_live_step` 即時同步舞台，完成後呼叫 `altercut_resolve_annotation`。
- **「解構影片」＋ 本機對白模型主動準備**：使用者要求解構影片或「跟呢條片剪」時，先呼叫 `altercut_asr_status`；若對白模型未安裝，**不可直接回報做唔到**，應主動詢問是否由工作台一鍵準備／安裝本機離線 `faster-whisper`。完成後依序呼叫 `altercut_analyze_reference_video`、`altercut_check_footage_gap`，並配合 `altercut_report_live_step` 與 `altercut_clone_reference_style` 或 `altercut_update_timeline` 實時同步工作台。
- 舞台與成片輸出共用 `src/stage.mjs` 與 `src/composition.mjs`；原生工程保留專案名稱及編輯資料，可從專案列表以「開啟剪輯工程」載入成新剪輯，不覆寫原片。跨機器先核實媒體仍可讀。
- Local Audio Library (`音源素材庫`) unifies `專屬音效庫 / Custom SFX Vault` (Codex × OpenAI Sound bespoke stereo SFX with measured transient-peak beat sync), `wyzowl/sfx-kit` (CC0 WAVs + `sounds.json`), `Leonxlnx/earshot` (`src/earshot-synth.mjs` CPU WAV generator), and `Openverse` CC0 search/download.
- **Codex × OpenAI Sound 自動專屬音效生成、五大分類入庫與卡點混音（自動觸發 ＋ 主動亮點匯報）**：
  - **觸發前提**：只要當前代理運行於 **Codex / ChatGPT（或具備原生 OpenAI Sound 文字生立體聲音效能力嘅模型／工具環境）**，喺幫使用者完成剪輯、套用動態效果／轉場、解構仿剪或準備成片時，**毋須等使用者開口要求配音效，必須自動執行此音效升級流程**。（若當前運行於不具備原生 OpenAI Sound 嘅其他模型／CLI，則自動退回 `altercut_search_audio` ＋ `altercut_earshot_synth` ＋ `altercut_openverse_download`，絕不報錯或假裝已調用 OpenAI Sound。）
  - **標準四步閉環**：
    1. 先呼叫 `altercut_plan_sound_cues` 掃描時間軸切點、轉場、標題／3D 裝置／UI 彈出同氛圍段落，優先重用使用者本機已累積嘅 **「專屬音效庫」（`source: "openai-sound"`）**。
    2. 凡重點開場鉤子、品牌亮相、特殊轉場、UI 互動或擬音細節未有貼切專屬音效時，**即場調用 Codex 原生 OpenAI Sound** 按五大創作者分類生成高保真立體聲音效（`commercial-luxury` 商業廣告高級感、`transition-sfx` 短片轉場、`tech-ui` 科技感 UI 互動、`cinema-ambience` 影視環境氛圍、`asmr-foley` 解壓與 ASMR 擬音；純音樂襯底可用 `music`，注意 OpenAI Sound 不支援人聲唱歌或複製真人聲線）。
    3. 逐條呼叫 `altercut_catalog_custom_sound` 傳入音訊檔（`filePath`）同 `projectId`、`at`（或 `placements`）：系統會自動轉為 48kHz 立體聲、量度真實瞬態峰值 `sync.at`（自動前置毫秒數令最高峰一格不差卡準畫面切點）、自動命名與分類、永久存入本機「專屬音效庫」，並落軌同步畫布進度；若有人聲對白或配樂，一併呼叫 `altercut_auto_duck_bgm` 做自動閃避混音。
    4. **主動向使用者匯報加分細節（必守）**：交付時**必須主動提醒使用者你額外幫佢做咗呢套專業聲效工序**——直白列明：（a）已識別 Codex 環境並主動調用 **OpenAI Sound** 度身生成／配搭咗幾多條零版權顧慮嘅立體聲音效；（b）逐個時碼列出卡點位置、瞬態峰值對齊與人聲閃避混音細節；（c）明確告知新生成嘅音效已自動命名、分入五大類別並永久存入佢本機嘅 **「專屬音效庫」**（「以後每剪一條片都會自動豐富你自己套專屬音效庫，下一條片可以直接重用」），令使用者感受到代理考慮周全、做足功架！
- **貼合牆身、地面、招牌或螢幕（四角拉伸，等同 Photoshop 的 Distort）**：場景有明顯平面，而文字、圖片、效果或另一段片應該「在那個平面上」時，主動使用，不要把平放的字硬疊上去。做法見[貼合平面](references/surface-placement.md)：先用 `altercut_view_frame` 看那一秒的真畫面和座標格，再用 `altercut_pin_to_surface` 給四隻角，然後看回傳的圖修正。文字貼上之後仍可修改。
- **裁剪、移除背景與圖片素材**：做法見[裁剪與去背](references/crop-and-cutout.md)。裁剪用 `altercut_crop_clip`，原素材不會改動，隨時可以再展開；只留人物用 `altercut_remove_background`，可以同時加剪影陰影。PNG、JPG、WebP 都是正式素材，透明 PNG 會保留透明。兩個工具都會回傳畫面，看過才算完成。
- **創意視覺與生圖／生片工具詢問及個人檔案**：做法見[創意視覺與生圖／生片工具詢問及個人檔案](references/creative-media-tools.md)。首次需要自訂視覺元素時，先讀 `~/.altercut/creative-tools-profile.md`；無設定才用三條白話選擇題一次問清（不問 API），立即存成僅本機可見的個人檔案（`chmod 600`、零憑證），之後嚴格按 `auto`／`ask_before_generate`／`off` 門檻執行。
- **安裝素材包**：使用者給你 `.acpack` 或 `.zip`（或說「幫我裝這個素材包」），直接用 `altercut_install_pack` 傳入檔案路徑，不用先解壓。素材包會留在使用者自己的電腦。被拒絕就原文告訴使用者原因，並請對方重新下載；不要改包內檔案或繞過檢查。
- **新增效果與模板必須跟[效果設計守則](references/creative-effect-design-rules.md)**：由分鏡同底片出發，配色、字體同光影跟底片，每件元素都要改得到、拖得到，四語三比例真渲染驗收；跨機器剪輯歸檔與留檔規則見[短片剪輯交接守則](references/editing-handoff-protocol.md)。

## Quick Commands
- `altercut doctor --json` — Check this installation and local service; use `altercut_get_studio_state` for editor state.
- `altercut prompt "<instruction>"` — Natural-language edit or audio auto-placement onto the live timeline.
- `altercut audio search "<query>"` — Search local Custom SFX Vault (`專屬音效庫`) / SFX Kit / custom audio by filename & `use_for` tags.
- `altercut audio plan-cues [--project <id>]` — Scan timeline cuts & visual FX layers for bespoke SFX beat-sync cues and ready-to-run OpenAI Sound prompts.
- `altercut audio catalog <filePath> --name "<title>" --category commercial-luxury|transition-sfx|tech-ui|cinema-ambience|asmr-foley [--prompt "<prompt>"] [--project <id> --at <sec>]` — Measure transient peak, permanently archive an OpenAI Sound file into Custom SFX Vault, and frame-accurately beat-sync onto the timeline.
- `altercut audio synth "<prompt>"` — Synthesize a new WAV file via Earshot CPU DSP into the library.
- `altercut audio openverse "<query>" --download` — Search & save CC0 audio from Openverse.
- Studio「匯出工程」／`altercut_export_hyperframes`：保留可編輯組合；Studio「匯出影片」／`altercut_render_mp4`：依實際工程設定渲染。MCP 回傳工作 ID 不等於有成片；等 `/api/job/<id>` 完成，從 `/export/<id>.<實際格式>` 取得檔案才開始視覺驗收。
