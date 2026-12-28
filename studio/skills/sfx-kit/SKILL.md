---
name: sfx-kit
description: Choose and sync CC0 studio sound effects from wyzowl/sfx-kit using filename, use_for, avoid_for, and sync.at metadata.
---

# SFX Kit AI-Guided Selection & Placement

Integrated from `wyzowl/sfx-kit` (CC0-1.0) in `public/sfx-kit/sounds.json` and `public/sfx-kit/GUIDE.md`.

## Rules
1. Place clicks switching a cut ~50ms ahead (`sync.at` subtracted from visual cut time).
2. Keep continuous typing audio synchronized across multi-character typewriter animations; stay silent on static reading pauses.
3. Inspect `filename`, `use_for`, `avoid_for`, and `tags` before adding to track `A1`.
4. Full 320-WAV bundle installs seamlessly via `AlterCut-Course-Pack-v5.alterpack.zip`.
