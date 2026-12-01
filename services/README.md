# `services/` — Downstairs: Isolated Microservices

Each microservice owns a distinct workload, failure domain, and private database schema.

## Architecture & Language Split

| Folder | Language | Responsibility | Phase |
| :--- | :--- | :--- | :--- |
| `gateway-edge/` | **Go** | API Gateway, Redis rate limits, CORS, security headers, OTel trace injection | Phase 1 |
| `passport-svc/` | **Go / TS** | Zero-trust EdDSA JWTs, refresh token reuse detection, cross-domain loot | Phase 1 |
| `presence-svc/` | **Go** | Real-time WebSockets + Redis Pub/Sub for live visitor fireflies | Phase 2 |
| `foundry-svc/` | **Go / TS** | gRPC + mTLS chaos triggers & live sanitized OpenTelemetry stream | Phase 3 |
| `studio-svc/` | **TypeScript** | RabbitMQ async shader/wallpaper worker + signed S3/R2 URLs | Phase 4 |
| `arcade-svc/` | **Go / TS** | Redis Sorted Set leaderboards + RabbitMQ anti-cheat replay verifier | Phase 5 |

## Strict Industry Rules

1. **Zero shared databases:** Service A never queries Service B's Postgres tables (`infra/docker/postgres/init` enforces separate roles).
2. **Contract-first communication:** All shared event payloads and gRPC schemas live inside `packages/contracts`.
3. **Go Workspace:** A root `go.work` file will be added in Phase 1 as soon as `services/gateway-edge/go.mod` is created.
