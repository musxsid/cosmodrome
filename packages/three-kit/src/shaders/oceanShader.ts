export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;

  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);

    // Gentle multi-directional ambient swells for a calm, meditative surface
    float swellA = sin(worldPosition.x * 0.14 + uTime * 0.55) * 0.16;
    float swellB = cos(worldPosition.z * 0.12 - uTime * 0.48) * 0.16;
    float swellC = sin((worldPosition.x + worldPosition.z) * 0.22 + uTime * 0.8) * (0.06 + uAudioEnergy * 0.08);

    float elevation = swellA + swellB + swellC;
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
  uniform vec3 uFogColor;
  uniform vec3 uSunDir;
  uniform float uAudioEnergy;
  uniform float uWireframeHint;

  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);

    // Derive soft normal directly from wave derivatives for silky reflections
    vec3 dx = dFdx(vWorldPos);
    vec3 dz = dFdy(vWorldPos);
    vec3 normal = normalize(cross(dz, dx));
    normal = normalize(mix(vec3(0.0, 1.0, 0.0), normal, 0.45));

    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);

    // Moon/sun specular path rippling across the calm sea
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 56.0) * 0.85;

    float crest = smoothstep(-0.18, 0.28, vElevation);
    vec3 water = mix(uDeepColor, uGlowColor, crest * 0.18 + fresnel * 0.42);
    water += mix(uGlowColor, vec3(1.0, 0.96, 0.92), 0.5) * spec * (0.65 + uAudioEnergy * 0.4);

    if (uWireframeHint > 0.01) {
      float gx = abs(fract(vWorldPos.x * 0.28) - 0.5);
      float gz = abs(fract(vWorldPos.z * 0.28) - 0.5);
      float grid = smoothstep(0.025, 0.0, min(gx, gz));
      water += uGlowColor * grid * 0.4 * uWireframeHint;
    }

    // Seamless blend into horizon mist so edges never cut off harshly
    float dist = length(vWorldPos.xz);
    float mistBlend = smoothstep(24.0, 82.0, dist);
    vec3 finalCol = mix(water, uFogColor, mistBlend);

    gl_FragColor = vec4(finalCol, 0.94 * (1.0 - smoothstep(76.0, 96.0, dist)));
  }
`;
