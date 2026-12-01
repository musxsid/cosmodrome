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
 * Renders distant orbital dust/prism motes in 1 GPU draw call, keeping the foreground calm.
 */
export function InstancedCrystalField({
  count = 160,
  accentColor = "#38bdf8",
  audioEnergyRef,
}: InstancedCrystalFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seeds = useMemo<ShardSeed[]>(() => {
    const out: ShardSeed[] = [];
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164) * 9812.71;
      const r3 = s3 - Math.floor(s3);

      out.push({
        radius: 19 + r1 * 28,
        angle: r2 * Math.PI * 2,
        speed: 0.012 + r3 * 0.025,
        height: 2.5 + r1 * 13,
        scale: 0.028 + r2 * 0.048,
        bobPhase: r3 * Math.PI * 2,
      });
    }
    return out;
  }, [count]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = state.clock.elapsedTime;
    const pulse = 1 + (audioEnergyRef?.current ?? 0) * 0.35;

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i]!;
      const theta = seed.angle + t * seed.speed;
      dummy.position.set(
        Math.cos(theta) * seed.radius,
        seed.height + Math.sin(t * 0.65 + seed.bobPhase) * 0.6,
        Math.sin(theta) * seed.radius,
      );
      dummy.rotation.set(t * 0.2 + seed.bobPhase, theta, t * 0.15);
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
        emissiveIntensity={0.65}
        transparent
        opacity={0.7}
        roughness={0.2}
      />
    </instancedMesh>
  );
}
