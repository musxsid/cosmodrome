export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;

  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);

    float waveA = sin(worldPosition.x * 0.24 + uTime * 1.15) * 0.22;
    float waveB = cos(worldPosition.z * 0.19 - uTime * 0.92) * 0.22;
    float radial = length(worldPosition.xz);
    float ripple = sin(radial * 0.45 - uTime * 2.2) * (0.08 + uAudioEnergy * 0.25);

    float elevation = waveA + waveB + ripple;
    worldPosition.y += elevation;

    vElevation = elevation;
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uGlowColor;
  uniform float uAudioEnergy;
  uniform float uWireframeHint;

  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    float dist = length(vWorldPos.xz);
    float fade = 1.0 - smoothstep(18.0, 62.0, dist);

    // Concentric orbital radar rings across the sea surface
    float ring = abs(fract(dist * 0.16 - uTime * 0.08) - 0.5);
    float ringLine = smoothstep(0.025, 0.0, ring) * (0.35 + uAudioEnergy * 0.8);

    // Subtle hexagonal/cartesian telemetry grid
    float gx = abs(fract(vWorldPos.x * 0.35) - 0.5);
    float gz = abs(fract(vWorldPos.z * 0.35) - 0.5);
    float grid = smoothstep(0.03, 0.0, min(gx, gz)) * (0.18 + uWireframeHint * 0.55);

    float crest = smoothstep(-0.15, 0.35, vElevation);
    vec3 col = mix(uDeepColor, uGlowColor, crest * 0.38 + ringLine * 0.6 + grid * 0.45);

    float alpha = clamp((0.72 + ringLine * 0.25) * fade, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;
