import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface DistantHorizonProps {
  readonly mountainColor: string;
  readonly wireframe?: boolean;
}

interface BirdSeed {
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

/**
 * Renders distant misty coastal mountain hills, drifting sunlit cloud puffs,
 * and circling seabirds to give the archipelago an expansive open-world scale.
 */
export function DistantHorizon({ mountainColor, wireframe = false }: DistantHorizonProps) {
  const birdsRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  const mountains = useMemo(() => {
    const hills: { x: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const dist = 148 + Math.sin(i * 2.7) * 16;
      hills.push({
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        sx: 26 + (i % 4) * 8,
        sy: 7.5 + (i % 3) * 3.8,
        sz: 18 + (i % 3) * 6,
        rot: a,
      });
    }
    return hills;
  }, []);

  const clouds = useMemo(() => {
    const items: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = 42 + (i % 3) * 26;
      items.push({
        pos: [Math.cos(a) * dist, 18 + (i % 4) * 3.5, Math.sin(a) * dist],
        scale: [6.0 + (i % 3) * 2.4, 1.5, 3.4 + (i % 2) * 1.4],
      });
    }
    return items;
  }, []);

  const birds = useMemo<BirdSeed[]>(() => {
    const out: BirdSeed[] = [];
    for (let i = 0; i < 8; i++) {
      out.push({
        radius: 15 + i * 3.2,
        height: 9.2 + (i % 3) * 2.1,
        speed: 0.18 + (i % 3) * 0.04,
        phase: i * 1.3,
      });
    }
    return out;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.008;
    }

    if (birdsRef.current) {
      birdsRef.current.children.forEach((child, idx) => {
        const seed = birds[idx];
        if (!seed) return;
        const theta = seed.phase + t * seed.speed;
        child.position.set(
          Math.cos(theta) * seed.radius,
          seed.height + Math.sin(t * 1.8 + seed.phase) * 0.45,
          Math.sin(theta) * seed.radius,
        );
        child.rotation.y = -theta;
        const flap = Math.sin(t * 7.5 + seed.phase) * 0.35;
        if (child.children[0]) child.children[0].rotation.z = flap;
        if (child.children[1]) child.children[1].rotation.z = -flap;
      });
    }
  });

  return (
    <group>
      {/* Distant Rolling Misty Coastal Ridges */}
      {mountains.map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, -1.6, m.z]}
          rotation={[0, m.rot, 0]}
          scale={[m.sx, m.sy, m.sz]}
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={mountainColor}
            roughness={1}
            flatShading
            transparent
            opacity={0.72}
            wireframe={wireframe}
          />
        </mesh>
      ))}

      {/* Stylized Fluffy Sky Clouds */}
      <group ref={cloudsRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={c.pos}>
            <mesh scale={c.scale}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial
                color="#fffdf9"
                roughness={1}
                transparent
                opacity={0.75}
                wireframe={wireframe}
              />
            </mesh>
            <mesh position={[c.scale[0] * 0.45, -0.35, 0.4]} scale={[c.scale[0] * 0.65, 1.1, 2.2]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial
                color="#fffdf9"
                roughness={1}
                transparent
                opacity={0.68}
                wireframe={wireframe}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Soaring Coastal Seabirds */}
      <group ref={birdsRef}>
        {birds.map((_, idx) => (
          <group key={idx} scale={0.22}>
            <mesh position={[-0.6, 0, 0]}>
              <boxGeometry args={[1.2, 0.08, 0.35]} />
              <meshStandardMaterial color="#fffbeb" roughness={0.6} />
            </mesh>
            <mesh position={[0.6, 0, 0]}>
              <boxGeometry args={[1.2, 0.08, 0.35]} />
              <meshStandardMaterial color="#fffbeb" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
