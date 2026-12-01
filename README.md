# Archipelago OS — Flagship Multi-Domain Portfolio

A living 3D spatial operating system where every island runs on its own subdomain, visual engine, adaptive audio biome, and event-driven microservice backend.

## Architecture Map

```text
flagship-archipelago/
├── apps/          # Upstairs: 3D web islands (hub, foundry, studio, arcade, signal)
├── services/      # Downstairs: Go & TypeScript microservices (gateway, passport, presence, ...)
├── packages/      # Shared glue (contracts, os-shell, three-kit, audio-engine, observability)
├── infra/         # Cloud-in-a-box (Docker Compose, Postgres isolation, RabbitMQ, OTel)
└── docs/          # Architecture Decision Records (ADRs) & step-by-step phase guides
```

## Quick Start (Phase 0)

1. Copy environment template:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Start local infrastructure (Postgres, Redis, RabbitMQ, OpenTelemetry + Jaeger):
   ```powershell
   docker compose -f infra/docker/compose.yaml up -d
   ```
3. Install JavaScript/TypeScript workspace packages:
   ```powershell
   pnpm install
   ```
4. Verify contracts build & typecheck:
   ```powershell
   pnpm typecheck
   ```

## Local Dev Dashboards (Once Docker Is Running)

| Service | URL / Address | Purpose |
| :--- | :--- | :--- |
| RabbitMQ Management | http://localhost:15672 | Inspect exchanges, queues & dead-letter queues (`guest` / `guest` dev default) |
| Jaeger Tracing UI | http://localhost:16686 | Inspect live distributed OpenTelemetry traces |
| PostgreSQL 17 | `localhost:5432` | Isolated per-service databases (`passport_db`, `arcade_db`, etc.) |
| Redis 7 | `localhost:6379` | Rate limits, Presence Pub/Sub, Arcade leaderboards |
| OTel Collector (OTLP) | `localhost:4317` (gRPC) / `localhost:4318` (HTTP) | Telemetry ingestion hub |

## Roadmap Phases

- **Phase 0 (Current):** Monorepo foundation, strict folder boundaries, local Cloud-in-a-Box, shared domain contracts
- **Phase 1:** Root 3D Skyhub (`apps/hub`) + Adaptive Audio + Go API Gateway (`gateway-edge`) + Zero-Trust Passport (`passport-svc`)
- **Phase 2:** Live Multiplayer Presence (`presence-svc`) + RabbitMQ Outbox Flow + `X` Live 3D OTel X-Ray
- **Phase 3:** `foundry.*` Server Bunker + gRPC/mTLS + Chaos & Resilience Console
- **Phase 4:** `studio.*` Glass Conservatory + Deconstruct Slider + Async Render Pipeline
- **Phase 5:** `arcade.*` Neon Pier + Playable 3D Mini-Games + Cross-Domain Loot + Anti-Cheat Worker
- **Phase 6:** `signal.*` Pirate Radio + Mobile Pocket OS + DevSecOps CI + Production Launch
