---
name: earshot-sfx
description: Synthesize custom CPU procedural WAV sound effects directly in Alter Cut when no existing recording fits.
---

# Earshot Procedural Audio in Alter Cut

Derived from `Leonxlnx/earshot` (MIT) synthesis idioms and integrated natively in `src/earshot-synth.mjs`.

## Available Procedural Families
- `whoosh`, `reverse-whoosh`, `pop`, `click`, `typing`, `impact`, `riser`, `shimmer`, `glitch`, `shutter`, `chime`, `coin`

## Usage
- UI: Open left tab `音源素材庫` -> `Earshot 程式碼造音效` -> describe sound (e.g. `"低沉轉場氣流聲 0.6秒"`) -> generates a descriptive `earshot-*.wav` file immediately playable on track `A1`.
- API / CLI: `POST /api/audio/earshot-make` or `altercut audio synth "<prompt>"`.
