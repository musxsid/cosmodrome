-- Cosmodrome Passport Service schema (isolated to passport_db)

CREATE TABLE IF NOT EXISTS passport_sessions (
    session_id      TEXT PRIMARY KEY,
    visitor_handle  TEXT NOT NULL,
    artifacts       TEXT[] NOT NULL DEFAULT ARRAY['explorer-compass']::TEXT[],
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    token_hash      TEXT PRIMARY KEY,
    family_id       TEXT NOT NULL,
    session_id      TEXT NOT NULL REFERENCES passport_sessions(session_id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ NOT NULL,
    used_at         TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family_id ON refresh_tokens (family_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_session_id ON refresh_tokens (session_id);
