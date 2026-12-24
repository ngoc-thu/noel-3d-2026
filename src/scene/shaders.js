// Custom GLSL Shaders for Lumière Noël 2026

export const auroraVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave1 = sin(pos.x * 0.14 + uTime * 0.45) * 2.4;
    float wave2 = cos(pos.x * 0.27 - uTime * 0.32 + uv.y * 2.0) * 1.3;
    pos.z += wave1 + wave2;
    pos.y += sin(pos.x * 0.09 + uTime * 0.25) * 1.1;
    vWave = wave1 + wave2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const auroraFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;
  varying float vWave;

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

  void main() {
    float n1 = noise(vec2(vUv.x * 9.0 + uTime * 0.12, vUv.y * 2.0 - uTime * 0.08));
    float n2 = noise(vec2(vUv.x * 20.0 - uTime * 0.18, vUv.y * 3.5));
    float curtains = smoothstep(0.18, 0.88, n1 * 0.65 + n2 * 0.45);

    // Vertical ribbon fade: bright near bottom edge, softly fading upward
    float verticalFade = smoothstep(0.0, 0.22, vUv.y) * pow(1.0 - vUv.y, 1.45);
    float horizontalFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

    // Fine vertical aurora streaks
    float streaks = 0.65 + 0.35 * sin(vUv.x * 62.0 + n1 * 6.0 + uTime * 0.5);

    vec3 col = mix(uColorA, uColorB, smoothstep(0.12, 0.65, vUv.y + n1 * 0.2));
    col = mix(col, uColorC, smoothstep(0.55, 0.95, vUv.y));

    float alpha = curtains * verticalFade * horizontalFade * streaks * 0.68;
    gl_FragColor = vec4(col * 1.45, alpha);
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
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + mod(aPhase, 2.2)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.7 + 0.5 * twinkle) * (280.0 / max(-mvPosition.z, 10.0));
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

    // Soft core + crisp star cross glint
    float core = exp(-d * 7.5);
    float crossGlint = exp(-abs(c.x) * 26.0) * exp(-abs(c.y) * 5.0)
                     + exp(-abs(c.y) * 26.0) * exp(-abs(c.x) * 5.0);
    float intensity = core + crossGlint * 0.35;
    gl_FragColor = vec4(vColor * (1.1 + vTwinkle * 0.5), intensity * vTwinkle);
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

    // Continuous vertical wrap
    float heightSpan = uBounds.y;
    float yOffset = mod(pos.y - uTime * uFallSpeed * (0.65 + aRandom * 0.75) + heightSpan * 0.5, heightSpan) - heightSpan * 0.5;
    pos.y = yOffset + heightSpan * 0.35;

    // 3D wind drift & swirl
    float t = uTime * (0.45 + aRandom * 0.4);
    pos.x += sin(t + aRandom * 18.0) * (0.85 + uWindStrength * 0.9) + uTime * uWindStrength * 0.35;
    pos.x = mod(pos.x + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
    pos.z += cos(t * 0.8 + aRandom * 14.0) * 0.9;

    // Subtle pointer swirl
    pos.x += uMouse.x * 1.15 * (0.3 + aRandom * 0.7);
    pos.z += uMouse.y * 0.85 * (0.3 + aRandom * 0.7);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPosition.z, 1.5);
    gl_PointSize = aScale * uPixelRatio * (135.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 1.2, 26.0);

    // Soft fade near ground and high ceiling
    float groundFade = smoothstep(-2.0, 2.0, pos.y);
    float topFade = smoothstep(heightSpan * 0.85, heightSpan * 0.55, pos.y);
    vAlpha = groundFade * topFade * (0.45 + 0.55 * aRandom);
    vSparkle = 0.75 + 0.25 * sin(uTime * 3.0 + aRandom * 30.0);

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

    // Bokeh-soft snowflake glow
    float alpha = smoothstep(0.5, 0.08, dist);
    alpha = pow(alpha, 1.45) * vAlpha;
    vec3 color = mix(uSnowTint, vec3(1.0), 0.7) * vSparkle;
    gl_FragColor = vec4(color, alpha);
  }
`;

export const spiralRibbonVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aProgress;
  attribute float aSize;
  attribute float aRandom;
  varying float vProgress;
  varying float vPulse;

  void main() {
    vProgress = aProgress;
    vec3 pos = position;

    // Gentle breathing shimmer along the tree spiral
    float angle = uTime * 0.65 + aProgress * 18.0;
    pos.x += sin(angle) * 0.045;
    pos.z += cos(angle) * 0.045;
    pos.y += sin(uTime * 1.4 + aProgress * 24.0) * 0.03;

    // Traveling golden pulse wave from bottom to star
    float wave = fract(aProgress - uTime * 0.22);
    vPulse = 0.55 + 0.45 * sin(uTime * 4.0 + aRandom * 25.0) + smoothstep(0.18, 0.0, wave) * 0.9;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.45 * vPulse) * (150.0 / max(-mvPosition.z, 2.0));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const spiralRibbonFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;
  varying float vProgress;
  varying float vPulse;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = exp(-d * 7.8);
    vec3 col = mix(uPrimaryColor, uAccentColor, sin(vProgress * 12.0) * 0.5 + 0.5);
    gl_FragColor = vec4(col * (1.05 + vPulse * 0.45), glow * 0.92);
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
    gl_PointSize = aSize * uPixelRatio * (180.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(gl_PointSize, 0.0, 34.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const burstParticleFragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = exp(-d * 6.0);
    gl_FragColor = vec4(vColor * 1.9, glow * vAlpha);
  }
`;
