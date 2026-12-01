"use client";

import { ISLANDS, type IslandId, type WorldMood } from "@cosmodrome/contracts";
import {
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  resolveAtmosphere,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
} from "@cosmodrome/three-kit";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface SkyAndSeaProps {
  readonly activeIsland: IslandId;
  readonly mood: WorldMood;
  readonly audioEnergyRef: React.MutableRefObject<number>;
}

export function SkyAndSea({ activeIsland, mood, audioEnergyRef }: SkyAndSeaProps) {
  const { scene } = useThree();
  const island = ISLANDS[activeIsland];

  const resolved = useMemo(
    () => resolveAtmosphere(mood, island.atmosphere),
    [mood, island.atmosphere],
  );

  const targetAccent = useRef(new THREE.Color(island.accentHex));
  targetAccent.current.set(island.accentHex);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(island.atmosphere.skyZenith) },
      uHorizonColor: { value: new THREE.Color(island.atmosphere.skyHorizon) },
      uAccentColor: { value: new THREE.Color(island.accentHex) },
      uSunDir: { value: new THREE.Vector3(...island.atmosphere.sunPosition).normalize() },
      uStarIntensity: { value: 0.72 },
      uBlueprintGrid: { value: 0.0 },
    }),
    [],
  );

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(island.atmosphere.waterDeep) },
      uGlowColor: { value: new THREE.Color(island.atmosphere.waterGlow) },
      uFogColor: { value: new THREE.Color(island.atmosphere.fogColor) },
      uSunDir: { value: new THREE.Vector3(...island.atmosphere.sunPosition).normalize() },
      uAudioEnergy: { value: 0 },
      uWireframeHint: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpRate = 1 - Math.exp(-2.4 * dt);
    const t = state.clock.elapsedTime;
    const energy = audioEnergyRef.current;

    skyUniforms.uTime.value = t;
    skyUniforms.uZenithColor.value.lerp(resolved.zenith, lerpRate);
    skyUniforms.uHorizonColor.value.lerp(resolved.horizon, lerpRate);
    skyUniforms.uAccentColor.value.lerp(targetAccent.current, lerpRate);
    skyUniforms.uSunDir.value.lerp(resolved.sunDir, lerpRate).normalize();
    skyUniforms.uStarIntensity.value = THREE.MathUtils.lerp(
      skyUniforms.uStarIntensity.value,
      resolved.starIntensity,
      lerpRate,
    );
    skyUniforms.uBlueprintGrid.value = THREE.MathUtils.lerp(
      skyUniforms.uBlueprintGrid.value,
      resolved.blueprintGrid,
      lerpRate,
    );

    oceanUniforms.uTime.value = t;
    oceanUniforms.uDeepColor.value.lerp(resolved.waterDeep, lerpRate);
    oceanUniforms.uGlowColor.value.lerp(resolved.waterGlow, lerpRate);
    oceanUniforms.uFogColor.value.lerp(resolved.fog, lerpRate);
    oceanUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);
    oceanUniforms.uAudioEnergy.value = THREE.MathUtils.lerp(
      oceanUniforms.uAudioEnergy.value,
      energy,
      0.16,
    );
    oceanUniforms.uWireframeHint.value = THREE.MathUtils.lerp(
      oceanUniforms.uWireframeHint.value,
      mood === "blueprint" ? 1.0 : 0.0,
      lerpRate,
    );

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(resolved.fog, lerpRate);
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, resolved.fogDensity, lerpRate);
    }
  });

  return (
    <group>
      <fogExp2 attach="fog" args={[island.atmosphere.fogColor, island.atmosphere.fogDensity]} />

      {/* Atmospheric Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[110, 48, 32]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Silky Reflective Energy Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.9, 0]}>
        <planeGeometry args={[200, 200, 128, 128]} />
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
