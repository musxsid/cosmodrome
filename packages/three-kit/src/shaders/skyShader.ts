import type { ZoneAtmosphere, WorldMood } from "@cosmodrome/contracts";
import * as THREE from "three";

export interface ResolvedAtmosphere {
  readonly zenith: THREE.Color;
  readonly horizon: THREE.Color;
  readonly fog: THREE.Color;
  readonly fogDensity: number;
  readonly waterDeep: THREE.Color;
  readonly waterGlow: THREE.Color;
  readonly sunDir: THREE.Vector3;
  readonly starIntensity: number;
  readonly blueprintGrid: number;
}

export function resolveAtmosphere(mood: WorldMood, zone: ZoneAtmosphere): ResolvedAtmosphere {
  const sunDir = new THREE.Vector3(...zone.sunPosition).normalize();

  if (mood === "dawn") {
    return {
      zenith: new THREE.Color("#1e2948"),
      horizon: new THREE.Color("#f59e72"),
      fog: new THREE.Color("#66445c"),
      fogDensity: 0.013,
      waterDeep: new THREE.Color("#0f172a"),
      waterGlow: new THREE.Color("#fda4af"),
      sunDir: new THREE.Vector3(22, 6, -24).normalize(),
      starIntensity: 0.2,
      blueprintGrid: 0.0,
    };
  }

  if (mood === "midnight") {
    return {
      zenith: new THREE.Color("#02040d"),
      horizon: new THREE.Color("#1e1b4b"),
      fog: new THREE.Color("#0b0d24"),
      fogDensity: 0.015,
      waterDeep: new THREE.Color("#02030a"),
      waterGlow: new THREE.Color(zone.waterGlow),
      sunDir,
      starIntensity: 1.0,
      blueprintGrid: 0.0,
    };
  }

  if (mood === "blueprint") {
    return {
      zenith: new THREE.Color("#031322"),
      horizon: new THREE.Color("#0b3b5c"),
      fog: new THREE.Color("#062338"),
      fogDensity: 0.014,
      waterDeep: new THREE.Color("#020e1a"),
      waterGlow: new THREE.Color("#38bdf8"),
      sunDir,
      starIntensity: 0.25,
      blueprintGrid: 1.0,
    };
  }

  // "auto" or "twilight": blends cleanly per zone
  return {
    zenith: new THREE.Color(zone.skyZenith),
    horizon: new THREE.Color(zone.skyHorizon),
    fog: new THREE.Color(zone.fogColor),
    fogDensity: zone.fogDensity,
    waterDeep: new THREE.Color(zone.waterDeep),
    waterGlow: new THREE.Color(zone.waterGlow),
    sunDir,
    starIntensity: mood === "twilight" ? 0.65 : 0.72,
    blueprintGrid: 0.0,
  };
}

export const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uAccentColor;
  uniform vec3 uSunDir;
  uniform float uStarIntensity;
  uniform float uBlueprintGrid;

  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float up = clamp(dir.y, -0.2, 1.0);
    float horizonBand = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 3.2);

    vec3 sky = mix(uHorizonColor, uZenithColor, smoothstep(0.0, 0.72, max(up, 0.0)));
    sky = mix(sky, mix(uHorizonColor, uAccentColor, 0.28), horizonBand * 0.55);

    // Soft atmospheric solar / moon glow disc
    float sunAlign = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunAlign, 18.0) * 0.42 + pow(sunAlign, 180.0) * 0.75;
    sky += mix(uHorizonColor, vec3(1.0, 0.94, 0.88), 0.65) * sunHalo;

    // Gentle stars in upper dome
    vec3 starCell = floor(dir * 220.0);
    float seed = hash31(starCell);
    if (seed > 0.9935 && dir.y > 0.04) {
      float twinkle = 0.5 + 0.5 * sin(uTime * (1.4 + seed * 2.8) + seed * 120.0);
      float skyMask = smoothstep(0.05, 0.45, dir.y);
      sky += vec3(0.88, 0.94, 1.0) * twinkle * uStarIntensity * skyMask * 0.85;
    }

    if (uBlueprintGrid > 0.01) {
      float lat = abs(fract(dir.y * 10.0) - 0.5);
      float lon = abs(fract(atan(dir.z, dir.x) * 3.183) - 0.5);
      float grid = smoothstep(0.025, 0.0, min(lat, lon));
      sky += vec3(0.22, 0.74, 0.98) * grid * 0.32 * uBlueprintGrid;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;
