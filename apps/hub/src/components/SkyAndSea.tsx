"use client";

import { ISLAND_IDS, ISLANDS, type IslandId, type WorldMood } from "@cosmodrome/contracts";
import {
  DistantHorizon,
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  resolveAtmosphere,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
} from "@cosmodrome/three-kit";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

export interface SkyAndSeaProps {
  readonly activeIsland: IslandId;
  readonly isStoryMode: boolean;
  readonly mood: WorldMood;
}

export function SkyAndSea({ activeIsland, isStoryMode, mood }: SkyAndSeaProps) {
  const { scene } = useThree();
  const island = ISLANDS[activeIsland];

  const resolved = useMemo(
    () => resolveAtmosphere(mood, island.atmosphere),
    [mood, island.atmosphere],
  );

  // Pass current coastal island circles [x, z, radius] so the ocean renders shoreline foam!
  const islandCircles = useMemo(() => {
    if (isStoryMode) {
      return [
        new THREE.Vector3(0, 0, 8.6),
        new THREE.Vector3(999, 999, 1),
        new THREE.Vector3(999, 999, 1),
        new THREE.Vector3(999, 999, 1),
        new THREE.Vector3(999, 999, 1),
      ];
    }
    return ISLAND_IDS.map((id) => {
      const pos = ISLANDS[id].orbitPosition;
      return new THREE.Vector3(pos[0], pos[2], id === "hub" ? 6.6 : 5.3);
    });
  }, [isStoryMode]);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(island.atmosphere.skyZenith) },
      uHorizonColor: { value: new THREE.Color(island.atmosphere.skyHorizon) },
      uSunColor: { value: new THREE.Color(island.atmosphere.sunColor) },
      uSunDir: { value: new THREE.Vector3(...island.atmosphere.sunPosition).normalize() },
      uStarIntensity: { value: 0.08 },
      uBlueprintGrid: { value: 0.0 },
    }),
    [],
  );

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(island.atmosphere.waterDeep) },
      uShallowColor: { value: new THREE.Color(island.atmosphere.waterShallow) },
      uFogColor: { value: new THREE.Color(island.atmosphere.fogColor) },
      uSunColor: { value: new THREE.Color(island.atmosphere.sunColor) },
      uSunDir: { value: new THREE.Vector3(...island.atmosphere.sunPosition).normalize() },
      uWireframeHint: { value: 0 },
      uIslands: { value: islandCircles },
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpRate = 1 - Math.exp(-2.6 * dt);
    const t = state.clock.elapsedTime;

    skyUniforms.uTime.value = t;
    skyUniforms.uZenithColor.value.lerp(resolved.zenith, lerpRate);
    skyUniforms.uHorizonColor.value.lerp(resolved.horizon, lerpRate);
    skyUniforms.uSunColor.value.lerp(resolved.sunColor, lerpRate);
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
    oceanUniforms.uShallowColor.value.lerp(resolved.waterShallow, lerpRate);
    oceanUniforms.uFogColor.value.lerp(resolved.fog, lerpRate);
    oceanUniforms.uSunColor.value.lerp(resolved.sunColor, lerpRate);
    oceanUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);
    for (let i = 0; i < 5; i++) {
      const target = islandCircles[i];
      const dest = oceanUniforms.uIslands.value[i];
      if (target && dest) {
        dest.copy(target);
      }
    }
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

      {/* Vast Daylight & Sunset Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[240, 48, 32]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Vast Stylized Turquoise Ocean with Shoreline Surf Foam */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <planeGeometry args={[460, 460, 140, 140]} />
        <shaderMaterial
          vertexShader={OCEAN_VERTEX_SHADER}
          fragmentShader={OCEAN_FRAGMENT_SHADER}
          uniforms={oceanUniforms}
        />
      </mesh>

      <DistantHorizon
        mountainColor={island.atmosphere.mountainColor}
        wireframe={mood === "blueprint"}
      />
    </group>
  );
}
