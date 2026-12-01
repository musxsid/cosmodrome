# Phase 0 Deep-Dive Guide: Foundation & Cloud-in-a-Box

Welcome to **Phase 0**. Every file created in this phase has one job: keep your entire project **clean, predictable, and impossible to turn into spaghetti** as it grows across 6 phases.

---

## 1. Why a Monorepo (`pnpm` + `Turborepo`)?

### Plain English
Instead of scattering 10 separate folders across your hard drive for the frontend, backend, shared types, and Docker configs, everything lives inside **one structured headquarters**.

### Under the Hood
- **`pnpm-workspace.yaml`** tells `pnpm` that `apps/*`, `packages/*`, and `services/*` can share local dependencies cleanly via workspace links (`workspace:*`) without publishing anything to npm.
- **`turbo.json`** builds a dependency graph. For example, `"dependsOn": ["^build"]` tells Turborepo: *"If `apps/hub` depends on `@archipelago/contracts`, always build `contracts` first—and cache unchanged builds so rebuilds take milliseconds."*

---

## 2. Why `@archipelago/contracts` Exists Before Any UI or API

### Plain English
Imagine the frontend calls an island `"arcade-island"`, the backend calls it `"arcade"`, and RabbitMQ expects `"arcade.score"`. Boom—silent bugs everywhere. `packages/contracts` is the **rulebook** everyone agrees on first.

### Under the Hood
Inside `packages/contracts/src/index.ts`:
- `ISLANDS`: Single source of truth for island IDs, subdomain prefixes, accent colors, and adaptive `audioBiome` identifiers.
- `RABBITMQ_TOPOLOGY`: Standardizes our topic exchange (`archipelago.events`), dead-letter exchange (`archipelago.dlx`), and routing keys (`arcade.run.submitted`, etc.) so producers and consumers never misspell routing keys.

---

## 3. Why `infra/docker/postgres/init/01-create-service-dbs.sh` Is a Big Deal

### Plain English
Beginner microservice projects usually give every service the exact same root database password (`postgres/postgres`). If one small service gets hacked, the hacker owns **every database in your company**.

### Under the Hood
Our init script runs once when Postgres boots on an empty volume and provisions **5 separate databases and 5 separate login roles**:
- `passport_svc` → owns `passport_db` only
- `foundry_svc` → owns `foundry_db` only
- `studio_svc` → owns `studio_db` only
- `arcade_svc` → owns `arcade_db` only
- `signal_svc` → owns `signal_db` only

Each role has `NOSUPERUSER NOCREATEDB NOCREATEROLE` and `REVOKE ALL ON DATABASE ... FROM PUBLIC`—applying the **Principle of Least Privilege** from Day 1.

---

## 4. Why Services Send Telemetry to OTel Collector Instead of Directly to Jaeger

### Plain English
Later, your 3D **Architect X-Ray (`X` key)** is going to show live backend traces to public visitors on your website! You never want user IPs, cookies, or tokens accidentally leaking into public telemetry.

### Under the Hood
```text
[Go / TS Services] ──OTLP gRPC (:4317)──▶ [OTel Collector] ──▶ [Jaeger UI (:16686)]
```
Putting `otel-collector` in front of Jaeger gives us **one central pipeline** (`receivers → processors → exporters`) where we batch spans for performance and attach attribute-redaction processors in Phase 2/3 without editing every microservice.

---

## 5. Inspecting & Running Phase 0 Yourself

Once Docker Desktop is running on your machine:

1. Create your local `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Boot the local Cloud-in-a-Box:
   ```powershell
   docker compose -f infra/docker/compose.yaml up -d
   ```
3. Check container health:
   ```powershell
   docker compose -f infra/docker/compose.yaml ps
   ```
4. Open the visual dashboards in your browser:
   - **RabbitMQ Management:** `http://localhost:15672` (login from `.env`, default `archipelago` / `dev_rabbit_pass`)
   - **Jaeger Traces UI:** `http://localhost:16686`
