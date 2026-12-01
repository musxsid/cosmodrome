"use client";

import { ISLANDS, type IslandId } from "@cosmodrome/contracts";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

export interface CompanionBotProps {
  readonly activeIsland: IslandId;
  readonly companionOpen: boolean;
  readonly onToggleCompanion: () => void;
  readonly onHoverCompanion?: () => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

/**
 * Animated 3D Zone Companion ("Nova") that glides smoothly between islands,
 * morphs aura & idle personality per zone, blinks, and opens the guide panel on click.
 */
export function CompanionBot({
  activeIsland,
  companionOpen,
  onToggleCompanion,
  onHoverCompanion,
  audioEnergyRef,
}: CompanionBotProps) {
  const island = ISLANDS[activeIsland];
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const [hovered, setHovered] = useState(false);

  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const currentPos = useRef(new THREE.Vector3(2.4, 2.3, 2.0));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    const [ix, iy, iz] = island.orbitPosition;
    const perchDist = activeIsland === "hub" ? 2.85 : 2.15;

    // Distinct per-zone idle choreography
    let offsetX = Math.cos(t * 0.42) * 0.45;
    let offsetY = Math.sin(t * 1.15) * 0.22;
    let offsetZ = Math.sin(t * 0.42) * 0.45;
    let bankAngle = 0;

    if (activeIsland === "foundry") {
      // Tactical scanner sweep
      offsetX = Math.sin(t * 0.9) * 0.65;
      offsetY = Math.sin(t * 1.6) * 0.12;
      bankAngle = Math.cos(t * 0.9) * 0.12;
    } else if (activeIsland === "studio") {
      // Dreamy wide orbital drift
      offsetX = Math.cos(t * 0.28) * 0.9;
      offsetY = Math.sin(t * 0.7) * 0.35;
      offsetZ = Math.sin(t * 0.28) * 0.9;
    } else if (activeIsland === "arcade") {
      // Energetic beat-synced bounce
      offsetY = Math.abs(Math.sin(t * 2.6)) * (0.28 + energy * 0.45);
      bankAngle = Math.sin(t * 2.6) * 0.1;
    } else if (activeIsland === "signal") {
      // Slow cozy late-night breathing float
      offsetX = Math.cos(t * 0.22) * 0.3;
      offsetY = Math.sin(t * 0.75) * 0.18;
    }

    targetPos.set(ix + perchDist + offsetX, iy + 2.25 + offsetY, iz + 1.85 + offsetZ);
    currentPos.current.lerp(targetPos, 1 - Math.exp(-3.1 * dt));

    if (rootRef.current) {
      rootRef.current.position.copy(currentPos.current);
      // Tilt gracefully toward movement direction
      const vx = targetPos.x - currentPos.current.x;
      const vz = targetPos.z - currentPos.current.z;
      rootRef.current.rotation.z = THREE.MathUtils.lerp(
        rootRef.current.rotation.z,
        -vx * 0.15 + bankAngle,
        0.15,
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, vz * 0.12, 0.15);
    }

    if (bodyRef.current) {
      // Subtle expressive gaze towards camera
      const lookYaw = Math.sin(t * 0.7) * 0.22;
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, lookYaw, 0.1);
      const hoverScale = hovered || companionOpen ? 1.12 : 1.0 + energy * 0.14;
      const s = THREE.MathUtils.lerp(bodyRef.current.scale.x, hoverScale, 0.15);
      bodyRef.current.scale.setScalar(s);
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * (activeIsland === "arcade" ? 1.8 : 0.75);
      outerRingRef.current.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.9) * 0.18;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= dt * (activeIsland === "foundry" ? 1.9 : 1.05);
      innerRingRef.current.rotation.z = Math.cos(t * 0.8) * 0.28;
    }

    // Natural eye blink every ~4.5 seconds
    const blinkWindow = t % 4.6;
    const eyeScaleY = blinkWindow > 4.46 ? 0.12 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, eyeScaleY, 0.45);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.y,
        eyeScaleY,
        0.45,
      );
    }

    if (coreMatRef.current) {
      targetColor.set(island.accentHex);
      coreMatRef.current.color.lerp(targetColor, 0.1);
      coreMatRef.current.emissive.lerp(targetColor, 0.1);
    }
  });

  return (
    <group ref={rootRef}>
      <group
        ref={bodyRef}
        onClick={(e) => {
          e.stopPropagation();
          onToggleCompanion();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          setHovered(true);
          onHoverCompanion?.();
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        {/* Sleek Ceramic-Pearl Outer Shell */}
        <mesh>
          <sphereGeometry args={[0.38, 28, 24]} />
          <meshPhysicalMaterial
            color="#f8fafc"
            roughness={0.18}
            metalness={0.22}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </mesh>

        {/* Recessed Dark Glass Visor */}
        <mesh position={[0, 0.02, 0.14]} scale={[1.02, 0.68, 0.92]}>
          <sphereGeometry args={[0.32, 24, 18]} />
          <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.85} />
        </mesh>

        {/* Expressive Blinking Eyes */}
        <mesh ref={leftEyeRef} position={[-0.1, 0.04, 0.42]}>
          <capsuleGeometry args={[0.026, 0.032, 6, 12]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color={island.accentHex}
            emissive={island.accentHex}
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.1, 0.04, 0.42]}>
          <capsuleGeometry args={[0.026, 0.032, 6, 12]} />
          <meshStandardMaterial
            color={island.accentHex}
            emissive={island.accentHex}
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>

        {/* Counter-Rotating Gyroscopic Halo Rings */}
        <mesh ref={outerRingRef}>
          <torusGeometry args={[0.58, 0.02, 12, 48]} />
          <meshStandardMaterial
            color={island.accentHex}
            emissive={island.accentHex}
            emissiveIntensity={1.55}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={innerRingRef}>
          <torusGeometry args={[0.47, 0.014, 10, 40]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Subtle Whisper Tag on Hover */}
      {hovered && !companionOpen && (
        <Html position={[0, 0.88, 0]} center distanceFactor={11}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/25 bg-slate-950/85 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md shadow-xl">
            Ask <span style={{ color: island.accentHex }}>{island.companion.name}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
