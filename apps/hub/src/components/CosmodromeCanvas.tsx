"use client";

import { ISLANDS, type IslandId, type QualityTier, type WorldMood } from "@cosmodrome/contracts";
import {
  AdaptiveQualityMonitor,
  CameraRig,
  getDprForTier,
  InstancedCrystalField,
} from "@cosmodrome/three-kit";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { ArchipelagoWorld } from "./ArchipelagoWorld";
import { SkyAndSea } from "./SkyAndSea";

export interface CosmodromeCanvasProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly mood: WorldMood;
  readonly quality: QualityTier;
  readonly onFpsSample: (fps: number) => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

export function CosmodromeCanvas({
  activeIsland,
  onSelectIsland,
  onHoverIsland,
  mood,
  quality,
  onFpsSample,
  audioEnergyRef,
}: CosmodromeCanvasProps) {
  const island = ISLANDS[activeIsland];
  const shardCount = quality === "ultra" ? 280 : quality === "balanced" ? 160 : 75;

  return (
    <Canvas
      dpr={getDprForTier(quality)}
      camera={{ position: [0, 8.5, 18.5], fov: 48, near: 0.1, far: 220 }}
      gl={{
        antialias: quality !== "lite",
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[14, 22, 10]} intensity={1.45} color="#f8fafc" />
      <pointLight
        position={[island.orbitPosition[0], island.orbitPosition[1] + 4, island.orbitPosition[2]]}
        intensity={4.5}
        distance={24}
        color={island.accentHex}
      />

      <SkyAndSea mood={mood} accentHex={island.accentHex} audioEnergyRef={audioEnergyRef} />
      <InstancedCrystalField
        count={shardCount}
        accentColor={island.accentHex}
        audioEnergyRef={audioEnergyRef}
      />
      <ArchipelagoWorld
        activeIsland={activeIsland}
        onSelectIsland={onSelectIsland}
        onHoverIsland={onHoverIsland}
        mood={mood}
        audioEnergyRef={audioEnergyRef}
      />

      <CameraRig focusPoint={island.orbitPosition} isZoomedIn={activeIsland !== "hub"} />
      <AdaptiveQualityMonitor tier={quality} onFpsSample={onFpsSample} />
    </Canvas>
  );
}
