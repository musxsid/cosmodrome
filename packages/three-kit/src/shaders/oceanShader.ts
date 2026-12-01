export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;
  varying float vElevation;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);

    float swellA = sin(worldPosition.x * 0.16 + uTime * 1.1) * 0.14;
    float swellB = cos(worldPosition.z * 0.14 - uTime * 0.95) * 0.14;
    float elevation = swellA + swellB;
    worldPosition.y += elevation;

    vElevation = elevation;
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFogColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uWireframeHint;
  uniform vec3 uIslands[5];

  varying vec3 vWorldPos;
  varying float vElevation;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float waterNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);

    // Calculate distance to nearest coastal island for shallow turquoise tint + animated surf foam
    float minEdgeDist = 999.0;
    for (int i = 0; i < 5; i++) {
      float d = length(vWorldPos.xz - uIslands[i].xy) - uIslands[i].z;
      minEdgeDist = min(minEdgeDist, d);
    }

    float shallowFactor = 1.0 - smoothstep(0.0, 7.5, max(minEdgeDist, 0.0));
    vec3 baseWater = mix(uDeepColor, uShallowColor, shallowFactor * 0.82 + 0.18);

    // Stylized sunlit water caustic ribbons
    vec2 uvA = vWorldPos.xz * 0.24 + vec2(uTime * 0.12, uTime * 0.08);
    vec2 uvB = vWorldPos.xz * 0.29 - vec2(uTime * 0.1, uTime * 0.14);
    float nA = waterNoise(uvA);
    float nB = waterNoise(uvB);
    float caustic = smoothstep(0.62, 0.85, abs(nA - nB) * 1.9 + 0.45);
    baseWater = mix(baseWater, uShallowColor * 1.28, caustic * 0.28);

    // Animated white coastal surf foam washing around beaches
    float surfWave = sin(minEdgeDist * 2.4 - uTime * 2.4 + nA * 2.5);
    float foam = (1.0 - smoothstep(0.0, 2.1, max(minEdgeDist, 0.0))) * smoothstep(0.15, 0.72, surfWave);
    float innerShore = 1.0 - smoothstep(0.0, 0.65, max(minEdgeDist, 0.0));
    baseWater = mix(baseWater, vec3(0.98, 0.99, 1.0), clamp(foam * 0.75 + innerShore * 0.85, 0.0, 0.92));

    // Gentle sunlit water sparkle path
    vec3 normal = normalize(vec3((nA - 0.5) * 0.28, 1.0, (nB - 0.5) * 0.28));
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 48.0);
    baseWater += uSunColor * spec * 0.55;

    if (uWireframeHint > 0.01) {
      float gx = abs(fract(vWorldPos.x * 0.25) - 0.5);
      float gz = abs(fract(vWorldPos.z * 0.25) - 0.5);
      float grid = smoothstep(0.025, 0.0, min(gx, gz));
      baseWater += vec3(0.22, 0.74, 0.98) * grid * 0.45 * uWireframeHint;
    }

    // Vast fade seamlessly into horizon mist
    float dist = length(vWorldPos.xz);
    float fogMix = smoothstep(85.0, 210.0, dist);
    vec3 finalCol = mix(baseWater, uFogColor, fogMix);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
