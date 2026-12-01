"use client";

import { ISLANDS, type IslandId } from "@cosmodrome/contracts";
import { ModelAsset, SoftFireflies, StylizedIslandBase } from "@cosmodrome/three-kit";
import { Float, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export interface StoryInteractiveState {
  readonly harborLit: boolean;
  readonly peelPercent: number;
  readonly studioTint: string;
  readonly wheelSpinBoost: number;
  readonly ringGameActive: boolean;
  readonly ringsCaught: number;
  readonly stormSurge: boolean;
  readonly skyLanterns: readonly { id: string; text: string; x: number; z: number }[];
}

export interface IslandStoryStageProps {
  readonly islandId: IslandId;
  readonly storyState: StoryInteractiveState;
  readonly onLightHarbor: () => void;
  readonly onOpenChest: () => void;
  readonly onCatchRing: () => void;
  readonly onSpinWheel: () => void;
  readonly wireframe: boolean;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

/**
 * Renders the zoomed-in, richly populated interactive story scene for whichever
 * island chapter the traveler has sailed into.
 */
export function IslandStoryStage({
  islandId,
  storyState,
  onLightHarbor,
  onOpenChest,
  onCatchRing,
  onSpinWheel,
  wireframe,
  audioEnergyRef,
}: IslandStoryStageProps) {
  const island = ISLANDS[islandId];
  const atm = island.atmosphere;

  const windmillPivotRef = useRef<THREE.Group>(null);
  const watermillPivotRef = useRef<THREE.Group>(null);
  const gearRef = useRef<THREE.Group>(null);
  const wheelRef = useRef<THREE.Group>(null);
  const lanternBeamRef = useRef<THREE.Group>(null);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lanternFloatRefs = useRef<(THREE.Group | null)[]>([]);
  const sculptureRef = useRef<THREE.Mesh>(null);
  const wheelVelocity = useRef(0.3);
  const lastSpinBoost = useRef(storyState.wheelSpinBoost);

  if (storyState.wheelSpinBoost !== lastSpinBoost.current) {
    lastSpinBoost.current = storyState.wheelSpinBoost;
    wheelVelocity.current = 12.0;
  }

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (windmillPivotRef.current) {
      const speed = storyState.stormSurge ? 4.5 : 0.85;
      windmillPivotRef.current.rotation.x += dt * speed;
    }

    if (watermillPivotRef.current) {
      const speed = storyState.stormSurge ? 3.5 : 0.7;
      watermillPivotRef.current.rotation.x += dt * speed;
    }

    if (gearRef.current) {
      const speed = storyState.stormSurge ? -5.0 : -0.9;
      gearRef.current.rotation.y += dt * speed;
    }

    if (wheelRef.current) {
      wheelVelocity.current = THREE.MathUtils.lerp(wheelVelocity.current, 0.25, dt * 1.3);
      wheelRef.current.rotation.z += dt * wheelVelocity.current;
    }

    if (lanternBeamRef.current) {
      lanternBeamRef.current.rotation.y += dt * 0.55;
    }

    if (sculptureRef.current) {
      sculptureRef.current.rotation.y += dt * 0.45;
      sculptureRef.current.position.y = 2.6 + Math.sin(t * 1.4) * 0.14;
    }

    ringRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      ring.rotation.y += dt * 1.4;
      ring.position.y = 2.6 + Math.sin(t * 2.1 + idx * 1.9) * 0.45;
    });

    lanternFloatRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      grp.position.y = 2.6 + ((t * 0.65 + idx * 1.4) % 9.0);
    });
  });

  return (
    <group>
      {/* Larger Intimate Story Island Base */}
      <StylizedIslandBase
        radius={8.4}
        height={1.8}
        seed={island.chapterNumber * 1.7}
        sandColor={atm.sandColor}
        grassColor={atm.grassColor}
        cliffColor={atm.cliffColor}
        wireframe={wireframe}
      />

      <SoftFireflies
        count={65}
        radius={7.5}
        color={island.companion.spiritColor}
        audioEnergyRef={audioEnergyRef}
      />

      {/* Chapter 1: Sunlit Harbor Props */}
      {islandId === "hub" && (
        <group>
          <ModelAsset url="/models/nature/tree_oak.glb" position={[-3.2, 1.6, -2.2]} scale={1.35} />
          <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[3.6, 1.6, -2.5]} scale={1.3} />
          <ModelAsset url="/models/nature/tent_detailedOpen.glb" position={[-2.6, 1.65, 1.2]} rotation={[0, 0.7, 0]} scale={1.4} />
          <ModelAsset url="/models/nature/flower_yellowA.glb" position={[-1.4, 1.65, 2.2]} scale={1.2} />
          <ModelAsset url="/models/nature/flower_redA.glb" position={[2.2, 1.65, 2.1]} scale={1.2} />
          <ModelAsset url="/models/pirate/structure-platform-dock.glb" position={[0, 0.55, 7.6]} scale={1.45} />
          <ModelAsset
            url="/models/nature/campfire_stones.glb"
            position={[0.4, 1.65, 1.5]}
            scale={1.45}
            onClick={onLightHarbor}
          />
          <ModelAsset
            url="/models/fantasy-town/lantern.glb"
            position={[-1.3, 0.8, 7.2]}
            scale={1.5}
            onClick={onLightHarbor}
          />
          <ModelAsset
            url="/models/pirate/chest.glb"
            position={[1.1, 0.85, 7.3]}
            rotation={[0, -0.4, 0]}
            scale={1.35}
            onClick={onOpenChest}
          />
          <ModelAsset url="/models/watercraft/boat-sail-a.glb" position={[4.2, -0.1, 8.8]} rotation={[0, -0.7, 0]} scale={1.35} />
          {storyState.harborLit && (
            <pointLight position={[0.4, 2.7, 1.5]} color="#fb923c" intensity={6} distance={14} />
          )}
        </group>
      )}

      {/* Chapter 2: Blossom Garden (Studio) */}
      {islandId === "studio" && (
        <group>
          <ModelAsset url="/models/nature/tree_oak.glb" position={[-2.2, 1.62, -2.8]} scale={2.3} />
          <ModelAsset url="/models/nature/tree_fat_fall.glb" position={[3.8, 1.62, -2.0]} scale={2.4} />
          <ModelAsset url="/models/nature/tree_detailed.glb" position={[1.4, 1.62, -3.5]} scale={2.2} />
          <ModelAsset url="/models/fantasy-town/fountain-round-detail.glb" position={[0.4, 1.65, 0.2]} scale={1.45} />
          <ModelAsset url="/models/fantasy-town/stall-green.glb" position={[3.5, 1.65, 1.6]} rotation={[0, -0.65, 0]} scale={1.45} />
          <ModelAsset url="/models/nature/flower_purpleA.glb" position={[2.0, 1.65, 2.6]} scale={1.85} />
          <ModelAsset url="/models/nature/flower_yellowA.glb" position={[-0.9, 1.65, 2.8]} scale={1.85} />

          {/* Interactive Deconstruct Art Piece Hovering Above Fountain */}
          <mesh ref={sculptureRef} position={[0.4, 2.75, 0.2]}>
            <torusKnotGeometry args={[0.52, 0.16, 96, 20]} />
            <meshStandardMaterial
              color={storyState.studioTint}
              emissive={storyState.studioTint}
              emissiveIntensity={storyState.peelPercent < 40 ? 1.15 : 0.35}
              wireframe={storyState.peelPercent < 40 || wireframe}
              roughness={storyState.peelPercent < 75 ? 0.15 : 0.5}
              metalness={storyState.peelPercent < 75 ? 0.6 : 0.15}
            />
          </mesh>
        </group>
      )}

      {/* Chapter 3: Sunset Boardwalk (Arcade) */}
      {islandId === "arcade" && (
        <group>
          <ModelAsset url="/models/nature/tree_palmDetailedTall.glb" position={[-4.1, 1.6, -1.8]} scale={1.35} />
          <ModelAsset url="/models/nature/tree_palmDetailedTall.glb" position={[4.1, 1.6, -1.6]} scale={1.35} />
          <ModelAsset url="/models/pirate/structure-platform-dock.glb" position={[0, 0.55, 7.6]} scale={1.55} />
          <ModelAsset url="/models/mini-arcade/arcade-machine.glb" position={[-2.4, 1.65, 0.5]} rotation={[0, 0.4, 0]} scale={1.5} />
          <ModelAsset url="/models/mini-arcade/claw-machine.glb" position={[-0.7, 1.65, -0.4]} rotation={[0, 0.1, 0]} scale={1.5} />
          <ModelAsset url="/models/mini-arcade/pinball.glb" position={[1.1, 1.65, -0.2]} rotation={[0, -0.2, 0]} scale={1.5} />
          <group ref={wheelRef} position={[2.8, 2.35, 0.8]}>
            <ModelAsset
              url="/models/mini-arcade/prize-wheel.glb"
              position={[0, -0.7, 0]}
              scale={1.65}
              onClick={onSpinWheel}
            />
          </group>
          <ModelAsset url="/models/fantasy-town/stall-red.glb" position={[-3.2, 1.65, 2.8]} rotation={[0, 0.7, 0]} scale={1.25} />
          <ModelAsset url="/models/fantasy-town/lantern.glb" position={[2.2, 1.65, 3.3]} scale={1.55} />

          {/* Interactive Sunset Sky Rings Mini-Game */}
          {storyState.ringGameActive &&
            [0, 1, 2].map((idx) => {
              if (idx < storyState.ringsCaught) return null;
              const rx = (idx - 1) * 2.5;
              const rz = 2.6 + (idx % 2) * 1.4;
              return (
                <mesh
                  key={idx}
                  ref={(el) => {
                    ringRefs.current[idx] = el;
                  }}
                  position={[rx, 2.7, rz]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCatchRing();
                  }}
                  onPointerOver={() => {
                    document.body.style.cursor = "pointer";
                  }}
                  onPointerOut={() => {
                    document.body.style.cursor = "auto";
                  }}
                >
                  <torusGeometry args={[0.55, 0.11, 14, 36]} />
                  <meshStandardMaterial
                    color="#fbbf24"
                    emissive="#f97316"
                    emissiveIntensity={1.6}
                  />
                </mesh>
              );
            })}
        </group>
      )}

      {/* Chapter 4: Clockwork Cove (Foundry) */}
      {islandId === "foundry" && (
        <group>
          <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[-3.4, 1.6, -2.6]} scale={2.1} />
          <ModelAsset url="/models/nature/tree_oak.glb" position={[3.8, 1.6, -2.2]} scale={2.0} />
          {/* Coastal Mill Tower + Elevated Spinning Windmill Sails */}
          <ModelAsset url="/models/pirate/tower-complete-large.glb" position={[1.4, 1.65, -0.6]} scale={0.46} />
          <group position={[1.4, 4.45, 0.45]} rotation={[0, Math.PI / 2, 0]}>
            <group ref={windmillPivotRef}>
              <ModelAsset url="/models/fantasy-town/windmill.glb" position={[0, 0, 0]} scale={1.15} />
            </group>
          </group>
          {/* Elevated Waterwheel Turning Beside the Cliff */}
          <group position={[-2.2, 2.7, 0.6]} rotation={[0, 0.35, 0]}>
            <group ref={watermillPivotRef}>
              <ModelAsset url="/models/fantasy-town/watermill-wide.glb" position={[0, 0, 0]} scale={1.15} />
            </group>
          </group>
          <group ref={gearRef} position={[-0.2, 2.55, 2.3]}>
            <ModelAsset url="/models/factory/cog-a.glb" position={[0, 0, 0]} scale={1.5} />
          </group>
          <ModelAsset url="/models/fantasy-town/lantern.glb" position={[2.6, 1.65, 2.8]} scale={1.55} />
          {storyState.stormSurge && (
            <pointLight position={[0, 4.0, 0]} color="#ef4444" intensity={8} distance={15} />
          )}
        </group>
      )}

      {/* Chapter 5: Cliffside Lighthouse (Signal) */}
      {islandId === "signal" && (
        <group>
          <ModelAsset url="/models/nature/tree_pineTallA_detailed.glb" position={[-3.7, 1.6, -2.2]} scale={1.35} />
          <ModelAsset url="/models/pirate/tower-complete-large.glb" position={[-0.4, 1.65, -1.2]} scale={1.25} />
          <group ref={lanternBeamRef} position={[-0.4, 5.2, -1.2]}>
            <pointLight color="#fef08a" intensity={5} distance={24} />
            <mesh position={[1.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.9, 2.8, 16, 1, true]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#fbbf24"
                emissiveIntensity={1.2}
                transparent
                opacity={0.22}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
          <ModelAsset url="/models/nature/campfire_stones.glb" position={[1.8, 1.65, 2.1]} scale={1.5} />
          <ModelAsset url="/models/nature/canoe.glb" position={[-2.2, 0.02, 7.6]} rotation={[0, 0.5, 0]} scale={1.3} />
          <ModelAsset url="/models/fantasy-town/lantern.glb" position={[3.0, 1.65, 1.5]} scale={1.5} />
          <pointLight position={[1.8, 2.6, 2.1]} color="#fb923c" intensity={4.5} distance={12} />

          {/* User-Launched Floating Sky Lanterns */}
          {storyState.skyLanterns.map((lantern, idx) => (
            <group
              key={lantern.id}
              ref={(el) => {
                lanternFloatRefs.current[idx] = el;
              }}
              position={[lantern.x, 3.0, lantern.z]}
            >
              <Float speed={1.8} floatIntensity={0.4}>
                <mesh>
                  <cylinderGeometry args={[0.22, 0.16, 0.36, 12]} />
                  <meshStandardMaterial
                    color="#fed7aa"
                    emissive="#f59e0b"
                    emissiveIntensity={1.6}
                  />
                </mesh>
                <Html position={[0, 0.45, 0]} center distanceFactor={14}>
                  <span className="pointer-events-none whitespace-nowrap rounded-full border border-amber-200/80 bg-[#fffaf0]/95 px-2.5 py-0.5 text-[10px] font-semibold text-[#2b1e16] shadow">
                    {lantern.text}
                  </span>
                </Html>
              </Float>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
