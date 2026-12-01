package store

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// PostgresRepository persists passport sessions and refresh token families in passport_db.
type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(ctx context.Context, dsn string, schemaSQL string) (*PostgresRepository, error) {
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		return nil, fmt.Errorf("create pgx pool: %w", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("ping postgres: %w", err)
	}
	if schemaSQL != "" {
		if _, err := pool.Exec(ctx, schemaSQL); err != nil {
			pool.Close()
			return nil, fmt.Errorf("apply passport schema: %w", err)
		}
	}
	return &PostgresRepository{pool: pool}, nil
}

func (p *PostgresRepository) BackendName() string {
	return "postgres"
}

func (p *PostgresRepository) Close() {
	p.pool.Close()
}

func (p *PostgresRepository) CreateSessionWithRefresh(ctx context.Context, session Session, token RefreshTokenRecord) error {
	tx, err := p.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	_, err = tx.Exec(ctx, `
		INSERT INTO passport_sessions (session_id, visitor_handle, artifacts, created_at, last_seen_at)
		VALUES ($1, $2, $3, $4, $5)
	`, session.SessionID, session.VisitorHandle, session.Artifacts, session.CreatedAt, session.LastSeenAt)
	if err != nil {
		return fmt.Errorf("insert session: %w", err)
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO refresh_tokens (token_hash, family_id, session_id, created_at, expires_at)
		VALUES ($1, $2, $3, $4, $5)
	`, token.TokenHash, token.FamilyID, token.SessionID, token.CreatedAt, token.ExpiresAt)
	if err != nil {
		return fmt.Errorf("insert refresh token: %w", err)
	}

	return tx.Commit(ctx)
}

func (p *PostgresRepository) RotateRefreshToken(ctx context.Context, presentedHash, replacementHash string, now, nextExpiresAt time.Time) (Session, string, error) {
	tx, err := p.pool.Begin(ctx)
	if err != nil {
		return Session{}, "", err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var familyID, sessionID string
	var expiresAt time.Time
	var usedAt, revokedAt *time.Time

	err = tx.QueryRow(ctx, `
		SELECT family_id, session_id, expires_at, used_at, revoked_at
		FROM refresh_tokens
		WHERE token_hash = $1
		FOR UPDATE
	`, presentedHash).Scan(&familyID, &sessionID, &expiresAt, &usedAt, &revokedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Session{}, "", ErrTokenNotFound
	}
	if err != nil {
		return Session{}, "", fmt.Errorf("query refresh token: %w", err)
	}

	// Reuse detection: revoke the entire family on replay and commit the revocation!
	if usedAt != nil || revokedAt != nil {
		if _, err := tx.Exec(ctx, `
			UPDATE refresh_tokens
			SET revoked_at = COALESCE(revoked_at, $2)
			WHERE family_id = $1
		`, familyID, now); err != nil {
			return Session{}, familyID, fmt.Errorf("revoke token family: %w", err)
		}
		if err := tx.Commit(ctx); err != nil {
			return Session{}, familyID, fmt.Errorf("commit family revocation: %w", err)
		}
		return Session{}, familyID, ErrTokenReuseAttack
	}

	if now.After(expiresAt) {
		return Session{}, familyID, ErrTokenExpired
	}

	if _, err := tx.Exec(ctx, `
		UPDATE refresh_tokens SET used_at = $2 WHERE token_hash = $1
	`, presentedHash, now); err != nil {
		return Session{}, familyID, fmt.Errorf("mark token used: %w", err)
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO refresh_tokens (token_hash, family_id, session_id, created_at, expires_at)
		VALUES ($1, $2, $3, $4, $5)
	`, replacementHash, familyID, sessionID, now, nextExpiresAt); err != nil {
		return Session{}, familyID, fmt.Errorf("insert rotated token: %w", err)
	}

	var sess Session
	err = tx.QueryRow(ctx, `
		UPDATE passport_sessions
		SET last_seen_at = $2
		WHERE session_id = $1
		RETURNING session_id, visitor_handle, artifacts, created_at, last_seen_at
	`, sessionID, now).Scan(&sess.SessionID, &sess.VisitorHandle, &sess.Artifacts, &sess.CreatedAt, &sess.LastSeenAt)
	if err != nil {
		return Session{}, familyID, fmt.Errorf("update session: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return Session{}, familyID, err
	}
	return sess, familyID, nil
}

func (p *PostgresRepository) GetSession(ctx context.Context, sessionID string) (Session, error) {
	var sess Session
	err := p.pool.QueryRow(ctx, `
		SELECT session_id, visitor_handle, artifacts, created_at, last_seen_at
		FROM passport_sessions
		WHERE session_id = $1
	`, sessionID).Scan(&sess.SessionID, &sess.VisitorHandle, &sess.Artifacts, &sess.CreatedAt, &sess.LastSeenAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Session{}, ErrSessionNotFound
	}
	if err != nil {
		return Session{}, fmt.Errorf("query session: %w", err)
	}
	return sess, nil
}
