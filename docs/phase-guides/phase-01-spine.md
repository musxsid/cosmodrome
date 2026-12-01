# Phase 1 Deep-Dive Guide: The Spine & Coastal Overworld

Phase 1 pairs your **Vast Warm 3D Archipelago (`apps/hub`)** upstairs with two production-patterned **Go microservices (`gateway-edge`, `passport-svc`)** downstairs, guided step-by-step by **Kori** your floating Spirit Guide.

---

## 1. Zero-Trust Auth: Asymmetric EdDSA JWTs + Reuse Detection (`services/passport-svc`)

### Plain English
Instead of trusting visitor cookies blindly or storing one shared password across every server, **only `passport-svc` holds the private stamp**. Downstream services verify passports offline using a published public key (`/.well-known/jwks.json`).

### Under the Hood
1. **Ed25519 (EdDSA) over HS256:** `passport-svc` signs short-lived (15 min) access JWTs using an Ed25519 private key and publishes an RFC 8037 OKP public key set via `GET /.well-known/jwks.json`.
2. **Hashed Refresh Tokens + Family Reuse Detection:** Refresh tokens (`cosmodrome_refresh`) are strictly **path-scoped to `/v1/passport/refresh`** and persisted in `passport_db` strictly as SHA-256 hashes (`token_hash`) grouped by `family_id`. Replaying a previously rotated token atomically revokes every token in that `family_id` and returns `401 token_reuse_detected`.

---

## 2. The Hardened Edge Gateway (`services/gateway-edge`)

- **Atomic Redis Sliding-Window Rate Limiter:** Uses a Redis Lua sorted-set script (`ZREMRANGEBYSCORE` + `ZCARD` + `ZADD`) so boundary bursts cannot bypass per-IP quotas, with graceful local fallback when Redis isn't running.
- **W3C `traceparent` Injection:** Assigns a 16-byte Trace ID (`X-Trace-ID`) to every request before proxying upstream.

---

## 3. Warm Vast 3D Open World, CC0 Models & Kori Spirit Guide (`three-kit` + `os-shell`)

- **Curated CC0 `.glb` Assets (`apps/hub/public/models/`):** Stylized trees, sailboats, docks, treasure chests, windmills, watermills, blossom fountains, boardwalk arcade booths, and coastal lighthouse—organized cleanly by kit with compact `colormap.png` textures (~1 MB total!).
- **Shoreline Surf Foam & Horizon Mountains (`oceanShader.ts` + `DistantHorizon.tsx`):** The ocean shader computes distance to every island anchor in real time to blend shallow turquoise shallows with animated white surf foam, framed by distant mountain silhouettes and soaring seabirds.
- **Guided Story Mode + Free Roam Toggle:** Kori's Spirit Walkthrough is ON by default to lead visitors across 5 chapters and 15 interactive tasks (`Light the Harbor`, `Peel Glass Layers`, `Catch Sunset Rings`, `Survive Clockwork Storm`, `Release Sky Lantern`), while toggling **Free Roam** immediately unlocks open-world roaming.
- **Zero-Allocation Procedural Web Audio (`audio-engine`):** Synthesizes 5 island ambient biomes mathematically (0 KB audio downloads) with a 650 Hz low-pass pause-screen muffle filter behind modal dialogs.
