package auth

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	IssuerName = "cosmodrome-passport"
	AccessTTL  = 15 * time.Minute
	RefreshTTL = 7 * 24 * time.Hour
)

var (
	ErrInvalidToken = errors.New("invalid or expired access token")
)

// PassportClaims represents the JWT payload issued for a Cosmodrome visitor.
type PassportClaims struct {
	VisitorHandle string   `json:"handle"`
	Artifacts     []string `json:"artifacts"`
	jwt.RegisteredClaims
}

// JWK represents an RFC 8037 OKP Ed25519 public key exposed at /.well-known/jwks.json.
type JWK struct {
	Kty string `json:"kty"`
	Crv string `json:"crv"`
	Use string `json:"use"`
	Alg string `json:"alg"`
	Kid string `json:"kid"`
	X   string `json:"x"`
}

type JWKS struct {
	Keys []JWK `json:"keys"`
}

// KeyManager signs and verifies EdDSA JWTs and publishes the public JWKS.
type KeyManager struct {
	kid        string
	privateKey ed25519.PrivateKey
	publicKey  ed25519.PublicKey
}

// NewEphemeralKeyManager generates a fresh Ed25519 keypair in memory.
func NewEphemeralKeyManager() (*KeyManager, error) {
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate ed25519 key: %w", err)
	}
	thumbprint := sha256.Sum256(pub)
	kid := "cosmo-" + hex.EncodeToString(thumbprint[:6])
	return &KeyManager{
		kid:        kid,
		privateKey: priv,
		publicKey:  pub,
	}, nil
}

// IssueAccessToken signs a short-lived EdDSA JWT for the given session.
func (km *KeyManager) IssueAccessToken(sessionID, visitorHandle string, artifacts []string, now time.Time) (string, time.Time, error) {
	expiresAt := now.Add(AccessTTL)
	claims := PassportClaims{
		VisitorHandle: visitorHandle,
		Artifacts:     artifacts,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    IssuerName,
			Subject:   sessionID,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(expiresAt),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodEdDSA, claims)
	token.Header["kid"] = km.kid
	signed, err := token.SignedString(km.privateKey)
	if err != nil {
		return "", time.Time{}, fmt.Errorf("sign access jwt: %w", err)
	}
	return signed, expiresAt, nil
}

// VerifyAccessToken validates signature, algorithm, issuer, and expiry.
func (km *KeyManager) VerifyAccessToken(tokenString string) (*PassportClaims, error) {
	parsed, err := jwt.ParseWithClaims(tokenString, &PassportClaims{}, func(t *jwt.Token) (any, error) {
		if t.Method.Alg() != jwt.SigningMethodEdDSA.Alg() {
			return nil, fmt.Errorf("unexpected signing alg: %v", t.Header["alg"])
		}
		return km.publicKey, nil
	}, jwt.WithIssuer(IssuerName), jwt.WithValidMethods([]string{jwt.SigningMethodEdDSA.Alg()}))
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrInvalidToken, err)
	}

	claims, ok := parsed.Claims.(*PassportClaims)
	if !ok || !parsed.Valid {
		return nil, ErrInvalidToken
	}
	return claims, nil
}

// PublicJWKS returns the RFC 8037 OKP public key set for offline gateway verification.
func (km *KeyManager) PublicJWKS() JWKS {
	return JWKS{
		Keys: []JWK{
			{
				Kty: "OKP",
				Crv: "Ed25519",
				Use: "sig",
				Alg: "EdDSA",
				Kid: km.kid,
				X:   base64.RawURLEncoding.EncodeToString(km.publicKey),
			},
		},
	}
}

// GenerateOpaqueToken creates a cryptographically random URL-safe token and its SHA-256 hex digest.
func GenerateOpaqueToken() (raw string, hash string, err error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", "", fmt.Errorf("read random bytes: %w", err)
	}
	raw = base64.RawURLEncoding.EncodeToString(buf)
	return raw, HashToken(raw), nil
}

// HashToken hashes an opaque token before database storage so stolen DB rows cannot forge cookies.
func HashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

// RandomID produces a short prefixed random identifier for sessions and token families.
func RandomID(prefix string) (string, error) {
	buf := make([]byte, 8)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate random id: %w", err)
	}
	return prefix + "_" + hex.EncodeToString(buf), nil
}
