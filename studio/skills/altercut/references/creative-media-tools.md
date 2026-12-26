# 創意視覺與生圖／生片工具詢問及個人檔案

## 為什麼需要先問這件事

很多使用者不知道：剪片代理在編輯過程中，不只能套用內建效果與文字，還可以：

- 直接撰寫可編輯的 **SVG 向量圖層**（圖示、裝飾線、徽章、標籤、幾何底圖）
- 自動開啟或調用使用者自己已在使用的 **網頁或付費 AI 生圖／生片工具**（例如 Google Flow、ChatGPT、Gemini、Midjourney、Runway、Kling、Sora 等），產出透明 PNG 道具、貼紙、分層背景或 B-roll 空鏡

不同使用者擁有的工具、付費額度與授權習慣都不同。為了既不浪費對方的付費額度，又能讓願意授權的使用者少操心、一次到位，代理必須先檢查個人檔案，沒有設定時再用最白話的三條選擇題一次問清楚，之後永久沿用。

> **Why this exists (EN):** Most users don't realize their AI editing agent can write custom SVG vector graphics or open/invoke their own paid web AI image/video tools (e.g., Google Flow, ChatGPT, Gemini, Midjourney, Runway, Kling, Sora) during an edit. Checking a per-user profile once—and asking 3 plain multiple-choice questions only when no profile exists—respects every user's tools and credits without repeating setup every session.

---

## Step 1 — 先讀既有個人檔案（不要每次重問）

在任何需要自訂視覺元素的剪片任務開始前，按以下順序讀取：

1. **主檔案（跨版本、跨技能升級永久保留）**：`~/.altercut/creative-tools-profile.md`
2. **備選檔案（可選、僅放本機、須被 `.gitignore` 排除）**：`<skill-dir>/references/creative-tools-profile.local.md`

- 若檔案已存在且欄位完整，**直接按裡面的工具與批准門檻執行**，不要重複提問。
- 若檔案不存在、空白，或使用者主動要求修改設定，才進入 Step 2。

> **EN:** Check `~/.altercut/creative-tools-profile.md` first (primary, persists across app/skill upgrades), then optional git-ignored `<skill-dir>/references/creative-tools-profile.local.md`. If populated, follow it immediately without re-asking.

---

## Step 2 — 首次詢問：三條白話選擇題（零術語、不問 API）

**觸發時機**（符合其一即可）：
- 剪片過程第一次需要自訂視覺元素（貼紙、去背透明 PNG 道具、圖像圖層、質感背景或 B-roll 空鏡），而且目前沒有個人檔案；
- 使用者主動說「設定生圖工具」、「改我的生圖工具設定」、「update my image tool settings」等。

**提問規則**：一律用編號選擇題 `1.`、`2.`、`3.`，每題包含 `A.`、`B.`、`C.`、`D.`（最穩妥預設）、`E.`（自由補充），不詢問 API Key、MCP、Endpoint 或任何工程設定，並附上單行回覆範例。

### 繁體中文可直接發送範本

為了之後剪片能幫你做到更合適的貼紙、道具圖層或空鏡畫面，先花十秒確認你的工具偏好（只需答一次，之後會幫你記住，不用每次重問）：

1. 你平時有沒有付費或常用的 AI 生圖／生片工具（例如 Google Flow、ChatGPT、Gemini、Midjourney、Runway、Kling 等），願意讓 AI 在剪片需要自訂視覺元素時自動開啟或調用？
   - `A.` 有，我有常用的**生圖工具**（可於 `E.` 或下一行寫名稱／網址）
   - `B.` 有，我有常用的**生圖及生片工具**
   - `C.` 沒有，或暫時只用**本機代碼 SVG 與內建效果**
   - `D.` 不確定（交給 AI 按預設處理：先用零成本本機 SVG 與內建效果，真有需要才問我）
   - `E.` 其他（請直接寫工具名稱或網址）

2. 對於**靜態圖片元素**（透明 PNG 道具、貼紙、圖像分層、背景紋理）以及**代碼 SVG 向量圖層**，希望 AI 怎麼做？
   - `A.` **自由嘗試**：SVG 與我的生圖工具都可直接多做幾款給我挑選，不必逐張事前批准
   - `B.` **SVG 自由、生圖先問**：零成本代碼 SVG 可自由試；開啟付費生圖工具前先問我
   - `C.` **每次都先問**：無論哪種圖片素材，建立前都先取得我同意
   - `D.` 不確定（交給 AI 按預設處理：零成本 SVG 自由試，需要花費付費額度時先問我）
   - `E.` 其他（自由補充）

3. 對於 **AI 生成影片片段**（B-roll 空鏡／動態背景），你希望採用哪種批准方式？
   - `A.` **先報批再生成**：每次提交影片生成前，先交代畫面內容、用途與數量，等我明確同意
   - `B.` **短片可先試**：短鏡頭可自動試做；較長或大批量生成前先問我
   - `C.` **不生成 AI 影片**：只使用我自己提供的實拍／現有素材
   - `D.` 不確定（交給 AI 按最穩妥預設處理：所有 AI 影片生成提交前都先問我批准）
   - `E.` 其他（自由補充）

你可以用一行直接回覆，例如：`1A 2A 3A` 或 `1E Google Flow + ChatGPT, 2A, 3A`

### English Ready-to-Send Template

Before we build custom visuals for your edit, let's take 10 seconds to save your creative tool preferences (asked once and remembered for future sessions):

1. Do you have any paid or frequently used AI image/video tools (e.g., Google Flow, ChatGPT, Gemini, Midjourney, Runway, Kling) that the AI can open/use automatically when an edit needs custom visual elements?
   - `A.` Yes, I use **image tools** (list names/URLs if you'd like)
   - `B.` Yes, I use **both image and video tools**
   - `C.` None, or keep **local SVG & built-in effects only**
   - `D.` Not sure (safest default: zero-cost local SVG & built-in effects, ask only when needed)
   - `E.` Other (write tool names or URLs)

2. For **static image elements** (transparent PNG props, stickers, graphic layers, textures) and **code SVG vectors**, how should the AI proceed?
   - `A.` **Freely try & create** with both SVG and my image tools, then show me options
   - `B.` **SVG freely, ask for paid image tools**: iterate on code SVG freely, ask before opening paid image tools
   - `C.` **Always ask** before creating any image
   - `D.` Not sure (safest default: iterate on zero-cost SVG freely, ask before spending paid credits)
   - `E.` Other (free text)

3. For **AI-generated video clips** (B-roll / dynamic backgrounds), what approval rule do you want?
   - `A.` **Always ask explicit approval BEFORE submitting** video generation, stating the shot concept, usage, and count
   - `B.` **Auto-try short clips**; ask before longer clips or heavy batches
   - `C.` **Never generate AI video** — use my own footage only
   - `D.` Not sure (safest default: always ask explicit approval before generating any AI video)
   - `E.` Other (free text)

Reply in one line, e.g., `1A 2A 3A` or `1E Google Flow + ChatGPT, 2A, 3A`.

---

## Step 3 — 立即寫入個人檔案（絕不提交進程式庫）

收到回覆後，立即按 [範本格式](user-creative-tools.example.md) 建立或更新：

- **主路徑（建議）**：`~/.altercut/creative-tools-profile.md`
  - 建立目錄 `~/.altercut/`（若不存在），並執行 `chmod 600 ~/.altercut/creative-tools-profile.md`。
- **備選路徑（可選）**：`<skill-dir>/references/creative-tools-profile.local.md`（匹配 `.gitignore` 中的 `*.local.md`，絕不會被提交）。

**安全守則（強制）**：
- 只記錄：**工具名稱、可選網址、授權門檻（`auto` / `ask_before_generate` / `off`）、偏好備註與更新日期**。
- **嚴禁**寫入密碼、API Key、Access Token、Cookie 或任何登入憑證。
- 提示使用者：日後隨時只要說 `「改我的生圖工具設定」` 或 `"update my image tool settings"`，就可以修改或重設這份個人檔案。

> **EN:** Save immediately to `~/.altercut/creative-tools-profile.md` (`chmod 600`) using [user-creative-tools.example.md](user-creative-tools.example.md). Optional fallback: git-ignored `<skill-dir>/references/creative-tools-profile.local.md`. NEVER store passwords, API keys, tokens, or cookies. Users can say "update my image tool settings" anytime to revise it.

---

## Step 4 — 執行門檻規則（嚴格遵守）

| 門檻值 | 意義 | 代理必須怎樣做 |
|---|---|---|
| `auto` | 已授權自由使用 | 可直接開啟／調用已登記的工具（MCP、網頁界面或本機 SVG）反覆嘗試多款方案，再把合適候選放上時間軸或給使用者挑選，不必逐件事前批准。 |
| `ask_before_generate` | 提交前先報批 | 在正式送出生成請求前，先用白話交代「**畫面內容、剪輯用途、預計數量**」，等使用者明確同意後才執行提交。 |
| `off` | 停用外部生成 | 全程維持 100% 本機處理，只使用：代碼 SVG 向量圖層、`altercut_remove_background`、`altercut_crop_clip`、`altercut_pin_to_surface` 與內建效果。 |

補充原則：
- **不同使用者可以設定完全不同的工具與門檻**，完全不需要修改這份共用技能檔。
- 若個人檔案指定了某項外部工具，但當前環境尚未登入或找不到可用入口，應直白說明缺少哪一步，**不要假裝已生成，也不要私自改用未授權的付費工具**。
- 若選項為 `D.`（交給 AI 預設），一律寫入最安全組合：`svg_vectors: auto`、`image_elements: ask_before_generate`、`video_clips: ask_before_generate`。

> **EN:** Honor saved gates strictly: `auto` = open tool/MCP/web UI and iterate freely; `ask_before_generate` = pitch shot concept, usage, and count and wait for explicit approval before submitting; `off` = stay 100% local using SVG + `altercut_remove_background` + `altercut_crop_clip` + `altercut_pin_to_surface`. Every user can configure different tools without editing the shared skill.
