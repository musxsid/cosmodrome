package httpapi

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/musxsid/cosmodrome/services/passport-svc/internal/auth"
	"github.com/musxsid/cosmodrome/services/passport-svc/internal/store"
)

const (
	AccessCookieName  = "cosmodrome_access"
	RefreshCookieName = "cosmodrome_refresh"
)

type Config struct {
	CookieDomain string
	CookieSecure bool
}

type Handler struct {
	keys   *auth.KeyManager
	repo   store.Repository
	logger *slog.Logger
	cfg    Config
}

type PassportResponse struct {
	SessionID     string   `json:"sessionId"`
	VisitorHandle string   `json:"visitorHandle"`
	Algorithm     string   `json:"algorithm"`
	IssuedAt      string   `json:"issuedAt"`
	ExpiresAt     string   `json:"expiresAt"`
	Artifacts     []string `json:"artifacts"`
	Mode          string   `json:"mode"`
	StoreBackend  string   `json:"storeBackend"`
}

func NewHandler(keys *auth.KeyManager, repo store.Repository, logger *slog.Logger, cfg Config) *Handler {
	return &Handler{
		keys:   keys,
		repo:   repo,
		logger: logger,
		cfg:    cfg,
	}
}

func (h *Handler) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", h.handleHealth)
	mux.HandleFunc("GET /.well-known/jwks.json", h.handleJWKS)
	mux.HandleFunc("POST /v1/passport/issue", h.handleIssue)
	mux.HandleFunc("POST /v1/passport/refresh", h.handleRefresh)
	mux.HandleFunc("GET /v1/passport/me", h.handleMe)
	return mux
}

func (h *Handler) handleHealth(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "passport-svc",
		"store":   h.repo.BackendName(),
	})
}

func (h *Handler) handleJWKS(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Cache-Control", "public, max-age=300")
	writeJSON(w, http.StatusOK, h.keys.PublicJWKS())
}

func (h *Handler) handleIssue(w http.ResponseWriter, r *http.Request) {
	now := time.Now().UTC()

	sessionID, err := auth.RandomID("sess")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "session_init_failed")
		return
	}
	familyID, err := auth.RandomID("fam")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "family_init_failed")
		return
	}
	rawRefresh, refreshHash, err := auth.GenerateOpaqueToken()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "token_init_failed")
		return
	}

	handle := "Voyager-" + strings.ToUpper(strings.TrimPrefix(sessionID, "sess_")[:4])
	artifacts := []string{"explorer-compass"}

	sess := store.Session{
		SessionID:     sessionID,
		VisitorHandle: handle,
		Artifacts:     artifacts,
		CreatedAt:     now,
		LastSeenAt:    now,
	}
	tokenRec := store.RefreshTokenRecord{
		TokenHash: refreshHash,
		FamilyID:  familyID,
		SessionID: sessionID,
		CreatedAt: now,
		ExpiresAt: now.Add(auth.RefreshTTL),
	}

	if err := h.repo.CreateSessionWithRefresh(r.Context(), sess, tokenRec); err != nil {
		h.logger.Error("failed to persist new passport", "error", err)
		writeError(w, http.StatusInternalServerError, "passport_persist_failed")
		return
	}

	accessJWT, accessExp, err := h.keys.IssueAccessToken(sessionID, handle, artifacts, now)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "jwt_sign_failed")
		return
	}

	h.setPassportCookies(w, accessJWT, rawRefresh)
	h.logger.Info("issued zero-trust guest passport",
		"event", "passport.session.issued",
		"session_id", sessionID,
		"family_id", familyID,
	)

	writeJSON(w, http.StatusCreated, PassportResponse{
		SessionID:     sessionID,
		VisitorHandle: handle,
		Algorithm:     "EdDSA",
		IssuedAt:      now.Format(time.RFC3339),
		ExpiresAt:     accessExp.Format(time.RFC3339),
		Artifacts:     artifacts,
		Mode:          "live-gateway",
		StoreBackend:  h.repo.BackendName(),
	})
}

func (h *Handler) handleRefresh(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(RefreshCookieName)
	if err != nil || cookie.Value == "" {
		writeError(w, http.StatusUnauthorized, "missing_refresh_token")
		return
	}

	now := time.Now().UTC()
	nextRaw, nextHash, err := auth.GenerateOpaqueToken()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "token_init_failed")
		return
	}

	presentedHash := auth.HashToken(cookie.Value)
	sess, familyID, err := h.repo.RotateRefreshToken(r.Context(), presentedHash, nextHash, now, now.Add(auth.RefreshTTL))
	if err != nil {
		if errors.Is(err, store.ErrTokenReuseAttack) {
			h.clearPassportCookies(w)
			h.logger.Warn("refresh token reuse detected; revoked entire token family",
				"event", "security.token_reuse_detected",
				"family_id", familyID,
			)
			writeError(w, http.StatusUnauthorized, "token_reuse_detected")
			return
		}
		if errors.Is(err, store.ErrTokenExpired) || errors.Is(err, store.ErrTokenNotFound) {
			h.clearPassportCookies(w)
			writeError(w, http.StatusUnauthorized, "invalid_refresh_token")
			return
		}
		h.logger.Error("refresh rotation error", "error", err)
		writeError(w, http.StatusInternalServerError, "refresh_failed")
		return
	}

	accessJWT, accessExp, err := h.keys.IssueAccessToken(sess.SessionID, sess.VisitorHandle, sess.Artifacts, now)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "jwt_sign_failed")
		return
	}

	h.setPassportCookies(w, accessJWT, nextRaw)
	writeJSON(w, http.StatusOK, PassportResponse{
		SessionID:     sess.SessionID,
		VisitorHandle: sess.VisitorHandle,
		Algorithm:     "EdDSA",
		IssuedAt:      now.Format(time.RFC3339),
		ExpiresAt:     accessExp.Format(time.RFC3339),
		Artifacts:     sess.Artifacts,
		Mode:          "live-gateway",
		StoreBackend:  h.repo.BackendName(),
	})
}

func (h *Handler) handleMe(w http.ResponseWriter, r *http.Request) {
	rawToken := extractAccessToken(r)
	if rawToken == "" {
		writeError(w, http.StatusUnauthorized, "missing_access_token")
		return
	}

	claims, err := h.keys.VerifyAccessToken(rawToken)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "invalid_access_token")
		return
	}

	sess, err := h.repo.GetSession(r.Context(), claims.Subject)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "session_not_found")
		return
	}

	expStr := ""
	if claims.ExpiresAt != nil {
		expStr = claims.ExpiresAt.Time.UTC().Format(time.RFC3339)
	}
	issuedStr := ""
	if claims.IssuedAt != nil {
		issuedStr = claims.IssuedAt.Time.UTC().Format(time.RFC3339)
	}

	writeJSON(w, http.StatusOK, PassportResponse{
		SessionID:     sess.SessionID,
		VisitorHandle: sess.VisitorHandle,
		Algorithm:     "EdDSA",
		IssuedAt:      issuedStr,
		ExpiresAt:     expStr,
		Artifacts:     sess.Artifacts,
		Mode:          "live-gateway",
		StoreBackend:  h.repo.BackendName(),
	})
}

func (h *Handler) setPassportCookies(w http.ResponseWriter, accessJWT, refreshRaw string) {
	http.SetCookie(w, &http.Cookie{
		Name:     AccessCookieName,
		Value:    accessJWT,
		Path:     "/",
		Domain:   h.cfg.CookieDomain,
		MaxAge:   int(auth.AccessTTL.Seconds()),
		HttpOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
	http.SetCookie(w, &http.Cookie{
		Name:     RefreshCookieName,
		Value:    refreshRaw,
		Path:     "/v1/passport/refresh",
		Domain:   h.cfg.CookieDomain,
		MaxAge:   int(auth.RefreshTTL.Seconds()),
		HttpOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func (h *Handler) clearPassportCookies(w http.ResponseWriter) {
	for _, spec := range []struct {
		name string
		path string
	}{
		{AccessCookieName, "/"},
		{RefreshCookieName, "/v1/passport/refresh"},
	} {
		http.SetCookie(w, &http.Cookie{
			Name:     spec.name,
			Value:    "",
			Path:     spec.path,
			Domain:   h.cfg.CookieDomain,
			MaxAge:   -1,
			HttpOnly: true,
			Secure:   h.cfg.CookieSecure,
			SameSite: http.SameSiteLaxMode,
		})
	}
}

func extractAccessToken(r *http.Request) string {
	if authHeader := r.Header.Get("Authorization"); strings.HasPrefix(authHeader, "Bearer ") {
		return strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
	}
	if cookie, err := r.Cookie(AccessCookieName); err == nil {
		return cookie.Value
	}
	return ""
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, code string) {
	writeJSON(w, status, map[string]string{"error": code})
}
