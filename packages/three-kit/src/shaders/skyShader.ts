import type { WorldMood } from "@cosmodrome/contracts";
import * as THREE from "three";

export interface SkyPalette {
  readonly zenith: THREE.Color;
  readonly horizon: THREE.Color;
  readonly starIntensity: number;
  readonly blueprintGrid: number;
}

export function getSkyPalette(mood: WorldMood): SkyPalette {
  switch (mood) {
    case "dawn":
      return {
        zenith: new THREE.Color("#1e293b"),
        horizon: new THREE.Color("#fb923c"),
        starIntensity: 0.25,
        blueprintGrid: 0.0,
      };
    case "midnight":
      return {
        zenith: new THREE.Color("#020617"),
        horizon: new THREE.Color("#1e1b4b"),
        starIntensity: 1.0,
        blueprintGrid: 0.0,
      };
    case "blueprint":
      return {
        zenith: new THREE.Color("#031526"),
        horizon: new THREE.Color("#0c4a6e"),
        starIntensity: 0.2,
        blueprintGrid: 1.0,
      };
    case "twilight":
    default:
      return {
        zenith: new THREE.Color("#090d1f"),
        horizon: new THREE.Color("#1d4ed8"),
        starIntensity: 0.72,
        blueprintGrid: 0.0,
      };
  }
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
  uniform float uStarIntensity;
  uniform float uBlueprintGrid;

  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
    float horizonMix = pow(1.0 - abs(vWorldDir.y), 2.6);

    vec3 sky = mix(uHorizonColor * 0.45, uZenithColor, smoothstep(0.35, 0.92, h));
    sky = mix(sky, mix(uHorizonColor, uAccentColor, 0.35), horizonMix * 0.65);

    // Procedural multi-scale starfield
    vec3 starCell = floor(vWorldDir * 190.0);
    float seed = hash31(starCell);
    if (seed > 0.992 && vWorldDir.y > -0.1) {
      float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + seed * 4.0) + seed * 90.0);
      sky += vec3(0.85, 0.93, 1.0) * twinkle * uStarIntensity;
    }

    // Optional Blueprint X-Ray spherical latitude/longitude grid
    if (uBlueprintGrid > 0.01) {
      float lat = abs(fract(vWorldDir.y * 12.0) - 0.5);
      float lon = abs(fract(atan(vWorldDir.z, vWorldDir.x) * 3.8197) - 0.5);
      float grid = smoothstep(0.03, 0.0, min(lat, lon));
      sky += vec3(0.22, 0.74, 0.98) * grid * 0.35 * uBlueprintGrid;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;
