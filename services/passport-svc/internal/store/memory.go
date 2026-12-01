package store

import (
	"context"
	"slices"
	"sync"
	"time"
)

// MemoryRepository provides a thread-safe in-memory store for unit tests
// and optional local development fallback when PostgreSQL isn't running.
type MemoryRepository struct {
	mu       sync.Mutex
	sessions map[string]Session
	tokens   map[string]RefreshTokenRecord
}

func NewMemoryRepository() *MemoryRepository {
	return &MemoryRepository{
		sessions: make(map[string]Session),
		tokens:   make(map[string]RefreshTokenRecord),
	}
}

func (m *MemoryRepository) BackendName() string {
	return "memory-fallback"
}

func (m *MemoryRepository) Close() {}

func (m *MemoryRepository) CreateSessionWithRefresh(_ context.Context, session Session, token RefreshTokenRecord) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	sessionCopy := session
	sessionCopy.Artifacts = slices.Clone(session.Artifacts)
	m.sessions[session.SessionID] = sessionCopy
	m.tokens[token.TokenHash] = token
	return nil
}

func (m *MemoryRepository) RotateRefreshToken(_ context.Context, presentedHash, replacementHash string, now, nextExpiresAt time.Time) (Session, string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	rec, ok := m.tokens[presentedHash]
	if !ok {
		return Session{}, "", ErrTokenNotFound
	}

	// Reuse detection: if an already-used or revoked token is presented again,
	// revoke the entire token family immediately to isolate stolen sessions.
	if rec.UsedAt != nil || rec.RevokedAt != nil {
		for hash, candidate := range m.tokens {
			if candidate.FamilyID == rec.FamilyID && candidate.RevokedAt == nil {
				revokedAt := now
				candidate.RevokedAt = &revokedAt
				m.tokens[hash] = candidate
			}
		}
		return Session{}, rec.FamilyID, ErrTokenReuseAttack
	}

	if now.After(rec.ExpiresAt) {
		return Session{}, rec.FamilyID, ErrTokenExpired
	}

	usedAt := now
	rec.UsedAt = &usedAt
	m.tokens[presentedHash] = rec

	m.tokens[replacementHash] = RefreshTokenRecord{
		TokenHash: replacementHash,
		FamilyID:  rec.FamilyID,
		SessionID: rec.SessionID,
		CreatedAt: now,
		ExpiresAt: nextExpiresAt,
	}

	sess, ok := m.sessions[rec.SessionID]
	if !ok {
		return Session{}, rec.FamilyID, ErrSessionNotFound
	}
	sess.LastSeenAt = now
	m.sessions[rec.SessionID] = sess

	sessCopy := sess
	sessCopy.Artifacts = slices.Clone(sess.Artifacts)
	return sessCopy, rec.FamilyID, nil
}

func (m *MemoryRepository) GetSession(_ context.Context, sessionID string) (Session, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	sess, ok := m.sessions[sessionID]
	if !ok {
		return Session{}, ErrSessionNotFound
	}
	sessCopy := sess
	sessCopy.Artifacts = slices.Clone(sess.Artifacts)
	return sessCopy, nil
}
