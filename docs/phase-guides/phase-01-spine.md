# Phase 1 Deep-Dive Guide: The Spine

Phase 1 connects your **3D Orbital Launchpad (`apps/hub`)** upstairs to two production-patterned **Go microservices (`gateway-edge`, `passport-svc`)** downstairs, wrapped in an adaptive Web Audio synthesizer and a zero-lag glass OS shell.

---

## 1. Zero-Trust Auth: Asymmetric EdDSA JWTs + Reuse Detection (`services/passport-svc`)

### Plain English
Instead of trusting every visitor cookie blindly or keeping a giant shared secret password on every server, **only `passport-svc` holds the private stamp**. Every other service checks stamps using a public key anyone can safely read (`/.well-known/jwks.json`).

### Under the Hood
1. **Ed25519 (EdDSA) over HS256:**
   - With `HS256`, every service verifying tokens must hold the *signing* secret—meaning compromising one downstream service lets attackers forge tokens.
   - With `EdDSA`, `passport-svc` signs JWTs with an **Ed25519 private key** and publishes the RFC 8037 OKP public key via `GET /.well-known/jwks.json`. `gateway-edge` caches that public key in memory and verifies signatures cryptographically with zero network hop per request.
2. **Hashed Refresh Tokens + Family Reuse Detection:**
   - Access tokens expire in **15 minutes** (`cosmodrome_access`, `HttpOnly`).
   - Refresh tokens (`cosmodrome_refresh`) are strictly **path-scoped to `/v1/passport/refresh`**, so browsers never attach them on normal API calls.
   - We never store raw refresh tokens in PostgreSQL—only their **SHA-256 hex digest** (`token_hash`), grouped under a `family_id`.
   - **The Thief Trap:** Every `/v1/passport/refresh` marks the old token `used_at = NOW()` and issues a new child token in the same `family_id`. If an already-used token is replayed (`used_at IS NOT NULL`), `passport-svc` executes an atomic transaction revoking **every token in that `family_id`** and returns `401 token_reuse_detected`.

---

## 2. The Hardened Edge Bouncer (`services/gateway-edge`)

### Plain English
Frontend apps never call backend services or databases directly. Every request must walk past one strict Go bouncer that checks rate limits, strips bad origins, stamps a trace barcode, and validates wristbands.

### Under the Hood
- **Atomic Redis Sliding-Window Rate Limiter:** Naive fixed-window counters allow 2x bursts right across minute boundaries (`00:59` + `01:00`). Our Lua script in `internal/ratelimit/limiter.go` removes expired timestamps (`ZREMRANGEBYSCORE`), checks cardinality (`ZCARD`), and records the request inside a **single atomic Redis operation** (with a graceful in-memory fallback if Redis isn't running locally).
- **W3C `traceparent` Injection:** Every request without an upstream trace receives a cryptographically random 16-byte Trace ID and 8-byte Span ID (`00-<traceId>-<spanId>-01`), returned to the browser in `X-Trace-ID` and forwarded downstream—ready for Phase 2's live 3D X-Ray!

---

## 3. Smooth 60–120 FPS 3D, Per-Zone Atmospheres & Procedural Game Audio (`three-kit` + `audio-engine`)

### Plain English
Instead of loading heavy MP3 sound files, using flat geometric boxes, or spamming React state 60 times a second, every island uses procedurally sculpted terrain, refractive glass domes, bokeh fireflies, selective HDR bloom, and a live 3D companion (`Nova`) that shifts its aura and flight style per zone.

### Under the Hood
- **Per-Zone Atmosphere Interpolation:** `resolveAtmosphere` smoothly lerps the sky dome zenith/horizon, solar halo (`uSunDir`), exponential horizon fog (`<fogExp2>`), and specular water shaders whenever you switch between `Hub`, `Foundry`, `Studio`, `Arcade`, and `Signal`.
- **Zero-Allocation Render Loop:** `InstancedCrystalField` renders 180 distant prism shards in **1 GPU draw call**, `SoftFireflies` uses a custom Gaussian radial fragment shader, and `Nova` (`CompanionBot`) interpolates position, turn banking, and eye blinks inside `useFrame` with zero per-frame React re-renders.
- **Selective Post-Processing:** `EffectComposer` applies `Bloom` (`luminanceThreshold: 0.85`) and `Vignette` in `ultra` and `balanced` tiers, and disables automatically in `lite` mode.
- **Pause-Menu Low-Pass Filter:** When you press `Cmd+K` or open your Passport Backpack, `CosmodromeAudioEngine.setMuffled(true)` smoothly sweeps a `BiquadFilterNode` down from `18,000 Hz` to `650 Hz`, giving that warm "behind-glass" pause-screen audio feel.
