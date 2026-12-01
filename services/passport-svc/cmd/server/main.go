package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/musxsid/cosmodrome/services/passport-svc/internal/auth"
	"github.com/musxsid/cosmodrome/services/passport-svc/internal/httpapi"
	"github.com/musxsid/cosmodrome/services/passport-svc/internal/store"
	"github.com/musxsid/cosmodrome/services/passport-svc/migrations"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))

	addr := envOr("PASSPORT_ADDR", ":8081")
	dsn := envOr("PASSPORT_DATABASE_URL", "postgres://passport_svc:dev_passport_pass@localhost:5433/passport_db?sslmode=disable")
	allowFallback := envOr("ALLOW_MEMORY_FALLBACK", "true") == "true"

	keys, err := auth.NewEphemeralKeyManager()
	if err != nil {
		logger.Error("failed to initialize Ed25519 keys", "error", err)
		os.Exit(1)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	var repo store.Repository
	pgRepo, err := store.NewPostgresRepository(ctx, dsn, migrations.SchemaSQL)
	cancel()
	if err != nil {
		if !allowFallback {
			logger.Error("postgres connection required when ALLOW_MEMORY_FALLBACK=false", "error", err)
			os.Exit(1)
		}
		logger.Warn("postgres unreachable; running passport-svc in memory-fallback dev mode", "error", err)
		repo = store.NewMemoryRepository()
	} else {
		logger.Info("connected to isolated postgres database", "database", "passport_db")
		repo = pgRepo
	}
	defer repo.Close()

	handler := httpapi.NewHandler(keys, repo, logger, httpapi.Config{
		CookieDomain: os.Getenv("PASSPORT_COOKIE_DOMAIN"),
		CookieSecure: os.Getenv("PASSPORT_COOKIE_SECURE") == "true",
	})

	srv := &http.Server{
		Addr:              addr,
		Handler:           handler.Routes(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		logger.Info("passport-svc listening", "addr", addr, "store", repo.BackendName())
		errCh <- srv.ListenAndServe()
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)

	select {
	case sig := <-stop:
		logger.Info("shutting down passport-svc gracefully", "signal", sig.String())
		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer shutdownCancel()
		if err := srv.Shutdown(shutdownCtx); err != nil {
			logger.Error("graceful shutdown failed", "error", err)
		}
	case err := <-errCh:
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("passport-svc server exited", "error", err)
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
