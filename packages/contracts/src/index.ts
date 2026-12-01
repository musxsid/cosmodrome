export const ISLAND_IDS = ["hub", "foundry", "studio", "arcade", "signal"] as const;
export type IslandId = (typeof ISLAND_IDS)[number];

export type AudioBiomeId =
  | "orbital-wind"
  | "reactor-hum"
  | "glass-rain"
  | "neon-synth"
  | "pirate-lofi";

export type QualityTier = "ultra" | "balanced" | "lite";

export type WorldMood = "dawn" | "twilight" | "midnight" | "blueprint";

export interface IslandManifest {
  readonly id: IslandId;
  readonly name: string;
  readonly subtitle: string;
  readonly subdomainPrefix: string;
  readonly audioBiome: AudioBiomeId;
  readonly accentHex: string;
  readonly orbitPosition: readonly [number, number, number];
  readonly phase: number;
  readonly summary: string;
}

/**
 * Authoritative registry of every Cosmodrome world, its subdomain,
 * sensory biome, 3D orbit anchor, and phase rollout order.
 */
export const ISLANDS: Record<IslandId, IslandManifest> = {
  hub: {
    id: "hub",
    name: "Cosmodrome Hub",
    subtitle: "Orbital Launchpad, Monorail & Recruiter Express",
    subdomainPrefix: "",
    audioBiome: "orbital-wind",
    accentHex: "#38bdf8",
    orbitPosition: [0, 0, 0],
    phase: 1,
    summary:
      "Central orbital platform linking every dimension, live passport session telemetry, and instant recruiter brief.",
  },
  foundry: {
    id: "foundry",
    name: "The Foundry",
    subtitle: "Server Vault, Software Labs & Chaos Console",
    subdomainPrefix: "foundry",
    audioBiome: "reactor-hum",
    accentHex: "#f97316",
    orbitPosition: [9.5, 0.8, -5.5],
    phase: 3,
    summary:
      "Subterranean systems bunker running live distributed-systems sandboxes, gRPC/mTLS telemetry, and circuit-breaker chaos.",
  },
  studio: {
    id: "studio",
    name: "Glass Conservatory",
    subtitle: "3D Art Dioramas, Shaders & Deconstruct Lab",
    subdomainPrefix: "studio",
    audioBiome: "glass-rain",
    accentHex: "#a78bfa",
    orbitPosition: [-9.5, 1.2, -4.5],
    phase: 4,
    summary:
      "Sunlit floating conservatory showcasing 3D sculptures, 2D-to-3D parallax art, and interactive shader layer scrubbers.",
  },
  arcade: {
    id: "arcade",
    name: "The Neon Pier",
    subtitle: "Playable 3D Games, Ghost Replays & Dev X-Ray",
    subdomainPrefix: "arcade",
    audioBiome: "neon-synth",
    accentHex: "#ec4899",
    orbitPosition: [7.5, -0.4, 8.2],
    phase: 5,
    summary:
      "Midnight neon pier housing 3D physics/arcade games, cheat-resistant RabbitMQ replay validation, and live hitbox X-Ray.",
  },
  signal: {
    id: "signal",
    name: "Signal Spire",
    subtitle: "Pirate Radio, Devlogs & Holographic Guestbook",
    subdomainPrefix: "signal",
    audioBiome: "pirate-lofi",
    accentHex: "#34d399",
    orbitPosition: [-7.5, 1.6, 7.6],
    phase: 6,
    summary:
      "Rooftop observatory broadcasting engineering postmortems, adaptive audio stem mixers, and a moderated 3D guestbook.",
  },
};

/**
 * RabbitMQ topic exchange and standardized routing keys shared across
 * Go and TypeScript microservices.
 */
export const RABBITMQ_TOPOLOGY = {
  exchange: "archipelago.events",
  dlxExchange: "archipelago.dlx",
  routingKeys: {
    passportIssued: "passport.session.issued",
    artifactUnlocked: "passport.artifact.unlocked",
    arcadeRunSubmitted: "arcade.run.submitted",
    arcadeScoreVerified: "arcade.score.verified",
    studioRenderRequested: "studio.render.requested",
    studioRenderReady: "studio.render.ready",
    guestbookSigned: "signal.guestbook.signed",
    securityRateLimited: "security.ratelimit.triggered",
  },
} as const;

export const ARTIFACT_IDS = [
  "explorer-compass",
  "chaos-breaker-key",
  "prism-shader-core",
  "ghost-lap-trophy",
] as const;
export type ArtifactId = (typeof ARTIFACT_IDS)[number];

export interface ArtifactMeta {
  readonly id: ArtifactId;
  readonly name: string;
  readonly originIsland: IslandId;
  readonly description: string;
  readonly colorHex: string;
}

export const ARTIFACT_CATALOG: Record<ArtifactId, ArtifactMeta> = {
  "explorer-compass": {
    id: "explorer-compass",
    name: "Orbital Compass",
    originIsland: "hub",
    description: "Issued automatically upon verifying your first Zero-Trust EdDSA Guest Passport.",
    colorHex: "#38bdf8",
  },
  "chaos-breaker-key": {
    id: "chaos-breaker-key",
    name: "Circuit Breaker Key",
    originIsland: "foundry",
    description: "Awarded for surviving a simulated RabbitMQ fault in The Foundry.",
    colorHex: "#f97316",
  },
  "prism-shader-core": {
    id: "prism-shader-core",
    name: "Prism Shader Core",
    originIsland: "studio",
    description: "Unlocks experimental refractive color filters across Cosmodrome worlds.",
    colorHex: "#a78bfa",
  },
  "ghost-lap-trophy": {
    id: "ghost-lap-trophy",
    name: "Ghost Lap Trophy",
    originIsland: "arcade",
    description: "Verified by the anti-cheat replay worker after clearing an Arcade milestone.",
    colorHex: "#ec4899",
  },
};

export interface PassportSession {
  readonly sessionId: string;
  readonly visitorHandle: string;
  readonly algorithm: "EdDSA" | "LOCAL-FALLBACK";
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly artifacts: readonly ArtifactId[];
  readonly mode: "live-gateway" | "local-offline";
}

export interface EdgeTelemetrySnapshot {
  readonly traceId: string;
  readonly gatewayLatencyMs: number;
  readonly rateLimitRemaining: number;
  readonly rateLimitLimit: number;
  readonly passportVerified: boolean;
  readonly redisStatus: "connected" | "fallback";
  readonly timestamp: string;
}
