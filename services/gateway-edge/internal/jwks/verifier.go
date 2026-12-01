package jwks

import (
	"context"
	"crypto/ed25519"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type jwkEntry struct {
	Kty string `json:"kty"`
	Crv string `json:"crv"`
	Alg string `json:"alg"`
	Kid string `json:"kid"`
	X   string `json:"x"`
}

type jwksDoc struct {
	Keys []jwkEntry `json:"keys"`
}

// Verifier caches Ed25519 public keys from passport-svc and validates JWTs without network round-trips per request.
type Verifier struct {
	jwksURL    string
	httpClient *http.Client

	mu        sync.RWMutex
	keys      map[string]ed25519.PublicKey
	fetchedAt time.Time
	cacheTTL  time.Duration
}

func NewVerifier(jwksURL string) *Verifier {
	return &Verifier{
		jwksURL:    jwksURL,
		httpClient: &http.Client{Timeout: 2 * time.Second},
		keys:       make(map[string]ed25519.PublicKey),
		cacheTTL:   5 * time.Minute,
	}
}

// Verify checks an EdDSA JWT against the cached Ed25519 JWKS.
func (v *Verifier) Verify(ctx context.Context, tokenString string) bool {
	if tokenString == "" {
		return false
	}

	parsed, err := jwt.Parse(tokenString, func(t *jwt.Token) (any, error) {
		if t.Method.Alg() != jwt.SigningMethodEdDSA.Alg() {
			return nil, fmt.Errorf("unexpected alg %v", t.Header["alg"])
		}
		kid, _ := t.Header["kid"].(string)
		key, ok := v.lookupKey(ctx, kid)
		if !ok {
			return nil, errors.New("unknown key id")
		}
		return key, nil
	}, jwt.WithIssuer("cosmodrome-passport"), jwt.WithValidMethods([]string{jwt.SigningMethodEdDSA.Alg()}))

	return err == nil && parsed != nil && parsed.Valid
}

func (v *Verifier) lookupKey(ctx context.Context, kid string) (ed25519.PublicKey, bool) {
	v.mu.RLock()
	if time.Since(v.fetchedAt) < v.cacheTTL {
		if key, ok := v.keys[kid]; ok {
			v.mu.RUnlock()
			return key, true
		}
	}
	v.mu.RUnlock()

	if err := v.refresh(ctx); err != nil {
		return nil, false
	}

	v.mu.RLock()
	defer v.mu.RUnlock()
	key, ok := v.keys[kid]
	return key, ok
}

func (v *Verifier) refresh(ctx context.Context) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, v.jwksURL, nil)
	if err != nil {
		return err
	}
	resp, err := v.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("jwks endpoint returned status %d", resp.StatusCode)
	}

	var doc jwksDoc
	if err := json.NewDecoder(resp.Body).Decode(&doc); err != nil {
		return err
	}

	next := make(map[string]ed25519.PublicKey, len(doc.Keys))
	for _, entry := range doc.Keys {
		if entry.Kty != "OKP" || entry.Crv != "Ed25519" {
			continue
		}
		rawPub, err := base64.RawURLEncoding.DecodeString(entry.X)
		if err != nil || len(rawPub) != ed25519.PublicKeySize {
			continue
		}
		next[entry.Kid] = ed25519.PublicKey(rawPub)
	}

	v.mu.Lock()
	v.keys = next
	v.fetchedAt = time.Now()
	v.mu.Unlock()
	return nil
}
