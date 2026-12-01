"use client";

import type { WorldMood } from "@cosmodrome/contracts";
import {
  getSkyPalette,
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
} from "@cosmodrome/three-kit";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface SkyAndSeaProps {
  readonly mood: WorldMood;
  readonly accentHex: string;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

export function SkyAndSea({ mood, accentHex, audioEnergyRef }: SkyAndSeaProps) {
  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color("#090d1f") },
      uHorizonColor: { value: new THREE.Color("#1d4ed8") },
      uAccentColor: { value: new THREE.Color(accentHex) },
      uStarIntensity: { value: 0.72 },
      uBlueprintGrid: { value: 0.0 },
    }),
    [],
  );

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color("#020817") },
      uGlowColor: { value: new THREE.Color(accentHex) },
      uAudioEnergy: { value: 0 },
      uWireframeHint: { value: 0 },
    }),
    [],
  );

  const targetAccent = useRef(new THREE.Color(accentHex));
  targetAccent.current.set(accentHex);

  const palette = useMemo(() => getSkyPalette(mood), [mood]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpRate = 1 - Math.exp(-3.0 * dt);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    skyUniforms.uTime.value = t;
    skyUniforms.uZenithColor.value.lerp(palette.zenith, lerpRate);
    skyUniforms.uHorizonColor.value.lerp(palette.horizon, lerpRate);
    skyUniforms.uAccentColor.value.lerp(targetAccent.current, lerpRate);
    skyUniforms.uStarIntensity.value = THREE.MathUtils.lerp(
      skyUniforms.uStarIntensity.value,
      palette.starIntensity,
      lerpRate,
    );
    skyUniforms.uBlueprintGrid.value = THREE.MathUtils.lerp(
      skyUniforms.uBlueprintGrid.value,
      palette.blueprintGrid,
      lerpRate,
    );

    oceanUniforms.uTime.value = t;
    oceanUniforms.uGlowColor.value.lerp(targetAccent.current, lerpRate);
    oceanUniforms.uAudioEnergy.value = THREE.MathUtils.lerp(
      oceanUniforms.uAudioEnergy.value,
      energy,
      0.2,
    );
    oceanUniforms.uWireframeHint.value = THREE.MathUtils.lerp(
      oceanUniforms.uWireframeHint.value,
      mood === "blueprint" ? 1.0 : 0.0,
      lerpRate,
    );
  });

  return (
    <group>
      {/* Infinite Atmospheric Sky Sphere */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[95, 48, 32]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Iridescent Wave-Displaced Energy Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]}>
        <planeGeometry args={[140, 140, 128, 128]} />
        <shaderMaterial
          vertexShader={OCEAN_VERTEX_SHADER}
          fragmentShader={OCEAN_FRAGMENT_SHADER}
          uniforms={oceanUniforms}
          transparent
        />
      </mesh>
    </group>
  );
}
