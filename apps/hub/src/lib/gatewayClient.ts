import type { EdgeTelemetrySnapshot, PassportSession } from "@cosmodrome/contracts";

const GATEWAY_BASE_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL?.replace(/\/+$/, "") || "http://localhost:8080";

function createOfflinePassport(): PassportSession {
  const now = new Date();
  return {
    sessionId: "offline-preview",
    visitorHandle: "Voyager-Preview",
    algorithm: "LOCAL-FALLBACK",
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 15 * 60_000).toISOString(),
    artifacts: ["explorer-compass"],
    mode: "local-offline",
  };
}

/**
 * Fetches an existing verified passport via Go gateway-edge, or issues a new
 * Zero-Trust Guest Passport if the visitor doesn't have one yet.
 */
export async function bootstrapPassport(): Promise<PassportSession> {
  try {
    const meRes = await fetch(`${GATEWAY_BASE_URL}/v1/passport/me`, {
      method: "GET",
      credentials: "include",
    });
    if (meRes.ok) {
      return (await meRes.json()) as PassportSession;
    }

    const issueRes = await fetch(`${GATEWAY_BASE_URL}/v1/passport/issue`, {
      method: "POST",
      credentials: "include",
    });
    if (issueRes.ok) {
      return (await issueRes.json()) as PassportSession;
    }
  } catch {
    // Expected when Go microservices aren't running locally yet
  }
  return createOfflinePassport();
}

export async function rotatePassportSession(): Promise<PassportSession> {
  try {
    const res = await fetch(`${GATEWAY_BASE_URL}/v1/passport/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (res.ok) {
      return (await res.json()) as PassportSession;
    }
    // If refresh token isn't present yet (e.g., server restarted), re-issue cleanly
    const issueRes = await fetch(`${GATEWAY_BASE_URL}/v1/passport/issue`, {
      method: "POST",
      credentials: "include",
    });
    if (issueRes.ok) {
      return (await issueRes.json()) as PassportSession;
    }
  } catch {
    // Graceful local offline fallback
  }
  return createOfflinePassport();
}

export async function fetchEdgeTelemetry(): Promise<EdgeTelemetrySnapshot | null> {
  try {
    const res = await fetch(`${GATEWAY_BASE_URL}/v1/edge/telemetry`, {
      method: "GET",
      credentials: "include",
    });
    if (res.ok) {
      return (await res.json()) as EdgeTelemetrySnapshot;
    }
  } catch {
    // Gateway offline
  }
  return null;
}
