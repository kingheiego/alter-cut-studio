# AI Agent Setup & Onboarding Guide (`AI_SETUP.md`)

> This file is written for AI coding agents (**Codex**, **Claude Code**, **Antigravity**, **Cursor**, etc.) so you can install, verify, connect MCP, and teach the user how to use **Alter Cut Studio** with zero guesswork.

## 1. Environment Preflight

Check these two prerequisites before doing anything else:

```bash
node -v        # Required: >= 22.19.0
ffmpeg -version && ffprobe -version
```

If either is missing, install or guide the user:
- macOS: `brew install node ffmpeg`
- Windows: `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg`
- Linux (Debian/Ubuntu): install Node 22+ and `sudo apt install ffmpeg`

## 2. Install Dependencies & Run End-to-End Smoke Test

From the repository root (the folder containing `setup.mjs` and `studio/`):

```bash
node setup.mjs
```

What `setup.mjs` verifies automatically:
1. Runs `npm ci --ignore-scripts` inside `studio/`.
2. Starts the local server and checks `/api/doctor`.
3. Starts `studio/mcp-server.mjs` over stdio and confirms MCP tools respond.
4. Creates a test project from `sample.mp4` and renders `first-render.mp4` in the repository root.

Verify `first-render.mp4` exists and has non-zero size (`ffprobe first-render.mp4`). If Chromium cannot launch in a restricted container, re-run with `node setup.mjs --ffmpeg-fallback`.

## 3. Start the Local Editor

From the repository root (auto-opens browser, or pass `-- --no-open` in headless sessions; safe to run even if already running):

```bash
npm start
# or: node start.mjs --no-open
```

Default URL: `http://127.0.0.1:48173` (override port with `ALTER_PORT=<port>` if busy).
Verify readiness with:

```bash
curl -sf http://127.0.0.1:48173/api/health
```

## 4. Connect MCP & Official Skills

### MCP Server (`alter-cut`)
Register `studio/mcp-server.mjs` as a stdio MCP server in the user's host tool:

```json
{
  "mcpServers": {
    "alter-cut": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/alter-cut-studio/studio/mcp-server.mjs"],
      "env": {
        "ALTER_BASE_URL": "http://127.0.0.1:48173"
      }
    }
  }
}
```

### Official Skills (Copy the full folders, not just `SKILL.md`)
- `skills/altercut/` — editing workflow, visual verification gate, canvas pinning, cropping, background removal, `.acpack` installation.
- `skills/alter-creator/` — video deconstruction, shot-by-shot storyboards, script feedback, and style remixing.

Install both folders into the host tool's skills directory (e.g. `~/.codex/skills/`, `~/.claude/skills/`, or the project's agent skills folder).

## 5. Codex × OpenAI Sound Automatic Custom SFX Vault & Beat-Sync

When you are running inside **Codex / ChatGPT** (or any model/environment with native **OpenAI Sound** stereo text-to-audio generation):
- **Automatic invocation**: Whenever the user asks you to edit a video, add motion effects/transitions, remix a reference video, or prepare a finished cut, **automatically elevate the edit** without waiting for them to ask for sound effects:
  1. Call `altercut_plan_sound_cues` to scan timeline cuts, transitions, and visual FX layers, checking the user's persistent local **Custom SFX Vault (`專屬音效庫`)** first.
  2. For key hooks, brand reveals, transitions, UI pop-ins, ambience, or ASMR foley without a bespoke vault match, generate high-fidelity stereo audio with native **OpenAI Sound** across 5 creator categories (`commercial-luxury`, `transition-sfx`, `tech-ui`, `cinema-ambience`, `asmr-foley`), then call `altercut_catalog_custom_sound` (`filePath`, `name`, `category`, `prompt`, `projectId`, `at`) to measure exact acoustic transient peak (`sync.at` millisecond lead-in alignment), permanently catalog into `專屬音效庫`, place onto the timeline, and duck background levels via `altercut_auto_duck_bgm`.
  3. *(If running in an agent environment without native OpenAI Sound, fall back cleanly to `altercut_search_audio`, `altercut_earshot_synth`, and `altercut_openverse_download`.)*
- **Proactive delivery highlight**: Always tell the user in your summary that you detected Codex and proactively used **OpenAI Sound** to craft copyright-free bespoke stereo SFX, list the frame-synced timestamps & ducking mix, and note how many new sounds were permanently archived into their local **Custom SFX Vault (`專屬音效庫`)** for reuse in every future video.

## 6. Installing `.acpack` Ongoing Effect Drops / Asset Packs

When the user downloads a signed `.acpack` file from the Ongoing Effect Drops repo or purchases a themed asset pack:
- **Via MCP**: call `altercut_install_pack` with `{ "path": "/absolute/path/to/file.acpack" }`.
- **Via UI**: open **Effects → Packs (效果 → 素材包)** and drag-and-drop the `.acpack` file.
- Never modify files inside an `.acpack` archive; each pack is Ed25519-signed and tampered archives are rejected for security.

## 7. First-Time User Walkthrough (Explain Briefly After Setup)

Once `http://127.0.0.1:48173` is open, give the user a 3-line summary in their language:
1. Click **New Project** and drop in a video or transparent PNG.
2. Pick any effect under **Effects → Motion**, then click directly on the canvas to edit text, colours, fonts, crop, distort, or remove background.
3. Click **Export** (top right) for watermark-free MP4, or ask the AI directly in chat to edit the live timeline with `⌘Z` undo.
