# `apps/` — Upstairs: 3D Frontend Worlds

Each folder inside `apps/` is an independent web experience mapped to its own subdomain and sensory biome.

## Planned Islands

| Folder | Subdomain | Vibe & Purpose | Phase |
| :--- | :--- | :--- | :--- |
| `hub/` | `yourdomain.dev` | Root 3D Skyhub, OS Cockpit, Monorail Navigator, Recruiter Express | Phase 1 |
| `foundry/` | `foundry.*` | Server Bunker, Interactive Software Projects & Live Chaos Lab | Phase 3 |
| `studio/` | `studio.*` | Glass Conservatory, Art Dioramas, Deconstruct Slider & Shaders | Phase 4 |
| `arcade/` | `arcade.*` | Neon Pier, Playable 3D Mini-Games & `Tab` Dev X-Ray | Phase 5 |
| `signal/` | `signal.*` | Pirate Radio Spire, Devlogs, Audio Mixer & Guestbook | Phase 6 |

## Boundary Rules

1. Apps **never** talk directly to databases or internal microservices—all traffic goes through `gateway-edge`.
2. Shared OS HUD, 3D utilities, audio engine, and contracts live in `packages/`.
3. Apps are kept cleanly separated until their phase arrives so nothing feels bloated or scattered.
