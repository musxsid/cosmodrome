package ratelimit

import (
	"context"
	"testing"
	"time"
)

func TestMemorySlidingWindowLimiter(t *testing.T) {
	lim := NewMemoryLimiter(3, time.Second)
	now := time.Unix(1000, 0)
	lim.nowFn = func() time.Time { return now }

	ctx := context.Background()
	for i := range 3 {
		d := lim.Allow(ctx, "127.0.0.1")
		if !d.Allowed {
			t.Fatalf("request %d should be allowed", i)
		}
		if d.Remaining != 2-i {
			t.Fatalf("expected remaining %d, got %d", 2-i, d.Remaining)
		}
	}

	// 4th request inside the 1s window must be rejected
	if d := lim.Allow(ctx, "127.0.0.1"); d.Allowed {
		t.Fatal("expected 4th request within window to be rate limited")
	}

	// Other client IP remains unaffected
	if d := lim.Allow(ctx, "10.0.0.9"); !d.Allowed {
		t.Fatal("expected separate client IP to have independent quota")
	}

	// Advancing past the window restores quota
	now = now.Add(1500 * time.Millisecond)
	if d := lim.Allow(ctx, "127.0.0.1"); !d.Allowed {
		t.Fatal("expected quota reset after sliding window elapsed")
	}
}
