package middleware

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/musxsid/cosmodrome/services/gateway-edge/internal/ratelimit"
)

func TestSecurityHeadersCORSAndTraceInjection(t *testing.T) {
	limiter := ratelimit.NewMemoryLimiter(2, time.Minute)
	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))

	var downstreamTrace string
	handler := Chain(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		downstreamTrace = r.Header.Get("X-Trace-ID")
		w.WriteHeader(http.StatusOK)
	}), SecurityConfig{
		AllowedOrigins: []string{"http://localhost:3000"},
		Limiter:        limiter,
		Logger:         logger,
	})

	// 1. Disallowed origin gets 403
	badReq := httptest.NewRequest(http.MethodGet, "/v1/edge/telemetry", nil)
	badReq.Header.Set("Origin", "https://evil.example.com")
	badRec := httptest.NewRecorder()
	handler.ServeHTTP(badRec, badReq)
	if badRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for untrusted origin, got %d", badRec.Code)
	}

	// 2. Trusted origin gets security headers + trace ID + CORS headers
	okReq := httptest.NewRequest(http.MethodGet, "/v1/edge/telemetry", nil)
	okReq.Header.Set("Origin", "http://localhost:3000")
	okReq.RemoteAddr = "127.0.0.1:42000"
	okRec := httptest.NewRecorder()
	handler.ServeHTTP(okRec, okReq)
	if okRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for allowed origin, got %d", okRec.Code)
	}
	if okRec.Header().Get("X-Frame-Options") != "DENY" || okRec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatal("missing security headers")
	}
	if downstreamTrace == "" || okRec.Header().Get("X-Trace-ID") != downstreamTrace {
		t.Fatal("expected generated W3C trace ID to propagate downstream and in response header")
	}

	// 3. Exceeding rate limit returns 429
	handler.ServeHTTP(httptest.NewRecorder(), okReq) // 2nd allowed
	limitedRec := httptest.NewRecorder()
	handler.ServeHTTP(limitedRec, okReq) // 3rd blocked
	if limitedRec.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 after rate limit exhausted, got %d", limitedRec.Code)
	}
}
