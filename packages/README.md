# `packages/` — Shared Glue & Reusable Engines

Shared libraries imported cleanly across `apps/` and TypeScript `services/` via workspace dependencies (`@archipelago/*`).

## Packages Overview

| Package | Role | Phase |
| :--- | :--- | :--- |
| `contracts/` | Single source of truth for Island IDs, Audio Biomes, Event names, Zod/Protobuf schemas | **Phase 0 (Active)** |
| `os-shell/` | Shared Glass OS Dock, `Cmd+K` Recruiter Express, Backpack, `X` Telemetry HUD | Phase 1 |
| `three-kit/` | Reusable GLSL shaders, damped camera rigs, instancing helpers, adaptive FPS scaler | Phase 1 |
| `audio-engine/` | Web Audio adaptive biome crossfader, procedural UI SFX, low-pass filter, analyser | Phase 1 |
| `observability/` | Shared OpenTelemetry initialization and structured logging helpers | Phase 2 |
