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
  Command,
  Compass,
  Cpu,
  Gamepad2,
  Lock,
  Palette,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SunMoon,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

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
  readonly audioEngine: CosmodromeAudioEngine;
  readonly children: ReactNode;
}

const ISLAND_ICONS: Record<IslandId, ReactNode> = {
  hub: <Compass className="h-4 w-4" />,
  foundry: <Cpu className="h-4 w-4" />,
  studio: <Palette className="h-4 w-4" />,
  arcade: <Gamepad2 className="h-4 w-4" />,
  signal: <Radio className="h-4 w-4" />,
};

const MOOD_ORDER: readonly WorldMood[] = ["twilight", "dawn", "midnight", "blueprint"];
const QUALITY_ORDER: readonly QualityTier[] = ["ultra", "balanced", "lite"];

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
  audioEngine,
  children,
}: CosmodromeShellProps) {
  const [airlockOpen, setAirlockOpen] = useState(true);
  const [recruiterOpen, setRecruiterOpen] = useState(false);
  const [backpackOpen, setBackpackOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [rotating, setRotating] = useState(false);
  const eqRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const anyModalOpen = recruiterOpen || backpackOpen || airlockOpen;

  // Muffle biome sound softly behind a 650 Hz low-pass filter whenever overlays open
  useEffect(() => {
    audioEngine.setMuffled(anyModalOpen);
  }, [anyModalOpen, audioEngine]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, M (mute), Esc, 1-5 islands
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
        return;
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key.toLowerCase() === "m") {
        setMuted((prev) => {
          const next = !prev;
          void audioEngine.unlock(!next);
          audioEngine.setMuted(next);
          return next;
        });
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
  }, [audioEngine, onSelectIsland]);

  // Drive OS equalizer bars smoothly without React re-renders
  useEffect(() => {
    const spectrum = new Uint8Array(16);
    let rafId = 0;

    const tick = () => {
      audioEngine.sampleSpectrum(spectrum);
      for (let i = 0; i < 6; i++) {
        const el = eqRefs.current[i];
        if (!el) continue;
        const energy = muted ? 0.12 : Math.max(0.18, (spectrum[i + 1] ?? 20) / 255);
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
    if (withSound) {
      audioEngine.playSfx("chime");
    }
    if (openBrief) {
      setRecruiterOpen(true);
    }
  };

  const toggleSound = async () => {
    const nextMuted = !muted;
    await audioEngine.unlock(!nextMuted);
    audioEngine.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) {
      audioEngine.playSfx("click");
    }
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

  const island = ISLANDS[activeIsland];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* 3D WebGL Viewport Layer */}
      <div className="absolute inset-0 z-0">{children}</div>

      {/* Top Telemetry & Security Status HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4 md:px-6">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/65 px-4 py-2.5 backdrop-blur-xl shadow-2xl">
          <span
            className="h-2.5 w-2.5 rounded-full shadow-lg"
            style={{ backgroundColor: island.accentHex, boxShadow: `0 0 12px ${island.accentHex}` }}
          />
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-300">
              <span>COSMODROME OS</span>
              <span className="text-slate-600">/</span>
              <span style={{ color: island.accentHex }}>{island.name}</span>
            </div>
            <p className="text-[11px] text-slate-400">{island.subtitle}</p>
          </div>
        </div>

        {/* Live Gateway + GPU Telemetry Strip */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/65 px-3.5 py-2 text-xs backdrop-blur-xl">
            <span className="flex items-center gap-1.5 font-mono text-emerald-400">
              <Activity className="h-3.5 w-3.5" />
              {fps || 60} FPS
            </span>
            <span className="text-slate-700">|</span>
            <span className="flex items-center gap-1.5 font-mono text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {session?.mode === "live-gateway" ? "EdDSA LIVE" : "OFFLINE DEMO"}
            </span>
            {telemetry && (
              <>
                <span className="text-slate-700">|</span>
                <span className="font-mono text-slate-300">
                  RL {telemetry.rateLimitRemaining}/{telemetry.rateLimitLimit}
                </span>
                <span className="hidden lg:inline text-slate-700">|</span>
                <span className="hidden lg:inline font-mono text-slate-400">
                  trace:{telemetry.traceId.slice(0, 8)}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={cycleMood}
            title="Switch World Lighting Mood"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/65 px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:bg-slate-900/80"
          >
            <SunMoon className="h-3.5 w-3.5 text-amber-300" />
            <span className="capitalize">{mood}</span>
          </button>

          <button
            type="button"
            onClick={cycleQuality}
            title="Adjust 3D Render Quality Tier"
            className="hidden md:flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/65 px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:bg-slate-900/80"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            <span className="capitalize">{quality}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("scanner");
              setBackpackOpen(false);
              setRecruiterOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 backdrop-blur-xl transition hover:bg-sky-500/25"
          >
            <Command className="h-3.5 w-3.5" />
            <span>Recruiter Brief</span>
            <kbd className="hidden sm:inline rounded bg-slate-900/80 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
              ⌘K
            </kbd>
          </button>
        </div>
      </header>

      {/* Active Island Context Card (Bottom Left) */}
      <aside className="pointer-events-none fixed bottom-24 left-4 z-10 hidden max-w-sm md:block md:left-6">
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/60 p-4 backdrop-blur-xl shadow-xl">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>Phase {island.phase} Sector</span>
            <span style={{ color: island.accentHex }}>Audio: {island.audioBiome}</span>
          </div>
          <h2 className="text-base font-semibold text-white">{island.name}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{island.summary}</p>
        </div>
      </aside>

      {/* Bottom Floating Spatial OS Dock */}
      <nav className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 p-2 backdrop-blur-2xl shadow-2xl">
          {ISLAND_IDS.map((id, idx) => {
            const meta = ISLANDS[id];
            const isActive = activeIsland === id;
            return (
              <button
                key={id}
                type="button"
                onMouseEnter={() => audioEngine.playSfx("tick")}
                onClick={() => handleIslandClick(id)}
                className={`group relative flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  isActive
                    ? "bg-white/15 text-white shadow-inner"
                    : "text-slate-400 hover:bg-white/10 hover:text-slate-100"
                }`}
              >
                <span style={{ color: isActive ? meta.accentHex : undefined }}>
                  {ISLAND_ICONS[id]}
                </span>
                <span className="hidden sm:inline">{meta.name.replace("The ", "")}</span>
                <span className="hidden lg:inline font-mono text-[10px] text-slate-500">
                  {idx + 1}
                </span>
                {meta.phase > 1 && (
                  <span className="hidden xl:inline rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] text-slate-400">
                    P{meta.phase}
                  </span>
                )}
              </button>
            );
          })}

          <div className="mx-1 h-6 w-px bg-white/15" />

          {/* Passport Backpack Button */}
          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx("click");
              setRecruiterOpen(false);
              setBackpackOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            title="Zero-Trust Passport & Artifacts"
          >
            <Backpack className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-[11px]">
              {session?.artifacts.length ?? 1}/{ARTIFACT_IDS.length}
            </span>
          </button>

          {/* Adaptive Audio Toggle + Live Equalizer */}
          <button
            type="button"
            onClick={() => void toggleSound()}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/15"
            title="Toggle Biome Audio (M)"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
            <span className="flex h-3.5 items-end gap-0.5">
              {[0, 1, 2, 3, 4, 5].map((bar) => (
                <span
                  key={bar}
                  ref={(el) => {
                    eqRefs.current[bar] = el;
                  }}
                  className={`w-0.5 origin-bottom rounded-full transition-colors ${
                    muted ? "bg-slate-600" : "bg-emerald-400"
                  }`}
                  style={{ height: "14px", transform: "scaleY(0.15)" }}
                />
              ))}
            </span>
          </button>
        </div>
      </nav>

      {/* Zero-Jumpscare Opening Airlock */}
      {airlockOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border border-white/20 bg-slate-950/85 p-7 shadow-2xl backdrop-blur-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-mono text-xs text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              COSMODROME // PHASE 1 SPINE ONLINE
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Enter the Spatial Operating System
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Built with 60 FPS WebGL GLSL shaders, procedural adaptive game audio, and a live Go
              Zero-Trust microservices backend (`gateway-edge` + `passport-svc`).
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void enterAirlock(true, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                <Volume2 className="h-4 w-4" />
                Initialize With Sound
              </button>
              <button
                type="button"
                onClick={() => void enterAirlock(false, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                <VolumeX className="h-4 w-4" />
                Silent Orbit
              </button>
            </div>

            <button
              type="button"
              onClick={() => void enterAirlock(false, true)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-slate-400 transition hover:text-sky-300"
            >
              <Command className="h-3.5 w-3.5" />
              In a hurry? Jump straight to Recruiter Express Brief
            </button>
          </div>
        </div>
      )}

      {/* Recruiter Express Modal (Cmd+K) */}
      {recruiterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 bg-slate-900/90 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-sky-400">
                  Recruiter Express // 60-Second Architecture Brief
                </p>
                <h2 className="mt-1 text-xl font-bold text-white">
                  Siddharth Shakya (`musxsid`) — Cosmodrome Flagship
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
                <h3 className="text-xs font-mono uppercase text-sky-300">Upstairs: 3D & Audio</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>• Custom GLSL sky dome & audio-reactive sea shaders</li>
                  <li>• 240+ instanced orbital shards in 1 GPU draw call</li>
                  <li>• Zero-download Web Audio API biome synthesizer</li>
                  <li>• Low-pass 650 Hz pause muffle filter when modals open</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                <h3 className="text-xs font-mono uppercase text-emerald-300">
                  Downstairs: Go & Security
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  <li>• Go API Gateway with Redis sliding-window rate limits</li>
                  <li>• Offline EdDSA (Ed25519) JWT check via JWKS</li>
                  <li>• Refresh Token Rotation with Reuse Attack Detection</li>
                  <li>• Isolated per-service Postgres DB roles + W3C traces</li>
                </ul>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="mb-2 text-xs font-mono uppercase text-slate-400">
                Fast Teleport Across Worlds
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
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

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Refresh rotation generates a new EdDSA token &amp; invalidates the old cookie.
              </span>
              <button
                type="button"
                disabled={rotating}
                onClick={() => void handleRotate()}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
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
