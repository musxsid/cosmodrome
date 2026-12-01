import type { WorldMood, ZoneAtmosphere } from "@cosmodrome/contracts";
import * as THREE from "three";

export interface ResolvedAtmosphere {
  readonly zenith: THREE.Color;
  readonly horizon: THREE.Color;
  readonly fog: THREE.Color;
  readonly fogDensity: number;
  readonly waterDeep: THREE.Color;
  readonly waterShallow: THREE.Color;
  readonly mountainColor: THREE.Color;
  readonly sunColor: THREE.Color;
  readonly sunDir: THREE.Vector3;
  readonly starIntensity: number;
  readonly blueprintGrid: number;
}

export function resolveAtmosphere(mood: WorldMood, zone: ZoneAtmosphere): ResolvedAtmosphere {
  const sunDir = new THREE.Vector3(...zone.sunPosition).normalize();

  if (mood === "morning") {
    return {
      zenith: new THREE.Color("#38bdf8"),
      horizon: new THREE.Color("#fef3c7"),
      fog: new THREE.Color("#dbeafe"),
      fogDensity: 0.0048,
      waterDeep: new THREE.Color("#0284c7"),
      waterShallow: new THREE.Color("#2dd4bf"),
      mountainColor: new THREE.Color("#93c5fd"),
      sunColor: new THREE.Color("#fffbeb"),
      sunDir: new THREE.Vector3(42, 30, -55).normalize(),
      starIntensity: 0.0,
      blueprintGrid: 0.0,
    };
  }

  if (mood === "golden") {
    return {
      zenith: new THREE.Color("#6366f1"),
      horizon: new THREE.Color("#fdba74"),
      fog: new THREE.Color("#fed7aa"),
      fogDensity: 0.0058,
      waterDeep: new THREE.Color("#1d4ed8"),
      waterShallow: new THREE.Color("#fb7185"),
      mountainColor: new THREE.Color("#a78bfa"),
      sunColor: new THREE.Color("#ffedd5"),
      sunDir: new THREE.Vector3(38, 12, -52).normalize(),
      starIntensity: 0.15,
      blueprintGrid: 0.0,
    };
  }

  if (mood === "twilight") {
    return {
      zenith: new THREE.Color("#1e3a8a"),
      horizon: new THREE.Color("#fb7185"),
      fog: new THREE.Color("#e9d5ff"),
      fogDensity: 0.006,
      waterDeep: new THREE.Color("#1e293b"),
      waterShallow: new THREE.Color("#2dd4bf"),
      mountainColor: new THREE.Color("#818cf8"),
      sunColor: new THREE.Color("#ffe4e6"),
      sunDir: new THREE.Vector3(-42, 10, 48).normalize(),
      starIntensity: 0.65,
      blueprintGrid: 0.0,
    };
  }

  if (mood === "blueprint") {
    return {
      zenith: new THREE.Color("#071c30"),
      horizon: new THREE.Color("#0ea5e9"),
      fog: new THREE.Color("#0c2b47"),
      fogDensity: 0.007,
      waterDeep: new THREE.Color("#041629"),
      waterShallow: new THREE.Color("#38bdf8"),
      mountainColor: new THREE.Color("#0284c7"),
      sunColor: new THREE.Color("#bae6fd"),
      sunDir,
      starIntensity: 0.35,
      blueprintGrid: 1.0,
    };
  }

  // "auto": smoothly matches the active island's cozy coastal vibe
  return {
    zenith: new THREE.Color(zone.skyZenith),
    horizon: new THREE.Color(zone.skyHorizon),
    fog: new THREE.Color(zone.fogColor),
    fogDensity: zone.fogDensity,
    waterDeep: new THREE.Color(zone.waterDeep),
    waterShallow: new THREE.Color(zone.waterShallow),
    mountainColor: new THREE.Color(zone.mountainColor),
    sunColor: new THREE.Color(zone.sunColor),
    sunDir,
    starIntensity: zone.skyZenith === "#1e3a8a" || zone.skyZenith === "#4c1d95" ? 0.5 : 0.08,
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
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uStarIntensity;
  uniform float uBlueprintGrid;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float up = clamp(dir.y, -0.1, 1.0);
    float horizonBand = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 2.5);

    vec3 sky = mix(uHorizonColor, uZenithColor, smoothstep(0.0, 0.78, max(up, 0.0)));
    sky = mix(sky, uHorizonColor * 1.06, horizonBand * 0.45);

    // Warm stylized solar disc & soft golden halo
    float sunAlign = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunGlow = pow(sunAlign, 12.0) * 0.35;
    float sunDisc = smoothstep(0.9965, 0.9985, sunAlign);
    sky += uSunColor * (sunGlow + sunDisc * 1.15);

    // Soft painterly daytime clouds drifting smoothly across the upper hemisphere
    if (dir.y > 0.03) {
      vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.012, uTime * 0.006);
      float c = noise2(cloudUv) * 0.65 + noise2(cloudUv * 2.15 + 4.3) * 0.35;
      float cloudMask = smoothstep(0.56, 0.76, c) * smoothstep(0.03, 0.25, dir.y);
      vec3 cloudTone = mix(vec3(1.0, 0.98, 0.94), uHorizonColor * 1.08, 0.25);
      sky = mix(sky, cloudTone, cloudMask * 0.42 * (1.0 - uBlueprintGrid * 0.8));
    }

    // Gentle twilight stars only when evening/blueprint mood active
    if (uStarIntensity > 0.02 && dir.y > 0.12) {
      vec2 starCell = floor(dir.xz / (dir.y + 0.2) * 90.0);
      float seed = hash21(starCell);
      if (seed > 0.988) {
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.0 + seed * 60.0);
        sky += vec3(1.0, 0.98, 0.92) * twinkle * uStarIntensity * 0.65;
      }
    }

    if (uBlueprintGrid > 0.01) {
      float lat = abs(fract(dir.y * 10.0) - 0.5);
      float lon = abs(fract(atan(dir.z, dir.x) * 3.183) - 0.5);
      float grid = smoothstep(0.025, 0.0, min(lat, lon));
      sky += vec3(0.22, 0.74, 0.98) * grid * 0.3 * uBlueprintGrid;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;
