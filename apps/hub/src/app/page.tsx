"use client";

import { CosmodromeAudioEngine } from "@cosmodrome/audio-engine";
import {
  ISLANDS,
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
  const [mood, setMood] = useState<WorldMood>("auto");
  const [quality, setQuality] = useState<QualityTier>("ultra");
  const [fps, setFps] = useState(60);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [session, setSession] = useState<PassportSession | null>(null);
  const [telemetry, setTelemetry] = useState<EdgeTelemetrySnapshot | null>(null);

  const audioEngine = useMemo(() => new CosmodromeAudioEngine(), []);
  const audioEnergyRef = useRef(0);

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
    };
  }, []);

  const handleSelectIsland = useCallback(
    (id: IslandId) => {
      setActiveIsland(id);
      audioEngine.setBiome(ISLANDS[id].audioBiome);
      audioEngine.playSfx("warp");
    },
    [audioEngine],
  );

  const handleHoverIsland = useCallback(() => {
    audioEngine.playSfx("tick");
  }, [audioEngine]);

  const handleToggleCompanion = useCallback(() => {
    setCompanionOpen((prev) => !prev);
  }, []);

  const handleCloseCompanion = useCallback(() => {
    setCompanionOpen(false);
  }, []);

  const handleRotateSession = useCallback(async () => {
    const next = await rotatePassportSession();
    setSession(next);
    const snap = await fetchEdgeTelemetry();
    if (snap) setTelemetry(snap);
  }, []);

  return (
    <CosmodromeShell
      activeIsland={activeIsland}
      onSelectIsland={handleSelectIsland}
      mood={mood}
      onChangeMood={setMood}
      quality={quality}
      onChangeQuality={setQuality}
      fps={fps}
      session={session}
      telemetry={telemetry}
      onRotateSession={handleRotateSession}
      companionOpen={companionOpen}
      onToggleCompanion={handleToggleCompanion}
      onCloseCompanion={handleCloseCompanion}
      audioEngine={audioEngine}
    >
      <CosmodromeCanvas
        activeIsland={activeIsland}
        onSelectIsland={handleSelectIsland}
        onHoverIsland={handleHoverIsland}
        companionOpen={companionOpen}
        onToggleCompanion={handleToggleCompanion}
        mood={mood}
        quality={quality}
        onFpsSample={setFps}
        audioEnergyRef={audioEnergyRef}
      />
    </CosmodromeShell>
  );
}
