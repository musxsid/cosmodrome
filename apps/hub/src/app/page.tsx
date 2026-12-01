"use client";

import { CosmodromeAudioEngine } from "@cosmodrome/audio-engine";
import {
  ISLANDS,
  type ArtifactId,
  type EdgeTelemetrySnapshot,
  type IslandId,
  type PassportSession,
  type QualityTier,
  type WorldMood,
} from "@cosmodrome/contracts";
import { CosmodromeShell } from "@cosmodrome/os-shell";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bootstrapPassport,
  fetchEdgeTelemetry,
  rotatePassportSession,
} from "../lib/gatewayClient";

const CosmodromeCanvas = dynamic(
  () => import("../components/CosmodromeCanvas").then((mod) => mod.CosmodromeCanvas),
  { ssr: false },
);

export default function HubPage() {
  const [activeIsland, setActiveIsland] = useState<IslandId>("hub");
  const [isStoryMode, setIsStoryMode] = useState(false);
  const [guideEnabled, setGuideEnabled] = useState(true);
  const [spiritDialogOpen, setSpiritDialogOpen] = useState(false);
  const [chapterBanner, setChapterBanner] = useState<string | null>(null);

  const [mood, setMood] = useState<WorldMood>("auto");
  const [quality, setQuality] = useState<QualityTier>("ultra");
  const [fps, setFps] = useState(60);
  const [session, setSession] = useState<PassportSession | null>(null);
  const [telemetry, setTelemetry] = useState<EdgeTelemetrySnapshot | null>(null);

  // Interactive Story Quest Progress Across All 5 Realms
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [unlockedArtifacts, setUnlockedArtifacts] = useState<ArtifactId[]>(["explorer-compass"]);

  // Per-Island Interactive 3D State
  const [harborLit, setHarborLit] = useState(false);
  const [peelPercent, setPeelPercent] = useState(100);
  const [studioTint, setStudioTint] = useState("#ec4899");
  const [wheelSpinBoost, setWheelSpinBoost] = useState(0);
  const [ringGameActive, setRingGameActive] = useState(false);
  const [ringsCaught, setRingsCaught] = useState(0);
  const [stormSurge, setStormSurge] = useState(false);
  const [skyLanterns, setSkyLanterns] = useState<{ id: string; text: string; x: number; z: number }[]>([
    { id: "init-1", text: "Warm winds!", x: -1.8, z: -2.4 },
  ]);

  const audioEngine = useMemo(() => new CosmodromeAudioEngine(), []);
  const audioEnergyRef = useRef(0);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const spectrum = new Uint8Array(16);
    let rafId = 0;

    const sample = () => {
      audioEnergyRef.current = audioEngine.sampleSpectrum(spectrum);
      rafId = requestAnimationFrame(sample);
    };
    rafId = requestAnimationFrame(sample);

    return () => {
      cancelAnimationFrame(rafId);
      audioEngine.dispose();
    };
  }, [audioEngine]);

  useEffect(() => {
    let active = true;
    let interval: ReturnType<typeof setInterval> | undefined;

    const init = async () => {
      const passport = await bootstrapPassport();
      if (!active) return;
      setSession(passport);

      if (passport.mode === "live-gateway") {
        const snap = await fetchEdgeTelemetry();
        if (active && snap) setTelemetry(snap);

        interval = setInterval(() => {
          void fetchEdgeTelemetry().then((nextSnap) => {
            if (active && nextSnap) setTelemetry(nextSnap);
          });
        }, 10_000);
      }
    };
    void init();

    return () => {
      active = false;
      if (interval) clearInterval(interval);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showBanner = useCallback((label: string) => {
    setChapterBanner(label);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setChapterBanner(null), 2400);
  }, []);

  const completeTask = useCallback((taskId: string, artifactReward?: ArtifactId) => {
    setCompletedTasks((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
    if (artifactReward) {
      setUnlockedArtifacts((prev) =>
        prev.includes(artifactReward) ? prev : [...prev, artifactReward],
      );
    }
  }, []);

  const handleSailToIsland = useCallback(
    (id: IslandId) => {
      setActiveIsland(id);
      // Selecting any outer island enters its dedicated interactive Story Scene!
      setIsStoryMode(id !== "hub" || isStoryMode);
      audioEngine.setBiome(ISLANDS[id].audioBiome);
      audioEngine.playSfx("warp");
      showBanner(`${ISLANDS[id].chapterTitle} — ${ISLANDS[id].name}`);
      if (id !== "hub") {
        completeTask("hub-sail");
      }
    },
    [audioEngine, completeTask, isStoryMode, showBanner],
  );

  const handleReturnToOverworld = useCallback(() => {
    setIsStoryMode(false);
    setActiveIsland("hub");
    audioEngine.setBiome(ISLANDS.hub.audioBiome);
    showBanner("Open Sea Overworld — Sunlit Harbor");
  }, [audioEngine, showBanner]);

  const handleLightHarbor = useCallback(() => {
    setHarborLit(true);
    audioEngine.playSfx("chime");
    completeTask("hub-beacon");
  }, [audioEngine, completeTask]);

  const handleOpenChest = useCallback(() => {
    audioEngine.playSfx("chime");
    completeTask("hub-compass", "explorer-compass");
  }, [audioEngine, completeTask]);

  const handleSpinWheel = useCallback(() => {
    setWheelSpinBoost((n) => n + 1);
    audioEngine.playSfx("chime");
    completeTask("arcade-wheel");
  }, [audioEngine, completeTask]);

  const handleStartRingGame = useCallback(() => {
    setRingsCaught(0);
    setRingGameActive(true);
    audioEngine.playSfx("scanner");
  }, [audioEngine]);

  const handleCatchRing = useCallback(() => {
    audioEngine.playSfx("chime");
    setRingsCaught((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        setRingGameActive(false);
        completeTask("arcade-rings", "ghost-lap-trophy");
      }
      return next;
    });
  }, [audioEngine, completeTask]);

  const handleToggleStorm = useCallback(() => {
    setStormSurge((prev) => {
      const next = !prev;
      audioEngine.playSfx(next ? "scanner" : "chime");
      if (!next) {
        completeTask("foundry-storm");
      }
      return next;
    });
  }, [audioEngine, completeTask]);

  const handleLaunchLantern = useCallback(
    (note: string) => {
      setSkyLanterns((prev) => [
        ...prev.slice(-6),
        {
          id: `l-${Date.now()}`,
          text: note,
          x: (Math.random() - 0.5) * 4.5,
          z: (Math.random() - 0.5) * 3.5,
        },
      ]);
      completeTask("signal-lantern");
    },
    [completeTask],
  );

  const handleRotateSession = useCallback(async () => {
    const next = await rotatePassportSession();
    setSession(next);
    const snap = await fetchEdgeTelemetry();
    if (snap) setTelemetry(snap);
  }, []);

  return (
    <CosmodromeShell
      activeIsland={activeIsland}
      isStoryMode={isStoryMode}
      onSailToIsland={handleSailToIsland}
      onReturnToOverworld={handleReturnToOverworld}
      mood={mood}
      onChangeMood={setMood}
      quality={quality}
      onChangeQuality={setQuality}
      fps={fps}
      session={session}
      telemetry={telemetry}
      onRotateSession={handleRotateSession}
      unlockedArtifacts={unlockedArtifacts}
      completedTasks={completedTasks}
      onCompleteTask={completeTask}
      guideEnabled={guideEnabled}
      onToggleGuideEnabled={() => setGuideEnabled((g) => !g)}
      spiritDialogOpen={spiritDialogOpen}
      onToggleSpiritDialog={() => setSpiritDialogOpen((s) => !s)}
      onCloseSpiritDialog={() => setSpiritDialogOpen(false)}
      chapterBanner={chapterBanner}
      storyActions={{
        harborLit,
        onLightHarbor: handleLightHarbor,
        onOpenChest: handleOpenChest,
        peelPercent,
        onChangePeel: setPeelPercent,
        studioTint,
        onChangeStudioTint: setStudioTint,
        onSpinWheel: handleSpinWheel,
        ringGameActive,
        ringsCaught,
        onStartRingGame: handleStartRingGame,
        stormSurge,
        onToggleStorm: handleToggleStorm,
        onLaunchLantern: handleLaunchLantern,
      }}
      audioEngine={audioEngine}
    >
      <CosmodromeCanvas
        activeIsland={activeIsland}
        isStoryMode={isStoryMode}
        onSelectIsland={handleSailToIsland}
        onHoverIsland={() => audioEngine.playSfx("tick")}
        guideOpen={spiritDialogOpen}
        onClickSpirit={() => {
          audioEngine.playSfx("click");
          setSpiritDialogOpen((s) => !s);
        }}
        mood={mood}
        quality={quality}
        onFpsSample={setFps}
        audioEnergyRef={audioEnergyRef}
        storyState={{
          harborLit,
          peelPercent,
          studioTint,
          wheelSpinBoost,
          ringGameActive,
          ringsCaught,
          stormSurge,
          skyLanterns,
        }}
        onLightHarbor={handleLightHarbor}
        onOpenChest={handleOpenChest}
        onCatchRing={handleCatchRing}
        onSpinWheel={handleSpinWheel}
      />
    </CosmodromeShell>
  );
}
