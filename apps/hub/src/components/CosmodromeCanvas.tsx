"use client";

import { ISLANDS, type IslandId, type QualityTier, type WorldMood } from "@cosmodrome/contracts";
import {
  AdaptiveQualityMonitor,
  CameraRig,
  getDprForTier,
  InstancedCrystalField,
} from "@cosmodrome/three-kit";
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { ArchipelagoWorld } from "./ArchipelagoWorld";
import { SkyAndSea } from "./SkyAndSea";

export interface CosmodromeCanvasProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly companionOpen: boolean;
  readonly onToggleCompanion: () => void;
  readonly mood: WorldMood;
  readonly quality: QualityTier;
  readonly onFpsSample: (fps: number) => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

export function CosmodromeCanvas({
  activeIsland,
  onSelectIsland,
  onHoverIsland,
  companionOpen,
  onToggleCompanion,
  mood,
  quality,
  onFpsSample,
  audioEnergyRef,
}: CosmodromeCanvasProps) {
  const island = ISLANDS[activeIsland];
  const shardCount = quality === "ultra" ? 180 : quality === "balanced" ? 100 : 50;

  return (
    <Canvas
      dpr={getDprForTier(quality)}
      camera={{ position: [0, 7.2, 18.8], fov: 46, near: 0.1, far: 250 }}
      gl={{
        antialias: quality !== "lite",
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
    >
      {/* Procedural Studio Reflections for Glass Domes & Brushed Metals */}
      <Environment resolution={256}>
        <Lightformer
          form="ring"
          intensity={1.6}
          color={island.atmosphere.skyHorizon}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#f8fafc"
          position={[14, 6, -12]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color={island.accentHex}
          position={[-14, 4, 10]}
          scale={[10, 4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.35} />
      <directionalLight
        position={[...island.atmosphere.sunPosition]}
        intensity={1.55}
        color="#f8fafc"
      />
      <pointLight
        position={[island.orbitPosition[0], island.orbitPosition[1] + 4.5, island.orbitPosition[2]]}
        intensity={5.5}
        distance={26}
        color={island.accentHex}
      />

      <SkyAndSea activeIsland={activeIsland} mood={mood} audioEnergyRef={audioEnergyRef} />

      <InstancedCrystalField
        count={shardCount}
        accentColor={island.accentHex}
        audioEnergyRef={audioEnergyRef}
      />

      <ArchipelagoWorld
        activeIsland={activeIsland}
        onSelectIsland={onSelectIsland}
        onHoverIsland={onHoverIsland}
        companionOpen={companionOpen}
        onToggleCompanion={onToggleCompanion}
        mood={mood}
        audioEnergyRef={audioEnergyRef}
      />

      <CameraRig focusPoint={island.orbitPosition} isZoomedIn={activeIsland !== "hub"} />
      <AdaptiveQualityMonitor tier={quality} onFpsSample={onFpsSample} />

      {quality !== "lite" && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.85}
            luminanceSmoothing={0.25}
            intensity={0.65}
          />
          <Vignette eskil={false} offset={0.24} darkness={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
