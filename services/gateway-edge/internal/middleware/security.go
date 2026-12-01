package middleware

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/musxsid/cosmodrome/services/gateway-edge/internal/ratelimit"
)

type ctxKey string

const (
	TraceIDContextKey   ctxKey = "trace_id"
	RateDecisionCtxKey  ctxKey = "rate_decision"
)

type SecurityConfig struct {
	AllowedOrigins []string
	Limiter        ratelimit.Limiter
	Logger         *slog.Logger
}

func Chain(next http.Handler, cfg SecurityConfig) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		traceID, traceParent := ensureTraceContext(r.Header.Get("traceparent"))
		r.Header.Set("traceparent", traceParent)
		r.Header.Set("X-Trace-ID", traceID)

		// Security response headers on every edge response
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		w.Header().Set("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
		w.Header().Set("X-Trace-ID", traceID)

		origin := r.Header.Get("Origin")
		if origin != "" {
			if !IsAllowedOrigin(origin, cfg.AllowedOrigins) {
				cfg.Logger.Warn("blocked disallowed CORS origin",
					"event", "security.cors.rejected",
					"origin", origin,
					"trace_id", traceID,
				)
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusForbidden)
				_ = json.NewEncoder(w).Encode(map[string]string{"error": "origin_not_allowed"})
				return
			}
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Trace-ID, traceparent")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			w.Header().Set("Vary", "Origin")
		}

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		clientIP := extractClientIP(r)
		decision := cfg.Limiter.Allow(r.Context(), clientIP)
		w.Header().Set("X-RateLimit-Limit", strconv.Itoa(decision.Limit))
		w.Header().Set("X-RateLimit-Remaining", strconv.Itoa(decision.Remaining))

		if !decision.Allowed {
			cfg.Logger.Warn("rate limit exceeded",
				"event", "security.ratelimit.triggered",
				"client_ip", clientIP,
				"path", r.URL.Path,
				"trace_id", traceID,
			)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusTooManyRequests)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error":   "rate_limit_exceeded",
				"traceId": traceID,
			})
			return
		}

		ctx := context.WithValue(r.Context(), TraceIDContextKey, traceID)
		ctx = context.WithValue(ctx, RateDecisionCtxKey, decision)
		next.ServeHTTP(w, r.WithContext(ctx))

		cfg.Logger.Info("edge request handled",
			"method", r.Method,
			"path", r.URL.Path,
			"trace_id", traceID,
			"duration_ms", time.Since(start).Milliseconds(),
		)
	})
}

func IsAllowedOrigin(origin string, allowed []string) bool {
	if slices.Contains(allowed, origin) {
		return true
	}
	return strings.HasPrefix(origin, "https://") && strings.HasSuffix(origin, ".cosmodrome.dev")
}

func ensureTraceContext(incoming string) (traceID string, traceparent string) {
	parts := strings.Split(strings.TrimSpace(incoming), "-")
	if len(parts) == 4 && len(parts[1]) == 32 && len(parts[2]) == 16 {
		return parts[1], incoming
	}
	var traceBuf [16]byte
	var spanBuf [8]byte
	_, _ = rand.Read(traceBuf[:])
	_, _ = rand.Read(spanBuf[:])
	traceID = hex.EncodeToString(traceBuf[:])
	spanID := hex.EncodeToString(spanBuf[:])
	traceparent = fmt.Sprintf("00-%s-%s-01", traceID, spanID)
	return traceID, traceparent
}

func extractClientIP(r *http.Request) string {
	if fwd := r.Header.Get("X-Forwarded-For"); fwd != "" {
		first := strings.TrimSpace(strings.Split(fwd, ",")[0])
		if first != "" {
			return first
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err == nil && host != "" {
		return host
	}
	return r.RemoteAddr
}
