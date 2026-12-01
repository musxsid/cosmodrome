# `infra/` — Cloud-in-a-Box & Security Infrastructure

Everything needed to boot the supporting platform locally and ship securely to production lives here—never scattered into app folders.

## Structure

- `docker/` — Local Docker Compose stack (`postgres`, `redis`, `rabbitmq`, `otel-collector`, `jaeger`) plus least-privilege database initialization.
- `certs/` — Local development mTLS certificate workspace (added in Phase 3; private keys are strictly gitignored).

## Security Principles Baked Into `infra/`

1. **Per-Service Database Isolation:** Even in local dev, each microservice receives its own dedicated Postgres database and least-privilege user role rather than sharing superuser access.
2. **Isolated Internal Network:** Containers communicate over a private `archipelago_net` bridge network.
3. **Telemetry Scrubbing Boundary:** Microservices send traces to the OpenTelemetry Collector rather than talking directly to storage backends, creating one central place to strip PII before visualization.
