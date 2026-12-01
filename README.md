# Cosmodrome — Flagship Multi-Domain 3D OS & Microservices Platform

A living 3D spatial operating system where an Orbital Launchpad (`hub`) connects isolated creative, gaming, and distributed-systems worlds—backed by Go microservices, Zero-Trust EdDSA authentication, RabbitMQ eventing, adaptive Web Audio, and live OpenTelemetry X-Ray tracing.

## Architecture Map

```text
cosmodrome/
├── .github/       # PR template, issue templates, and CI workflows
├── apps/          # Upstairs: 3D web worlds (hub, foundry, studio, arcade, signal)
├── services/      # Downstairs: Go & TypeScript microservices (gateway-edge, passport-svc, ...)
├── packages/      # Shared engines & contracts (contracts, audio-engine, three-kit, os-shell)
├── infra/         # Cloud-in-a-box (Docker Compose, isolated Postgres DBs, Redis, RabbitMQ, OTel)
└── docs/          # Architecture Decision Records (ADRs) & step-by-step phase guides
```

## Quick Start

1. Copy environment template (if not already present):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Boot local infrastructure (PostgreSQL 17, Redis 7, RabbitMQ 4, OpenTelemetry + Jaeger):
   ```powershell
   pnpm infra:up
   ```
3. Install JavaScript/TypeScript dependencies:
   ```powershell
   pnpm install
   ```
4. Run Phase 1 Go services (in two terminals, or via scripts):
   ```powershell
   cd services/passport-svc; go run ./cmd/server
   cd services/gateway-edge; go run ./cmd/gateway
   ```
5. Boot the 3D Cosmodrome Hub:
   ```powershell
   pnpm --filter @cosmodrome/hub dev
   ```

## Local Dashboards

| Service | Address | Purpose |
| :--- | :--- | :--- |
| Cosmodrome Hub (3D OS) | http://localhost:3000 | Floating 3D launchpad, adaptive audio, OS Dock, `Cmd+K` |
| Edge API Gateway (Go) | http://localhost:8080 | Rate limiting, EdDSA verification, trace injection, proxy |
| Passport Service (Go) | http://localhost:8081 | Ephemeral EdDSA JWTs, refresh rotation & reuse detection |
| RabbitMQ Management | http://localhost:15672 | Topic exchanges, queues & dead-letter inspection |
| Jaeger Tracing UI | http://localhost:16686 | Distributed OpenTelemetry traces |

## Roadmap Phases

- **Phase 0:** Monorepo foundation, strict 5-bucket layout, isolated Postgres DBs, local Docker cloud
- **Phase 1 (Current PR):** `.github` CI, Go `passport-svc` (EdDSA + reuse detection), Go `gateway-edge` (rate limiter, CORS, trace headers), `@cosmodrome/audio-engine`, `@cosmodrome/three-kit`, `@cosmodrome/os-shell`, `apps/hub`
- **Phase 2:** Live Multiplayer Presence (`presence-svc`) + RabbitMQ Outbox Flow + Live `X` 3D OTel X-Ray
- **Phase 3:** `foundry.*` Server Bunker + gRPC/mTLS + Chaos & Resilience Console
- **Phase 4:** `studio.*` Glass Conservatory + Deconstruct Slider + Async Render Pipeline
- **Phase 5:** `arcade.*` Neon Pier + Playable 3D Mini-Games + Cross-Domain Loot + Anti-Cheat Worker
- **Phase 6:** `signal.*` Pirate Radio + Mobile Pocket OS + DevSecOps CI + Production Launch
