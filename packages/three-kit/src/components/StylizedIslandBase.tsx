import { useMemo } from "react";
import * as THREE from "three";

export interface StylizedIslandBaseProps {
  readonly radius?: number;
  readonly height?: number;
  readonly seed?: number;
  readonly sandColor: string;
  readonly grassColor: string;
  readonly cliffColor: string;
  readonly wireframe?: boolean;
  readonly onClick?: () => void;
  readonly onHoverChange?: (hovered: boolean) => void;
}

function ridgeNoise(x: number, z: number, seed: number): number {
  return (
    Math.sin(x * 0.55 + seed) * Math.cos(z * 0.48 - seed * 0.8) * 0.55 +
    Math.sin((x - z) * 0.92 + seed * 1.4) * 0.25
  );
}

/**
 * Generates a warm multi-band coastal island emerging cleanly out of the ocean:
 * gentle sandy shoreline -> rocky cliff slope -> lush undulating grassy meadow plateau.
 */
export function StylizedIslandBase({
  radius = 6.2,
  height = 1.65,
  seed = 1.2,
  sandColor,
  grassColor,
  cliffColor,
  wireframe = false,
  onClick,
  onHoverChange,
}: StylizedIslandBaseProps) {
  const { beachGeo, grassGeo } = useMemo(() => {
    const sand = new THREE.Color(sandColor);
    const cliff = new THREE.Color(cliffColor);
    const grass = new THREE.Color(grassColor);

    // 1. Wide Sandy Coastal Base emerging gently out of the sea
    const bGeo = new THREE.CylinderGeometry(radius * 0.88, radius * 1.15, 0.95, 28, 3);
    const bPos = bGeo.attributes.position!;
    const bColors = new Float32Array(bPos.count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < bPos.count; i++) {
      let x = bPos.getX(i);
      const y = bPos.getY(i);
      let z = bPos.getZ(i);
      const n = ridgeNoise(x, z, seed);
      x *= 1 + n * 0.14;
      z *= 1 + n * 0.14;
      bPos.setXYZ(i, x, y, z);

      tmp.copy(y > 0.15 ? cliff : sand).lerp(sand, y < 0 ? 1 : 0.45);
      bColors[i * 3] = tmp.r;
      bColors[i * 3 + 1] = tmp.g;
      bColors[i * 3 + 2] = tmp.b;
    }
    bGeo.setAttribute("color", new THREE.BufferAttribute(bColors, 3));
    bGeo.computeVertexNormals();

    // 2. Elevated Meadow Terrace Cap
    const gGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.84, height, 28, 3);
    const gPos = gGeo.attributes.position!;
    const gColors = new Float32Array(gPos.count * 3);

    for (let i = 0; i < gPos.count; i++) {
      let x = gPos.getX(i);
      let y = gPos.getY(i);
      let z = gPos.getZ(i);
      const n = ridgeNoise(x, z, seed + 2.1);
      x *= 1 + n * 0.12;
      z *= 1 + n * 0.12;

      if (y > 0.2) {
        y += Math.max(0, n) * 0.18;
        tmp.copy(grass);
      } else {
        tmp.copy(cliff);
      }

      gPos.setXYZ(i, x, y, z);
      gColors[i * 3] = tmp.r;
      gColors[i * 3 + 1] = tmp.g;
      gColors[i * 3 + 2] = tmp.b;
    }
    gGeo.setAttribute("color", new THREE.BufferAttribute(gColors, 3));
    gGeo.computeVertexNormals();

    return { beachGeo: bGeo, grassGeo: gGeo };
  }, [radius, height, seed, sandColor, grassColor, cliffColor]);

  return (
    <group
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        if (!onClick && !onHoverChange) return;
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHoverChange?.(true);
      }}
      onPointerOut={() => {
        if (!onClick && !onHoverChange) return;
        document.body.style.cursor = "auto";
        onHoverChange?.(false);
      }}
    >
      <mesh geometry={beachGeo} position={[0, -0.35, 0]} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.92} wireframe={wireframe} />
      </mesh>
      <mesh geometry={grassGeo} position={[0, height * 0.45, 0]} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.88} wireframe={wireframe} />
      </mesh>
    </group>
  );
}
