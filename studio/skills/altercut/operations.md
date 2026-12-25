# Alter Cut Studio 操作合約（原有 v6.5.1+ 能力，當次可用性以工具讀回為準）

Use this skill when the user wants to edit IG Reels / short-form videos, run 1-prompt timeline effects, compose `Behind: Person` occlusion, use pro-grade 12-slider grading / Freeze / Reverse / Flip (`altercut_clip_action`) / Auto Captions (`altercut_auto_captions`) / BGM Auto-Ducking (`altercut_auto_duck_bgm`) / 3D Device Mockups, or search/synthesize audio via CLI/MCP.

首次安裝或首次使用時，按 [製作工作區接入合約](references/production-workspace.md) 在使用者**目前使用的本機工具**登記一個可重開的製作 Project；再次使用先核對並重用。不要把工具原始碼目錄或 Studio 頁面內的一條影片當作宿主 Project。新製作 Project 指定使用 Alter Cut 時也走同一入口。
## Chat-First Collaborative Workflow (Pro Editor MCP Parity, Zero Cloud Limits)
1. **一句話規劃並於聊天室討論（`altercut_propose_edit_plan`）**：開工剪片前，先了解目前素材同目標，呼叫 `altercut_propose_edit_plan` 整理「一句話總結 + 編號方案（1. 結構與節奏 2. 畫面與調色/裝置外框 3. 聲音與字幕 + 預計片長與 `?project=<id>` 連結）」，直接貼喺聊天室同使用者討論；使用者無異議就即刻動手做第一版可編輯草稿，唔好強制卡死等審批。
2. **瀏覽器手動微調永遠優先（Browser-Always-Wins `baseRevision`）**：每次修改時間軸前先讀取專案取得目前 `revision`（及 `altercut_list_annotations` / `altercut_get_pending_requests`），呼叫 `altercut_update_timeline` 時傳入 `baseRevision`。若回傳 `BROWSER_VERSION_CONFLICT`（代表使用者啱啱喺瀏覽器改過），必須先重讀最新工程並喺其基礎上合併改動，**絕不覆蓋瀏覽器人手剪輯結果**。
3. **每次改動留低對話內結果卡片（`altercut_deliver_revision_card`）**：完成剪輯或渲染後，呼叫 `altercut_deliver_revision_card` 產出關鍵影格條圖、版本號 (`r00X`)、可點擊工作台連結及「時碼 | 改動重點 | 試看／試聽檢查點」回條表並直接貼喺聊天室，方便使用者直接講「`00:03` 換條色」或「呢個節奏幾好」繼續迭代。
4. **儲存並重用 IP / 角色剪輯風格（`altercut_save_ip_style_profile` / `altercut_apply_ip_style_profile`）**：當使用者對某位創作者、角色或品牌 IP 嘅調色、12 項微調、字幕描邊、轉場或 3D 裝置框滿意並表示「記低呢套風格／下次沿用」，即刻呼叫 `altercut_save_ip_style_profile` 存入個人風格庫，下次新片一句 `altercut_apply_ip_style_profile` 即可重現同一風格。

## Architecture
- **預設於目前 AI 工具內置／側邊瀏覽器開啟**：開啟 Alter Cut Studio 介面時，除非使用者明確指明要用自己日常的外部瀏覽器，一律優先使用目前正在使用的 AI 工具內置或側邊瀏覽器打開本機 Studio 網址（例如 Antigravity 內置 `browser` 視窗），方便一邊溝通一邊對照介面剪片；避免直接用系統 `open` 彈出外部瀏覽器搶焦點。
- **完全本機執行，無美國地區／雲端積分／格式限制**：匯出前分清「直接播放的影片」和「可修改的工程」。Studio 支援 480p–4K、七個比例或自訂尺寸、24／25／30／50／60／120 fps；MP4（H.264 / HEVC）、MOV（H.264 / HEVC / Apple ProRes 422）、WebM（VP9 / Opus）、GIF、WAV／MP3 純音訊，並支援音訊淡入淡出、AI 降噪、`-14 LUFS` 標準響度與獨立 `.srt` 字幕匯出。原生工程是 `.altercut.json`；不要把 MOV 說成透明或無損格式（除非指定支援通道的專業設定）。
- **交付前實看成片。** 每個要交付的版本與畫幅，都按[成片視覺驗收](references/final-visual-review.md)檢查實際編碼檔。短片優先完整播放；只可看圖時，從成片按字幕、主體與轉場時碼抽幀，明報抽查範圍。出界、誤遮、讀不清或不應出現的畫面未修正、未再匯出及實看前，不得稱完成。只交可編輯工程時，先渲染同版本校樣；不要擅自交付或發布成片。
- 交付有剪輯改動的影片時，先給版本及播放入口，再按同一份[成片視覺驗收](references/final-visual-review.md)的「逐項重播表」匯報；每項讓使用者知道跳去哪一秒、看或聽哪裏。
- **唔肯定就主動出版本（必守）**：當你對調色、字卡寫法、版面、時間點冇把握，唔好亂估亦唔好拋開放問題，直接用 `altercut_compare_versions`（`axis: 'patch'`，每個 `variants[].patch` 係一套完整原生圖層改動）出 2–3 個版本，每個寫清 `why` 同 `watch`；用家喺同一畫布頂部版本列切換 A/B/C、睇每版改咗咩、按「套用」（可 ⌘Z 撤銷）。之後用 `altercut_read_comparison_choice` 讀 `appliedKey`／評語。
- 「剪幾個版本俾我揀」或貼出比較提示詞：先讀目前工程，問全片、某場轉換或某段秒數；不知時間就請指出畫面或說話。用一問兩三例引導：「想開頭令人留低、畀人睇清產品，定想觀眾留言？」按剪接師的連貫、創作者的留人、行銷的訊息、觀眾的理解，提出有理由的選擇，不能聲稱預測成效。明確只測一軸，例如兩種調色、三種配樂、同一剪接點三種轉場；其餘不變。預設 2–4 個，多過 4 先說明額外時間／用量，明確確認才做。不要因點擊複製指引就生成。
- 以 `altercut_compare_versions` 建立候選；`axis` 和 `value` 必須用工具現有目錄；配樂用 `music`、音效用 `sound`，不可混用。每個候選寫 `why`（對該目的有何取捨）同 `watch`（哪秒看／聽甚麼）。局部調色按秒切段；節奏測試目前只接受乾淨單軌全片，不符合就解釋並提供受支援選擇。提醒在同一畫布 A/B 試看試聽、填評語、勾選後返聊天講「我揀好」。用 `altercut_read_comparison_choice` 讀回；沒有選擇不猜。選擇只記偏好，不自動改原片或匯出。
- Pure 2-screen video editor (`專案列表` -> `單一剪片工作台`) + full-screen `解構影片` workspace (`v5.6.0+`): zero Remotion, zero infinite canvas. Includes vector 3D Device Mockups & deterministic Particle Atmospheres (`v5.4.0+`) and hover-to-annotate `"AI 改"` pins (`v5.6.0+`).
- **全圖層可編輯鐵律（嚴禁外部 FFmpeg 燒死字卡／氣泡／濾鏡落 MP4）**：所有動態字卡、客戶對話氣泡、食譜／步驟貼紙、價錢牌、主持人名牌、品牌角標、自訂動態圖層（`ac-custom-mg`）、調色濾鏡（`FL` 軌道 `kind: 'filter'`）、雙語字幕（`T` / `T2` 軌道級 `captionStyle` / `captionTracks`）及節奏旗標（`rhythmMarkers`），**必須以 Alter Cut 原生時間軸元素寫入工程**（可用 `altercut_upsert_motion_layer` 或 `altercut_update_timeline`），讓使用者喺編輯器直接點擊、拖拉長度與大小、改字及用「AI 改」標註。**交付前自查**：工程內每一樣會出現喺畫面或聲音入面嘅嘢（字卡、氣泡、貼紙、調色、字幕、音效、節奏點），都必須喺時間軸有對應方塊、喺畫面點擊揀得中、右欄改得到；做唔到就唔好用嗰個做法。**嚴禁**喺外部用 `ffmpeg`／headless canvas 預先燒死字卡、氣泡或濾鏡入 `.mp4` 底片，亦**嚴禁**為加字幕陰影而在 `FX` 軌道複製幾十個額外圖層。
- **貼合牆身、地面、招牌或螢幕（四角拉伸，等同 Photoshop 的 Distort）**：場景有明顯平面，而文字、圖片、效果或另一段片應該「在那個平面上」時，主動使用，不要把平放的字硬疊上去。做法見[貼合平面](references/surface-placement.md)：先用 `altercut_view_frame` 看那一秒的真畫面和座標格，再用 `altercut_pin_to_surface` 給四隻角，然後看回傳的圖修正。文字貼上之後仍可修改。
- **安裝素材包**：使用者給你 `.acpack` 或 `.zip`（或說「幫我裝這個素材包」），直接用 `altercut_install_pack` 傳入檔案路徑，不用先解壓。素材包會留在使用者自己的電腦。被拒絕就原文告訴使用者原因，並請對方重新下載；不要改包內檔案或繞過檢查。
- **跨版本媒體依賴與歸檔校驗**：清理舊版本資料夾或壓縮包前，必須先盤點定稿 `.altercut.json` 全部引用資產與跨版依賴，區分相同副本與唯一孤本，於空白隔離目錄實測完整還原通過並經使用者 `alter` 批准後才可清理。
- **實時操作滑鼠游標規則（必守，令旁觀者學得識用）**：工作台會將每次 API／MCP 改動「重播」成真人操作：游標移去真實時間軸方塊 → 真正點選（右欄打開該元素）→ 移去實際改咗嘅欄位 → 欄位旁顯示「舊值 → 新值」。所以：① **一次 patch 只做一件有意義嘅事**（例如「改氣泡文字」「調暖色溫」「縮短字幕」），唔好將十幾樣改動塞入同一個 `altercut_update_timeline`；每次最多重播 4 步。② 每步都要改**原生欄位**（`props.ac.fields.*`、`props.adjust.*`、`captionCues[].text/start/end`、`gainDb`、`start/duration`），唔好改到 UI 揾唔到嘅自訂鍵，否則游標只能停喺方塊。③ 改動前後用 `altercut_report_live_step`（`phase: 'step'` → `'done'`）帶精確目標（`focusClipIndex`／`focusLayerId`／`focusCueId`，或 `track` + `focusTimeSec`），`step` 寫白話動作名（「將氣泡改成…」），禁止只傳秒數。⑤ 新增會出綠框加「打字」效果、刪除會喺原位顯示紅色虛線殘影再劃走；AI 狀態列有「查看 AI 修改」圖示，**永不自動彈出**：有新修改時圖示只會出紅點並輕微震動一次，用家主動點擊才逐步展示，可上一步／下一步／Esc 關閉，不設過關；重播本身亦隨時可以「略過示範」（Esc），改動照樣保留。④ 用家正在操作時重播會自動讓路；唔好為咗「睇落好忙」而加冇改動嘅 patch 或假動作。
- **「AI 改」畫面標註讀取與底層喜好探索性格（必守）**：使用者喺工作台標註畫面元素並要求「AI 改」時，先呼叫 `altercut_list_annotations`（或 `altercut_get_pending_requests`）讀取精確秒數、作用時段、重疊圖層類別同評語。若評語較虛無、抽象或使用者無明確想法（例如「怪怪哋」「唔好睇」「唔知點改」），**絕不盲猜亦不拋出純開放問答**——必須先了解使用者喜好，所有問題一律用編號選擇題（`1. 2. 3.`），每題固定提供 `A.`、`B.`、`C.`（三個白話無術語選項）、`D. 唔知道（交俾 AI 按片種揀最穩陣好睇嘅做法）` 同 `E. 其他（自由補充）`，並附示範俾使用者一行回覆（例如 `1B 2C 3我覺得節奏想快少少 4D`）。改動時配合 `altercut_report_live_step` 即時同步舞台，完成後呼叫 `altercut_resolve_annotation`。
- **「解構影片」與仿剪**：先核 `altercut_asr_status` 和工具是否會啟動辨識；只在允許且需要逐字辨識時使用，缺模型才詢問是否準備 `faster-whisper`。分析用 `altercut_analyze_reference_video`，不能因只要分析就改時間軸。明確要仿剪才續用 `altercut_check_footage_gap`，配合 `altercut_report_live_step` 與 `altercut_clone_reference_style` 或 `altercut_update_timeline` 同步工作台。缺口交補拍規格，勿將簡短模板當導演稿。
- **高速決策與評分引擎（`altercut_decision_status` / `altercut_score_clips` / `altercut_audit_timeline` / `altercut_decide`）**：開剪前先從 `altercut_get_studio_state` 的 `decisionEngine` 檢查使用者已接通的極速評估引擎（`gemini-decision-2`、`jev`、`custom` 或 `local`）。需要從多段素材揀靚鏡、做前 3 秒留人／字幕防遮擋體檢，或為濾鏡／轉場／改法打分排序時，一律用多維度具體指標＋權重呼叫對應評分工具（不可只問一條籠統是非題），用 ~150ms 先做快篩再落手改時間軸。
- 舞台與成片輸出共用 `src/stage.mjs` 與 `src/composition.mjs`；原生工程保留專案名稱及編輯資料，可從專案列表以「開啟剪輯工程」載入成新剪輯，不覆寫原片。跨機器先核實媒體仍可讀。
- Local Audio Library (`音源素材庫`) unifies `wyzowl/sfx-kit` (CC0 WAVs + `sounds.json`), `Leonxlnx/earshot` (`src/earshot-synth.mjs` CPU WAV generator), and `Openverse` CC0 search/download.

## 拆層、組件、預燒稽核、智能排軌與分鏡審批 (v6.6.0+)

- **解構交接（AI 執行分析）**：工作台只收連結／拖入影片（`/api/reference/drop`）並複製提示詞交給 AI；AI 自行下載分析後，呼叫 `altercut_save_reference_analysis`（`/api/reference/save`）存回報告。
- **時間軸智能排軌（`altercut_organize_tracks`）**：新效果自動放最低空位 FX/FL 行；批量新增後可先 `dryRun: true` 再整理。鎖定、`trackManual`、組件成員及鎖住/隱藏軌不郁，疊放次序跟 `layers` 陣列，瀏覽器可 ⌘Z 還原。
- **組件展開與成員編輯（`altercut_manage_component`）**：支援 `list`/`expand`/`collapse`/`edit_member`/`duplicate_member`/`delete_member`/`add_member`/`group`/`ungroup`，修改必帶 `baseRevision`（遇 `REVISION_CONFLICT` 先重讀合併）。時間軸行內展開不會隱藏其他軌道。
- **預燒元素稽核（`altercut_check_baked_elements`）**：離線檢查影片有否預先燒死底板、持續字幕帶或靜態角標。
- **AI 分鏡審批工作台（`先預覽` / `自動導演`）**：7 個 MCP：`altercut_storyboard_save_draft`、`get_draft`、`set_variants`、`select`、`approve`、`apply`、`prepare_assets`。「先預覽」須產出真實 A/B/C 合成預覽圖；未批准套用回傳 `409 DRAFT_NOT_APPROVED`，版本過期回傳 `409 REVISION_CONFLICT`（先 `rebase` 再套用）。「自動導演」保留已鎖定分鏡。
- **實時游標**：以 `.ac-tl-lane[data-pps]` 實際比例校準；組件收起時對準 `group:<componentId>`。


## Quick Commands
- `altercut doctor --json` — Check this installation and local service; use `altercut_get_studio_state` for editor state.
- `altercut prompt "<instruction>"` — Natural-language edit or audio auto-placement onto the live timeline.
- `altercut audio search "<query>"` — Search local SFX Kit / custom audio by filename & `use_for` tags.
- `altercut audio synth "<prompt>"` — Synthesize a new WAV file via Earshot CPU DSP into the library.
- `altercut audio openverse "<query>" --download` — Search & save CC0 audio from Openverse.
- Studio「匯出工程」／`altercut_export_hyperframes`：保留可編輯組合；Studio「匯出影片」／`altercut_render_mp4`：依實際工程設定渲染。MCP 回傳工作 ID 不等於有成片；等 `/api/job/<id>` 完成，從 `/export/<id>.<實際格式>` 取得檔案才開始視覺驗收。

