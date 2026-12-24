// Photorealistic & Fine-Art GLSL Shaders for Lumière Noël 2026

// 1. Deep Arctic Night Sky Dome with Natural Horizon Mist & Zenith Depth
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
    vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.55));
    // Soft moonlit atmospheric horizon scattering band
    float horizonGlow = exp(-abs(vWorldDir.y) * 9.5);
    col += uMistGlowColor * horizonGlow * 0.24;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 2. Volumetric FBM Aurora Borealis Curtains
export const auroraVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.075 + uTime * 0.3) * 4.5;
    float w2 = cos(pos.x * 0.16 - uTime * 0.2 + uv.y * 2.4) * 2.2;
    pos.z += w1 + w2;
    pos.y += sin(pos.x * 0.055 + uTime * 0.18) * 1.9;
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
    float flow = fbm(vec2(vUv.x * 6.0 + uTime * 0.07, vUv.y * 1.6 - uTime * 0.04));
    float rays = fbm(vec2(vUv.x * 28.0 - uTime * 0.11 + flow * 1.9, vUv.y * 0.55));
    float curtain = smoothstep(0.24, 0.88, flow * 0.52 + rays * 0.68);

    float vFade = smoothstep(0.0, 0.16, vUv.y) * pow(1.0 - vUv.y, 1.65);
    float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

    vec3 col = mix(uColorA, uColorB, smoothstep(0.12, 0.65, vUv.y + flow * 0.16));
    col = mix(col, uColorC, smoothstep(0.58, 0.96, vUv.y));

    float alpha = curtain * vFade * hFade * 0.62;
    gl_FragColor = vec4(col * 1.38, alpha);
  }
`;

// 3. Natural Twinkling Starfield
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
    float twinkle = 0.45 + 0.55 * sin(uTime * (0.9 + mod(aPhase, 2.2)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.65 + 0.5 * twinkle) * (300.0 / max(-mvPosition.z, 12.0));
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
    float core = exp(-d * 9.5);
    float crossSpark = exp(-abs(c.x) * 32.0) * exp(-abs(c.y) * 6.0)
                     + exp(-abs(c.y) * 32.0) * exp(-abs(c.x) * 6.0);
    gl_FragColor = vec4(vColor * (1.1 + vTwinkle * 0.45), (core + crossSpark * 0.35) * vTwinkle);
  }
`;

// 4. Photorealistic Warm Fairy-Light Bulbs & Delicate Golden Stardust on Real Spruce Tree
export const treeLightsVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  attribute float aHeight;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0 = nestled warm LED bulb, 1 = delicate floating stardust mote
  varying float vPulse;
  varying float vKind;
  varying float vPhase;

  void main() {
    vKind = aKind;
    vPhase = aPhase;
    vec3 pos = position;

    if (aKind > 0.5) {
      // Subtle rising/drifting golden motes around the boughs
      float drift = uTime * 0.45 + aPhase * 20.0;
      pos.x += sin(drift) * 0.14 + uMouse.x * 0.15 * aHeight;
      pos.z += cos(drift * 0.85) * 0.14 + uMouse.y * 0.15 * aHeight;
      pos.y += sin(uTime * 0.9 + aPhase * 15.0) * 0.12;
    }

    // Natural gentle Christmas bulb twinkle + subtle traveling warmth wave
    float wave = fract(aHeight * 1.1 - uTime * 0.18);
    float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + mod(aPhase * 5.0, 2.5)) + aPhase * 40.0);
    vPulse = twinkle + smoothstep(0.14, 0.0, wave) * 0.65;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.25 * vPulse) * (175.0 / max(-mvPosition.z, 2.2));
    gl_PointSize = clamp(gl_PointSize, 1.5, 22.0);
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

    // Realistic camera bokeh/filament bulb core + subtle optical starburst
    float filament = smoothstep(0.2, 0.0, d);
    float halo = exp(-d * 6.8);
    float starburst = exp(-abs(c.x) * 28.0) * exp(-abs(c.y) * 5.5)
                    + exp(-abs(c.y) * 28.0) * exp(-abs(c.x) * 5.5);

    vec3 bulbColor = mix(uPrimaryColor, uAccentColor, step(0.82, vPhase));
    vec3 col = mix(bulbColor, vec3(1.0, 0.98, 0.92), filament * 0.72);
    float alpha = (halo * 0.85 + filament * 0.6 + starburst * 0.22) * (vKind > 0.5 ? 0.58 : 0.96);

    gl_FragColor = vec4(col * (0.98 + vPulse * 0.52), alpha);
  }
`;

// 5. Realistic Frosted Black-Ice Surface Overlay (layered seamlessly OVER Three.js Planar Reflector!)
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
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float dist = length(vWorldPos.xz);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(viewDir.y, 0.0), 3.2);

    // Organic wind-dusted snow patches & micro ice scratches on black frozen ice
    float n1 = fbm(vWorldPos.xz * 0.22);
    float n2 = fbm(vWorldPos.xz * 1.35);
    float scratches = smoothstep(0.68, 0.84, noise(vec2(vWorldPos.x * 2.5 + n1 * 4.0, vWorldPos.z * 0.35)));
    float frostPatch = smoothstep(0.54, 0.82, n1 * 0.75 + n2 * 0.35);

    // Shoreline snow drift thickening naturally near radius 16..23
    float shoreFrost = smoothstep(14.5, 22.0, dist);
    float edgeFade = 1.0 - smoothstep(20.5, 23.5, dist);

    // Subtle deep glacial teal tint + moonlight/tree specular glaze
    vec3 iceTint = vec3(0.06, 0.12, 0.22);
    vec3 frostCol = mix(vec3(0.55, 0.7, 0.88), uPrimaryColor * 0.4 + vec3(0.65, 0.78, 0.94), exp(-dist * 0.14));

    vec3 col = mix(iceTint, frostCol, clamp(frostPatch * 0.45 + shoreFrost * 0.85, 0.0, 1.0));
    col += vec3(0.75, 0.88, 1.0) * scratches * 0.18;
    col += uAuroraA * fresnel * 0.16;

    // Translucent over the real-time Reflector underneath so mirror reflection shines through!
    float alpha = clamp(0.24 + frostPatch * 0.26 + shoreFrost * 0.65 + fresnel * 0.15, 0.0, 0.92) * edgeFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

// 6. Subtle Volumetric God-Ray Moonlight / Star Shafts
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
    float facing = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.0);
    float vertical = smoothstep(0.0, 0.8, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float rays = 0.65 + 0.35 * sin(vUv.x * 32.0 + uTime * 0.4);
    gl_FragColor = vec4(uRayColor * 1.25, facing * vertical * rays * 0.085);
  }
`;

// 7. Photographic Bokeh Depth-of-Field Snowfall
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

  void main() {
    vec3 pos = position;
    float heightSpan = uBounds.y;
    float yOffset = mod(pos.y - uTime * uFallSpeed * (0.58 + aRandom * 0.78) + heightSpan * 0.5, heightSpan) - heightSpan * 0.5;
    pos.y = yOffset + heightSpan * 0.35;

    float t = uTime * (0.38 + aRandom * 0.35);
    pos.x += sin(t + aRandom * 18.0) * (0.85 + uWindStrength * 0.9) + uTime * uWindStrength * 0.32;
    pos.x = mod(pos.x + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
    pos.z += cos(t * 0.75 + aRandom * 14.0) * 0.9;

    pos.x += uMouse.x * 1.25 * (0.3 + aRandom * 0.7);
    pos.z += uMouse.y * 0.95 * (0.3 + aRandom * 0.7);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPosition.z, 1.6);
    gl_PointSize = aScale * uPixelRatio * (120.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 1.1, 22.0);

    // Flakes very close to the camera lens become soft cinematic out-of-focus bokeh circles
    vBokeh = smoothstep(10.0, 2.5, depth);
    float groundFade = smoothstep(-1.2, 2.2, pos.y);
    float topFade = smoothstep(heightSpan * 0.85, heightSpan * 0.55, pos.y);
    vAlpha = groundFade * topFade * (0.32 + 0.52 * aRandom) * (1.0 - vBokeh * 0.45);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const snowFragmentShader = /* glsl */ `
  uniform vec3 uSnowTint;
  varying float vAlpha;
  varying float vBokeh;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;
    float crisp = pow(smoothstep(0.5, 0.05, dist), 1.6);
    float bokeh = smoothstep(0.5, 0.32, dist) * (0.65 + 0.35 * smoothstep(0.0, 0.36, dist));
    float alpha = mix(crisp, bokeh, vBokeh) * vAlpha;
    vec3 color = mix(uSnowTint, vec3(1.0), 0.75);
    gl_FragColor = vec4(color, alpha);
  }
`;

// 8. Fireworks, Sparks & Magic Trails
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
    gl_FragColor = vec4(vColor * 1.75, (glow + sparkle * 0.25) * vAlpha);
  }
`;

// 9. Photographic ARRI-style Cinema Color Grade + Optical Vignette + Subtle Film Grain
export const cinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.38 },
    uChromatic: { value: 0.0011 },
    uGrain: { value: 0.022 },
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

      // Subtle S-curve photographic contrast & warm-highlight / cool-shadow split toning
      col = pow(max(col, vec3(0.0)), vec3(1.03));
      col += vec3(-0.004, 0.002, 0.012) * (1.0 - smoothstep(0.0, 0.45, dot(col, vec3(0.333))));

      float vig = smoothstep(0.98, 0.3, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      float grain = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain;
      col += grain;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
