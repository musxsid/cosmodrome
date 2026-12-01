"use client";

import { ISLAND_IDS, ISLANDS, type IslandId, type WorldMood } from "@cosmodrome/contracts";
import { Float, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";

export interface ArchipelagoWorldProps {
  readonly activeIsland: IslandId;
  readonly onSelectIsland: (id: IslandId) => void;
  readonly onHoverIsland?: () => void;
  readonly mood: WorldMood;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

interface IslandBeaconProps {
  readonly id: IslandId;
  readonly isActive: boolean;
  readonly blueprint: boolean;
  readonly onSelect: (id: IslandId) => void;
  readonly onHover?: () => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

function IslandBeacon({
  id,
  isActive,
  blueprint,
  onSelect,
  onHover,
  audioEnergyRef,
}: IslandBeaconProps) {
  const island = ISLANDS[id];
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    if (ringRef.current) {
      ringRef.current.rotation.z += dt * (isActive ? 0.9 : 0.35);
      ringRef.current.rotation.x = Math.sin(t * 0.6) * 0.25 + Math.PI / 2;
    }

    if (coreRef.current) {
      coreRef.current.rotation.y += dt * (hovered || isActive ? 1.15 : 0.45);
      const targetScale = (isActive ? 1.2 : hovered ? 1.1 : 1.0) * (1 + energy * 0.28);
      const s = THREE.MathUtils.lerp(coreRef.current.scale.x, targetScale, 1 - Math.exp(-8 * dt));
      coreRef.current.scale.setScalar(s);
    }
  });

  const [px, py, pz] = island.orbitPosition;
  const isHub = id === "hub";

  return (
    <group ref={groupRef} position={[px, py, pz]}>
      <Float speed={isHub ? 1.2 : 1.8} rotationIntensity={0.18} floatIntensity={0.45}>
        {/* Floating Basalt / Glass Platform */}
        <mesh
          position={[0, -0.45, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            setHovered(true);
            onHover?.();
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            setHovered(false);
          }}
        >
          <cylinderGeometry args={[isHub ? 2.8 : 1.7, isHub ? 1.4 : 0.85, 1.1, isHub ? 8 : 6]} />
          <meshStandardMaterial
            color="#0f172a"
            metalness={0.78}
            roughness={0.22}
            wireframe={blueprint}
          />
        </mesh>

        {/* Glowing Equatorial Ring */}
        <mesh ref={ringRef} position={[0, 0.35, 0]}>
          <torusGeometry args={[isHub ? 3.25 : 2.05, 0.045, 12, 64]} />
          <meshStandardMaterial
            color={island.accentHex}
            emissive={island.accentHex}
            emissiveIntensity={isActive || hovered ? 1.9 : 0.85}
            wireframe={blueprint}
          />
        </mesh>

        {/* Distinct Monument Core per Domain */}
        <mesh
          ref={coreRef}
          position={[0, isHub ? 1.55 : 1.15, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            setHovered(true);
            onHover?.();
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            setHovered(false);
          }}
        >
          {id === "hub" && <octahedronGeometry args={[1.15, 1]} />}
          {id === "foundry" && <boxGeometry args={[1.25, 1.85, 1.25]} />}
          {id === "studio" && <icosahedronGeometry args={[1.05, 1]} />}
          {id === "arcade" && <torusKnotGeometry args={[0.72, 0.22, 90, 14]} />}
          {id === "signal" && <coneGeometry args={[0.9, 2.0, 6]} />}
          <meshStandardMaterial
            color={island.accentHex}
            emissive={island.accentHex}
            emissiveIntensity={isActive ? 1.15 : 0.45}
            metalness={0.45}
            roughness={0.18}
            wireframe={blueprint}
          />
        </mesh>

        {/* Floating Minimal Callout Tag */}
        {(hovered || isActive) && (
          <Html position={[0, isHub ? 3.3 : 2.65, 0]} center distanceFactor={14}>
            <div className="pointer-events-none whitespace-nowrap rounded-xl border border-white/25 bg-slate-950/85 px-3 py-1.5 text-center backdrop-blur-md shadow-xl">
              <div className="text-[11px] font-semibold text-white">{island.name}</div>
              <div className="font-mono text-[9px] uppercase tracking-wider text-slate-400">
                Phase {island.phase} • {island.audioBiome}
              </div>
            </div>
          </Html>
        )}
      </Float>
    </group>
  );
}

export function ArchipelagoWorld({
  activeIsland,
  onSelectIsland,
  onHoverIsland,
  mood,
  audioEnergyRef,
}: ArchipelagoWorldProps) {
  const outerHaloRef = useRef<THREE.Mesh>(null);
  const blueprint = mood === "blueprint";

  useFrame((_, delta) => {
    if (outerHaloRef.current) {
      outerHaloRef.current.rotation.z += Math.min(delta, 0.05) * 0.08;
    }
  });

  return (
    <group>
      {/* Orbital Transit Ring Connecting All Worlds */}
      <mesh ref={outerHaloRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <torusGeometry args={[11.2, 0.03, 12, 120]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.45}
          transparent
          opacity={0.45}
          wireframe={blueprint}
        />
      </mesh>

      {ISLAND_IDS.map((id) => (
        <IslandBeacon
          key={id}
          id={id}
          isActive={activeIsland === id}
          blueprint={blueprint}
          onSelect={onSelectIsland}
          onHover={onHoverIsland}
          audioEnergyRef={audioEnergyRef}
        />
      ))}
    </group>
  );
}
