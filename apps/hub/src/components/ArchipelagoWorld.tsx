"use client";

import { ISLAND_IDS, ISLANDS, type IslandId, type WorldMood } from "@cosmodrome/contracts";
import { FloatingIslandBase, SoftFireflies } from "@cosmodrome/three-kit";
import { Float, Html } from "@react-three/drei";
import { useMemo, useState } from "react";
import * as THREE from "three";
import { CompanionBot } from "./CompanionBot";
import { ZoneLandmark } from "./ZoneLandmarks";

export interface ArchipelagoWorldProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly companionOpen: boolean;
  readonly onToggleCompanion: () => void;
  readonly mood: WorldMood;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

const ISLAND_SEEDS: Record<IslandId, number> = {
  hub: 1.4,
  foundry: 2.8,
  studio: 4.1,
  arcade: 5.7,
  signal: 7.3,
};

function OrbitalLightBridge({
  to,
  accentHex,
}: {
  to: readonly [number, number, number];
  accentHex: string;
}) {
  const geometry = useMemo(() => {
    const hubCenter = new THREE.Vector3(0, 0.15, 0);
    const islandCenter = new THREE.Vector3(to[0], to[1] + 0.15, to[2]);
    const dir = islandCenter.clone().sub(hubCenter).normalize();

    // Anchor smoothly to island rims so energy arcs never spear into island decks
    const start = hubCenter.clone().addScaledVector(dir, 2.75);
    const end = islandCenter.clone().addScaledVector(dir, -1.95);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 1.45;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return new THREE.TubeGeometry(curve, 32, 0.015, 6, false);
  }, [to]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={accentHex}
        emissive={accentHex}
        emissiveIntensity={0.65}
        transparent
        opacity={0.32}
      />
    </mesh>
  );
}

export function ArchipelagoWorld({
  activeIsland,
  onSelectIsland,
  onHoverIsland,
  companionOpen,
  onToggleCompanion,
  mood,
  audioEnergyRef,
}: ArchipelagoWorldProps) {
  const [hoveredIsland, setHoveredIsland] = useState<IslandId | null>(null);
  const blueprint = mood === "blueprint";

  return (
    <group>
      {/* Subtle Celestial Bridges Connecting Cosmodrome Hub to Each World */}
      {ISLAND_IDS.filter((id) => id !== "hub").map((id) => (
        <OrbitalLightBridge
          key={`bridge-${id}`}
          to={ISLANDS[id].orbitPosition}
          accentHex={ISLANDS[id].accentHex}
        />
      ))}

      {ISLAND_IDS.map((id) => {
        const island = ISLANDS[id];
        const isActive = activeIsland === id;
        const isHovered = hoveredIsland === id;
        const isHub = id === "hub";
        const [px, py, pz] = island.orbitPosition;

        return (
          <group key={id} position={[px, py, pz]}>
            <Float
              speed={isHub ? 0.9 : 1.25}
              rotationIntensity={0.04}
              floatIntensity={0.28}
            >
              <FloatingIslandBase
                radius={isHub ? 2.85 : 2.05}
                depth={isHub ? 2.6 : 1.95}
                seed={ISLAND_SEEDS[id]}
                capColor={island.atmosphere.islandCap}
                rockColor={island.atmosphere.islandRock}
                cloudColor={island.atmosphere.cloudColor}
                wireframe={blueprint}
                onClick={() => onSelectIsland(id)}
                onHoverChange={(over) => {
                  setHoveredIsland(over ? id : null);
                  if (over) onHoverIsland?.();
                }}
              />

              <ZoneLandmark
                id={id}
                accentHex={island.accentHex}
                isActive={isActive}
                blueprint={blueprint}
                audioEnergyRef={audioEnergyRef}
              />

              <SoftFireflies
                count={isActive ? 75 : 32}
                radius={isHub ? 4.8 : 3.4}
                color={island.accentHex}
                audioEnergyRef={audioEnergyRef}
              />

              {isHovered && !isActive && (
                <Html position={[0, 3.25, 0]} center distanceFactor={13}>
                  <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/25 bg-slate-950/80 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-md shadow-xl">
                    Fly to <span style={{ color: island.accentHex }}>{island.name}</span>
                  </div>
                </Html>
              )}
            </Float>
          </group>
        );
      })}

      {/* Animated Per-Zone 3D Companion ("Nova") */}
      <CompanionBot
        activeIsland={activeIsland}
        companionOpen={companionOpen}
        onToggleCompanion={onToggleCompanion}
        onHoverCompanion={onHoverIsland}
        audioEnergyRef={audioEnergyRef}
      />
    </group>
  );
}
