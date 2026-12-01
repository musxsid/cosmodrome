# `packages/` — Shared Glue & Reusable Engines

Shared libraries imported cleanly across `apps/` and TypeScript `services/` via workspace dependencies (`@cosmodrome/*`).

## Packages Overview

| Package | Role | Phase |
| :--- | :--- | :--- |
| `contracts/` | Single source of truth for Island IDs, Audio Biomes, Event names, Session/Telemetry types | **Phase 0 & 1 (Active)** |
| `audio-engine/` | Web Audio adaptive biome crossfader, procedural UI SFX, low-pass filter, analyser | **Phase 1 (Active)** |
| `three-kit/` | Reusable GLSL shaders, damped camera rig, instanced starfield, adaptive FPS scaler | **Phase 1 (Active)** |
| `os-shell/` | Shared Glass OS Dock, `Cmd+K` Recruiter Express, Backpack, Live Telemetry HUD | **Phase 1 (Active)** |
| `observability/` | Shared OpenTelemetry initialization and structured logging helpers | Phase 2 |
