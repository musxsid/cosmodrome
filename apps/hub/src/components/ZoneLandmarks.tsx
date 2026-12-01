"use client";

import type { IslandId } from "@cosmodrome/contracts";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export interface ZoneLandmarkProps {
  readonly id: IslandId;
  readonly accentHex: string;
  readonly isActive: boolean;
  readonly blueprint: boolean;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

/**
 * Renders distinct, multi-layered architectural monuments per island zone
 * using physical frosted glass, brushed dark slate, and selective emissive lighting.
 */
export function ZoneLandmark({
  id,
  accentHex,
  isActive,
  blueprint,
  audioEnergyRef,
}: ZoneLandmarkProps) {
  const glowIntensity = isActive ? 1.75 : 0.75;

  if (id === "hub") {
    return (
      <HubSanctuary
        accentHex={accentHex}
        glow={glowIntensity}
        blueprint={blueprint}
        audioEnergyRef={audioEnergyRef}
      />
    );
  }
  if (id === "foundry") {
    return <FoundryVault accentHex={accentHex} glow={glowIntensity} blueprint={blueprint} />;
  }
  if (id === "studio") {
    return (
      <StudioConservatory
        accentHex={accentHex}
        glow={glowIntensity}
        blueprint={blueprint}
        audioEnergyRef={audioEnergyRef}
      />
    );
  }
  if (id === "arcade") {
    return (
      <ArcadeNeonPier
        accentHex={accentHex}
        glow={glowIntensity}
        blueprint={blueprint}
        audioEnergyRef={audioEnergyRef}
      />
    );
  }
  return <SignalObservatory accentHex={accentHex} glow={glowIntensity} blueprint={blueprint} />;
}

function HubSanctuary({
  accentHex,
  glow,
  blueprint,
  audioEnergyRef,
}: {
  accentHex: string;
  glow: number;
  blueprint: boolean;
  audioEnergyRef: React.MutableRefObject<number>;
}) {
  const outerGimbal = useRef<THREE.Mesh>(null);
  const innerGimbal = useRef<THREE.Mesh>(null);
  const coreOrb = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const pulse = 1 + audioEnergyRef.current * 0.22;

    if (outerGimbal.current) {
      outerGimbal.current.rotation.y += dt * 0.32;
      outerGimbal.current.rotation.x = Math.sin(t * 0.45) * 0.18 + 0.55;
    }
    if (innerGimbal.current) {
      innerGimbal.current.rotation.z -= dt * 0.42;
      innerGimbal.current.rotation.x = 0.65;
    }
    if (coreOrb.current) {
      coreOrb.current.position.y = 1.48 + Math.sin(t * 1.4) * 0.12;
      coreOrb.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[0, 0.3, 0]}>
      {/* Stepped Sanctuary Stone Plinth */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[1.95, 2.2, 0.22, 32]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.3} wireframe={blueprint} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[1.45, 1.6, 0.12, 32]} />
        <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.45} wireframe={blueprint} />
      </mesh>

      {/* Frosted Refractive Glass Pavilion Dome */}
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[1.38, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshPhysicalMaterial
          color="#e0f2fe"
          transmission={blueprint ? 0 : 0.72}
          transparent
          opacity={blueprint ? 0.35 : 0.88}
          roughness={0.14}
          ior={1.45}
          thickness={0.9}
          metalness={0.08}
          wireframe={blueprint}
        />
      </mesh>

      {/* Celestial Astrolabe Gimbal Rings (Clear of the Stone Deck & Dome) */}
      <mesh ref={outerGimbal} position={[0, 1.48, 0]}>
        <torusGeometry args={[1.82, 0.028, 14, 72]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={glow}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
      <mesh ref={innerGimbal} position={[0, 1.48, 0]}>
        <torusGeometry args={[1.58, 0.022, 12, 64]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} wireframe={blueprint} />
      </mesh>

      {/* Luminous Heart Core */}
      <mesh ref={coreOrb} position={[0, 1.48, 0]}>
        <icosahedronGeometry args={[0.32, 2]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={glow * 1.4}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
    </group>
  );
}

function FoundryVault({
  accentHex,
  glow,
  blueprint,
}: {
  accentHex: string;
  glow: number;
  blueprint: boolean;
}) {
  const turbineRef = useRef<THREE.Mesh>(null);
  const monoliths = [
    { pos: [-0.65, 1.15, -0.35] as const, h: 1.9, w: 0.46 },
    { pos: [0.05, 1.45, 0.1] as const, h: 2.5, w: 0.54 },
    { pos: [0.7, 0.95, -0.2] as const, h: 1.5, w: 0.42 },
  ];

  useFrame((_, delta) => {
    if (turbineRef.current) {
      turbineRef.current.rotation.z += Math.min(delta, 0.05) * 0.55;
    }
  });

  return (
    <group position={[0, 0.25, 0]}>
      {/* Dark Brushed Obsidian Deck */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[1.65, 1.85, 0.2, 6]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.35} wireframe={blueprint} />
      </mesh>

      {/* Asymmetric Server Monolith Towers with Recessed Warm Conduit Strips */}
      {monoliths.map((m, idx) => (
        <group key={idx} position={[m.pos[0], m.pos[1], m.pos[2]]}>
          <mesh>
            <boxGeometry args={[m.w, m.h, m.w]} />
            <meshStandardMaterial
              color="#27272a"
              metalness={0.82}
              roughness={0.28}
              wireframe={blueprint}
            />
          </mesh>
          <mesh position={[0, 0, m.w * 0.51]}>
            <planeGeometry args={[0.06, m.h * 0.72]} />
            <meshStandardMaterial
              color={accentHex}
              emissive={accentHex}
              emissiveIntensity={glow * 1.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Hovering Magnetic Cooling Halo */}
      <mesh ref={turbineRef} position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.38, 0.035, 12, 56]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={glow}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
    </group>
  );
}

function StudioConservatory({
  accentHex,
  glow,
  blueprint,
  audioEnergyRef,
}: {
  accentHex: string;
  glow: number;
  blueprint: boolean;
  audioEnergyRef: React.MutableRefObject<number>;
}) {
  const sculptureRef = useRef<THREE.Mesh>(null);
  const ribAngles = [0, Math.PI / 3, (2 * Math.PI) / 3];

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (sculptureRef.current) {
      sculptureRef.current.rotation.y += dt * 0.42;
      sculptureRef.current.rotation.x = Math.sin(t * 0.55) * 0.25;
      sculptureRef.current.position.y = 0.82 + Math.sin(t * 1.1) * 0.08;
      sculptureRef.current.scale.setScalar(1 + audioEnergyRef.current * 0.14);
    }
  });

  return (
    <group position={[0, 0.26, 0]}>
      {/* Warm Terrace Floor */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[1.65, 1.75, 0.16, 32]} />
        <meshStandardMaterial color="#3b2d54" roughness={0.55} metalness={0.2} wireframe={blueprint} />
      </mesh>

      {/* Glass Atrium Dome */}
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[1.55, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshPhysicalMaterial
          color="#f3e8ff"
          transmission={blueprint ? 0 : 0.78}
          transparent
          opacity={blueprint ? 0.35 : 0.85}
          roughness={0.08}
          ior={1.48}
          thickness={0.75}
          wireframe={blueprint}
        />
      </mesh>

      {/* Architectural Atrium Ribs */}
      {ribAngles.map((ang, i) => (
        <mesh key={i} position={[0, 0.15, 0]} rotation={[0, ang, 0]}>
          <torusGeometry args={[1.56, 0.02, 8, 48, Math.PI]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.25} wireframe={blueprint} />
        </mesh>
      ))}

      {/* Floating Refractive Art Sculpture Centered Cleanly Inside Dome */}
      <mesh ref={sculptureRef} position={[0, 0.82, 0]}>
        <torusKnotGeometry args={[0.26, 0.075, 96, 20]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={glow * 1.1}
          metalness={0.55}
          roughness={0.12}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
    </group>
  );
}

function ArcadeNeonPier({
  accentHex,
  glow,
  blueprint,
  audioEnergyRef,
}: {
  accentHex: string;
  glow: number;
  blueprint: boolean;
  audioEnergyRef: React.MutableRefObject<number>;
}) {
  const totemRef = useRef<THREE.Mesh>(null);
  const gates = [-0.75, 0, 0.75];

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (totemRef.current) {
      totemRef.current.rotation.y += dt * 0.9;
      totemRef.current.rotation.x += dt * 0.4;
      totemRef.current.position.y = 1.15 + Math.sin(t * 2.2) * 0.1;
      totemRef.current.scale.setScalar(1 + audioEnergyRef.current * 0.25);
    }
  });

  return (
    <group position={[0, 0.26, 0]}>
      {/* Sleek Pier Deck */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[2.3, 0.16, 2.5]} />
        <meshStandardMaterial color="#130924" metalness={0.75} roughness={0.2} wireframe={blueprint} />
      </mesh>

      {/* Sequential Neon Portal Arches */}
      {gates.map((z, i) => (
        <mesh key={i} position={[0, 0.92, z]}>
          <torusGeometry args={[0.92 - i * 0.06, 0.03, 10, 36, Math.PI]} />
          <meshStandardMaterial
            color={i === 1 ? "#22d3ee" : accentHex}
            emissive={i === 1 ? "#22d3ee" : accentHex}
            emissiveIntensity={glow * 1.4}
            toneMapped={false}
            wireframe={blueprint}
          />
        </mesh>
      ))}

      {/* Hovering Holo-Arcade Core */}
      <mesh ref={totemRef} position={[0, 1.15, 0]}>
        <octahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive={accentHex}
          emissiveIntensity={glow * 1.5}
          metalness={0.4}
          roughness={0.15}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
    </group>
  );
}

function SignalObservatory({
  accentHex,
  glow,
  blueprint,
}: {
  accentHex: string;
  glow: number;
  blueprint: boolean;
}) {
  const dishRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (dishRef.current) {
      dishRef.current.rotation.y += Math.min(delta, 0.05) * 0.35;
      dishRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.4) * 0.15;
    }
  });

  return (
    <group position={[0, 0.26, 0]}>
      {/* Rooftop Terrace Ring */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[1.55, 1.65, 0.16, 24]} />
        <meshStandardMaterial color="#112a24" roughness={0.65} metalness={0.25} wireframe={blueprint} />
      </mesh>

      {/* Graceful Tapered Radio Spire */}
      <mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.07, 0.28, 2.25, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} wireframe={blueprint} />
      </mesh>

      {/* Slowly Sweeping Dish & Beacon Lantern */}
      <group ref={dishRef} position={[0, 2.05, 0]}>
        <mesh rotation={[Math.PI * 0.32, 0, 0]}>
          <cylinderGeometry args={[0.62, 0.15, 0.22, 24, 1, true]} />
          <meshStandardMaterial
            color="#e2e8f0"
            metalness={0.8}
            roughness={0.25}
            side={THREE.DoubleSide}
            wireframe={blueprint}
          />
        </mesh>
      </group>

      {/* Cozy Glowing Lantern Top Beacon */}
      <mesh position={[0, 2.48, 0]}>
        <sphereGeometry args={[0.2, 20, 16]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={glow * 1.65}
          toneMapped={false}
          wireframe={blueprint}
        />
      </mesh>
    </group>
  );
}
