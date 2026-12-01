import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface SoftFirefliesProps {
  readonly count?: number;
  readonly radius?: number;
  readonly color?: string;
  readonly audioEnergyRef?: React.MutableRefObject<number>;
}

const FIREFLY_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;
  attribute float aScale;
  attribute float aPhase;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.55 + aPhase) * 0.45;
    pos.x += cos(uTime * 0.32 + aPhase * 1.3) * 0.35;
    pos.z += sin(uTime * 0.28 + aPhase * 0.7) * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pulse = 0.75 + 0.25 * sin(uTime * 1.8 + aPhase) + uAudioEnergy * 0.55;
    gl_PointSize = (aScale * pulse * 115.0) / max(-mvPosition.z, 1.0);
    vAlpha = 0.45 + 0.45 * sin(uTime * 1.4 + aPhase * 2.1);
  }
`;

const FIREFLY_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float d = length(centered);
    if (d > 0.5) discard;

    // Smooth circular bokeh glow
    float strength = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(uColor * 1.35, strength * vAlpha);
  }
`;

/**
 * Renders soft Gaussian-glow bokeh fireflies drifting lazily around an island.
 */
export function SoftFireflies({
  count = 90,
  radius = 6.5,
  color = "#38bdf8",
  audioEnergyRef,
}: SoftFirefliesProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.31 + 1.1) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 73.17 + 2.7) * 19341.73;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 41.93 + 5.2) * 8913.41;
      const r3 = s3 - Math.floor(s3);

      const angle = r1 * Math.PI * 2;
      const dist = Math.sqrt(r2) * radius;

      positions[i * 3] = Math.cos(angle) * dist;
      positions[i * 3 + 1] = 0.3 + r3 * 3.8;
      positions[i * 3 + 2] = Math.sin(angle) * dist;

      scales[i] = 0.55 + r1 * 1.15;
      phases[i] = r2 * Math.PI * 2;
    }

    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return geo;
  }, [count, radius]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uAudioEnergy: { value: 0 },
    }),
    [],
  );

  useFrame((state) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime!.value = state.clock.elapsedTime;
    materialRef.current.uniforms.uColor!.value.set(color);
    materialRef.current.uniforms.uAudioEnergy!.value = audioEnergyRef?.current ?? 0;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={FIREFLY_VERT}
        fragmentShader={FIREFLY_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
