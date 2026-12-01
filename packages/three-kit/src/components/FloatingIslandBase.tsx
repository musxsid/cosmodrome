import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface FloatingIslandBaseProps {
  readonly radius?: number;
  readonly depth?: number;
  readonly seed?: number;
  readonly capColor: string;
  readonly rockColor: string;
  readonly cloudColor?: string;
  readonly wireframe?: boolean;
  readonly onClick?: () => void;
  readonly onHoverChange?: (hovered: boolean) => void;
}

const CLOUD_VERT = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CLOUD_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    // Fade alpha smoothly to zero at silhouette edges so clouds look like soft mist, never bubbles
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewPos)));
    float softEdge = pow(ndv, 2.6);
    gl_FragColor = vec4(uColor, softEdge * uOpacity);
  }
`;

function pseudoNoise(x: number, y: number, z: number, seed: number): number {
  const n =
    Math.sin(x * 1.7 + seed) * Math.cos(z * 1.5 - seed * 0.7) +
    0.5 * Math.sin((x + z) * 3.1 + y * 2.2 + seed * 1.9);
  return n * 0.5;
}

/**
 * Procedurally sculpted organic floating rock mass with a terraced plateau cap,
 * jagged stalactite underside, and soft Fresnel-feathered mist clouds.
 */
export function FloatingIslandBase({
  radius = 2.4,
  depth = 2.3,
  seed = 1,
  capColor,
  rockColor,
  cloudColor = "#cbd5e1",
  wireframe = false,
  onClick,
  onHoverChange,
}: FloatingIslandBaseProps) {
  const cloudsRef = useRef<THREE.Group>(null);

  const islandGeometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(radius, 3);
    const pos = geo.attributes.position!;
    const colors = new Float32Array(pos.count * 3);

    const cap = new THREE.Color(capColor);
    const rock = new THREE.Color(rockColor);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const n = pseudoNoise(x, y, z, seed);
      const radialScale = 1 + n * 0.24;

      if (y > 0.15) {
        y = 0.28 + Math.sin(y * 0.5) * 0.08 + n * 0.05;
        x *= 1.04 + n * 0.08;
        z *= 1.04 + n * 0.08;
        tmpColor.copy(cap);
      } else {
        const t = Math.min(1, Math.abs(y) / radius);
        const taper = Math.pow(1 - t * 0.68, 1.15);
        x *= taper * radialScale;
        z *= taper * radialScale;
        y = y * (depth / radius) * (0.95 + n * 0.28);
        tmpColor.copy(rock).lerp(cap, Math.max(0, 1 - t * 1.45) * 0.4);
      }

      pos.setXYZ(i, x, y, z);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [radius, depth, seed, capColor, rockColor]);

  const cloudUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(cloudColor) },
      uOpacity: { value: 0.24 },
    }),
    [cloudColor],
  );

  const cloudPuffs = useMemo(() => {
    const items: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.5;
      const r = radius * (0.88 + (i % 2) * 0.25);
      items.push({
        pos: [Math.cos(a) * r, -depth * 0.45 + (i % 3) * 0.14, Math.sin(a) * r],
        scale: [radius * 0.65, radius * 0.26, radius * 0.55],
      });
    }
    return items;
  }, [radius, depth, seed]);

  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += Math.min(delta, 0.05) * 0.05;
    }
  });

  return (
    <group>
      <mesh
        geometry={islandGeometry}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHoverChange?.(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          onHoverChange?.(false);
        }}
      >
        <meshStandardMaterial
          vertexColors
          flatShading
          roughness={0.82}
          metalness={0.14}
          wireframe={wireframe}
        />
      </mesh>

      {!wireframe && (
        <group ref={cloudsRef}>
          {cloudPuffs.map((puff, idx) => (
            <mesh key={idx} position={puff.pos} scale={puff.scale}>
              <sphereGeometry args={[1, 18, 14]} />
              <shaderMaterial
                vertexShader={CLOUD_VERT}
                fragmentShader={CLOUD_FRAG}
                uniforms={cloudUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
