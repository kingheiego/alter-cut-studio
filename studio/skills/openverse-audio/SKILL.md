---
name: openverse-audio
description: Search and download keyless CC0/public-domain audio tracks and SFX from Openverse into Alter Cut's local library.
---

# Openverse Audio Search & Download

Queries `https://api.openverse.org/v1/audio/` without requiring API keys, converts selected audio to normalized 44.1kHz stereo WAV (`openverse-<slug>-<id>.wav`), saves license/creator metadata, and makes it draggable to track `A1`.

- CLI: `altercut audio openverse "ambient synth" --download`
- API: `GET /api/audio/openverse?q=...` and `POST /api/audio/openverse-download`
