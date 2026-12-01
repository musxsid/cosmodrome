package auth

import (
	"strings"
	"testing"
	"time"
)

func TestIssueAndVerifyEdDSA(t *testing.T) {
	km, err := NewEphemeralKeyManager()
	if err != nil {
		t.Fatalf("NewEphemeralKeyManager failed: %v", err)
	}

	now := time.Now().UTC()
	tok, exp, err := km.IssueAccessToken("sess_123", "Explorer-77", []string{"explorer-compass"}, now)
	if err != nil {
		t.Fatalf("IssueAccessToken failed: %v", err)
	}
	if !exp.After(now) {
		t.Fatalf("expected expiry after now, got %v <= %v", exp, now)
	}

	claims, err := km.VerifyAccessToken(tok)
	if err != nil {
		t.Fatalf("VerifyAccessToken failed: %v", err)
	}
	if claims.Subject != "sess_123" || claims.VisitorHandle != "Explorer-77" {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	// Tampering with payload must fail signature verification.
	parts := strings.Split(tok, ".")
	if len(parts) != 3 {
		t.Fatalf("expected 3 JWT segments, got %d", len(parts))
	}
	tampered := parts[0] + "." + parts[1] + "a." + parts[2]
	if _, err := km.VerifyAccessToken(tampered); err == nil {
		t.Fatal("expected tampered token verification to fail")
	}
}

func TestPublicJWKSFormat(t *testing.T) {
	km, err := NewEphemeralKeyManager()
	if err != nil {
		t.Fatalf("NewEphemeralKeyManager failed: %v", err)
	}
	jwks := km.PublicJWKS()
	if len(jwks.Keys) != 1 {
		t.Fatalf("expected 1 key, got %d", len(jwks.Keys))
	}
	key := jwks.Keys[0]
	if key.Kty != "OKP" || key.Crv != "Ed25519" || key.Alg != "EdDSA" || key.X == "" {
		t.Fatalf("unexpected JWK fields: %+v", key)
	}
}
