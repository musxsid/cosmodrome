package main

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/musxsid/cosmodrome/services/gateway-edge/internal/jwks"
	"github.com/musxsid/cosmodrome/services/gateway-edge/internal/middleware"
	"github.com/musxsid/cosmodrome/services/gateway-edge/internal/ratelimit"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))

	addr := envOr("GATEWAY_ADDR", ":8080")
	passportURLStr := envOr("PASSPORT_SERVICE_URL", "http://localhost:8081")
	redisURL := envOr("REDIS_URL", "redis://localhost:6379")
	originsRaw := envOr("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:3001,https://cosmodrome.dev")

	passportURL, err := url.Parse(passportURLStr)
	if err != nil {
		logger.Error("invalid PASSPORT_SERVICE_URL", "error", err)
		os.Exit(1)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	var limiter ratelimit.Limiter
	redisLim, err := ratelimit.NewRedisLimiter(ctx, redisURL, 120, time.Minute)
	cancel()
	if err != nil {
		logger.Warn("redis unreachable; gateway running with in-memory sliding-window fallback", "error", err)
		limiter = ratelimit.NewMemoryLimiter(120, time.Minute)
	} else {
		logger.Info("connected to redis sliding-window rate limiter")
		limiter = redisLim
	}
	defer limiter.Close()

	verifier := jwks.NewVerifier(strings.TrimRight(passportURLStr, "/") + "/.well-known/jwks.json")
	passportProxy := httputil.NewSingleHostReverseProxy(passportURL)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{
			"status":  "ok",
			"service": "gateway-edge",
			"redis":   limiter.BackendStatus(),
		})
	})

	mux.HandleFunc("GET /v1/edge/telemetry", func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		traceID, _ := r.Context().Value(middleware.TraceIDContextKey).(string)
		decision, _ := r.Context().Value(middleware.RateDecisionCtxKey).(ratelimit.Decision)

		token := ""
		if c, err := r.Cookie("cosmodrome_access"); err == nil {
			token = c.Value
		} else if authHdr := r.Header.Get("Authorization"); strings.HasPrefix(authHdr, "Bearer ") {
			token = strings.TrimSpace(strings.TrimPrefix(authHdr, "Bearer "))
		}

		verified := verifier.Verify(r.Context(), token)
		writeJSON(w, http.StatusOK, map[string]any{
			"traceId":            traceID,
			"gatewayLatencyMs":   float64(time.Since(start).Microseconds()) / 1000.0,
			"rateLimitRemaining": decision.Remaining,
			"rateLimitLimit":     decision.Limit,
			"passportVerified":   verified,
			"redisStatus":        limiter.BackendStatus(),
			"timestamp":          time.Now().UTC().Format(time.RFC3339),
		})
	})

	mux.Handle("/v1/passport/", passportProxy)

	allowedOrigins := strings.Split(originsRaw, ",")
	for i := range allowedOrigins {
		allowedOrigins[i] = strings.TrimSpace(allowedOrigins[i])
	}

	rootHandler := middleware.Chain(mux, middleware.SecurityConfig{
		AllowedOrigins: allowedOrigins,
		Limiter:        limiter,
		Logger:         logger,
	})

	srv := &http.Server{
		Addr:              addr,
		Handler:           rootHandler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		logger.Info("gateway-edge listening", "addr", addr, "passport_upstream", passportURLStr)
		errCh <- srv.ListenAndServe()
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)

	select {
	case sig := <-stop:
		logger.Info("shutting down gateway-edge gracefully", "signal", sig.String())
		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer shutdownCancel()
		if err := srv.Shutdown(shutdownCtx); err != nil {
			logger.Error("graceful shutdown failed", "error", err)
		}
	case err := <-errCh:
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("gateway-edge exited", "error", err)
			os.Exit(1)
		}
	}
}

func envOr(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
