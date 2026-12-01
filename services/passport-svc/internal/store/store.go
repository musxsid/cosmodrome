package store

import (
	"context"
	"errors"
	"time"
)

var (
	ErrTokenNotFound     = errors.New("refresh token not found")
	ErrTokenExpired      = errors.New("refresh token expired")
	ErrTokenReuseAttack  = errors.New("refresh token reuse detected: family revoked")
	ErrSessionNotFound   = errors.New("passport session not found")
)

type Session struct {
	SessionID     string
	VisitorHandle string
	Artifacts     []string
	CreatedAt     time.Time
	LastSeenAt    time.Time
}

type RefreshTokenRecord struct {
	TokenHash string
	FamilyID  string
	SessionID string
	CreatedAt time.Time
	ExpiresAt time.Time
	UsedAt    *time.Time
	RevokedAt *time.Time
}

// Repository abstracts session and refresh-token persistence across PostgreSQL and in-memory test stores.
type Repository interface {
	CreateSessionWithRefresh(ctx context.Context, session Session, token RefreshTokenRecord) error
	RotateRefreshToken(ctx context.Context, presentedHash, replacementHash string, now, nextExpiresAt time.Time) (Session, string, error)
	GetSession(ctx context.Context, sessionID string) (Session, error)
	BackendName() string
	Close()
}
