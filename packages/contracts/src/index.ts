export const ISLAND_IDS = ["hub", "studio", "arcade", "foundry", "signal"] as const;
export type IslandId = (typeof ISLAND_IDS)[number];

export type AudioBiomeId =
  | "orbital-wind"
  | "glass-rain"
  | "neon-synth"
  | "reactor-hum"
  | "pirate-lofi";

export type QualityTier = "ultra" | "balanced" | "lite";

export type WorldMood = "auto" | "morning" | "golden" | "twilight" | "blueprint";

export interface ZoneAtmosphere {
  readonly skyZenith: string;
  readonly skyHorizon: string;
  readonly fogColor: string;
  readonly fogDensity: number;
  readonly waterDeep: string;
  readonly waterShallow: string;
  readonly sandColor: string;
  readonly grassColor: string;
  readonly cliffColor: string;
  readonly sunColor: string;
  readonly sunPosition: readonly [number, number, number];
  readonly mountainColor: string;
}

export interface StoryTask {
  readonly id: string;
  readonly title: string;
  readonly spiritInstruction: string;
  readonly actionLabel: string;
  readonly completionNote: string;
}

export interface CompanionPrompt {
  readonly label: string;
  readonly answer: string;
}

export type PetSpecies = "fox" | "songbird" | "cat" | "turtle" | "sprite";

export interface CompanionProfile {
  readonly name: string;
  readonly species: PetSpecies;
  readonly title: string;
  readonly vibeTag: string;
  readonly greeting: string;
  readonly spiritColor: string;
  readonly voicePitch: number;
  readonly voiceRate: number;
  readonly petReactions: readonly string[];
  readonly prompts: readonly CompanionPrompt[];
}

export interface IslandManifest {
  readonly id: IslandId;
  readonly chapterNumber: number;
  readonly name: string;
  readonly chapterTitle: string;
  readonly subtitle: string;
  readonly subdomainPrefix: string;
  readonly audioBiome: AudioBiomeId;
  readonly accentHex: string;
  readonly orbitPosition: readonly [number, number, number];
  readonly phase: number;
  readonly summary: string;
  readonly atmosphere: ZoneAtmosphere;
  readonly companion: CompanionProfile;
  readonly tasks: readonly StoryTask[];
}

/**
 * Authoritative registry of Cosmodrome's warm coastal archipelago:
 * golden-hour biomes, Spirit Guide ("Kori") story scripts, and playable per-island quests.
 */
export const ISLANDS: Record<IslandId, IslandManifest> = {
  hub: {
    id: "hub",
    chapterNumber: 1,
    name: "Sunlit Harbor",
    chapterTitle: "Chapter 1: Adrift at Dawn",
    subtitle: "The Vast Sea & Traveler's Cove",
    subdomainPrefix: "",
    audioBiome: "orbital-wind",
    accentHex: "#f59e0b",
    orbitPosition: [0, 0, 0],
    phase: 1,
    summary:
      "A warm coastal harbor surrounded by sunlit turquoise water, distant misty peaks, and wooden ferries linking four distant realms.",
    atmosphere: {
      skyZenith: "#38bdf8",
      skyHorizon: "#fde68a",
      fogColor: "#cbeafe",
      fogDensity: 0.0055,
      waterDeep: "#0369a1",
      waterShallow: "#2dd4bf",
      sandColor: "#fde68a",
      grassColor: "#4ade80",
      cliffColor: "#9a7b5c",
      sunColor: "#fff7ed",
      sunPosition: [42, 28, -55],
      mountainColor: "#7dd3fc",
    },
    companion: {
      name: "Kori",
      species: "fox",
      title: "Harbor Lantern Fox",
      vibeTag: "Warm Morning Breeze",
      spiritColor: "#fbbf24",
      voicePitch: 1.18,
      voiceRate: 1.02,
      petReactions: [
        "Yip! That tickles, traveler!",
        "My lantern tail glows brighter when you pet me!",
        "Let's light the harbor and set sail!",
      ],
      greeting:
        "Oh! A traveler washed ashore at Sunlit Harbor! I'm Kori the Lantern Fox. Tap or drag me anytime, or turn on your mic to talk—let's light the harbor first!",
      prompts: [
        {
          label: "Where am I?",
          answer:
            "You're in Cosmodrome—Siddharth's interactive universe. Every distant island on this sea holds a different piece of his craft: Art, Games, Systems Engineering, and Stories.",
        },
        {
          label: "How do I move around?",
          answer:
            "Drag anywhere on the sky or water to look around, scroll to zoom closer, or tap any island across the sea (or in the compass dock below) to sail straight into its story!",
        },
        {
          label: "I'm a recruiter in a hurry!",
          answer:
            "Click the Golden Briefcase ('Traveler's Brief' or press Cmd/Ctrl+K) anytime for a crisp 60-second architectural overview—or toggle 'Free Roam' at the top right to skip my walkthrough.",
        },
      ],
    },
    tasks: [
      {
        id: "hub-beacon",
        title: "Light the Harbor Lanterns",
        spiritInstruction:
          "First things first, traveler! Tap the glowing campfire & pier lanterns (or press 'Light Harbor') to wake the cove.",
        actionLabel: "Light the Harbor",
        completionNote:
          "Warm golden light fills the pier—the morning sea is officially awake!",
      },
      {
        id: "hub-compass",
        title: "Claim Your Voyager Compass",
        spiritInstruction:
          "See that wooden treasure chest on the dock? Open it to stamp your Zero-Trust Guest Passport and grab your Voyager Compass.",
        actionLabel: "Open Sailor's Chest",
        completionNote:
          "Passport stamped with an Ed25519 signature—your Voyager Compass is tucked safely in your Satchel!",
      },
      {
        id: "hub-sail",
        title: "Chart Your First Voyage",
        spiritInstruction:
          "Look out across the waves! Pick any of the four distant islands—Blossom Garden, Sunset Pier, Clockwork Cove, or Cliffside Lighthouse—to sail there next.",
        actionLabel: "Sail to Blossom Garden",
        completionNote:
          "Wind fills the sails! Every realm across the horizon is now open to explore.",
      },
    ],
  },
  studio: {
    id: "studio",
    chapterNumber: 2,
    name: "Blossom Garden",
    chapterTitle: "Chapter 2: The Glass Atelier",
    subtitle: "Warm Artworks, Petals & Shader Craft",
    subdomainPrefix: "studio",
    audioBiome: "glass-rain",
    accentHex: "#ec4899",
    orbitPosition: [-22, 0.2, -14],
    phase: 4,
    summary:
      "A sunlit botanical courtyard with swaying blossom trees, a stone fountain, and interactive art frames you can peel back layer by layer.",
    atmosphere: {
      skyZenith: "#60a5fa",
      skyHorizon: "#fbcfe8",
      fogColor: "#fce7f3",
      fogDensity: 0.006,
      waterDeep: "#0284c7",
      waterShallow: "#38bdf8",
      sandColor: "#fef3c7",
      grassColor: "#86efac",
      cliffColor: "#a88479",
      sunColor: "#fff1f2",
      sunPosition: [-38, 26, -45],
      mountainColor: "#c4b5fd",
    },
    companion: {
      name: "Pip",
      species: "songbird",
      title: "Blossom Songbird",
      vibeTag: "Golden Cherry Blossoms",
      spiritColor: "#f472b6",
      voicePitch: 1.32,
      voiceRate: 1.06,
      petReactions: [
        "Chirp chirp! Love the cherry breeze!",
        "Wheee! Look at my blossom feathers flutter!",
        "Let's peel back the sculpture layers!",
      ],
      greeting:
        "Tweet! Welcome to Blossom Garden! I'm Pip the Songbird. Drag the Layer Peel slider to peek at the wireframe skeleton underneath!",
      prompts: [
        {
          label: "What's the Layer Peel slider?",
          answer:
            "Every artwork here can be dragged backward in time—from finished lit scene to wireframe geometry and raw hand-drawn sketch!",
        },
        {
          label: "How does this stay 60 FPS?",
          answer:
            "Curated CC0 low-poly models, a single shared colormap texture per kit, and instanced petals let lush foliage run silky-smooth even on laptops.",
        },
      ],
    },
    tasks: [
      {
        id: "studio-peel",
        title: "Inspect Artwork Layers",
        spiritInstruction:
          "Try dragging the Layer Peel slider below 40% to peek at the hidden wireframe skeleton behind the garden centerpiece!",
        actionLabel: "Reveal Wireframe Layer",
        completionNote:
          "You uncovered the geometry craft beneath the petals!",
      },
      {
        id: "studio-palette",
        title: "Mix the Garden Sunlight",
        spiritInstruction:
          "Pick a fresh sunlight tint for the conservatory fountain and flowers to watch the whole courtyard shift moods.",
        actionLabel: "Shift Blossom Palette",
        completionNote:
          "The afternoon light melts across the blossoms like watercolor.",
      },
      {
        id: "studio-prism",
        title: "Claim the Prism Blossom Core",
        spiritInstruction:
          "One final step in this chapter—collect the Prism Blossom Core for your Traveler's Satchel!",
        actionLabel: "Collect Prism Core",
        completionNote:
          "Prism Shader Core added to your Satchel—ready for the next island!",
      },
    ],
  },
  arcade: {
    id: "arcade",
    chapterNumber: 3,
    name: "Sunset Pier",
    chapterTitle: "Chapter 3: Boardwalk Festival",
    subtitle: "Lanterns, Prize Wheels & Mini-Games",
    subdomainPrefix: "arcade",
    audioBiome: "neon-synth",
    accentHex: "#f97316",
    orbitPosition: [21, 0, 16],
    phase: 5,
    summary:
      "A golden-hour boardwalk pier humming with wooden arcade booths, spinning prize wheels, and playable 3D ring-catching games.",
    atmosphere: {
      skyZenith: "#4c1d95",
      skyHorizon: "#fb923c",
      fogColor: "#fed7aa",
      fogDensity: 0.0065,
      waterDeep: "#1e3a8a",
      waterShallow: "#fb7185",
      sandColor: "#fcd34d",
      grassColor: "#65a30d",
      cliffColor: "#785540",
      sunColor: "#ffedd5",
      sunPosition: [35, 11, 50],
      mountainColor: "#a855f7",
    },
    companion: {
      name: "Mochi",
      species: "cat",
      title: "Boardwalk Spark Cat",
      vibeTag: "Warm Boardwalk Sunset",
      spiritColor: "#fb923c",
      voicePitch: 1.24,
      voiceRate: 1.08,
      petReactions: [
        "Meow! High five, player!",
        "Purrrr... ready to beat the Sunset Ring record?",
        "Spin that prize wheel!",
      ],
      greeting:
        "Mew! Welcome to the Sunset Pier Festival! I'm Mochi! Spin the prize wheel or challenge my Ring Catcher mini-game right above the arcade!",
      prompts: [
        {
          label: "How does anti-cheat work later?",
          answer:
            "When scores sync to `arcade-svc`, runs publish signed input checkpoints over RabbitMQ so a verification worker replays timing before updating Redis leaderboards.",
        },
        {
          label: "Can I mute or tweak sound?",
          answer:
            "Tap the Audio icon in the bottom dock or press `M` anytime—the festival synth crossfades smoothly into each island's biome!",
        },
      ],
    },
    tasks: [
      {
        id: "arcade-wheel",
        title: "Spin the Pier Prize Wheel",
        spiritInstruction:
          "Walk up to the festival prize wheel (or hit 'Spin Prize Wheel') to get the boardwalk rolling!",
        actionLabel: "Spin Prize Wheel",
        completionNote:
          "Click-click-click—lucky golden festival bonus!",
      },
      {
        id: "arcade-rings",
        title: "Catch 3 Sunset Sky Rings",
        spiritInstruction:
          "Tap 3 glowing golden rings floating above the arcade cabinets before they drift away!",
        actionLabel: "Start Ring Catcher",
        completionNote:
          "3/3 sunset rings snagged cleanly—crowd goes wild!",
      },
      {
        id: "arcade-trophy",
        title: "Unlock the Ghost Lap Trophy",
        spiritInstruction:
          "Collect your Festival Trophy to record this chapter in your Satchel before sailing onward.",
        actionLabel: "Claim Festival Trophy",
        completionNote:
          "Ghost Lap Trophy secured in your Satchel!",
      },
    ],
  },
  foundry: {
    id: "foundry",
    chapterNumber: 4,
    name: "Clockwork Cove",
    chapterTitle: "Chapter 4: The Builder's Mill",
    subtitle: "Windmills, Waterwheels & Live Go Systems",
    subdomainPrefix: "foundry",
    audioBiome: "reactor-hum",
    accentHex: "#0ea5e9",
    orbitPosition: [24, 0.3, -15],
    phase: 3,
    summary:
      "A sunny coastal engineering workshop powered by spinning windmills, brass waterwheels, and real Go microservices running beneath.",
    atmosphere: {
      skyZenith: "#0284c7",
      skyHorizon: "#bae6fd",
      fogColor: "#e0f2fe",
      fogDensity: 0.0055,
      waterDeep: "#075985",
      waterShallow: "#38bdf8",
      sandColor: "#fef08a",
      grassColor: "#22c55e",
      cliffColor: "#64748b",
      sunColor: "#ffffff",
      sunPosition: [44, 34, -40],
      mountainColor: "#60a5fa",
    },
    companion: {
      name: "Bramble",
      species: "turtle",
      title: "Clockwork Brass Turtle",
      vibeTag: "Crisp Sea-Breeze Engineering",
      spiritColor: "#38bdf8",
      voicePitch: 0.94,
      voiceRate: 0.98,
      petReactions: [
        "Clink-clink! My brass gear shell is humming smoothly!",
        "Easy on the shell, chief—that powers two Go servers!",
        "Ready to test the Storm Circuit Breaker?",
      ],
      greeting:
        "Ahoy, engineer! I'm Bramble the Brass Turtle. Beneath this windmill run Go microservices and Redis rate limits—let's test the Storm Surge!",
      prompts: [
        {
          label: "What powers the backend?",
          answer:
            "Two Go services (`gateway-edge` + `passport-svc`), isolated PostgreSQL databases per service, Redis sliding-window rate limits, and RabbitMQ async event queues.",
        },
        {
          label: "Why port 5433 for Docker DB?",
          answer:
            "Docker Compose maps Postgres to host port 5433 so it runs smoothly alongside any local PostgreSQL installation already using 5432.",
        },
      ],
    },
    tasks: [
      {
        id: "foundry-blueprint",
        title: "Open System X-Ray Blueprint",
        spiritInstruction:
          "Flip on the X-Ray Blueprint (or press `X`) to see live trace IDs, EdDSA token status, and rate limits flowing through the workshop.",
        actionLabel: "Inspect Live Telemetry",
        completionNote:
          "All Go conduits green—W3C trace IDs and sliding-window limits verified!",
      },
      {
        id: "foundry-storm",
        title: "Survive a Simulated Traffic Storm",
        spiritInstruction:
          "Hit 'Simulate Storm Surge' to push the windmill into overdrive, then flip the Circuit Breaker to stabilize the mill!",
        actionLabel: "Test Storm Breaker",
        completionNote:
          "Circuit breaker snapped cleanly—zero dropped packets!",
      },
      {
        id: "foundry-key",
        title: "Forge the Circuit Breaker Key",
        spiritInstruction:
          "Grab your brass Circuit Breaker Key to finish the Builder's Mill story!",
        actionLabel: "Claim Breaker Key",
        completionNote:
          "Circuit Breaker Key added to your Satchel!",
      },
    ],
  },
  signal: {
    id: "signal",
    chapterNumber: 5,
    name: "Cliffside Lighthouse",
    chapterTitle: "Chapter 5: Lanterns at Dusk",
    subtitle: "Campfire Tales, Audio Mixer & Sky Lanterns",
    subdomainPrefix: "signal",
    audioBiome: "pirate-lofi",
    accentHex: "#10b981",
    orbitPosition: [-20, 0.4, 18],
    phase: 6,
    summary:
      "A peaceful dusk cliff overlooking the sea with a tall coastal lighthouse, crackling campfire, builder's diary, and floating sky lanterns.",
    atmosphere: {
      skyZenith: "#1e3a8a",
      skyHorizon: "#fb7185",
      fogColor: "#f3d5de",
      fogDensity: 0.006,
      waterDeep: "#1e293b",
      waterShallow: "#2dd4bf",
      sandColor: "#fde68a",
      grassColor: "#34d399",
      cliffColor: "#78716c",
      sunColor: "#ffe4e6",
      sunPosition: [-42, 10, 48],
      mountainColor: "#818cf8",
    },
    companion: {
      name: "Luma",
      species: "sprite",
      title: "Dusk Firefly Deer",
      vibeTag: "Cozy Twilight Campfire",
      spiritColor: "#34d399",
      voicePitch: 1.12,
      voiceRate: 0.95,
      petReactions: [
        "Mmm... the campfire feels so warm tonight.",
        "Make a wish and send a lantern into the stars!",
        "Listen to those twilight ocean chords.",
      ],
      greeting:
        "Good evening, traveler. I'm Luma. Warm up by the campfire, flip through Sid's journal, and release a glowing sky lantern into the dusk.",
      prompts: [
        {
          label: "Who built this universe?",
          answer:
            "Cosmodrome was designed and engineered end-to-end by Siddharth Shakya (`@musxsid`)—bringing 3D art, games, audio synthesis, and Go systems engineering into one living world.",
        },
        {
          label: "How does the dusk audio work?",
          answer:
            "Every chord and wave breeze is generated live in your browser's Web Audio API—smoothly muffled behind glass whenever you open your Traveler's Brief.",
        },
      ],
    },
    tasks: [
      {
        id: "signal-tune",
        title: "Warm Up the Soundscape",
        spiritInstruction:
          "Adjust the volume slider or switch the audio mode to soak in the evening lighthouse chords.",
        actionLabel: "Tune Evening Audio",
        completionNote:
          "Harmonic chords blend right into the twilight waves.",
      },
      {
        id: "signal-journal",
        title: "Read a Page of Sid's Journal",
        spiritInstruction:
          "Open the Builder's Diary by the campfire to read how Cosmodrome came together.",
        actionLabel: "Read Builder's Journal",
        completionNote:
          "Story logged—every world now carries its own meaning!",
      },
      {
        id: "signal-lantern",
        title: "Release a Glowing Sky Lantern",
        spiritInstruction:
          "Write a short greeting or wish and launch your own warm sky lantern upward into the dusk horizon!",
        actionLabel: "Launch Sky Lantern",
        completionNote:
          "Look up—your glowing lantern is drifting gracefully across the twilight sky!",
      },
    ],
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
  "prism-shader-core",
  "ghost-lap-trophy",
  "chaos-breaker-key",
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
    name: "Voyager Compass",
    originIsland: "hub",
    description: "Found in the Sunlit Harbor dock chest with your EdDSA Guest Passport.",
    colorHex: "#f59e0b",
  },
  "prism-shader-core": {
    id: "prism-shader-core",
    name: "Prism Blossom Core",
    originIsland: "studio",
    description: "Earned after peeling back the Glass Atelier layers.",
    colorHex: "#ec4899",
  },
  "ghost-lap-trophy": {
    id: "ghost-lap-trophy",
    name: "Festival Ring Trophy",
    originIsland: "arcade",
    description: "Won on the Sunset Pier boardwalk during Ring Catcher.",
    colorHex: "#f97316",
  },
  "chaos-breaker-key": {
    id: "chaos-breaker-key",
    name: "Circuit Breaker Key",
    originIsland: "foundry",
    description: "Forged at Clockwork Cove after taming a simulated traffic surge.",
    colorHex: "#0ea5e9",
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
