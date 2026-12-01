"use client";

import type { CosmodromeAudioEngine } from "@cosmodrome/audio-engine";
import {
  ARTIFACT_CATALOG,
  ARTIFACT_IDS,
  ISLAND_IDS,
  ISLANDS,
  type EdgeTelemetrySnapshot,
  type IslandId,
  type PassportSession,
  type QualityTier,
  type WorldMood,
} from "@cosmodrome/contracts";
import {
  Activity,
  Backpack,
  Bot,
  Command,
  Compass,
  Cpu,
  Gamepad2,
  Lock,
  Palette,
  Radio,
  RefreshCw,
  ScanLine,
  Send,
  ShieldCheck,
  Sparkles,
  SunMoon,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

export interface CosmodromeShellProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly mood: WorldMood;
  readonly onChangeMood: (mood: WorldMood) => void;
  readonly quality: QualityTier;
  readonly onChangeQuality: (tier: QualityTier) => void;
  readonly fps: number;
  readonly session: PassportSession | null;
  readonly telemetry: EdgeTelemetrySnapshot | null;
  readonly onRotateSession: () => Promise<void>;
  readonly companionOpen: boolean;
  readonly onToggleCompanion: () => void;
  readonly onCloseCompanion: () => void;
  readonly audioEngine: CosmodromeAudioEngine;
  readonly children: ReactNode;
}

interface ChatMessage {
  readonly id: string;
  readonly role: "companion" | "visitor";
  readonly text: string;
}

const ISLAND_ICONS: Record<IslandId, ReactNode> = {
  hub: <Compass className="h-4 w-4" />,
  foundry: <Cpu className="h-4 w-4" />,
  studio: <Palette className="h-4 w-4" />,
  arcade: <Gamepad2 className="h-4 w-4" />,
  signal: <Radio className="h-4 w-4" />,
};

const MOOD_ORDER: readonly WorldMood[] = ["auto", "twilight", "dawn", "midnight", "blueprint"];
const QUALITY_ORDER: readonly QualityTier[] = ["ultra", "balanced", "lite"];

function answerCompanionQuery(islandId: IslandId, query: string): string {
  const q = query.toLowerCase();
  const island = ISLANDS[islandId];

  if (q.includes("go") || q.includes("backend") || q.includes("gateway") || q.includes("redis")) {
    return "Downstairs runs two Go microservices: `gateway-edge` (atomic Redis sliding-window rate limits, strict CORS, W3C trace injection) and `passport-svc` (EdDSA Ed25519 JWTs + SHA-256 refresh rotation with family reuse detection).";
  }
  if (q.includes("security") || q.includes("auth") || q.includes("jwt") || q.includes("token")) {
    return "Replaying a rotated refresh cookie triggers `token_reuse_detected`, revoking the entire token family atomically inside Postgres (`passport_db`). Toggle Backpack to test live token rotation.";
  }
  if (q.includes("3d") || q.includes("shader") || q.includes("fps") || q.includes("smooth")) {
    return "Every floating island uses procedural terrain displacement, physical refractive glass, custom GLSL sky/water shaders, Gaussian bokeh fireflies, and selective HDR bloom without calling React setState inside `useFrame`.";
  }
  if (q.includes("sound") || q.includes("audio") || q.includes("music")) {
    return "The Web Audio engine generates each zone's ambient pad and filtered noise procedurally at 0 KB download, crossfades across zones, and sweeps down to a 650 Hz low-pass filter behind full overlays.";
  }
  if (q.includes("sid") || q.includes("author") || q.includes("who") || q.includes("portfolio")) {
    return "Cosmodrome is designed and engineered by Siddharth Shakya (`@musxsid`) as a multi-domain flagship bridging 3D creative tech, playable games, sound design, and zero-trust backend systems.";
  }
  if (q.includes("shortcut") || q.includes("key") || q.includes("control")) {
    return "Drag to orbit 360°, scroll to zoom, press `1–5` to fly between worlds, `C` for Nova, `X` for X-Ray system telemetry, `M` to mute audio, and `Cmd/Ctrl+K` for Recruiter Brief.";
  }

  return `${island.companion.name} (${island.companion.vibeTag}): ${island.summary} Try pressing \`X\` for live backend telemetry or \`1–5\` to glide between atmospheres.`;
}

export function CosmodromeShell({
  activeIsland,
  onSelectIsland,
  mood,
  onChangeMood,
  quality,
  onChangeQuality,
  fps,
  session,
  telemetry,
  onRotateSession,
  companionOpen,
  onToggleCompanion,
  onCloseCompanion,
  audioEngine,
  children,
}: CosmodromeShellProps) {
  const [airlockOpen, setAirlockOpen] = useState(true);
  const [recruiterOpen, setRecruiterOpen] = useState(false);
  const [backpackOpen, setBackpackOpen] = useState(false);
  const [xrayOpen, setXrayOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "greet-hub",
      role: "companion",
      text: ISLANDS.hub.companion.greeting,
    },
  ]);

  const eqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const island = ISLANDS[activeIsland];

  // Auto-scroll Nova's chat log cleanly to the newest message
  useEffect(() => {
    if (companionOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, companionOpen]);

  // Refresh Nova's zone greeting smoothly whenever the visitor travels to a new island
  useEffect(() => {
    const nextGreeting = ISLANDS[activeIsland].companion.greeting;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last?.role === "companion" && last.text === nextGreeting) return prev;
      return [
        ...prev.slice(-4),
        { id: `greet-${activeIsland}-${Date.now()}`, role: "companion", text: nextGreeting },
      ];
    });
  }, [activeIsland]);

  // Muffle biome music only behind full-focus overlays so Companion chat stays crisp and chill
  useEffect(() => {
    audioEngine.setMuffled(recruiterOpen || backpackOpen || airlockOpen);
  }, [recruiterOpen, backpackOpen, airlockOpen, audioEngine]);

  // Global OS keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAirlockOpen(false);
        setBackpackOpen(false);
        setRecruiterOpen((prev) => {
          audioEngine.playSfx("scanner");
          return !prev;
        });
        return;
      }

      if (e.key === "Escape") {
        setRecruiterOpen(false);
        setBackpackOpen(false);
        onCloseCompanion();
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
        return;
      }

      if (lower === "x") {
        audioEngine.playSfx("scanner");
        setXrayOpen((prev) => !prev);
        return;
      }

      if (lower === "c") {
        audioEngine.playSfx("click");
        onToggleCompanion();
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= ISLAND_IDS.length) {
        const targetId = ISLAND_IDS[num - 1]!;
        audioEngine.playSfx("warp");
        onSelectIsland(targetId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [audioEngine, onCloseCompanion, onSelectIsland, onToggleCompanion]);

  // Drive OS equalizer bars smoothly without React re-renders
  useEffect(() => {
    const spectrum = new Uint8Array(16);
    let rafId = 0;

    const tick = () => {
      audioEngine.sampleSpectrum(spectrum);
      for (let i = 0; i < 6; i++) {
        const el = eqRefs.current[i];
        if (!el) continue;
        const energy = muted ? 0.14 : Math.max(0.2, (spectrum[i + 1] ?? 22) / 255);
        el.style.transform = `scaleY(${energy.toFixed(2)})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [audioEngine, muted]);

  const enterAirlock = async (withSound: boolean, openBrief = false) => {
    setAirlockOpen(false);
    await audioEngine.unlock(withSound);
    setMuted(!withSound);
    audioEngine.setBiome(ISLANDS[activeIsland].audioBiome);
    if (withSound) audioEngine.playSfx("chime");
    if (openBrief) setRecruiterOpen(true);
  };

  const toggleSound = async () => {
    const nextMuted = !muted;
    await audioEngine.unlock(!nextMuted);
    audioEngine.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) audioEngine.playSfx("click");
  };

  const handleIslandClick = (id: IslandId) => {
    audioEngine.playSfx("warp");
    audioEngine.setBiome(ISLANDS[id].audioBiome);
    onSelectIsland(id);
  };

  const cycleMood = () => {
    audioEngine.playSfx("click");
    const idx = MOOD_ORDER.indexOf(mood);
    onChangeMood(MOOD_ORDER[(idx + 1) % MOOD_ORDER.length]!);
  };

  const cycleQuality = () => {
    audioEngine.playSfx("tick");
    const idx = QUALITY_ORDER.indexOf(quality);
    onChangeQuality(QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]!);
  };

  const handleRotate = async () => {
    audioEngine.playSfx("scanner");
    setRotating(true);
    try {
      await onRotateSession();
    } finally {
      setRotating(false);
    }
  };

  const askNova = (promptText: string, presetAnswer?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    audioEngine.playSfx("tick");
    const reply = presetAnswer ?? answerCompanionQuery(activeIsland, trimmed);
    setMessages((prev) => [
      ...prev.slice(-6),
      { id: `u-${Date.now()}`, role: "visitor", text: trimmed },
      { id: `n-${Date.now() + 1}`, role: "companion", text: reply },
    ]);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput;
    setChatInput("");
    askNova(text);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* 3D WebGL Sanctuary Layer */}
      <div className="absolute inset-0 z-0">{children}</div>

      {/* Minimal Chill Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-4 md:px-6">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/15 bg-slate-950/45 px-4 py-2 backdrop-blur-xl shadow-lg">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: island.accentHex,
              boxShadow: `0 0 10px ${island.accentHex}`,
            }}
          />
          <span className="text-xs font-semibold tracking-widest uppercase text-slate-200">
            Cosmodrome
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-medium" style={{ color: island.accentHex }}>
            {island.name}
          </span>
        </div>

        {/* Quiet Corner Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={cycleMood}
            title="Cycle Sky Atmosphere"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/45 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:bg-slate-900/70"
          >
            <SunMoon className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline capitalize">
              {mood === "auto" ? "Zone Sky" : mood}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              onToggleCompanion();
            }}
            title="Talk to Zone Companion (C)"
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition ${
              companionOpen
                ? "border-white/35 bg-white/15 text-white"
                : "border-white/15 bg-slate-950/45 text-slate-200 hover:border-white/30"
            }`}
          >
            <Bot className="h-3.5 w-3.5" style={{ color: island.accentHex }} />
            <span className="hidden sm:inline">{island.companion.name}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("scanner");
              setXrayOpen((p) => !p);
            }}
            title="Toggle Live Backend X-Ray (X)"
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition ${
              xrayOpen
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                : "border-white/15 bg-slate-950/45 text-slate-300 hover:border-white/30"
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span className="hidden md:inline">X-Ray</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("scanner");
              setBackpackOpen(false);
              setRecruiterOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-xl transition hover:bg-sky-500/25"
          >
            <Command className="h-3.5 w-3.5" />
            <span>Brief</span>
          </button>
        </div>
      </header>

      {/* Optional X-Ray Telemetry Pill (Hidden by default so the screen stays calm!) */}
      {xrayOpen && (
        <div className="pointer-events-auto fixed left-4 top-16 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-400/25 bg-slate-950/75 px-4 py-2 text-[11px] font-mono text-slate-300 backdrop-blur-xl shadow-xl md:left-6">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <Activity className="h-3.5 w-3.5" />
            {fps || 60} FPS
          </span>
          <span className="text-slate-700">|</span>
          <button
            type="button"
            onClick={cycleQuality}
            className="flex items-center gap-1 text-violet-300 hover:underline"
          >
            <Sparkles className="h-3 w-3" />
            {quality}
          </button>
          <span className="text-slate-700">|</span>
          <span className="flex items-center gap-1 text-sky-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {session?.mode === "live-gateway" ? "EdDSA LIVE" : "OFFLINE PREVIEW"}
          </span>
          {telemetry && (
            <>
              <span className="text-slate-700">|</span>
              <span>
                RL {telemetry.rateLimitRemaining}/{telemetry.rateLimitLimit}
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-slate-400">trace:{telemetry.traceId.slice(0, 10)}</span>
            </>
          )}
        </div>
      )}

      {/* Subtle Whisper Zone Pill (Bottom Left) */}
      <div className="pointer-events-none fixed bottom-24 left-4 z-10 hidden max-w-xs md:block md:left-6">
        <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            <span>{island.companion.vibeTag}</span>
            <span>Drag to orbit</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{island.summary}</p>
        </div>
      </div>

      {/* Animated 3D Companion Side Guide ("Nova") */}
      {companionOpen && (
        <aside className="fixed bottom-24 right-4 z-30 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-950/75 shadow-2xl backdrop-blur-2xl md:right-6">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 rounded-full animate-pulse"
                style={{
                  backgroundColor: island.accentHex,
                  boxShadow: `0 0 12px ${island.accentHex}`,
                }}
              />
              <div>
                <div className="text-xs font-semibold text-white">{island.companion.name}</div>
                <div className="text-[10px] text-slate-400">
                  {island.companion.personaTitle} • {island.companion.vibeTag}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseCompanion}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-56 space-y-2.5 overflow-y-auto p-4 text-xs [color-scheme:dark]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  msg.role === "companion"
                    ? "bg-white/10 text-slate-100"
                    : "ml-6 bg-sky-500/20 text-sky-100"
                }`}
              >
                {msg.text}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Contextual Zone Prompt Chips */}
          <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-4 pt-3">
            {island.companion.prompts.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => askNova(p.label, p.answer)}
                className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-white/30 hover:bg-white/10"
              >
                {p.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleChatSubmit} className="flex items-center gap-2 p-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask ${island.companion.name}...`}
              className="flex-1 rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-white/35"
            />
            <button
              type="submit"
              className="rounded-xl bg-white/15 p-2 text-white transition hover:bg-white/25"
              title="Send"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </aside>
      )}

      {/* Calm Floating Glass OS Dock */}
      <nav className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-1.5 backdrop-blur-2xl shadow-2xl">
          {ISLAND_IDS.map((id) => {
            const meta = ISLANDS[id];
            const isActive = activeIsland === id;
            return (
              <button
                key={id}
                type="button"
                onMouseEnter={() => audioEngine.playSfx("tick")}
                onClick={() => handleIslandClick(id)}
                className={`relative flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                  isActive
                    ? "bg-white/15 text-white shadow-inner"
                    : "text-slate-400 hover:bg-white/10 hover:text-slate-100"
                }`}
              >
                <span style={{ color: isActive ? meta.accentHex : undefined }}>
                  {ISLAND_ICONS[id]}
                </span>
                <span className="hidden sm:inline">{meta.name.replace("The ", "")}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
                    style={{ backgroundColor: meta.accentHex }}
                  />
                )}
              </button>
            );
          })}

          <div className="mx-1 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              setRecruiterOpen(false);
              setBackpackOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            title="Zero-Trust Passport & Artifacts"
          >
            <Backpack className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-[11px]">
              {session?.artifacts.length ?? 1}/{ARTIFACT_IDS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void toggleSound()}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/15"
            title="Toggle Ambient Biome Sound (M)"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
            <span className="flex h-3 items-end gap-0.5">
              {[0, 1, 2, 3, 4, 5].map((bar) => (
                <span
                  key={bar}
                  ref={(el) => {
                    eqRefs.current[bar] = el;
                  }}
                  className={`w-0.5 origin-bottom rounded-full transition-colors ${
                    muted ? "bg-slate-600" : "bg-emerald-400"
                  }`}
                  style={{ height: "12px", transform: "scaleY(0.16)" }}
                />
              ))}
            </span>
          </button>
        </div>
      </nav>

      {/* Atmospheric Frosted Opening Airlock */}
      {airlockOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-slate-950/65 p-7 text-center shadow-2xl backdrop-blur-2xl">
            <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-mono text-[11px] text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              COSMODROME // SIDDHARTH SHAKYA
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Step Inside the Sanctuary
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Explore five atmospheric 3D worlds with adaptive procedural audio, Nova your
              zone companion, and a live Go Zero-Trust backend underneath.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void enterAirlock(true, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
              >
                <Volume2 className="h-4 w-4" />
                Enter With Sound
              </button>
              <button
                type="button"
                onClick={() => void enterAirlock(false, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                <VolumeX className="h-4 w-4" />
                Silent Mode
              </button>
            </div>

            <button
              type="button"
              onClick={() => void enterAirlock(false, true)}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-sky-300"
            >
              <Command className="h-3.5 w-3.5" />
              Jump straight to 60-Second Recruiter Brief
            </button>
          </div>
        </div>
      )}

      {/* Recruiter Express Modal (Cmd+K) */}
      {recruiterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 bg-slate-900/90 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-sky-400">
                  Recruiter Express // Architecture Overview
                </p>
                <h2 className="mt-1 text-xl font-bold text-white">
                  Siddharth Shakya (@musxsid) — Cosmodrome
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRecruiterOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                <h3 className="text-xs font-mono uppercase text-sky-300">Upstairs: 3D &amp; Audio</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>• Sculpted floating terrain, frosted glass &amp; bokeh fireflies</li>
                  <li>• Per-zone sky, fog &amp; water shaders + HDR bloom</li>
                  <li>• 3D Nova companion with per-zone flight &amp; chat guide</li>
                  <li>• 0 KB Web Audio synth with 650 Hz pause-filter muffle</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                <h3 className="text-xs font-mono uppercase text-emerald-300">
                  Downstairs: Go &amp; Security
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>• Go API Gateway with Redis Lua sliding-window rate limits</li>
                  <li>• Offline EdDSA (Ed25519) JWT verification via JWKS</li>
                  <li>• Refresh rotation with family reuse detection</li>
                  <li>• Isolated per-service Postgres DB roles + W3C traces</li>
                </ul>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="mb-2 text-xs font-mono uppercase text-slate-400">
                Fly Directly to Any World
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ISLAND_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      handleIslandClick(id);
                      setRecruiterOpen(false);
                    }}
                    className="flex flex-col items-start rounded-xl border border-white/10 bg-white/5 p-2.5 text-left transition hover:border-white/30 hover:bg-white/10"
                  >
                    <span style={{ color: ISLANDS[id].accentHex }}>{ISLAND_ICONS[id]}</span>
                    <span className="mt-1.5 text-xs font-semibold text-white">
                      {ISLANDS[id].name.replace("The ", "")}
                    </span>
                    <span className="text-[10px] text-slate-400">Phase {ISLANDS[id].phase}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero-Trust Passport & Artifact Backpack Modal */}
      {backpackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
          <div className="w-full max-w-xl rounded-3xl border border-white/20 bg-slate-900/90 p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                  Cross-Domain Zero-Trust Passport
                </p>
                <h2 className="mt-1 text-xl font-bold text-white">
                  {session?.visitorHandle ?? "Voyager-Local"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBackpackOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/75 p-4 font-mono text-xs text-slate-300">
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Algorithm</span>
                <span className="text-emerald-400">{session?.algorithm ?? "LOCAL-FALLBACK"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Session ID</span>
                <span>{session?.sessionId ?? "offline-preview"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Gateway Mode</span>
                <span>{session?.mode ?? "local-offline"}</span>
              </div>
              {telemetry && (
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Latest Trace</span>
                  <span className="text-sky-300">{telemetry.traceId.slice(0, 16)}...</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400">
                Rotating issues a new EdDSA token and invalidates the previous refresh cookie.
              </span>
              <button
                type="button"
                disabled={rotating}
                onClick={() => void handleRotate()}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rotating ? "animate-spin" : ""}`} />
                Rotate Token
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {ARTIFACT_IDS.map((id) => {
                const item = ARTIFACT_CATALOG[id];
                const unlocked = session?.artifacts.includes(id) ?? id === "explorer-compass";
                return (
                  <div
                    key={id}
                    className={`rounded-2xl border p-3 ${
                      unlocked
                        ? "border-white/20 bg-white/10"
                        : "border-white/5 bg-slate-950/50 opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: unlocked ? item.colorHex : "#94a3b8" }}
                      >
                        {item.name}
                      </span>
                      {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
