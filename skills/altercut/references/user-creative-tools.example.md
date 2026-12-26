---
schema_version: 1
updated_at: "YYYY-MM-DD"
svg_vectors: auto # auto | ask_before_generate | off
image_elements: ask_before_generate # auto | ask_before_generate | off
video_clips: ask_before_generate # auto | ask_before_generate | off
image_tools: []
# Example:
# image_tools:
#   - name: "Google Flow"
#     url: "https://labs.google/fx/tools/flow"
#     preferred: true
#   - name: "ChatGPT"
#     url: "https://chatgpt.com"
#     preferred: false
video_tools: []
# Example:
# video_tools:
#   - name: "Google Flow"
#     url: "https://labs.google/fx/tools/flow"
#     preferred: true
---

# Creative Tools Profile (Example Template)

> Copy this template to `~/.altercut/creative-tools-profile.md` and run `chmod 600 ~/.altercut/creative-tools-profile.md`.
> Optional git-ignored fallback: `<skill-dir>/references/creative-tools-profile.local.md`.
> Do NOT store passwords, API keys, access tokens, or cookies in this file.

## Approval Gates Summary

- **Code SVG vectors (`svg_vectors`)**: `auto` — Write, edit, and iterate on SVG vector layers freely without asking beforehand.
- **Static image elements (`image_elements`)**: `ask_before_generate` — Ask before opening or submitting requests to paid image tools. (Change to `auto` if you want the agent to freely generate stickers, transparent PNG props, graphic layers, and backgrounds to choose from.)
- **AI video clips (`video_clips`)**: `ask_before_generate` — Always state the shot concept, editing usage, and count and wait for explicit approval before submitting any video generation. (Change to `off` to use your own footage only.)

## Configured Tools

- **Image tools**: Replace with your preferred tools (e.g., Google Flow, ChatGPT, Gemini, Midjourney) or leave empty for local-only mode.
- **Video tools**: Replace with your preferred tools (e.g., Google Flow, Runway, Kling, Sora) or leave empty for own-footage-only mode.

## Notes

- Say `"update my image tool settings"` or `"改我的生圖工具設定"` anytime to revise this profile.
