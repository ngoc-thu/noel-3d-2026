// Hyper-Realistic Photographic GLSL Shaders for Lumière Noël 2026

export const skyDomeVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const skyDomeFragmentShader = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uMistGlowColor;
  varying vec3 vWorldDir;

  void main() {
    float h = clamp(vWorldDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.52));
    float horizonBand = exp(-abs(vWorldDir.y) * 8.5);
    col += uMistGlowColor * horizonBand * 0.22;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const auroraVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.07 + uTime * 0.28) * 4.6;
    float w2 = cos(pos.x * 0.15 - uTime * 0.19 + uv.y * 2.3) * 2.2;
    pos.z += w1 + w2;
    pos.y += sin(pos.x * 0.05 + uTime * 0.16) * 1.9;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const auroraFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float flow = fbm(vec2(vUv.x * 5.8 + uTime * 0.06, vUv.y * 1.5 - uTime * 0.04));
    float rays = fbm(vec2(vUv.x * 28.0 - uTime * 0.1 + flow * 1.9, vUv.y * 0.5));
    float curtain = smoothstep(0.26, 0.88, flow * 0.5 + rays * 0.68);

    float vFade = smoothstep(0.0, 0.16, vUv.y) * pow(1.0 - vUv.y, 1.7);
    float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

    vec3 col = mix(uColorA, uColorB, smoothstep(0.12, 0.65, vUv.y + flow * 0.16));
    col = mix(col, uColorC, smoothstep(0.58, 0.96, vUv.y));

    float alpha = curtain * vFade * hFade * 0.56;
    gl_FragColor = vec4(col * 1.32, alpha);
  }
`;

export const starfieldVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    float twinkle = 0.48 + 0.52 * sin(uTime * (0.9 + mod(aPhase, 2.2)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.65 + 0.45 * twinkle) * (290.0 / max(-mvPosition.z, 12.0));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const starfieldFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = exp(-d * 9.8);
    float crossSpark = exp(-abs(c.x) * 34.0) * exp(-abs(c.y) * 6.0)
                     + exp(-abs(c.y) * 34.0) * exp(-abs(c.x) * 6.0);
    gl_FragColor = vec4(vColor * (1.05 + vTwinkle * 0.4), (core + crossSpark * 0.3) * vTwinkle);
  }
`;

// Photorealistic Warm Filament Christmas Bulbs + Subtle Magical Floating Motes
export const treeLightsVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  attribute float aHeight;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind;
  varying float vPulse;
  varying float vKind;
  varying float vPhase;

  void main() {
    vKind = aKind;
    vPhase = aPhase;
    vec3 pos = position;

    if (aKind > 0.5) {
      float drift = uTime * 0.42 + aPhase * 20.0;
      pos.x += sin(drift) * 0.14 + uMouse.x * 0.14 * aHeight;
      pos.z += cos(drift * 0.85) * 0.14 + uMouse.y * 0.14 * aHeight;
      pos.y += sin(uTime * 0.85 + aPhase * 15.0) * 0.12;
    }

    float wave = fract(aHeight * 1.05 - uTime * 0.16);
    float twinkle = 0.68 + 0.32 * sin(uTime * (2.0 + mod(aPhase * 5.0, 2.4)) + aPhase * 40.0);
    vPulse = twinkle + smoothstep(0.13, 0.0, wave) * 0.58;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.22 * vPulse) * (170.0 / max(-mvPosition.z, 2.2));
    gl_PointSize = clamp(gl_PointSize, 1.4, 20.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const treeLightsFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;
  varying float vPulse;
  varying float vKind;
  varying float vPhase;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    float filament = smoothstep(0.18, 0.0, d);
    float halo = exp(-d * 7.2);
    float starburst = exp(-abs(c.x) * 30.0) * exp(-abs(c.y) * 5.5)
                    + exp(-abs(c.y) * 30.0) * exp(-abs(c.x) * 5.5);

    vec3 bulbColor = mix(uPrimaryColor, uAccentColor, step(0.84, vPhase));
    vec3 col = mix(bulbColor, vec3(1.0, 0.98, 0.93), filament * 0.78);
    float alpha = (halo * 0.82 + filament * 0.65 + starburst * 0.2) * (vKind > 0.5 ? 0.45 : 0.95);

    gl_FragColor = vec4(col * (0.95 + vPulse * 0.48), alpha);
  }
`;

// Photorealistic Black-Ice Glaze with Anisotropic Specular Streaks & Natural Frost Drifts
export const iceGlazeVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const iceGlazeFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAuroraA;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float dist = length(vWorldPos.xz);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(viewDir.y, 0.0), 3.4);

    float n1 = fbm(vWorldPos.xz * 0.19);
    float n2 = fbm(vWorldPos.xz * 1.25);
    float fineScratches = smoothstep(0.7, 0.86, noise(vec2(vWorldPos.x * 2.8 + n1 * 4.5, vWorldPos.z * 0.4)));
    float frostPatch = smoothstep(0.56, 0.84, n1 * 0.72 + n2 * 0.36);

    // Anisotropic warm tree specular reflection shimmer across rough ice micro-ridges
    float treeLine = exp(-abs(vWorldPos.x) * 0.22) * smoothstep(5.5, 19.5, vWorldPos.z);
    float shimmerGlint = treeLine * smoothstep(0.42, 0.82, n2) * 0.36;

    float shoreFrost = smoothstep(15.2, 22.4, dist);
    float edgeFade = 1.0 - smoothstep(20.8, 23.8, dist);

    vec3 iceTint = vec3(0.04, 0.09, 0.18);
    vec3 frostCol = mix(vec3(0.52, 0.66, 0.84), uPrimaryColor * 0.35 + vec3(0.62, 0.76, 0.92), exp(-dist * 0.15));

    vec3 col = mix(iceTint, frostCol, clamp(frostPatch * 0.42 + shoreFrost * 0.85, 0.0, 1.0));
    col += uPrimaryColor * shimmerGlint;
    col += vec3(0.78, 0.9, 1.0) * fineScratches * 0.16;
    col += uAuroraA * fresnel * 0.14;

    // Keeps real-time planar mirror Reflector clearly visible underneath!
    float alpha = clamp(0.18 + frostPatch * 0.24 + shoreFrost * 0.68 + fresnel * 0.14, 0.0, 0.92) * edgeFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const godRayVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const godRayFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uRayColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float facing = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
    float vertical = smoothstep(0.0, 0.8, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float rays = 0.65 + 0.35 * sin(vUv.x * 30.0 + uTime * 0.35);
    gl_FragColor = vec4(uRayColor * 1.15, facing * vertical * rays * 0.065);
  }
`;

// Physically Lit NormalBlending Photographic Snowfall (Warm Golden Scatter Near Tree, Cool Moonlight Elsewhere!)
export const snowVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uFallSpeed;
  uniform float uWindStrength;
  uniform vec2 uMouse;
  uniform vec3 uBounds;
  attribute float aScale;
  attribute float aRandom;
  varying float vAlpha;
  varying float vBokeh;
  varying float vWarmth;

  void main() {
    vec3 pos = position;
    float heightSpan = uBounds.y;
    float yOffset = mod(pos.y - uTime * uFallSpeed * (0.55 + aRandom * 0.78) + heightSpan * 0.5, heightSpan) - heightSpan * 0.5;
    pos.y = yOffset + heightSpan * 0.35;

    float t = uTime * (0.36 + aRandom * 0.34);
    pos.x += sin(t + aRandom * 18.0) * (0.85 + uWindStrength * 0.9) + uTime * uWindStrength * 0.3;
    pos.x = mod(pos.x + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
    pos.z += cos(t * 0.72 + aRandom * 14.0) * 0.88;

    pos.x += uMouse.x * 1.2 * (0.3 + aRandom * 0.7);
    pos.z += uMouse.y * 0.9 * (0.3 + aRandom * 0.7);

    // Real physical light scattering: flakes close to the glowing tree catch warm amber light!
    float distTree = length(pos - vec3(0.0, 5.5, 0.0));
    vWarmth = exp(-distTree * 0.14);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPosition.z, 2.0);
    gl_PointSize = aScale * uPixelRatio * (105.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 1.0, 15.0);

    vBokeh = smoothstep(8.5, 2.2, depth);
    float groundFade = smoothstep(-0.8, 2.0, pos.y);
    float topFade = smoothstep(heightSpan * 0.85, heightSpan * 0.55, pos.y);
    vAlpha = groundFade * topFade * (0.36 + 0.5 * aRandom) * (1.0 - vBokeh * 0.52);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const snowFragmentShader = /* glsl */ `
  uniform vec3 uSnowTint;
  uniform vec3 uWarmColor;
  varying float vAlpha;
  varying float vBokeh;
  varying float vWarmth;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;

    float crisp = smoothstep(0.5, 0.14, dist);
    float bokeh = smoothstep(0.5, 0.25, dist) * 0.72;
    float alpha = mix(crisp, bokeh, vBokeh) * vAlpha;

    vec3 moonSnow = mix(uSnowTint, vec3(0.95, 0.98, 1.0), 0.6);
    vec3 color = mix(moonSnow, uWarmColor, vWarmth * 0.65);
    gl_FragColor = vec4(color, alpha);
  }
`;

export const burstParticleVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (175.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(gl_PointSize, 0.0, 30.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const burstParticleFragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = exp(-d * 6.8);
    float sparkle = exp(-abs(c.x) * 26.0) * exp(-abs(c.y) * 6.0)
                  + exp(-abs(c.y) * 26.0) * exp(-abs(c.x) * 6.0);
    gl_FragColor = vec4(vColor * 1.7, (glow + sparkle * 0.25) * vAlpha);
  }
`;

export const cinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.36 },
    uChromatic: { value: 0.001 },
    uGrain: { value: 0.02 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uGrain;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      vec2 offset = centered * dist * uChromatic * 2.0;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      col = pow(max(col, vec3(0.0)), vec3(1.035));
      col += vec3(-0.003, 0.002, 0.01) * (1.0 - smoothstep(0.0, 0.45, dot(col, vec3(0.333))));

      float vig = smoothstep(0.98, 0.3, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      float grain = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain;
      col += grain;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
