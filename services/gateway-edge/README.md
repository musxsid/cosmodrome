# `services/gateway-edge` — Hardened Edge API Gateway (Go)

Single ingress boundary for Cosmodrome clients (`api.cosmodrome.dev` / `http://localhost:8080`).

## Responsibilities

1. **Redis Sliding-Window Rate Limiting:** Protects downstream microservices per client IP (with graceful in-memory sliding-window fallback if Redis is offline locally).
2. **Offline EdDSA JWT Verification:** Caches public Ed25519 keys from `passport-svc/.well-known/jwks.json` and reports verified session status on edge telemetry.
3. **Strict CORS & Security Headers:** Enforces explicit allowed origins (`localhost:3000..3005`, `*.cosmodrome.dev`), `nosniff`, `DENY` framing, and `Referrer-Policy`.
4. **W3C Trace Injection (`traceparent`):** Stamps every incoming request with a W3C trace context before forwarding to downstream services.

## Run & Test

```powershell
go test -race ./...
go run ./cmd/gateway
```
