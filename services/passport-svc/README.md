# `services/passport-svc` — Zero-Trust Identity & Cross-Domain Artifacts

Go microservice responsible for issuing ephemeral Guest Passports, publishing public Ed25519 verification keys via JWKS (`/.well-known/jwks.json`), and enforcing refresh token rotation with automatic reuse detection.

## Security Model

1. **Asymmetric EdDSA (Ed25519) JWTs:** Short-lived (15 min) access tokens verified offline by `gateway-edge` using the published JWKS endpoint.
2. **Hashed Refresh Tokens:** Opaque 256-bit refresh tokens are stored strictly as SHA-256 hashes in `passport_db`.
3. **Reuse Detection:** Refresh tokens belong to a `family_id`. Replaying an already-rotated token immediately revokes the entire token family.
4. **Scoped `HttpOnly` Cookies:** Refresh cookies are path-scoped strictly to `/v1/passport/refresh`.

## Run & Test

```powershell
go test -race ./...
go run ./cmd/server
```
