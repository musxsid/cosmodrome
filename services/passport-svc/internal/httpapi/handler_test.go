package httpapi

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/musxsid/cosmodrome/services/passport-svc/internal/auth"
	"github.com/musxsid/cosmodrome/services/passport-svc/internal/store"
)

func findCookie(cookies []*http.Cookie, name string) *http.Cookie {
	for _, c := range cookies {
		if c.Name == name {
			return c
		}
	}
	return nil
}

func TestRefreshTokenReuseDetectionRevokesFamily(t *testing.T) {
	keys, err := auth.NewEphemeralKeyManager()
	if err != nil {
		t.Fatalf("NewEphemeralKeyManager: %v", err)
	}
	repo := store.NewMemoryRepository()
	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))
	srv := NewHandler(keys, repo, logger, Config{}).Routes()

	// 1. Issue initial guest passport
	issueReq := httptest.NewRequest(http.MethodPost, "/v1/passport/issue", nil)
	issueRec := httptest.NewRecorder()
	srv.ServeHTTP(issueRec, issueReq)
	if issueRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 on issue, got %d", issueRec.Code)
	}

	accessCookie := findCookie(issueRec.Result().Cookies(), AccessCookieName)
	refresh1 := findCookie(issueRec.Result().Cookies(), RefreshCookieName)
	if accessCookie == nil || refresh1 == nil {
		t.Fatal("expected both access and refresh cookies")
	}
	if !accessCookie.HttpOnly || !refresh1.HttpOnly {
		t.Fatal("expected HttpOnly on both cookies")
	}
	if refresh1.Path != "/v1/passport/refresh" {
		t.Fatalf("expected path-scoped refresh cookie, got %q", refresh1.Path)
	}

	// 2. Verify /v1/passport/me succeeds with access cookie
	meReq := httptest.NewRequest(http.MethodGet, "/v1/passport/me", nil)
	meReq.AddCookie(accessCookie)
	meRec := httptest.NewRecorder()
	srv.ServeHTTP(meRec, meReq)
	if meRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on /me, got %d", meRec.Code)
	}

	// 3. Legitimate refresh rotates refresh1 -> refresh2
	refReq := httptest.NewRequest(http.MethodPost, "/v1/passport/refresh", nil)
	refReq.AddCookie(refresh1)
	refRec := httptest.NewRecorder()
	srv.ServeHTTP(refRec, refReq)
	if refRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on valid rotation, got %d", refRec.Code)
	}
	refresh2 := findCookie(refRec.Result().Cookies(), RefreshCookieName)
	if refresh2 == nil || refresh2.Value == refresh1.Value {
		t.Fatal("expected newly rotated refresh token")
	}

	// 4. Replay attack with stale refresh1 must trigger reuse detection!
	replayReq := httptest.NewRequest(http.MethodPost, "/v1/passport/refresh", nil)
	replayReq.AddCookie(refresh1)
	replayRec := httptest.NewRecorder()
	srv.ServeHTTP(replayRec, replayReq)
	if replayRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 on replay attack, got %d", replayRec.Code)
	}
	var errBody map[string]string
	_ = json.Unmarshal(replayRec.Body.Bytes(), &errBody)
	if errBody["error"] != "token_reuse_detected" {
		t.Fatalf("expected token_reuse_detected, got %+v", errBody)
	}

	// 5. Even the legitimate refresh2 from the same family must now be revoked!
	victimReq := httptest.NewRequest(http.MethodPost, "/v1/passport/refresh", nil)
	victimReq.AddCookie(refresh2)
	victimRec := httptest.NewRecorder()
	srv.ServeHTTP(victimRec, victimReq)
	if victimRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after family revocation, got %d", victimRec.Code)
	}
}
