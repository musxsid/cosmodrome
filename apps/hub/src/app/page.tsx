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
  const [mood, setMood] = useState<WorldMood>("twilight");
  const [quality, setQuality] = useState<QualityTier>("ultra");
  const [fps, setFps] = useState(60);
  const [session, setSession] = useState<PassportSession | null>(null);
  const [telemetry, setTelemetry] = useState<EdgeTelemetrySnapshot | null>(null);

  const audioEngine = useMemo(() => new CosmodromeAudioEngine(), []);
  const audioEnergyRef = useRef(0);

  // Sample Web Audio energy at display refresh rate into a ref so 3D shaders pulse at 60-120 FPS
  // with zero React re-renders.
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

  // Bootstrap Zero-Trust Guest Passport + live Go gateway telemetry
  useEffect(() => {
    let active = true;

    const init = async () => {
      const passport = await bootstrapPassport();
      if (!active) return;
      setSession(passport);

      const snap = await fetchEdgeTelemetry();
      if (active && snap) {
        setTelemetry(snap);
      }
    };
    void init();

    const interval = setInterval(() => {
      void fetchEdgeTelemetry().then((snap) => {
        if (active && snap) {
          setTelemetry(snap);
        }
      });
    }, 10_000);

    return () => {
      active = false;
      clearInterval(interval);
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

  const handleRotateSession = useCallback(async () => {
    const next = await rotatePassportSession();
    setSession(next);
    const snap = await fetchEdgeTelemetry();
    if (snap) {
      setTelemetry(snap);
    }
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
      audioEngine={audioEngine}
    >
      <CosmodromeCanvas
        activeIsland={activeIsland}
        onSelectIsland={handleSelectIsland}
        onHoverIsland={handleHoverIsland}
        mood={mood}
        quality={quality}
        onFpsSample={setFps}
        audioEnergyRef={audioEnergyRef}
      />
    </CosmodromeShell>
  );
}
