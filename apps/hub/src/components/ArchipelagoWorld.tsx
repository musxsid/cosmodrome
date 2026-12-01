"use client";

import { ISLAND_IDS, ISLANDS, type IslandId } from "@cosmodrome/contracts";
import { ModelAsset, SoftFireflies, StylizedIslandBase } from "@cosmodrome/three-kit";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";

export interface ArchipelagoWorldProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly harborLit: boolean;
  readonly wireframe: boolean;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

const ISLAND_SEEDS: Record<IslandId, number> = {
  hub: 1.3,
  studio: 2.7,
  arcade: 4.1,
  foundry: 5.5,
  signal: 7.2,
};

/**
 * Renders the vast golden-hour coastal overworld: 5 populated islands across
 * a sunlit turquoise ocean with animated sailboats, windmills, trees, and piers.
 */
export function ArchipelagoWorld({
  activeIsland,
  onSelectIsland,
  onHoverIsland,
  harborLit,
  wireframe,
  audioEnergyRef,
}: ArchipelagoWorldProps) {
  const [hoveredIsland, setHoveredIsland] = useState<IslandId | null>(null);
  const roamingBoatRef = useRef<THREE.Group>(null);
  const windmillSpinRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (roamingBoatRef.current) {
      const a = t * 0.11;
      const rx = Math.cos(a) * 14.5;
      const rz = Math.sin(a) * 12.5;
      roamingBoatRef.current.position.set(rx, Math.sin(t * 1.4) * 0.08 - 0.12, rz);
      roamingBoatRef.current.rotation.y = -a + Math.PI;
    }

    if (windmillSpinRef.current) {
      windmillSpinRef.current.rotation.x += dt * 0.65;
    }
  });

  return (
    <group>
      {/* Roaming Wooden Sailboat Cruising Across the Open Sea */}
      <group ref={roamingBoatRef}>
        <ModelAsset url="/models/watercraft/boat-sail-a.glb" scale={1.15} />
      </group>

      {ISLAND_IDS.map((id) => {
        const island = ISLANDS[id];
        const isActive = activeIsland === id;
        const isHovered = hoveredIsland === id;
        const isHub = id === "hub";
        const [px, py, pz] = island.orbitPosition;

        return (
          <group key={id} position={[px, py, pz]}>
            <StylizedIslandBase
              radius={isHub ? 6.4 : 5.1}
              height={isHub ? 1.65 : 1.45}
              seed={ISLAND_SEEDS[id]}
              sandColor={island.atmosphere.sandColor}
              grassColor={island.atmosphere.grassColor}
              cliffColor={island.atmosphere.cliffColor}
              wireframe={wireframe}
              onClick={() => onSelectIsland(id)}
              onHoverChange={(over) => {
                setHoveredIsland(over ? id : null);
                if (over) onHoverIsland?.();
              }}
            />

            <SoftFireflies
              count={isActive ? 45 : 22}
              radius={isHub ? 6.0 : 4.6}
              color={island.companion.spiritColor}
              audioEnergyRef={audioEnergyRef}
            />

            {/* Rich CC0 Scenery Per Island */}
            {id === "hub" && (
              <group>
                <ModelAsset url="/models/nature/tree_oak.glb" position={[-2.5, 1.45, -1.8]} scale={1.2} />
                <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[2.8, 1.45, -1.9]} scale={1.15} />
                <ModelAsset url="/models/nature/tent_detailedOpen.glb" position={[-1.9, 1.45, 0.9]} rotation={[0, 0.6, 0]} scale={1.2} />
                <ModelAsset url="/models/nature/campfire_stones.glb" position={[0.2, 1.45, 1.1]} scale={1.2} />
                <ModelAsset url="/models/pirate/structure-platform-dock.glb" position={[0, 0.45, 5.6]} scale={1.25} />
                <ModelAsset url="/models/pirate/chest.glb" position={[0.9, 0.72, 5.4]} scale={1.1} />
                <ModelAsset url="/models/fantasy-town/lantern.glb" position={[-0.9, 0.72, 5.3]} scale={1.25} />
                <ModelAsset url="/models/watercraft/boat-row-small.glb" position={[2.4, -0.1, 6.6]} rotation={[0, -0.4, 0]} scale={1.1} />
                {harborLit && (
                  <pointLight position={[0.2, 2.4, 1.1]} color="#fb923c" intensity={5} distance={12} />
                )}
              </group>
            )}

            {id === "studio" && (
              <group>
                <ModelAsset url="/models/nature/tree_fat_fall.glb" position={[-2.2, 1.28, -1.4]} scale={1.25} />
                <ModelAsset url="/models/nature/tree_fat_fall.glb" position={[2.1, 1.28, -1.0]} scale={1.15} />
                <ModelAsset url="/models/fantasy-town/fountain-round-detail.glb" position={[0, 1.32, 0.2]} scale={1.15} />
                <ModelAsset url="/models/fantasy-town/stall-green.glb" position={[-1.4, 1.32, 1.6]} rotation={[0, 0.5, 0]} scale={1.1} />
              </group>
            )}

            {id === "arcade" && (
              <group>
                <ModelAsset url="/models/nature/tree_palmDetailedTall.glb" position={[-2.2, 1.25, -1.2]} scale={1.15} />
                <ModelAsset url="/models/mini-arcade/arcade-machine.glb" position={[-0.9, 1.28, 0.2]} scale={1.25} />
                <ModelAsset url="/models/mini-arcade/prize-wheel.glb" position={[1.2, 1.28, 0.5]} scale={1.25} />
                <ModelAsset url="/models/fantasy-town/stall-red.glb" position={[0.2, 1.28, -1.3]} scale={1.1} />
                <ModelAsset url="/models/pirate/structure-platform-dock.glb" position={[0, 0.4, 4.4]} scale={1.1} />
              </group>
            )}

            {id === "foundry" && (
              <group>
                <ModelAsset url="/models/pirate/tower-complete-large.glb" position={[1.2, 1.3, -0.4]} scale={0.38} />
                <group position={[1.2, 3.6, 0.45]} rotation={[0, Math.PI / 2, 0]}>
                  <group ref={windmillSpinRef}>
                    <ModelAsset url="/models/fantasy-town/windmill.glb" scale={0.95} />
                  </group>
                </group>
                <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[-2.2, 1.28, -1.5]} scale={1.85} />
              </group>
            )}

            {id === "signal" && (
              <group>
                <ModelAsset url="/models/pirate/tower-complete-large.glb" position={[0, 1.3, -0.6]} scale={1.1} />
                <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[-2.2, 1.28, -1.2]} scale={1.1} />
                <ModelAsset url="/models/nature/campfire_stones.glb" position={[1.4, 1.3, 1.5]} scale={1.2} />
                <ModelAsset url="/models/nature/canoe.glb" position={[-1.5, -0.05, 4.7]} rotation={[0, 0.4, 0]} scale={1.1} />
              </group>
            )}

            {/* Cozy Floating Island Signpost Label */}
            {(hoveredIsland === id || isActive) && (
              <Html position={[0, isHub ? 5.2 : 5.4, 0]} center distanceFactor={22}>
                <button
                  type="button"
                  onClick={() => onSelectIsland(id)}
                  className="whitespace-nowrap rounded-full border-2 border-[#e7d5b8] bg-[#fffaf0]/95 px-3.5 py-1.5 text-center shadow-lg transition hover:scale-105"
                >
                  <span className="block text-xs font-bold text-[#2b1e16]">{island.name}</span>
                  <span className="block text-[10px] font-medium text-[#7c5c3e]">
                    {isHovered ? "Click to enter story" : island.chapterTitle}
                  </span>
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
