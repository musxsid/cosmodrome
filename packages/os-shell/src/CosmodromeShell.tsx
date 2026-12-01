"use client";

import type { CosmodromeAudioEngine } from "@cosmodrome/audio-engine";
import {
  ARTIFACT_CATALOG,
  ARTIFACT_IDS,
  ISLAND_IDS,
  ISLANDS,
  type ArtifactId,
  type EdgeTelemetrySnapshot,
  type IslandId,
  type PassportSession,
  type QualityTier,
  type WorldMood,
} from "@cosmodrome/contracts";
import {
  Activity,
  Anchor,
  Backpack,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  Gamepad2,
  Lock,
  Map as MapIcon,
  MessageCircleHeart,
  Palette,
  Radio,
  RefreshCw,
  ScanLine,
  ScrollText,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

export interface StoryPanelActions {
  readonly harborLit: boolean;
  readonly onLightHarbor: () => void;
  readonly onOpenChest: () => void;
  readonly peelPercent: number;
  readonly onChangePeel: (val: number) => void;
  readonly studioTint: string;
  readonly onChangeStudioTint: (hex: string) => void;
  readonly onSpinWheel: () => void;
  readonly ringGameActive: boolean;
  readonly ringsCaught: number;
  readonly onStartRingGame: () => void;
  readonly stormSurge: boolean;
  readonly onToggleStorm: () => void;
  readonly onLaunchLantern: (note: string) => void;
}

export interface CosmodromeShellProps {
  readonly activeIsland: IslandId;
  readonly isStoryMode: boolean;
  readonly onSailToIsland: (id: IslandId) => void;
  readonly onReturnToOverworld: () => void;
  readonly mood: WorldMood;
  readonly onChangeMood: (mood: WorldMood) => void;
  readonly quality: QualityTier;
  readonly onChangeQuality: (tier: QualityTier) => void;
  readonly fps: number;
  readonly session: PassportSession | null;
  readonly telemetry: EdgeTelemetrySnapshot | null;
  readonly onRotateSession: () => Promise<void>;
  readonly unlockedArtifacts: readonly ArtifactId[];
  readonly completedTasks: readonly string[];
  readonly onCompleteTask: (taskId: string, artifactReward?: ArtifactId) => void;
  readonly guideEnabled: boolean;
  readonly onToggleGuideEnabled: () => void;
  readonly spiritDialogOpen: boolean;
  readonly onToggleSpiritDialog: () => void;
  readonly onCloseSpiritDialog: () => void;
  readonly chapterBanner: string | null;
  readonly storyActions: StoryPanelActions;
  readonly audioEngine: CosmodromeAudioEngine;
  readonly children: ReactNode;
}

interface ChatMessage {
  readonly id: string;
  readonly role: "spirit" | "traveler";
  readonly text: string;
}

const ISLAND_ICONS: Record<IslandId, ReactNode> = {
  hub: <Anchor className="h-4 w-4" />,
  studio: <Palette className="h-4 w-4" />,
  arcade: <Gamepad2 className="h-4 w-4" />,
  foundry: <Wrench className="h-4 w-4" />,
  signal: <Radio className="h-4 w-4" />,
};

const MOOD_ORDER: readonly WorldMood[] = ["auto", "morning", "golden", "twilight", "blueprint"];
const QUALITY_ORDER: readonly QualityTier[] = ["ultra", "balanced", "lite"];

const JOURNAL_PAGES = [
  {
    title: "Entry #1 — Why Islands Instead of Rectangles",
    body: "Static portfolios talk about skills. Walking through a coastal cove, spinning a boardwalk prize wheel, or tripping a workshop breaker lets you feel them firsthand.",
  },
  {
    title: "Entry #2 — Security Beneath the Sunlight",
    body: "Under the warm sea run two Go microservices: an edge gateway with atomic Redis sliding-window rate limits and an Ed25519 Passport vault with refresh-reuse revocation.",
  },
  {
    title: "Entry #3 — Keeping 3D Effortlessly Smooth",
    body: "Curated CC0 low-poly kits share compact colormap textures, shaders handle ocean foam and clouds on the GPU, and audio is synthesized procedurally with zero MP3 lag.",
  },
] as const;

function answerSpiritQuestion(islandId: IslandId, query: string): string {
  const q = query.toLowerCase();
  const island = ISLANDS[islandId];

  if (q.includes("go") || q.includes("backend") || q.includes("gateway") || q.includes("redis")) {
    return "Beneath the sea run two Go microservices: `gateway-edge` (Redis Lua sliding-window rate limits, CORS, W3C traces) and `passport-svc` (EdDSA Ed25519 JWTs + refresh-reuse family revocation).";
  }
  if (q.includes("security") || q.includes("auth") || q.includes("jwt") || q.includes("chest")) {
    return "Your Traveler's Satchel holds an HttpOnly Ed25519 Passport! Replaying an old refresh cookie revokes the whole token family automatically inside Postgres.";
  }
  if (q.includes("sound") || q.includes("audio") || q.includes("music")) {
    return "All ambient island soundscapes and chimes are generated live via Web Audio synthesis (0 KB MP3s) and glide behind a cozy 650 Hz low-pass filter when you read your Brief.";
  }
  if (q.includes("sid") || q.includes("who") || q.includes("author")) {
    return "Cosmodrome was built by Siddharth Shakya (`@musxsid`)—fusing 3D art, playful game feel, procedural audio, and distributed Go engineering.";
  }
  if (q.includes("free") || q.includes("skip") || q.includes("walkthrough") || q.includes("control")) {
    return "Click 'Free Roam' at the top right anytime to turn off my step-by-step walkthrough and explore freely. Use `1–5` to sail, `X` for X-Ray, `M` for Sound, and `Cmd+K` for Brief!";
  }

  return `${island.companion.name}: ${island.summary} Try finishing the 3 chapter quests in your scroll, or switch islands from the compass dock below!`;
}

export function CosmodromeShell({
  activeIsland,
  isStoryMode,
  onSailToIsland,
  onReturnToOverworld,
  mood,
  onChangeMood,
  quality,
  onChangeQuality,
  fps,
  session,
  telemetry,
  onRotateSession,
  unlockedArtifacts,
  completedTasks,
  onCompleteTask,
  guideEnabled,
  onToggleGuideEnabled,
  spiritDialogOpen,
  onToggleSpiritDialog,
  onCloseSpiritDialog,
  chapterBanner,
  storyActions,
  audioEngine,
  children,
}: CosmodromeShellProps) {
  const [airlockOpen, setAirlockOpen] = useState(true);
  const [briefOpen, setBriefOpen] = useState(false);
  const [satchelOpen, setSatchelOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalPage, setJournalPage] = useState(0);
  const [xrayOpen, setXrayOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.55);
  const [rotating, setRotating] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [lanternInput, setLanternInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "init-hub", role: "spirit", text: ISLANDS.hub.companion.greeting },
  ]);

  const eqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const island = ISLANDS[activeIsland];

  // Current active guided task inside the active island
  const nextTaskIndex = island.tasks.findIndex((t) => !completedTasks.includes(t.id));
  const currentTask = nextTaskIndex >= 0 ? island.tasks[nextTaskIndex]! : null;
  const chapterComplete = nextTaskIndex === -1;

  useEffect(() => {
    const greeting = ISLANDS[activeIsland].companion.greeting;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last?.role === "spirit" && last.text === greeting) return prev;
      return [...prev.slice(-4), { id: `g-${activeIsland}-${Date.now()}`, role: "spirit", text: greeting }];
    });
  }, [activeIsland]);

  useEffect(() => {
    if (spiritDialogOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, spiritDialogOpen]);

  useEffect(() => {
    audioEngine.setMuffled(briefOpen || satchelOpen || journalOpen || airlockOpen);
  }, [briefOpen, satchelOpen, journalOpen, airlockOpen, audioEngine]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAirlockOpen(false);
        setSatchelOpen(false);
        setJournalOpen(false);
        setBriefOpen((prev) => {
          audioEngine.playSfx("scanner");
          return !prev;
        });
        return;
      }

      if (e.key === "Escape") {
        setBriefOpen(false);
        setSatchelOpen(false);
        setJournalOpen(false);
        onCloseSpiritDialog();
        return;
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === "m") {
        setMuted((prev) => {
          const next = !prev;
          void audioEngine.unlock(!next);
          audioEngine.setMuted(next);
          return next;
        });
      } else if (lower === "x") {
        audioEngine.playSfx("scanner");
        setXrayOpen((p) => !p);
      } else if (lower === "c") {
        audioEngine.playSfx("click");
        onToggleSpiritDialog();
      } else {
        const num = Number(e.key);
        if (num >= 1 && num <= ISLAND_IDS.length) {
          audioEngine.playSfx("warp");
          onSailToIsland(ISLAND_IDS[num - 1]!);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [audioEngine, onCloseSpiritDialog, onSailToIsland, onToggleSpiritDialog]);

  useEffect(() => {
    const spectrum = new Uint8Array(16);
    let rafId = 0;

    const tick = () => {
      audioEngine.sampleSpectrum(spectrum);
      for (let i = 0; i < 6; i++) {
        const el = eqRefs.current[i];
        if (!el) continue;
        const energy = muted ? 0.14 : Math.max(0.22, (spectrum[i + 1] ?? 24) / 255);
        el.style.transform = `scaleY(${energy.toFixed(2)})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine, muted]);

  const enterWorld = async (withSound: boolean, openBrief = false) => {
    setAirlockOpen(false);
    await audioEngine.unlock(withSound);
    setMuted(!withSound);
    audioEngine.setBiome(ISLANDS[activeIsland].audioBiome);
    if (withSound) audioEngine.playSfx("chime");
    if (openBrief) setBriefOpen(true);
  };

  const toggleSound = async () => {
    const nextMuted = !muted;
    await audioEngine.unlock(!nextMuted);
    audioEngine.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) audioEngine.playSfx("click");
  };

  const runGuidedAction = (taskId: string) => {
    audioEngine.playSfx("chime");
    switch (taskId) {
      case "hub-beacon":
        storyActions.onLightHarbor();
        break;
      case "hub-compass":
        storyActions.onOpenChest();
        break;
      case "hub-sail":
        onCompleteTask("hub-sail");
        onSailToIsland("studio");
        break;
      case "studio-peel":
        storyActions.onChangePeel(20);
        onCompleteTask("studio-peel");
        break;
      case "studio-palette":
        storyActions.onChangeStudioTint("#f59e0b");
        onCompleteTask("studio-palette");
        break;
      case "studio-prism":
        onCompleteTask("studio-prism", "prism-shader-core");
        break;
      case "arcade-wheel":
        storyActions.onSpinWheel();
        break;
      case "arcade-rings":
        storyActions.onStartRingGame();
        break;
      case "arcade-trophy":
        onCompleteTask("arcade-trophy", "ghost-lap-trophy");
        break;
      case "foundry-blueprint":
        setXrayOpen(true);
        onCompleteTask("foundry-blueprint");
        break;
      case "foundry-storm":
        storyActions.onToggleStorm();
        break;
      case "foundry-key":
        onCompleteTask("foundry-key", "chaos-breaker-key");
        break;
      case "signal-tune":
        void audioEngine.unlock(true);
        audioEngine.setMuted(false);
        setMuted(false);
        onCompleteTask("signal-tune");
        break;
      case "signal-journal":
        setJournalOpen(true);
        onCompleteTask("signal-journal");
        break;
      case "signal-lantern":
        storyActions.onLaunchLantern("Hello Cosmodrome!");
        break;
      default:
        onCompleteTask(taskId);
    }
  };

  const askSpirit = (promptText: string, preset?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    audioEngine.playSfx("tick");
    const reply = preset ?? answerSpiritQuestion(activeIsland, trimmed);
    setMessages((prev) => [
      ...prev.slice(-6),
      { id: `t-${Date.now()}`, role: "traveler", text: trimmed },
      { id: `s-${Date.now() + 1}`, role: "spirit", text: reply },
    ]);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput;
    setChatInput("");
    askSpirit(text);
  };

  const handleLanternSubmit = (e: FormEvent) => {
    e.preventDefault();
    const note = lanternInput.trim() || "Safe travels!";
    setLanternInput("");
    audioEngine.playSfx("chime");
    storyActions.onLaunchLantern(note);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#cbeafe] text-[#2b1e16] select-none">
      {/* Vast Open-World 3D Viewport */}
      <section aria-label="Cosmodrome Interactive 3D World" className="absolute inset-0 z-0">
        {children}
      </section>

      {/* Top Storybook Header Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3.5 md:px-6">
        <section
          aria-label="Current Location"
          className="pointer-events-auto flex items-center gap-3 rounded-full border-2 border-[#e7d5b8] bg-[#fffaf0]/90 px-4 py-2 shadow-[0_4px_0_rgba(120,82,42,0.16)] backdrop-blur-md"
        >
          <span
            className="h-3 w-3 rounded-full border border-white/70 shadow-sm"
            style={{ backgroundColor: island.accentHex }}
          />
          <h1 className="font-display text-sm font-bold tracking-wide text-[#2b1e16]">
            {island.name}
          </h1>
          <span className="hidden sm:inline text-xs font-medium text-[#7c5c3e]">
            — {island.chapterTitle}
          </span>
          {isStoryMode && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx("warp");
                onReturnToOverworld();
              }}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400e] transition hover:bg-[#fde68a]"
            >
              <MapIcon className="h-3 w-3" />
              Open Sea
            </button>
          )}
        </section>

        {/* Top-Right Cozy Controls */}
        <nav aria-label="World Controls" className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              onToggleGuideEnabled();
            }}
            title="Toggle Guided Story Mode vs Free Roam Open World"
            className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold shadow-[0_3px_0_rgba(120,82,42,0.15)] transition active:translate-y-0.5 ${
              guideEnabled
                ? "border-[#f59e0b] bg-[#fef3c7] text-[#92400e]"
                : "border-[#cbd5e1] bg-[#fffaf0]/90 text-[#475569]"
            }`}
          >
            {guideEnabled ? <ScrollText className="h-3.5 w-3.5" /> : <Wind className="h-3.5 w-3.5" />}
            <span>{guideEnabled ? "Story Guide: ON" : "Free Roam"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              const idx = MOOD_ORDER.indexOf(mood);
              onChangeMood(MOOD_ORDER[(idx + 1) % MOOD_ORDER.length]!);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#e7d5b8] bg-[#fffaf0]/90 px-3 py-1.5 text-xs font-semibold text-[#5c432d] shadow-[0_3px_0_rgba(120,82,42,0.14)] transition hover:bg-[#fff5e0]"
          >
            <Sun className="h-3.5 w-3.5 text-[#f59e0b]" />
            <span className="hidden sm:inline capitalize">
              {mood === "auto" ? "Zone Sky" : mood}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              onToggleSpiritDialog();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold shadow-[0_3px_0_rgba(120,82,42,0.14)] transition ${
              spiritDialogOpen
                ? "border-[#fbbf24] bg-[#fffbeb] text-[#2b1e16]"
                : "border-[#e7d5b8] bg-[#fffaf0]/90 text-[#5c432d] hover:bg-[#fff5e0]"
            }`}
          >
            <MessageCircleHeart className="h-3.5 w-3.5" style={{ color: island.accentHex }} />
            <span className="hidden sm:inline">{island.companion.name}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("scanner");
              setXrayOpen((p) => !p);
            }}
            title="Inspect Backend Blueprint Telemetry (X)"
            className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold shadow-[0_3px_0_rgba(120,82,42,0.14)] transition ${
              xrayOpen
                ? "border-[#10b981] bg-[#d1fae5] text-[#065f46]"
                : "border-[#e7d5b8] bg-[#fffaf0]/90 text-[#5c432d] hover:bg-[#fff5e0]"
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span className="hidden md:inline">X-Ray</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("scanner");
              setSatchelOpen(false);
              setJournalOpen(false);
              setBriefOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#d97706] bg-[#f59e0b] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_3px_0_#b45309] transition hover:bg-[#fbbf24] active:translate-y-0.5"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Brief</span>
          </button>
        </nav>
      </header>

      {/* Animated Chapter Voyage Banner */}
      {chapterBanner && (
        <aside
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-28 z-30 flex justify-center px-4 lg:top-20"
        >
          <article className="rounded-3xl border-2 border-[#f59e0b] bg-[#fffaf0]/95 px-7 py-3 text-center shadow-2xl backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#b45309]">
              Arriving at Realm
            </p>
            <h2 className="font-display text-xl font-bold text-[#2b1e16]">{chapterBanner}</h2>
          </article>
        </aside>
      )}

      {/* Optional X-Ray Backend Telemetry Ribbon */}
      {xrayOpen && (
        <aside
          aria-label="System X-Ray Telemetry"
          className="pointer-events-auto fixed left-4 top-16 z-20 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#34d399] bg-[#ecfdf5]/95 px-4 py-2 font-mono text-[11px] text-[#065f46] shadow-lg md:left-6"
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Activity className="h-3.5 w-3.5" />
            {fps || 60} FPS
          </span>
          <span>•</span>
          <button
            type="button"
            onClick={() => {
              const idx = QUALITY_ORDER.indexOf(quality);
              onChangeQuality(QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]!);
            }}
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            <Sparkles className="h-3 w-3" />
            {quality}
          </button>
          <span>•</span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" />
            {session?.mode === "live-gateway" ? "EdDSA LIVE" : "OFFLINE DEMO"}
          </span>
          {telemetry && (
            <>
              <span>•</span>
              <span>
                RL {telemetry.rateLimitRemaining}/{telemetry.rateLimitLimit}
              </span>
              <span>•</span>
              <span>trace:{telemetry.traceId.slice(0, 8)}</span>
            </>
          )}
        </aside>
      )}

      {/* Default Guided Story Walkthrough & Per-Island Interactive Quest Scroll */}
      {guideEnabled && (
        <aside
          aria-label="Kori Story Guide and Quests"
          className="fixed bottom-24 left-4 z-20 w-[calc(100vw-2rem)] max-w-sm rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0]/95 p-4 shadow-[0_8px_0_rgba(120,82,42,0.18)] backdrop-blur-xl md:left-6"
        >
          <header className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: island.companion.spiritColor }}
              />
              <h2 className="font-display text-sm font-bold text-[#2b1e16]">
                {island.companion.name} — {island.companion.title}
              </h2>
            </span>
            <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#92400e]">
              {chapterComplete ? "Chapter Clear" : `Step ${nextTaskIndex + 1} / ${island.tasks.length}`}
            </span>
          </header>

          <p className="mt-2 text-xs leading-relaxed text-[#4a3525]">
            {currentTask
              ? currentTask.spiritInstruction
              : `Wonderful job, traveler! Every quest in ${island.name} is complete. Pick another island in the compass dock below—or toggle 'Free Roam' anytime!`}
          </p>

          {/* Primary Interactive Story Action Button */}
          {currentTask && (
            <button
              type="button"
              onClick={() => runGuidedAction(currentTask.id)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#d97706] bg-[#fbbf24] px-4 py-2 text-xs font-bold text-[#2b1e16] shadow-[0_4px_0_#b45309] transition hover:bg-[#fcd34d] active:translate-y-0.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{currentTask.actionLabel}</span>
            </button>
          )}

          {/* Per-Island Live Interactive Controls When Zoomed Inside a Story World */}
          {isStoryMode && activeIsland === "studio" && (
            <section aria-label="Glass Atelier Controls" className="mt-3 rounded-2xl border border-[#e7d5b8] bg-[#fff3dc] p-3">
              <label htmlFor="peel-slider" className="flex justify-between text-[11px] font-bold text-[#5c432d]">
                <span>Layer Peel Slider</span>
                <span>{storyActions.peelPercent}%</span>
              </label>
              <input
                id="peel-slider"
                type="range"
                min={0}
                max={100}
                value={storyActions.peelPercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  storyActions.onChangePeel(val);
                  if (val < 40) onCompleteTask("studio-peel");
                }}
                className="mt-1.5 w-full accent-[#ec4899]"
              />
              <span className="mt-2 block text-[11px] font-bold text-[#5c432d]">
                Sunlight Palette
              </span>
              <span className="mt-1.5 flex gap-2">
                {["#ec4899", "#f59e0b", "#10b981", "#6366f1"].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select tint ${hex}`}
                    onClick={() => {
                      storyActions.onChangeStudioTint(hex);
                      onCompleteTask("studio-palette");
                    }}
                    className={`h-6 w-6 rounded-full border-2 transition ${
                      storyActions.studioTint === hex ? "scale-110 border-[#2b1e16]" : "border-white"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            </section>
          )}

          {isStoryMode && activeIsland === "arcade" && (
            <section aria-label="Sunset Pier Festival Controls" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e7d5b8] bg-[#fff3dc] p-3 text-xs">
              <span className="font-bold text-[#9a3412]">
                Rings Caught: {storyActions.ringsCaught} / 3
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={storyActions.onSpinWheel}
                  className="rounded-xl bg-[#fed7aa] px-2.5 py-1 text-[11px] font-bold text-[#7c2d12] hover:bg-[#fdba74]"
                >
                  Spin Wheel
                </button>
                <button
                  type="button"
                  onClick={storyActions.onStartRingGame}
                  className="rounded-xl bg-[#f97316] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#ea580c]"
                >
                  {storyActions.ringGameActive ? "Click Rings in 3D!" : "Play Rings"}
                </button>
              </span>
            </section>
          )}

          {isStoryMode && activeIsland === "foundry" && (
            <section aria-label="Clockwork Cove Storm Controls" className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#e7d5b8] bg-[#eff6ff] p-3 text-xs">
              <span className="font-bold text-[#075985]">
                {storyActions.stormSurge ? "Surge Active! Trip Breaker!" : "Windmill Steady"}
              </span>
              <button
                type="button"
                onClick={storyActions.onToggleStorm}
                className={`rounded-xl px-3 py-1 text-[11px] font-bold text-white transition ${
                  storyActions.stormSurge
                    ? "bg-[#ef4444] hover:bg-[#dc2626]"
                    : "bg-[#0ea5e9] hover:bg-[#0284c7]"
                }`}
              >
                {storyActions.stormSurge ? "Engage Breaker" : "Trigger Surge"}
              </button>
            </section>
          )}

          {isStoryMode && activeIsland === "signal" && (
            <section aria-label="Lighthouse Lantern Launcher" className="mt-3 space-y-2 rounded-2xl border border-[#e7d5b8] bg-[#ecfdf5] p-3">
              <form onSubmit={handleLanternSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={32}
                  value={lanternInput}
                  onChange={(e) => setLanternInput(e.target.value)}
                  placeholder="Write a sky lantern note..."
                  className="flex-1 rounded-xl border border-[#a7f3d0] bg-white px-2.5 py-1.5 text-xs text-[#2b1e16] placeholder-[#6b7280] outline-none focus:border-[#10b981]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#10b981] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#059669]"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Fly
                </button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setJournalOpen(true);
                  onCompleteTask("signal-journal");
                }}
                className="w-full rounded-xl border border-[#a7f3d0] bg-white py-1 text-[11px] font-bold text-[#065f46] hover:bg-[#d1fae5]"
              >
                Open Creator&apos;s Journal
              </button>
            </section>
          )}

          {/* Ordered 3-Step Chapter Quest Checklist */}
          <ol className="mt-3 space-y-1.5 border-t border-[#e7d5b8] pt-2.5">
            {island.tasks.map((task) => {
              const done = completedTasks.includes(task.id);
              return (
                <li key={task.id} className="flex items-center gap-2 text-[11px]">
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10b981]" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-[#b48a5a]" />
                  )}
                  <span className={done ? "line-through text-[#8c7156]" : "font-semibold text-[#3b291c]"}>
                    {task.title}
                  </span>
                </li>
              );
            })}
          </ol>
        </aside>
      )}

      {/* Interactive Kori Spirit Chat Drawer */}
      {spiritDialogOpen && (
        <aside
          aria-label="Kori Spirit Dialogue"
          className="fixed bottom-24 right-4 z-30 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0]/95 shadow-2xl backdrop-blur-xl md:right-6"
        >
          <header className="flex items-center justify-between border-b border-[#e7d5b8] bg-[#fef3c7]/70 px-4 py-3">
            <span className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: island.companion.spiritColor }}
              />
              <h3 className="font-display text-sm font-bold text-[#2b1e16]">
                {island.companion.name}
              </h3>
              <span className="text-[11px] font-medium text-[#7c5c3e]">
                • {island.companion.vibeTag}
              </span>
            </span>
            <button
              type="button"
              onClick={onCloseSpiritDialog}
              className="rounded-lg p-1 text-[#7c5c3e] hover:bg-[#fde68a]"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <section className="max-h-52 space-y-2 overflow-y-auto p-4 text-xs">
            {messages.map((msg) => (
              <p
                key={msg.id}
                className={`rounded-2xl px-3.5 py-2 leading-relaxed ${
                  msg.role === "spirit"
                    ? "border border-[#e7d5b8] bg-white text-[#2b1e16]"
                    : "ml-6 bg-[#fde68a] font-medium text-[#2b1e16]"
                }`}
              >
                {msg.text}
              </p>
            ))}
            <div ref={chatEndRef} />
          </section>

          <span className="flex flex-wrap gap-1.5 border-t border-[#e7d5b8] px-4 pt-2.5">
            {island.companion.prompts.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => askSpirit(p.label, p.answer)}
                className="rounded-full border border-[#e7d5b8] bg-[#fef3c7]/60 px-2.5 py-1 text-[11px] font-semibold text-[#5c432d] transition hover:bg-[#fde68a]"
              >
                {p.label}
              </button>
            ))}
          </span>

          <form onSubmit={handleChatSubmit} className="flex items-center gap-2 p-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask ${island.companion.name} anything...`}
              className="flex-1 rounded-xl border-2 border-[#e7d5b8] bg-white px-3 py-1.5 text-xs text-[#2b1e16] placeholder-[#9c8266] outline-none focus:border-[#f59e0b]"
            />
            <button
              type="submit"
              aria-label="Send message to Kori"
              className="rounded-xl bg-[#f59e0b] p-2 text-white transition hover:bg-[#d97706]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </aside>
      )}

      {/* Bottom Compass Dock */}
      <nav
        aria-label="Island Voyage Compass"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-3"
      >
        <section className="pointer-events-auto flex items-center gap-1 rounded-full border-2 border-[#e7d5b8] bg-[#fffaf0]/92 px-2.5 py-1.5 shadow-[0_6px_0_rgba(120,82,42,0.18)] backdrop-blur-xl">
          {ISLAND_IDS.map((id) => {
            const meta = ISLANDS[id];
            const isActive = activeIsland === id;
            return (
              <button
                key={id}
                type="button"
                onMouseEnter={() => audioEngine.playSfx("tick")}
                onClick={() => {
                  audioEngine.playSfx("warp");
                  onSailToIsland(id);
                }}
                className={`relative flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition ${
                  isActive
                    ? "bg-[#fef3c7] text-[#2b1e16] shadow-inner"
                    : "text-[#6d5239] hover:bg-[#fff3dc] hover:text-[#2b1e16]"
                }`}
              >
                <span style={{ color: meta.accentHex }}>{ISLAND_ICONS[id]}</span>
                <span className="hidden sm:inline">{meta.name}</span>
              </button>
            );
          })}

          <span className="mx-1 h-5 w-px bg-[#e7d5b8]" />

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              setBriefOpen(false);
              setJournalOpen(false);
              setSatchelOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-[#5c432d] transition hover:bg-[#fff3dc]"
            title="Traveler's Satchel & Passport"
          >
            <Backpack className="h-4 w-4 text-[#d97706]" />
            <span className="font-mono text-[11px]">
              {unlockedArtifacts.length}/{ARTIFACT_IDS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void toggleSound()}
            className="flex items-center gap-2 rounded-full border border-[#e7d5b8] bg-[#fff3dc] px-3 py-2 text-xs font-bold text-[#5c432d] transition hover:bg-[#fde68a]"
            title="Toggle Ambient Soundtrack (M)"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#8c7156]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#10b981]" />
            )}
            <span className="flex h-3 items-end gap-0.5">
              {[0, 1, 2, 3, 4, 5].map((bar) => (
                <span
                  key={bar}
                  ref={(el) => {
                    eqRefs.current[bar] = el;
                  }}
                  className={`w-0.5 origin-bottom rounded-full ${
                    muted ? "bg-[#cbb89d]" : "bg-[#10b981]"
                  }`}
                  style={{ height: "12px", transform: "scaleY(0.18)" }}
                />
              ))}
            </span>
          </button>
        </section>
      </nav>

      {/* Cozy Opening Arrival Modal */}
      {airlockOpen && (
        <section
          aria-label="Arrival Welcome"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c4a6e]/30 p-4 backdrop-blur-sm"
        >
          <article className="w-full max-w-md rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0]/95 p-7 text-center shadow-[0_12px_0_rgba(120,82,42,0.22)] backdrop-blur-xl">
            <span className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#fcd34d] bg-[#fef3c7] px-3.5 py-1 text-xs font-bold text-[#92400e]">
              <Compass className="h-3.5 w-3.5" />
              COSMODROME BY SIDDHARTH SHAKYA
            </span>
            <h2 className="font-display text-3xl font-bold text-[#2b1e16]">
              Lost at Sunlit Harbor?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5c432d]">
              Meet <strong>Kori</strong>, your glowing spirit guide. Together you&apos;ll sail
              across four warm 3D islands—exploring interactive art, boardwalk games, live Go
              systems, and twilight radio tales.
            </p>

            <span className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void enterWorld(true, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#d97706] bg-[#fbbf24] px-5 py-3 text-sm font-bold text-[#2b1e16] shadow-[0_4px_0_#b45309] transition hover:bg-[#fcd34d] active:translate-y-0.5"
              >
                <Volume2 className="h-4 w-4" />
                Begin With Music
              </button>
              <button
                type="button"
                onClick={() => void enterWorld(false, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#e7d5b8] bg-white px-5 py-3 text-sm font-bold text-[#5c432d] shadow-[0_4px_0_rgba(120,82,42,0.12)] transition hover:bg-[#fff3dc]"
              >
                <VolumeX className="h-4 w-4" />
                Quiet Voyage
              </button>
            </span>

            <button
              type="button"
              onClick={() => void enterWorld(false, true)}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#92400e] hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Recruiter in a hurry? Open 60-Second Portfolio Brief
            </button>
          </article>
        </section>
      )}

      {/* Traveler's Brief (Recruiter Express — Cmd+K) */}
      {briefOpen && (
        <section
          aria-label="Traveler Portfolio Brief"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/45 p-4 backdrop-blur-sm"
        >
          <article className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0] p-6 shadow-2xl">
            <header className="flex items-start justify-between gap-4">
              <hgroup>
                <p className="text-xs font-bold uppercase tracking-wider text-[#d97706]">
                  Traveler&apos;s Brief • 60-Second Architecture Tour
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-[#2b1e16]">
                  Siddharth Shakya (@musxsid) — Cosmodrome
                </h2>
              </hgroup>
              <button
                type="button"
                onClick={() => setBriefOpen(false)}
                className="rounded-xl p-1.5 text-[#7c5c3e] hover:bg-[#fef3c7]"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <section className="mt-5 grid gap-3 sm:grid-cols-2">
              <article className="rounded-2xl border-2 border-[#e7d5b8] bg-white p-4">
                <h3 className="font-display text-sm font-bold text-[#d97706]">
                  Upstairs: 3D World &amp; Sound
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[#4a3525]">
                  <li>• Vast golden-hour sea with animated shoreline surf foam</li>
                  <li>• Curated CC0 .glb models across 5 story chapters</li>
                  <li>• Kori Spirit walkthrough + toggleable Free Roam open world</li>
                  <li>• Procedural Web Audio biomes with 650 Hz modal muffle</li>
                </ul>
              </article>
              <article className="rounded-2xl border-2 border-[#e7d5b8] bg-white p-4">
                <h3 className="font-display text-sm font-bold text-[#0284c7]">
                  Downstairs: Go &amp; Zero-Trust
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[#4a3525]">
                  <li>• Go API Gateway with Redis Lua sliding-window rate limits</li>
                  <li>• Asymmetric EdDSA (Ed25519) JWT check via JWKS</li>
                  <li>• Refresh rotation with family reuse attack revocation</li>
                  <li>• Isolated per-service Postgres DB roles + W3C traces</li>
                </ul>
              </article>
            </section>

            <section className="mt-5">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7c5c3e]">
                Sail Straight Into Any Chapter
              </h3>
              <span className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ISLAND_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSailToIsland(id);
                      setBriefOpen(false);
                    }}
                    className="flex flex-col items-start rounded-2xl border-2 border-[#e7d5b8] bg-white p-2.5 text-left transition hover:border-[#f59e0b] hover:bg-[#fffbeb]"
                  >
                    <span style={{ color: ISLANDS[id].accentHex }}>{ISLAND_ICONS[id]}</span>
                    <span className="mt-1.5 text-xs font-bold text-[#2b1e16]">
                      {ISLANDS[id].name}
                    </span>
                    <span className="text-[10px] text-[#7c5c3e]">Ch. {ISLANDS[id].chapterNumber}</span>
                  </button>
                ))}
              </span>
            </section>
          </article>
        </section>
      )}

      {/* Traveler's Satchel (Passport + Artifacts) */}
      {satchelOpen && (
        <section
          aria-label="Traveler Satchel and Passport"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/45 p-4 backdrop-blur-sm"
        >
          <article className="w-full max-w-xl rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0] p-6 shadow-2xl">
            <header className="flex items-start justify-between">
              <hgroup>
                <p className="text-xs font-bold uppercase tracking-wider text-[#d97706]">
                  Zero-Trust Traveler&apos;s Satchel
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-[#2b1e16]">
                  {session?.visitorHandle ?? "Voyager-Local"}
                </h2>
              </hgroup>
              <button
                type="button"
                onClick={() => setSatchelOpen(false)}
                className="rounded-xl p-1.5 text-[#7c5c3e] hover:bg-[#fef3c7]"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <dl className="mt-4 space-y-1.5 rounded-2xl border-2 border-[#e7d5b8] bg-white p-4 font-mono text-xs text-[#3b291c]">
              <span className="flex justify-between">
                <dt className="text-[#8c7156]">Algorithm</dt>
                <dd className="font-bold text-[#059669]">{session?.algorithm ?? "LOCAL-FALLBACK"}</dd>
              </span>
              <span className="flex justify-between">
                <dt className="text-[#8c7156]">Session</dt>
                <dd>{session?.sessionId ?? "offline-preview"}</dd>
              </span>
              <span className="flex justify-between">
                <dt className="text-[#8c7156]">Gateway Mode</dt>
                <dd>{session?.mode ?? "local-offline"}</dd>
              </span>
            </dl>

            <span className="mt-4 flex items-center justify-between gap-4">
              <p className="text-xs text-[#5c432d]">
                Rotating issues a fresh EdDSA token and invalidates the old refresh cookie.
              </p>
              <button
                type="button"
                disabled={rotating}
                onClick={async () => {
                  audioEngine.playSfx("scanner");
                  setRotating(true);
                  try {
                    await onRotateSession();
                  } finally {
                    setRotating(false);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#059669] bg-[#10b981] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#059669] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rotating ? "animate-spin" : ""}`} />
                Rotate Token
              </button>
            </span>

            <section className="mt-5 grid grid-cols-2 gap-2.5">
              {ARTIFACT_IDS.map((id) => {
                const item = ARTIFACT_CATALOG[id];
                const unlocked = unlockedArtifacts.includes(id);
                return (
                  <article
                    key={id}
                    className={`rounded-2xl border-2 p-3 ${
                      unlocked
                        ? "border-[#fbbf24] bg-[#fffbeb]"
                        : "border-[#e7d5b8] bg-white/60 opacity-65"
                    }`}
                  >
                    <header className="flex items-center justify-between">
                      <h3
                        className="font-display text-sm font-bold"
                        style={{ color: unlocked ? item.colorHex : "#8c7156" }}
                      >
                        {item.name}
                      </h3>
                      {!unlocked && <Lock className="h-3.5 w-3.5 text-[#8c7156]" />}
                    </header>
                    <p className="mt-1 text-[11px] leading-snug text-[#5c432d]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </section>
          </article>
        </section>
      )}

      {/* Builder's Journal Modal (Lighthouse Chapter) */}
      {journalOpen && (
        <section
          aria-label="Builder Journal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/45 p-4 backdrop-blur-sm"
        >
          <article className="w-full max-w-lg rounded-3xl border-2 border-[#e7d5b8] bg-[#fffaf0] p-6 shadow-2xl">
            <header className="flex items-start justify-between">
              <hgroup>
                <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                  Cliffside Lighthouse • Builder&apos;s Diary
                </p>
                <h2 className="font-display mt-1 text-xl font-bold text-[#2b1e16]">
                  {JOURNAL_PAGES[journalPage]!.title}
                </h2>
              </hgroup>
              <button
                type="button"
                onClick={() => setJournalOpen(false)}
                className="rounded-xl p-1.5 text-[#7c5c3e] hover:bg-[#fef3c7]"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <p className="mt-4 rounded-2xl border-2 border-[#e7d5b8] bg-white p-4 text-sm leading-relaxed text-[#3b291c]">
              {JOURNAL_PAGES[journalPage]!.body}
            </p>

            <footer className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold text-[#7c5c3e]">
                Page {journalPage + 1} of {JOURNAL_PAGES.length}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setJournalPage((p) => (p + JOURNAL_PAGES.length - 1) % JOURNAL_PAGES.length)}
                  className="rounded-full border border-[#e7d5b8] bg-white px-3 py-1 text-xs font-bold text-[#5c432d]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setJournalPage((p) => (p + 1) % JOURNAL_PAGES.length)}
                  className="rounded-full bg-[#10b981] px-3 py-1 text-xs font-bold text-white"
                >
                  Next Page
                </button>
              </span>
            </footer>
          </article>
        </section>
      )}
    </main>
  );
}
