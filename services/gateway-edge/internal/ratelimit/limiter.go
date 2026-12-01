package ratelimit

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"
)

type Decision struct {
	Allowed   bool
	Limit     int
	Remaining int
	Backend   string
}

type Limiter interface {
	Allow(ctx context.Context, clientKey string) Decision
	BackendStatus() string
	Close()
}

// RedisSlidingWindowLimiter enforces atomic per-client sliding-window quotas using Redis sorted sets.
type RedisSlidingWindowLimiter struct {
	client *redis.Client
	limit  int
	window time.Duration
	prefix string
}

var slidingWindowLua = redis.NewScript(`
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call("ZREMRANGEBYSCORE", key, 0, now - window)
local current = redis.call("ZCARD", key)
if current >= limit then
  return {0, 0}
end
redis.call("ZADD", key, now, member)
redis.call("PEXPIRE", key, window)
return {1, limit - current - 1}
`)

func NewRedisLimiter(ctx context.Context, redisURL string, limit int, window time.Duration) (*RedisSlidingWindowLimiter, error) {
	opts, err := redis.ParseURL(redisURL)
	if err != nil {
		return nil, fmt.Errorf("parse redis url: %w", err)
	}
	client := redis.NewClient(opts)
	if err := client.Ping(ctx).Err(); err != nil {
		_ = client.Close()
		return nil, fmt.Errorf("ping redis: %w", err)
	}
	return &RedisSlidingWindowLimiter{
		client: client,
		limit:  limit,
		window: window,
		prefix: "cosmodrome:rl:",
	}, nil
}

func (r *RedisSlidingWindowLimiter) Allow(ctx context.Context, clientKey string) Decision {
	nowMs := time.Now().UnixMilli()
	member := fmt.Sprintf("%d-%d", nowMs, time.Now().UnixNano())
	res, err := slidingWindowLua.Run(ctx, r.client, []string{r.prefix + clientKey}, nowMs, r.window.Milliseconds(), r.limit, member).Int64Slice()
	if err != nil || len(res) != 2 {
		// Fail open on transient Redis error so a cache blip never locks out the portfolio.
		return Decision{Allowed: true, Limit: r.limit, Remaining: r.limit, Backend: "fallback"}
	}
	return Decision{
		Allowed:   res[0] == 1,
		Limit:     r.limit,
		Remaining: int(res[1]),
		Backend:   "connected",
	}
}

func (r *RedisSlidingWindowLimiter) BackendStatus() string {
	return "connected"
}

func (r *RedisSlidingWindowLimiter) Close() {
	_ = r.client.Close()
}

// MemorySlidingWindowLimiter enforces the same sliding-window behavior locally when Redis isn't started yet.
type MemorySlidingWindowLimiter struct {
	mu      sync.Mutex
	limit   int
	window  time.Duration
	entries map[string][]time.Time
	nowFn   func() time.Time
}

func NewMemoryLimiter(limit int, window time.Duration) *MemorySlidingWindowLimiter {
	return &MemorySlidingWindowLimiter{
		limit:   limit,
		window:  window,
		entries: make(map[string][]time.Time),
		nowFn:   time.Now,
	}
}

func (m *MemorySlidingWindowLimiter) Allow(_ context.Context, clientKey string) Decision {
	m.mu.Lock()
	defer m.mu.Unlock()

	now := m.nowFn()
	cutoff := now.Add(-m.window)

	existing := m.entries[clientKey]
	kept := existing[:0]
	for _, ts := range existing {
		if ts.After(cutoff) {
			kept = append(kept, ts)
		}
	}

	if len(kept) >= m.limit {
		m.entries[clientKey] = kept
		return Decision{Allowed: false, Limit: m.limit, Remaining: 0, Backend: "fallback"}
	}

	kept = append(kept, now)
	m.entries[clientKey] = kept
	return Decision{
		Allowed:   true,
		Limit:     m.limit,
		Remaining: m.limit - len(kept),
		Backend:   "fallback",
	}
}

func (m *MemorySlidingWindowLimiter) BackendStatus() string {
	return "fallback"
}

func (m *MemorySlidingWindowLimiter) Close() {}
