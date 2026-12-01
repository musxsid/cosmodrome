export const ISLAND_IDS = ["hub", "foundry", "studio", "arcade", "signal"] as const;
export type IslandId = (typeof ISLAND_IDS)[number];

export type AudioBiomeId =
  | "orbital-wind"
  | "reactor-hum"
  | "glass-rain"
  | "neon-synth"
  | "pirate-lofi";

export type QualityTier = "ultra" | "balanced" | "lite";

export type WorldMood = "auto" | "dawn" | "twilight" | "midnight" | "blueprint";

export interface ZoneAtmosphere {
  readonly skyZenith: string;
  readonly skyHorizon: string;
  readonly fogColor: string;
  readonly fogDensity: number;
  readonly waterDeep: string;
  readonly waterGlow: string;
  readonly islandCap: string;
  readonly islandRock: string;
  readonly cloudColor: string;
  readonly sunPosition: readonly [number, number, number];
}

export interface CompanionPrompt {
  readonly label: string;
  readonly answer: string;
}

export interface CompanionProfile {
  readonly name: string;
  readonly personaTitle: string;
  readonly vibeTag: string;
  readonly greeting: string;
  readonly prompts: readonly CompanionPrompt[];
}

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
  readonly atmosphere: ZoneAtmosphere;
  readonly companion: CompanionProfile;
}

/**
 * Authoritative registry of every Cosmodrome world, its subdomain,
 * sensory biome, per-zone atmosphere, 3D orbit anchor, and companion persona.
 */
export const ISLANDS: Record<IslandId, IslandManifest> = {
  hub: {
    id: "hub",
    name: "Cosmodrome Hub",
    subtitle: "Orbital Sanctuary & Spatial Launchpad",
    subdomainPrefix: "",
    audioBiome: "orbital-wind",
    accentHex: "#38bdf8",
    orbitPosition: [0, 0, 0],
    phase: 1,
    summary:
      "Serene orbital sanctuary linking every creative and systems world across Cosmodrome.",
    atmosphere: {
      skyZenith: "#071126",
      skyHorizon: "#1b4d89",
      fogColor: "#112b4f",
      fogDensity: 0.015,
      waterDeep: "#040d1e",
      waterGlow: "#38bdf8",
      islandCap: "#1e293b",
      islandRock: "#0f172a",
      cloudColor: "#93c5fd",
      sunPosition: [18, 12, -24],
    },
    companion: {
      name: "Nova",
      personaTitle: "Sanctuary Guide",
      vibeTag: "Serene • Orbital",
      greeting:
        "Welcome aboard Cosmodrome. Orbit freely around the sanctuary, or pick any world below to shift the entire atmosphere.",
      prompts: [
        {
          label: "Give me the 30-sec tour",
          answer:
            "Cosmodrome is a multi-domain 3D OS. Each island represents a real domain—Systems Engineering (Foundry), Visual Art (Studio), Games (Arcade), and Audio/Logs (Signal)—backed by Go microservices and Zero-Trust EdDSA auth.",
        },
        {
          label: "How does the 3D stay smooth?",
          answer:
            "The sea, sky dome, and fireflies run directly inside GPU GLSL shaders, while floating debris uses single-draw-call instancing and zero React state updates inside the animation loop.",
        },
        {
          label: "What's happening in the backend?",
          answer:
            "Every session is verified by a Go API Gateway (`gateway-edge`) with Redis sliding-window rate limits and an asymmetric Ed25519 Passport service (`passport-svc`) with refresh-token reuse detection.",
        },
      ],
    },
  },
  foundry: {
    id: "foundry",
    name: "The Foundry",
    subtitle: "Obsidian Sanctuary & Systems Bunker",
    subdomainPrefix: "foundry",
    audioBiome: "reactor-hum",
    accentHex: "#f97316",
    orbitPosition: [11.5, 0.7, -6.5],
    phase: 3,
    summary:
      "Minimalist obsidian reactor housing live distributed-systems sandboxes, gRPC/mTLS telemetry, and circuit-breaker chaos.",
    atmosphere: {
      skyZenith: "#0c0705",
      skyHorizon: "#4a1f10",
      fogColor: "#241109",
      fogDensity: 0.018,
      waterDeep: "#0e0604",
      waterGlow: "#fb923c",
      islandCap: "#1c1917",
      islandRock: "#0c0a09",
      cloudColor: "#fdba74",
      sunPosition: [22, 8, -18],
    },
    companion: {
      name: "Nova // Forge",
      personaTitle: "Systems Tactician",
      vibeTag: "Focused • Amber Telemetry",
      greeting:
        "Reactor conduits are calm and nominal. Here in The Foundry, we stress-test Go microservices, circuit breakers, and RabbitMQ recovery.",
      prompts: [
        {
          label: "Why Go microservices?",
          answer:
            "Go compiles to small binaries with ~15-30 MB RAM footprints and fast concurrency—ideal for running an edge gateway, WebSocket presence hub, and auth services side-by-side.",
        },
        {
          label: "What makes auth Zero-Trust?",
          answer:
            "Only `passport-svc` holds the Ed25519 private signing key. `gateway-edge` verifies tokens via JWKS, and replaying an old refresh cookie revokes the entire token family immediately.",
        },
        {
          label: "What unlocks in Phase 3?",
          answer:
            "Interactive distributed fault injection: trip a circuit breaker, watch RabbitMQ Dead-Letter Queues catch failed jobs, and inspect live OpenTelemetry spans in 3D.",
        },
      ],
    },
  },
  studio: {
    id: "studio",
    name: "Glass Conservatory",
    subtitle: "Refractive Art Atrium & Shader Lab",
    subdomainPrefix: "studio",
    audioBiome: "glass-rain",
    accentHex: "#c084fc",
    orbitPosition: [-11.5, 1.3, -5.5],
    phase: 4,
    summary:
      "Sunlit floating glass atrium showcasing 3D sculptures, layered parallax art, and interactive shader deconstruction.",
    atmosphere: {
      skyZenith: "#161029",
      skyHorizon: "#6b4ca5",
      fogColor: "#2b1d47",
      fogDensity: 0.014,
      waterDeep: "#0e081c",
      waterGlow: "#c084fc",
      islandCap: "#2e1f47",
      islandRock: "#181029",
      cloudColor: "#e9d5ff",
      sunPosition: [-20, 15, -20],
    },
    companion: {
      name: "Nova // Muse",
      personaTitle: "Gallery Curator",
      vibeTag: "Dreamy • Prism Glass",
      greeting:
        "Notice how twilight refracts across the conservatory glass. Shift your orbit slowly—this space is built for visual calm and detail.",
      prompts: [
        {
          label: "How is the glass dome rendered?",
          answer:
            "It uses Three.js physical shading with specular clearcoat, procedural Lightformer studio reflections, and selective HDR bloom so highlights feel soft and luminous.",
        },
        {
          label: "What art goes in Phase 4?",
          answer:
            "Layered 2D-to-3D parallax dioramas, custom GLSL sculptures, and a live Deconstruct Slider peeling every piece from final render back to wireframe and raw sketch.",
        },
      ],
    },
  },
  arcade: {
    id: "arcade",
    name: "The Neon Pier",
    subtitle: "Midnight Synth Pier & Playable 3D Games",
    subdomainPrefix: "arcade",
    audioBiome: "neon-synth",
    accentHex: "#f472b6",
    orbitPosition: [8.8, -0.3, 9.6],
    phase: 5,
    summary:
      "Midnight neon boardwalk running 3D skill games, ghost replays, and RabbitMQ cheat-resistant verification.",
    atmosphere: {
      skyZenith: "#070312",
      skyHorizon: "#5e1758",
      fogColor: "#1f0826",
      fogDensity: 0.017,
      waterDeep: "#070210",
      waterGlow: "#f472b6",
      islandCap: "#1b102b",
      islandRock: "#0b0514",
      cloudColor: "#f9a8d4",
      sunPosition: [14, 7, 22],
    },
    companion: {
      name: "Nova // Pixel",
      personaTitle: "Arcade Challenger",
      vibeTag: "Electric • Midnight Synth",
      greeting:
        "Synth oscillators synced. Notice my pulse matches the audio spectrum—ready to chase ghost replays on the Neon Pier?",
      prompts: [
        {
          label: "How does anti-cheat work?",
          answer:
            "Instead of trusting raw client scores, runs submit signed input logs to RabbitMQ (`arcade.run.submitted`) where a worker validates timing before updating Redis leaderboards.",
        },
        {
          label: "What is Tab Dev X-Ray?",
          answer:
            "During games, tapping Tab reveals live collision volumes, velocity vectors, and frame-time budgets overlaid right over the neon scene.",
        },
      ],
    },
  },
  signal: {
    id: "signal",
    name: "Signal Spire",
    subtitle: "Twilight Observatory, Audio & Devlogs",
    subdomainPrefix: "signal",
    audioBiome: "pirate-lofi",
    accentHex: "#34d399",
    orbitPosition: [-8.8, 1.5, 8.8],
    phase: 6,
    summary:
      "Quiet twilight rooftop observatory hosting engineering postmortems, adaptive audio stems, and a 3D guestbook.",
    atmosphere: {
      skyZenith: "#031411",
      skyHorizon: "#115e59",
      fogColor: "#0a2c27",
      fogDensity: 0.015,
      waterDeep: "#03100e",
      waterGlow: "#34d399",
      islandCap: "#132a25",
      islandRock: "#081714",
      cloudColor: "#6ee7b7",
      sunPosition: [-18, 11, 18],
    },
    companion: {
      name: "Nova // Echo",
      personaTitle: "Late-Night Host",
      vibeTag: "Cozy • Rooftop Lo-Fi",
      greeting:
        "Quiet frequency locked. Signal Spire slows everything down—enjoy the rooftop breeze, lo-fi chords, and deep-dive engineering notes.",
      prompts: [
        {
          label: "How does the background audio work?",
          answer:
            "Zero MP3s downloaded on boot. A procedural Web Audio synthesizer mixes filtered noise and harmonic chords, and sweeps a 650 Hz low-pass filter when you open overlays.",
        },
        {
          label: "How do I open system telemetry?",
          answer:
            "Press `X` or click the subtle Inspector button in the top bar anytime to inspect live Go Gateway traces and rate-limit budgets.",
        },
      ],
    },
  },
};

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
    colorHex: "#c084fc",
  },
  "ghost-lap-trophy": {
    id: "ghost-lap-trophy",
    name: "Ghost Lap Trophy",
    originIsland: "arcade",
    description: "Verified by the anti-cheat replay worker after clearing an Arcade milestone.",
    colorHex: "#f472b6",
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
