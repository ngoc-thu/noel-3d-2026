// Fine-Art GLSL Shaders for Lumière Noël 2026 — Monumental Artistic Edition

export const auroraVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.08 + uTime * 0.35) * 4.2;
    float w2 = cos(pos.x * 0.17 - uTime * 0.24 + uv.y * 2.4) * 2.1;
    pos.z += w1 + w2;
    pos.y += sin(pos.x * 0.06 + uTime * 0.2) * 1.8;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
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
    float flow = fbm(vec2(vUv.x * 6.5 + uTime * 0.08, vUv.y * 1.8 - uTime * 0.05));
    float rays = fbm(vec2(vUv.x * 24.0 - uTime * 0.14 + flow * 1.8, vUv.y * 0.6));
    float curtain = smoothstep(0.22, 0.85, flow * 0.55 + rays * 0.65);

    // Silk-like vertical ribbon envelope
    float vFade = smoothstep(0.0, 0.18, vUv.y) * pow(1.0 - vUv.y, 1.55);
    float hFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

    // Bright luminous bottom veil fading into violet upper mist
    vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.62, vUv.y + flow * 0.18));
    col = mix(col, uColorC, smoothstep(0.55, 0.95, vUv.y));

    float alpha = curtain * vFade * hFade * 0.72;
    gl_FragColor = vec4(col * 1.55, alpha);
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
    float twinkle = 0.45 + 0.55 * sin(uTime * (1.0 + mod(aPhase, 2.5)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.65 + 0.55 * twinkle) * (320.0 / max(-mvPosition.z, 12.0));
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
    float core = exp(-d * 8.5);
    float crossSpark = exp(-abs(c.x) * 28.0) * exp(-abs(c.y) * 5.0)
                     + exp(-abs(c.y) * 28.0) * exp(-abs(c.x) * 5.0);
    float intensity = core + crossSpark * 0.42;
    gl_FragColor = vec4(vColor * (1.15 + vTwinkle * 0.55), intensity * vTwinkle);
  }
`;

// 16,000-Particle Generative Celestial Tree Stardust Sculpture
export const celestialTreeVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  attribute float aHeight;
  attribute float aAngle;
  attribute float aRadius;
  attribute float aSize;
  attribute float aRandom;
  varying float vHeight;
  varying float vPulse;
  varying float vRandom;

  void main() {
    vHeight = aHeight;
    vRandom = aRandom;

    // Gentle living swirl + breathing harmonic wave rising up the tree
    float swirlAngle = aAngle + uTime * (0.14 + (1.0 - aHeight) * 0.08) + sin(uTime * 0.6 + aHeight * 6.0) * 0.08;
    float breathe = 1.0 + sin(uTime * 1.4 - aHeight * 7.5 + aRandom * 6.28) * 0.032;
    float r = aRadius * breathe;

    vec3 pos = vec3(
      cos(swirlAngle) * r,
      position.y + sin(uTime * 1.1 + aRandom * 18.0) * 0.06,
      sin(swirlAngle) * r
    );

    // Subtle magical pointer attraction
    pos.x += uMouse.x * 0.16 * aHeight;
    pos.z += uMouse.y * 0.16 * aHeight;

    // Traveling golden symphony wave from base to Bethlehem Star
    float wave1 = fract(aHeight * 1.15 - uTime * 0.24);
    float wave2 = fract(aHeight * 2.2 - uTime * 0.14 + aAngle * 0.159);
    float shimmer = 0.5 + 0.5 * sin(uTime * 3.8 + aRandom * 42.0);
    vPulse = 0.45 + shimmer * 0.55 + smoothstep(0.16, 0.0, wave1) * 1.1 + smoothstep(0.1, 0.0, wave2) * 0.45;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.78 + 0.35 * vPulse) * (165.0 / max(-mvPosition.z, 2.2));
    gl_PointSize = clamp(gl_PointSize, 1.1, 18.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const celestialTreeFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;
  uniform vec3 uDeepColor;
  varying float vHeight;
  varying float vPulse;
  varying float vRandom;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Diamond-crisp star sparkle + warm halo
    float core = exp(-d * 9.0);
    float starFlare = exp(-abs(c.x) * 22.0) * exp(-abs(c.y) * 6.0)
                    + exp(-abs(c.y) * 22.0) * exp(-abs(c.x) * 6.0);
    float mask = core + starFlare * 0.28 * step(0.62, vRandom);

    vec3 baseCol = mix(uDeepColor, uPrimaryColor, smoothstep(0.0, 0.75, vRandom));
    baseCol = mix(baseCol, uAccentColor, smoothstep(0.72, 0.98, vRandom));
    // Crown turns luminous champagne white near summit
    baseCol = mix(baseCol, vec3(1.0, 0.96, 0.85), smoothstep(0.88, 1.0, vHeight) * 0.42);

    gl_FragColor = vec4(baseCol * (0.72 + vPulse * 0.42), mask * 0.78);
  }
`;

// Flowing Gold-Leaf Silk Ribbon Shader spiraling around the tree
export const goldRibbonVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float flutter = sin(uv.x * 28.0 - uTime * 2.4) * 0.045;
    pos += normal * flutter;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const goldRibbonFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.7);
    float shimmer = 0.55 + 0.45 * sin(vUv.x * 46.0 - uTime * 3.2);
    float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float bandGlow = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.65, vUv.y);

    vec3 col = mix(uPrimaryColor, uAccentColor, sin(vUv.x * 9.0 + uTime * 0.5) * 0.5 + 0.5);
    col = mix(col, vec3(1.0, 0.96, 0.86), fresnel * 0.65 + shimmer * 0.3);

    float alpha = (0.36 + fresnel * 0.58) * edgeFade * (0.5 + 0.5 * bandGlow);
    gl_FragColor = vec4(col * (1.2 + shimmer * 0.55), alpha);
  }
`;

// Volumetric God-Ray Light Shafts descending from the Bethlehem Star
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
    // Soft edge attenuation so cones never look hard-edged
    float facing = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.6);
    float vertical = smoothstep(0.0, 0.82, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float rays = 0.62 + 0.38 * sin(vUv.x * 38.0 + uTime * 0.55) * cos(vUv.x * 19.0 - uTime * 0.35);
    float alpha = facing * vertical * rays * 0.14;
    gl_FragColor = vec4(uRayColor * 1.4, alpha);
  }
`;

// Frozen Glacial Mirror Lake with Voronoi Frost Cracks + Tree & Aurora Reflection Glow
export const glacialLakeVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const glacialLakeFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAuroraA;
  uniform vec3 uAuroraB;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  vec2 hash2(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
  }

  float voronoiEdge(vec2 x) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float md = 8.0;
    vec2 mr = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash2(n + g);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md) {
          md = d;
          mr = r;
        }
      }
    }
    md = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash2(n + g);
        vec2 r = g + o - f;
        if (dot(mr - r, mr - r) > 0.0001) {
          md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
        }
      }
    }
    return md;
  }

  void main() {
    float dist = length(vWorldPos.xz);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(viewDir.y, 0.0), 3.0);

    // Subtle crystalline frost fractures
    float crack = smoothstep(0.06, 0.0, voronoiEdge(vWorldPos.xz * 0.42));
    float fineFrost = smoothstep(0.04, 0.0, voronoiEdge(vWorldPos.xz * 1.15));

    // Shimmering reflected golden tree aura + aurora ribbon reflection across the ice
    float treeReflect = exp(-dist * 0.145) * (0.78 + 0.22 * sin(dist * 2.2 - uTime * 1.6));
    float ripple = sin(vWorldPos.x * 0.5 + uTime * 0.4) * cos(vWorldPos.z * 0.45 - uTime * 0.35);
    vec3 auroraRefl = mix(uAuroraA, uAuroraB, 0.5 + 0.5 * ripple) * (0.28 + fresnel * 0.55);

    vec3 deepIce = vec3(0.025, 0.055, 0.125);
    vec3 col = deepIce;
    col += auroraRefl * smoothstep(2.0, 14.0, dist);
    col += uPrimaryColor * treeReflect * 0.62;
    col += (uPrimaryColor * 0.45 + vec3(0.5, 0.78, 1.0) * 0.55) * (crack * 0.22 + fineFrost * 0.1);

    // Soft feathered blend into snowy shore around radius 19..24
    float shoreAlpha = 1.0 - smoothstep(16.5, 22.5, dist);
    gl_FragColor = vec4(col, shoreAlpha * 0.94);
  }
`;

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
  varying float vSparkle;

  void main() {
    vec3 pos = position;
    float heightSpan = uBounds.y;
    float yOffset = mod(pos.y - uTime * uFallSpeed * (0.62 + aRandom * 0.76) + heightSpan * 0.5, heightSpan) - heightSpan * 0.5;
    pos.y = yOffset + heightSpan * 0.35;

    float t = uTime * (0.42 + aRandom * 0.38);
    pos.x += sin(t + aRandom * 18.0) * (0.9 + uWindStrength * 0.95) + uTime * uWindStrength * 0.35;
    pos.x = mod(pos.x + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
    pos.z += cos(t * 0.8 + aRandom * 14.0) * 0.95;

    pos.x += uMouse.x * 1.45 * (0.3 + aRandom * 0.7);
    pos.z += uMouse.y * 1.05 * (0.3 + aRandom * 0.7);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPosition.z, 1.8);
    gl_PointSize = aScale * uPixelRatio * (135.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 1.2, 24.0);

    float groundFade = smoothstep(-1.5, 2.2, pos.y);
    float topFade = smoothstep(heightSpan * 0.85, heightSpan * 0.55, pos.y);
    vAlpha = groundFade * topFade * (0.38 + 0.56 * aRandom);
    vSparkle = 0.7 + 0.3 * sin(uTime * 3.2 + aRandom * 30.0);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const snowFragmentShader = /* glsl */ `
  uniform vec3 uSnowTint;
  varying float vAlpha;
  varying float vSparkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;
    float alpha = pow(smoothstep(0.5, 0.06, dist), 1.5) * vAlpha;
    vec3 color = mix(uSnowTint, vec3(1.0), 0.72) * vSparkle;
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
    gl_PointSize = aSize * uPixelRatio * (185.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(gl_PointSize, 0.0, 32.0);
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
    float glow = exp(-d * 6.5);
    float sparkle = exp(-abs(c.x) * 24.0) * exp(-abs(c.y) * 6.0)
                  + exp(-abs(c.y) * 24.0) * exp(-abs(c.x) * 6.0);
    gl_FragColor = vec4(vColor * 1.85, (glow + sparkle * 0.25) * vAlpha);
  }
`;

// Fine-Art Cinema Post-Processing Shader: Subtle Chromatic Dispersion + Film Vignette + Organic Grain
export const cinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.42 },
    uChromatic: { value: 0.0014 },
    uGrain: { value: 0.024 },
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

      // Delicate optical lens chromatic aberration only near corners
      vec2 offset = centered * dist * uChromatic * 2.2;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      // Subtle cinematic vignette focusing eye on the monumental glowing tree
      float vig = smoothstep(0.95, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      // Ultra-fine analog film grain for tactile fine-art depth
      float grain = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain;
      col += grain;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
