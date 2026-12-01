"use client";

import { ISLANDS, type IslandId } from "@cosmodrome/contracts";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

export interface KoriSpiritProps {
  readonly activeIsland: IslandId;
  readonly isStoryMode: boolean;
  readonly guideOpen: boolean;
  readonly onClickSpirit: () => void;
  readonly onHoverSpirit?: () => void;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

/**
 * Kori — a warm, bouncy floating lantern-forest spirit that glides smoothly alongside
 * the traveler across the sea, shifts colors per realm, blinks, and leads story quests.
 */
export function KoriSpirit({
  activeIsland,
  isStoryMode,
  guideOpen,
  onClickSpirit,
  onHoverSpirit,
  audioEnergyRef,
}: KoriSpiritProps) {
  const island = ISLANDS[activeIsland];
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const auraMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const scarfRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);

  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const currentPos = useRef(new THREE.Vector3(3.2, 3.2, 3.0));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    const [ix, iy, iz] = isStoryMode ? [0, 0, 0] : island.orbitPosition;
    const hop = Math.abs(Math.sin(t * 2.1)) * 0.22;
    const swayX = Math.cos(t * 0.8) * 0.55;
    const swayZ = Math.sin(t * 0.8) * 0.45;

    const perchX = isStoryMode ? 3.2 : 4.2;
    const perchZ = isStoryMode ? 2.6 : 3.6;

    targetPos.set(ix + perchX + swayX, iy + 2.65 + hop, iz + perchZ + swayZ);
    currentPos.current.lerp(targetPos, 1 - Math.exp(-3.4 * dt));

    if (rootRef.current) {
      rootRef.current.position.copy(currentPos.current);
      const vx = targetPos.x - currentPos.current.x;
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, -vx * 0.14, 0.15);
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;
      const scaleTarget = (hovered || guideOpen ? 1.12 : 1.0) + energy * 0.12;
      const s = THREE.MathUtils.lerp(bodyRef.current.scale.x, scaleTarget, 0.16);
      bodyRef.current.scale.setScalar(s);
    }

    if (scarfRef.current) {
      scarfRef.current.rotation.z = Math.sin(t * 1.4) * 0.16;
      scarfRef.current.rotation.y += dt * 0.9;
    }

    const blink = t % 4.2 > 4.06 ? 0.12 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, blink, 0.45);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, blink, 0.45);
    }

    if (auraMatRef.current) {
      targetColor.set(island.companion.spiritColor);
      auraMatRef.current.color.lerp(targetColor, 0.12);
      auraMatRef.current.emissive.lerp(targetColor, 0.12);
    }
  });

  return (
    <group ref={rootRef}>
      <group
        ref={bodyRef}
        onClick={(e) => {
          e.stopPropagation();
          onClickSpirit();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          setHovered(true);
          onHoverSpirit?.();
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        {/* Warm Ivory Plush Spirit Body */}
        <mesh position={[0, 0, 0]} scale={[1, 1.12, 0.95]}>
          <sphereGeometry args={[0.42, 24, 20]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.62} metalness={0.05} />
        </mesh>

        {/* Cute Expressive Espresso Eyes & Rosy Cheeks */}
        <mesh ref={leftEyeRef} position={[-0.14, 0.06, 0.37]}>
          <sphereGeometry args={[0.048, 12, 10]} />
          <meshStandardMaterial color="#2b1e16" roughness={0.2} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.14, 0.06, 0.37]}>
          <sphereGeometry args={[0.048, 12, 10]} />
          <meshStandardMaterial color="#2b1e16" roughness={0.2} />
        </mesh>
        <mesh position={[-0.22, -0.02, 0.34]}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.8} />
        </mesh>
        <mesh position={[0.22, -0.02, 0.34]}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.8} />
        </mesh>

        {/* Sprouting Meadow Leaf Charm on Head */}
        <mesh position={[0.06, 0.5, 0]} rotation={[0.2, 0.3, -0.45]} scale={[1.1, 0.35, 0.55]}>
          <sphereGeometry args={[0.16, 12, 10]} />
          <meshStandardMaterial color="#4ade80" roughness={0.7} />
        </mesh>

        {/* Warm Floating Lantern Halo / Ribbon */}
        <mesh ref={scarfRef} position={[0, -0.18, 0]} rotation={[Math.PI * 0.48, 0, 0]}>
          <torusGeometry args={[0.56, 0.045, 12, 36]} />
          <meshStandardMaterial
            ref={auraMatRef}
            color={island.companion.spiritColor}
            emissive={island.companion.spiritColor}
            emissiveIntensity={1.15}
            roughness={0.35}
          />
        </mesh>

        {/* Soft Warm Lantern Glow Below Spirit */}
        <pointLight
          position={[0, -0.25, 0]}
          color={island.companion.spiritColor}
          intensity={1.8}
          distance={6}
        />
      </group>

      {hovered && (
        <Html position={[0, 0.92, 0]} center distanceFactor={14}>
          <span className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#e7d5b8] bg-[#fffaf0] px-3 py-1 text-xs font-semibold text-[#2b1e16] shadow-md">
            Talk to {island.companion.name}
          </span>
        </Html>
      )}
    </group>
  );
}
