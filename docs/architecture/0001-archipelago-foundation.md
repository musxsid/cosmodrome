# ADR-0001: Multi-Domain 3D Archipelago Foundation & Polyglot Microservices

- **Status:** Accepted
- **Date:** 2026-12-01
- **Decision Makers:** Founder / Tech Lead & Architecture Team

## Context

We are building a flagship multi-domain portfolio structured as a **Living 3D Spatial OS** where each subdomain (`hub`, `foundry`, `studio`, `arcade`, `signal`) delivers a distinct 3D visual engine, adaptive game-style audio biome, and real interactive backend workloads—while showcasing production system design, security, and observability.

## Decisions

1. **Monorepo with Strict 5-Bucket Boundaries (`apps/`, `services/`, `packages/`, `infra/`, `docs/`)**
   - Keeps every island app, microservice, shared contract, and deployment config discoverable in seconds without scattering files across unrelated repositories.
2. **Polyglot Stack: TypeScript (3D Web + Rapid Services) + Go (Edge Gateway & Real-Time Presence)**
   - **Frontend (`apps/*`):** TypeScript + Next.js + React Three Fiber (Three.js) + Web Audio API for consistent 60–120 FPS rendering, progressive streaming, and PWA support.
   - **Backend (`services/*`):** Go for `gateway-edge` and `presence-svc` (low memory footprint, fast startup, strong concurrency for rate limiting and WebSockets) paired with TypeScript/Go domain services.
3. **Contract-First Shared Registry (`packages/contracts`)**
   - Island manifests, audio biome IDs, artifact IDs, and RabbitMQ topic routing keys live in a single typed package so apps and services never drift out of sync.
4. **Workload-Driven Infrastructure & Security Isolation (`infra/docker`)**
   - Separate per-service PostgreSQL databases and least-privilege roles (`NOSUPERUSER NOCREATEDB NOCREATEROLE`) enforce service data boundaries from Day 1.
   - Redis handles rate limits, Pub/Sub presence fan-out, and arcade leaderboards.
   - RabbitMQ handles async verification, render pipelines, and retries/DLQs.
   - All telemetry flows through a central OpenTelemetry Collector before reaching Jaeger—giving us a single boundary to scrub PII before feeding live trace visualizations into the 3D X-Ray mode.

## Consequences

- **Positive:** Clean separation of concerns, low local RAM usage (~15–30 MB per Go service), strong security posture, and natural vertical-slice phasing.
- **Tradeoff:** Requires Docker for local stateful dependencies and discipline to keep shared contracts updated before implementing cross-service features.
