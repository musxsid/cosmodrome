"use client";

import { ISLANDS, type IslandId, type QualityTier, type WorldMood } from "@cosmodrome/contracts";
import { AdaptiveQualityMonitor, CameraRig, getDprForTier } from "@cosmodrome/three-kit";
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useState } from "react";
import * as THREE from "three";
import { ArchipelagoWorld } from "./ArchipelagoWorld";
import { IslandPet } from "./IslandPets";
import { IslandStoryStage, type StoryInteractiveState } from "./IslandStoryStage";
import { SkyAndSea } from "./SkyAndSea";

export interface CosmodromeCanvasProps {
  readonly activeIsland: IslandId;
  readonly isStoryMode: boolean;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly petSpeechBubble: string | null;
  readonly isPetSpeaking: boolean;
  readonly onPetTap: () => void;
  readonly onPetDragRelease: () => void;
  readonly mood: WorldMood;
  readonly quality: QualityTier;
  readonly onFpsSample: (fps: number) => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
  readonly storyState: StoryInteractiveState;
  readonly onLightHarbor: () => void;
  readonly onOpenChest: () => void;
  readonly onCatchRing: () => void;
  readonly onSpinWheel: () => void;
}

export function CosmodromeCanvas({
  activeIsland,
  isStoryMode,
  onSelectIsland,
  onHoverIsland,
  petSpeechBubble,
  isPetSpeaking,
  onPetTap,
  onPetDragRelease,
  mood,
  quality,
  onFpsSample,
  audioEnergyRef,
  storyState,
  onLightHarbor,
  onOpenChest,
  onCatchRing,
  onSpinWheel,
}: CosmodromeCanvasProps) {
  const [petDragging, setPetDragging] = useState(false);
  const island = ISLANDS[activeIsland];
  const blueprint = mood === "blueprint";

  return (
    <Canvas
      shadows={quality !== "lite"}
      dpr={getDprForTier(quality)}
      camera={{ position: [5.5, 11.5, 27.5], fov: 45, near: 0.2, far: 450 }}
      gl={{
        antialias: quality !== "lite",
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
    >
      <Environment resolution={128}>
        <Lightformer
          form="circle"
          intensity={1.5}
          color={island.atmosphere.sunColor}
          position={[18, 24, -18]}
          scale={18}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color={island.atmosphere.skyHorizon}
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={25}
        />
      </Environment>

      <hemisphereLight
        args={[island.atmosphere.skyZenith, island.atmosphere.sandColor, 0.92]}
      />
      <directionalLight
        castShadow={quality !== "lite"}
        position={[...island.atmosphere.sunPosition]}
        intensity={2.15}
        color={island.atmosphere.sunColor}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={160}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
      />

      <SkyAndSea activeIsland={activeIsland} isStoryMode={isStoryMode} mood={mood} />

      {isStoryMode ? (
        <IslandStoryStage
          islandId={activeIsland}
          storyState={storyState}
          onLightHarbor={onLightHarbor}
          onOpenChest={onOpenChest}
          onCatchRing={onCatchRing}
          onSpinWheel={onSpinWheel}
          wireframe={blueprint}
          audioEnergyRef={audioEnergyRef}
        />
      ) : (
        <ArchipelagoWorld
          activeIsland={activeIsland}
          onSelectIsland={onSelectIsland}
          onHoverIsland={onHoverIsland}
          harborLit={storyState.harborLit}
          wireframe={blueprint}
          audioEnergyRef={audioEnergyRef}
        />
      )}

      <IslandPet
        activeIsland={activeIsland}
        isStoryMode={isStoryMode}
        speechBubble={petSpeechBubble}
        isSpeaking={isPetSpeaking}
        onPetTap={onPetTap}
        onPetDragRelease={onPetDragRelease}
        onHoverPet={onHoverIsland}
        onDragLockChange={setPetDragging}
        audioEnergyRef={audioEnergyRef}
      />

      <CameraRig
        focusPoint={island.orbitPosition}
        isOverworldOverview={!isStoryMode && activeIsland === "hub"}
        isStoryMode={isStoryMode}
        controlsLocked={petDragging}
      />
      <AdaptiveQualityMonitor tier={quality} onFpsSample={onFpsSample} />

      {quality !== "lite" && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.95}
            luminanceSmoothing={0.3}
            intensity={0.4}
          />
        </EffectComposer>
      )}
    </Canvas>
  );
}
