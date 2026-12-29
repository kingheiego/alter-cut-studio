# Alter Cut Studio 7.1.8

剪近鏡、試字幕，先看效果再剪。免費版內建 212 款效果，附兩套 AI 技能。A local video editor with a timeline, editable captions and an MCP server.

[五段實錄與完整能力表](guide/README.md) · [免費效果展示館](https://alter-cut-scenes.egow.workers.dev/zh-hant/showcase) · [選購素材包](https://alter-cut-scenes.egow.workers.dev/zh-hant/packs)

![真實編輯器、畫布與時間軸](guide/editor.jpg)

## 兩套技能怎樣合作？

| 技能 | 交給它的工作 | 例子 |
| --- | --- | --- |
| [Alter Creator](guide/alter-creator.png) | 拉片、節奏、腳本、補拍、原幀報告 | [拆解和逐鏡修改](guide/breakdown.gif) |
| [Alter Cut](guide/altercut.png) | 揀片、試款、剪接、字幕、合成和輸出 | [看看 6 秒成片](guide/latte.gif) |

![同一鏡先試三款，確認後才套用](guide/preview-first.gif)

## 用一句話開始 / Install with an AI assistant

將下面一句連同 **本頁的 GitHub 網址** 一起交給有本機操作權限的 AI：

> 幫我安裝 Alter Cut Studio，設定好內附嘅兩套 AI 技能及 MCP，並確認可以正常使用。

Or ask: “Install Alter Cut Studio, set up both included AI skills and MCP, and verify that they work.” Include this repository URL. A chat without local access can guide you, but cannot install software on your computer.

### 安裝及驗收 / Manual setup

1. Clone this repository with Git **or** extract its ZIP. You need only one copy. Check Node.js 22.19+ and both `ffmpeg` and `ffprobe`.
2. Run `node setup.mjs` here. It installs dependencies, checks the public MCP tool list and produces `first-render.mp4`. Play it. Run `npm start` and follow the local address it prints. Setup alone does **not** register tools in an AI client.
3. Read [Alter Creator](skills/alter-creator/SKILL.md) and [Alter Cut](skills/altercut/SKILL.md). Run `node connect.mjs codex` to inspect paths; replace `codex` with `claude`, `gemini`, `agy` or `muse` as appropriate. Review the paths for the current client. Use its skill installer, or add `--link-skills` to link the two folders in the default location. Do not overwrite a different installation.
4. Check the client's existing MCP servers. Only if missing and approved, register the printed **stdio** command and argument in the client, or run the printed `registerIfAbsent` argument array using the client CLI. Do not paste JSON into a shell. A client without local stdio needs its own trusted bridge. Do not expose the editor to the public internet.
5. Reload your client. Check that it can find **both** skills, call `altercut_get_studio_state`, then `altercut_list_effects` with `voice-04`. If a step fails, report that step; a playable sample is not proof of AI connectivity.

新手可以先講：「用內附 sample.mp4 截一幀，試三款開場，只做預覽，等我揀完先剪。」要看見素材才可分析。報告工具另需 Python 3；預設完整影片輸出使用 Chromium。無法啟用時可試 `node setup.mjs --ffmpeg-fallback`，部分效果可能省略。

更新前儲存並停止輸出，執行 `npm run update`，然後重查兩套技能及 MCP。移除接駁時只移除本次新增的服務及指向此副本的技能連結，先備份工程與媒體。


## Privacy and licence

Media stays local for offline editing. Connected AI assistants may access the files you share. Sound search sends search terms to Openverse. Optional cloud transcription may send audio and frames; voice providers receive scripts or recordings. Models, API access and packs may have separate costs. Never include keys in a project or chat.

GNU AGPL v3 or later, with additional permission for GSAP. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [third-party licences](THIRD_PARTY_LICENSES.md). Your edits and exports are yours; respect the rights to your source material. Demo coffee footage: Anna Frodesiak, *Latte art leaf - 01* (CC0).
