export const ISLAND_IDS = ["hub", "foundry", "studio", "arcade", "signal"] as const;
export type IslandId = (typeof ISLAND_IDS)[number];

export type AudioBiomeId =
  | "orbital-wind"
  | "reactor-hum"
  | "glass-rain"
  | "neon-synth"
  | "pirate-lofi";

export interface IslandManifest {
  readonly id: IslandId;
  readonly name: string;
  readonly subtitle: string;
  readonly subdomainPrefix: string;
  readonly audioBiome: AudioBiomeId;
  readonly accentHex: string;
  readonly phase: number;
}

/**
 * Authoritative registry of every Archipelago OS island, its subdomain,
 * sensory biome, and phase rollout order.
 */
export const ISLANDS: Record<IslandId, IslandManifest> = {
  hub: {
    id: "hub",
    name: "Orbital Hub",
    subtitle: "Control Deck, Monorail & Recruiter Express",
    subdomainPrefix: "",
    audioBiome: "orbital-wind",
    accentHex: "#38bdf8",
    phase: 1,
  },
  foundry: {
    id: "foundry",
    name: "The Foundry",
    subtitle: "Server Vault, Software Labs & Chaos Console",
    subdomainPrefix: "foundry",
    audioBiome: "reactor-hum",
    accentHex: "#f97316",
    phase: 3,
  },
  studio: {
    id: "studio",
    name: "Glass Conservatory",
    subtitle: "3D Art Dioramas, Shaders & Deconstruct Lab",
    subdomainPrefix: "studio",
    audioBiome: "glass-rain",
    accentHex: "#a78bfa",
    phase: 4,
  },
  arcade: {
    id: "arcade",
    name: "The Neon Pier",
    subtitle: "Playable 3D Games, Ghost Replays & Dev X-Ray",
    subdomainPrefix: "arcade",
    audioBiome: "neon-synth",
    accentHex: "#ec4899",
    phase: 5,
  },
  signal: {
    id: "signal",
    name: "Signal Spire",
    subtitle: "Pirate Radio, Devlogs & Holographic Guestbook",
    subdomainPrefix: "signal",
    audioBiome: "pirate-lofi",
    accentHex: "#34d399",
    phase: 6,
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
