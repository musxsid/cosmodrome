import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface InstancedCrystalFieldProps {
  readonly count?: number;
  readonly accentColor?: string;
  readonly audioEnergyRef?: React.MutableRefObject<number>;
}

interface ShardSeed {
  radius: number;
  angle: number;
  speed: number;
  height: number;
  scale: number;
  bobPhase: number;
}

/**
 * Draws hundreds of orbiting crystal shards in a single GPU draw call
 * with zero React re-renders or per-frame heap allocations.
 */
export function InstancedCrystalField({
  count = 240,
  accentColor = "#38bdf8",
  audioEnergyRef,
}: InstancedCrystalFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seeds = useMemo<ShardSeed[]>(() => {
    const out: ShardSeed[] = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution so hydration stays stable
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164) * 9812.71;
      const r3 = s3 - Math.floor(s3);

      out.push({
        radius: 6 + r1 * 22,
        angle: r2 * Math.PI * 2,
        speed: 0.04 + r3 * 0.1,
        height: -1.2 + (r1 - 0.5) * 9.5,
        scale: 0.08 + r2 * 0.22,
        bobPhase: r3 * Math.PI * 2,
      });
    }
    return out;
  }, [count]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = state.clock.elapsedTime;
    const pulse = 1 + (audioEnergyRef?.current ?? 0) * 0.65;

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i]!;
      const theta = seed.angle + t * seed.speed;
      dummy.position.set(
        Math.cos(theta) * seed.radius,
        seed.height + Math.sin(t * 1.1 + seed.bobPhase) * 0.45,
        Math.sin(theta) * seed.radius,
      );
      dummy.rotation.set(t * 0.4 + seed.bobPhase, theta, t * 0.25);
      dummy.scale.setScalar(seed.scale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={accentColor}
        emissive={accentColor}
        emissiveIntensity={0.85}
        roughness={0.2}
        metalness={0.65}
      />
    </instancedMesh>
  );
}
