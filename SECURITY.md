# Security Policy

## Local-First & Zero-Telemetry Architecture

- **Alter Cut Studio** runs locally on `127.0.0.1` by default (`ALTER_BIND_HOST=127.0.0.1`).
- Mutating HTTP endpoints enforce same-host / local-MCP origin verification to prevent cross-site request forgery from untrusted web pages.
- No video, audio, transcript, or project file leaves your machine unless you explicitly trigger an optional online feature (Openverse sound search or your own configured AI/TTS API key).

## Signed `.acpack` Effect Packs

- Effect packs (`.acpack`) contain executable vector/canvas drawing modules and are verified offline before loading:
  1. Archive extraction enforces strict path-traversal, symlink, file-count, and uncompressed zip-bomb limits.
  2. Every file in the archive is verified against SHA-256 digests listed in `altercut-effects.json`.
  3. The canonical manifest is verified against the built-in Ed25519 public key (`studio/src/effect-pack-keys.mjs`) before any module is imported.
- Tampered or unsigned `.acpack` archives are rejected automatically.

## Reporting a Vulnerability

If you discover a security issue (e.g., CSRF bypass, archive extraction traversal, or signature verification flaw), please report it privately via GitHub Security Advisories on this repository rather than opening a public issue with exploit details.
