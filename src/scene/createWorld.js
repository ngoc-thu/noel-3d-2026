import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  skyDomeVertexShader,
  skyDomeFragmentShader,
  auroraVertexShader,
  auroraFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
  treeLightsVertexShader,
  treeLightsFragmentShader,
  iceGlazeVertexShader,
  iceGlazeFragmentShader,
  godRayVertexShader,
  godRayFragmentShader,
  snowVertexShader,
  snowFragmentShader,
  burstParticleVertexShader,
  burstParticleFragmentShader,
} from './shaders.js';
import {
  createSpruceBranchTextures,
  createSnowTextures,
  createCobblestoneTextures,
  createWoodLogTextures,
  createStoneTextures,
  createWarmWindowTexture,
  createMoonTexture,
  createFabricNormalTexture,
} from './textures.js';

export const THEMES = {
  gold: {
    id: 'gold',
    name: 'Hoàng Kim Đế Vương',
    zenith: new THREE.Color('#020612'),
    horizon: new THREE.Color('#0b1a34'),
    fog: new THREE.Color('#091529'),
    auroraA: new THREE.Color('#18d498'),
    auroraB: new THREE.Color('#427dff'),
    auroraC: new THREE.Color('#8c50f0'),
    primaryLight: new THREE.Color('#ffd074'),
    accentLight: new THREE.Color('#ff5a52'),
    starColor: new THREE.Color('#ffe8a8'),
    snowTint: new THREE.Color('#dceaff'),
    ambientColor: new THREE.Color('#3a5a94'),
  },
  aurora: {
    id: 'aurora',
    name: 'Bắc Cực Quang',
    zenith: new THREE.Color('#020b14'),
    horizon: new THREE.Color('#082336'),
    fog: new THREE.Color('#061a28'),
    auroraA: new THREE.Color('#1ef2b0'),
    auroraB: new THREE.Color('#00c6f2'),
    auroraC: new THREE.Color('#9250ff'),
    primaryLight: new THREE.Color('#66ffe8'),
    accentLight: new THREE.Color('#7ca8ff'),
    starColor: new THREE.Color('#c8fff7'),
    snowTint: new THREE.Color('#d2f6ff'),
    ambientColor: new THREE.Color('#286880'),
  },
  rose: {
    id: 'rose',
    name: 'Hồng Phấn Couture',
    zenith: new THREE.Color('#0c0514'),
    horizon: new THREE.Color('#251133'),
    fog: new THREE.Color('#190b25'),
    auroraA: new THREE.Color('#ff6eb4'),
    auroraB: new THREE.Color('#ffbd78'),
    auroraC: new THREE.Color('#9c52ff'),
    primaryLight: new THREE.Color('#ffaacf'),
    accentLight: new THREE.Color('#ffe0a3'),
    starColor: new THREE.Color('#ffe8f2'),
    snowTint: new THREE.Color('#ffeef7'),
    ambientColor: new THREE.Color('#6b3b66'),
  },
  frost: {
    id: 'frost',
    name: 'Băng Đăng Hoàng Gia',
    zenith: new THREE.Color('#020814'),
    horizon: new THREE.Color('#0c2140'),
    fog: new THREE.Color('#08172e'),
    auroraA: new THREE.Color('#68deff'),
    auroraB: new THREE.Color('#3a7aff'),
    auroraC: new THREE.Color('#dcf2ff'),
    primaryLight: new THREE.Color('#bce6ff'),
    accentLight: new THREE.Color('#80b2ff'),
    starColor: new THREE.Color('#eef9ff'),
    snowTint: new THREE.Color('#edf8ff'),
    ambientColor: new THREE.Color('#3e6ea8'),
  },
};

// --- TRUE 2D GRADIENT VALUE NOISE + DOMAIN-WARPED RIDGED MULTIFRACTAL ALPS ---
function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedAlpineFBM(x, z) {
  // Domain warp prevents ANY repetitive grid/sine artifacts
  const wx = x * 0.022 + noise2D(x * 0.015 + 11.3, z * 0.015 - 4.7) * 1.4;
  const wz = z * 0.022 + noise2D(x * 0.015 - 8.1, z * 0.015 + 19.2) * 1.4;

  let sum = 0;
  let amp = 0.52;
  let freq = 1.0;
  let weight = 1.0;
  for (let o = 0; o < 5; o++) {
    let n = 1.0 - Math.abs(noise2D(wx * freq, wz * freq) * 2.0 - 1.0);
    n = n * n * weight;
    weight = Math.min(Math.max(n * 1.8, 0.15), 1.0);
    sum += n * amp;
    // Rotate octave slightly to eliminate axial alignment
    const nx = wx * 0.8 - wz * 0.6;
    const nz = wx * 0.6 + wz * 0.8;
    freq *= 2.08;
    amp *= 0.48;
    if (o === 0) {
      sum += noise2D(nx * 1.2, nz * 1.2) * 0.22;
    }
  }
  return sum;
}

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r < 17.5) return -0.58;
  const shoreRamp = THREE.MathUtils.smoothstep(r, 17.4, 30.0);
  const mountainRamp = THREE.MathUtils.smoothstep(r, 27.5, 68.0);
  const rollingShore = (noise2D(x * 0.06, z * 0.06) * 2.4 + 0.55) * shoreRamp;
  const alpineRange = ridgedAlpineFBM(x, z) * 34.0 * mountainRamp;
  return -0.58 + rollingShore + alpineRange;
}

// Curved 3D Pine Bough Frond Geometry (arched outward & drooping gently at tip, never flat!)
function createCurvedBoughCardGeo() {
  const geo = new THREE.PlaneGeometry(1.0, 1.0, 4, 6);
  // Pivot at base of twig (bottom-center of plane) extending along +Z (outward from trunk)
  geo.translate(0, 0.5, 0);
  geo.rotateX(-Math.PI / 2); // now base at (0,0,0), tip at (0,0,-1) -> flip to +Z
  geo.rotateY(Math.PI);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i); // 0 at trunk -> 1 at outer branch tip
    // Natural upward arch near stem, drooping softly under snow weight at tip, slight cup across width
    const archY = Math.sin(z * Math.PI) * 0.14 - z * z * 0.28 - Math.abs(x) * 0.12;
    pos.setY(i, archY);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sculpted Architectural Swiss Alpine Timber Chalet with Shutters, Firewood & Window Snow Spill
function buildAlpineChalet({ woodTex, stoneTex, snowTex, windowTex, branchTex, haloTex }) {
  const chalet = new THREE.Group();

  const logMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    normalMap: woodTex.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.86,
    metalness: 0.03,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: 0x24140b,
    normalMap: woodTex.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.9,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0x163228, // Classic Swiss forest-green shutters!
    normalMap: woodTex.normalMap,
    roughness: 0.82,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.92,
  });
  const roofSnowMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    normalMap: snowTex.normalMap,
    roughnessMap: snowTex.roughnessMap,
    color: 0xc2d4ec,
    roughness: 0.74,
    metalness: 0.04,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissiveMap: windowTex,
    emissive: new THREE.Color('#ffbe66'),
    emissiveIntensity: 1.9,
    roughness: 0.14,
  });

  // 1) River-stone foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.78, 4.5), stoneMat);
  foundation.position.y = 0.39;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  chalet.add(foundation);

  // 2) Main horizontal timber walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.95, 2.55, 4.15), logMat);
  walls.position.y = 0.78 + 1.275;
  walls.castShadow = true;
  walls.receiveShadow = true;
  chalet.add(walls);

  // Corner timber joinery posts
  [[-2.5, -2.1], [2.5, -2.1], [-2.5, 2.1], [2.5, 2.1]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.65, 0.26), darkTimberMat);
    post.position.set(px, 2.04, pz);
    chalet.add(post);
  });

  // 3) Gable wall prism
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.48, 0);
  gableShape.lineTo(2.48, 0);
  gableShape.lineTo(0, 2.08);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 4.15, bevelEnabled: false });
  gableGeo.translate(0, 0, -2.075);
  const gable = new THREE.Mesh(gableGeo, logMat);
  gable.position.y = 3.33;
  gable.castShadow = true;
  chalet.add(gable);

  // 4) Overhanging Pitched Gable Roof + Thick Snow Blanket + Exposed Rafter Beams
  const roofSlopeLen = 3.62;
  const roofAngle = Math.atan2(2.08, 2.48);
  const roofLength = 5.55;

  [-1, 1].forEach((side) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, 0.18, roofLength), darkTimberMat);
    deck.position.set(side * 1.4, 4.26, 0.16);
    deck.rotation.z = -side * roofAngle;
    deck.castShadow = true;
    chalet.add(deck);

    const snowDeck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen + 0.18, 0.32, roofLength + 0.18), roofSnowMat);
    snowDeck.position.set(side * 1.44, 4.49, 0.16);
    snowDeck.rotation.z = -side * roofAngle;
    snowDeck.receiveShadow = true;
    chalet.add(snowDeck);
  });

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, roofLength + 0.18, 12), roofSnowMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 5.52, 0.16);
  chalet.add(ridge);

  // Hanging crystal icicles along front eaves
  const icicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = -2.2; i <= 2.2; i += 0.34) {
    const icicleH = 0.2 + Math.random() * 0.34;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.032, icicleH, 5), icicleMat);
    icicle.rotation.x = Math.PI;
    const yAlong = 5.25 - Math.abs(i) * (2.08 / 2.48) - 0.12;
    icicle.position.set(i * 1.16, yAlong - icicleH * 0.5, 2.92);
    chalet.add(icicle);
  }

  // 5) Covered Front Wooden Porch + Steps
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 1.4), darkTimberMat);
  porchFloor.position.set(0, 0.7, 2.68);
  chalet.add(porchFloor);

  [-1.38, 1.38].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.55, 8), darkTimberMat);
    col.position.set(px, 2.0, 3.18);
    chalet.add(col);
  });

  // 6) Recessed 6-Pane Windows with Wooden Shutters & Snow-Covered Sills
  const addWindow = (w, h, x, y, z, rotY = 0, withShutters = true) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;

    winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), darkTimberMat));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
    glass.position.z = 0.07;
    winGroup.add(glass);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.1, 0.24), roofSnowMat);
    sill.position.set(0, -h * 0.5 - 0.08, 0.06);
    winGroup.add(sill);

    if (withShutters) {
      [-1, 1].forEach((s) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, h + 0.08, 0.06), shutterMat);
        sh.position.set(s * (w * 0.5 + w * 0.18 + 0.08), 0, 0.05);
        winGroup.add(sh);
      });
    }
    chalet.add(winGroup);
  };

  addWindow(0.95, 1.05, -1.48, 2.18, 2.08, 0, true);
  addWindow(0.95, 1.05, 1.48, 2.18, 2.08, 0, true);
  addWindow(0.84, 0.86, 0, 4.15, 2.08, 0, false);
  addWindow(1.05, 1.05, 2.48, 2.18, 0.2, Math.PI / 2, true);
  addWindow(1.05, 1.05, -2.48, 2.18, 0.2, -Math.PI / 2, true);

  // Stacked firewood log pile tucked neatly beside the stone foundation!
  const logCylGeo = new THREE.CylinderGeometry(0.09, 0.095, 0.72, 7);
  logCylGeo.rotateX(Math.PI / 2);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5 - row; col++) {
      const fw = new THREE.Mesh(logCylGeo, logMat);
      fw.position.set(1.35 + col * 0.19 + row * 0.09, 0.22 + row * 0.16, 2.48);
      chalet.add(fw);
    }
  }

  // Front oak door + evergreen wreath with crimson ribbon bow
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.84, 0.12), darkTimberMat);
  door.position.set(0, 1.72, 2.08);
  chalet.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.075, 8, 20),
    new THREE.MeshStandardMaterial({ map: branchTex.map, color: 0x165238, roughness: 0.8 })
  );
  wreath.position.set(0, 2.02, 2.17);
  chalet.add(wreath);

  const wreathBow = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.1, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xb5142c, roughness: 0.4 })
  );
  wreathBow.position.set(0, 1.76, 2.2);
  chalet.add(wreathBow);

  // Hanging porch lantern + warm light spilling onto snow
  const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));
  porchBulb.position.set(0, 3.08, 2.68);
  chalet.add(porchBulb);

  const porchLight = new THREE.PointLight(0xffaa44, 12.5, 20, 1.7);
  porchLight.position.set(0, 2.4, 3.3);
  chalet.add(porchLight);

  // Soft warm golden light-spill decal on the snow directly in front of the chalet
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.5),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0xffb24c,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, 0.06, 4.1);
  chalet.add(spill);

  // 7) Stacked River-Stone Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.55, 0.84), stoneMat);
  chimney.position.set(1.48, 4.78, -0.75);
  chimney.castShadow = true;
  chalet.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.98), roofSnowMat);
  chimneyCap.position.set(1.48, 6.08, -0.75);
  chalet.add(chimneyCap);

  return chalet;
}

export function createWorld(scene, pixelRatio) {
  const branchTex = createSpruceBranchTextures();
  const snowTex = createSnowTextures();
  const cobbleTex = createCobblestoneTextures();
  const woodTex = createWoodLogTextures();
  const stoneTex = createStoneTextures();
  const windowTex = createWarmWindowTexture();
  const moonTex = createMoonTexture();
  const fabricNormal = createFabricNormalTexture();

  const world = {
    uniforms: [],
    gifts: [],
    lanterns: [],
    shootingStars: [],
    shockwaves: [],
    chimneySmoke: [],
    mistClouds: [],
    starGroup: null,
    treeGroup: null,
    cometGroup: null,
    skyMat: null,
    auroraMat: null,
    snowMat: null,
    treeLightsMat: null,
    godRayMat: null,
    iceGlazeMat: null,
    treeGlowLight: null,
    starLight: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    starMeshMat: null,
  };

  // --- DEEP ARCTIC NIGHT SKY DOME ---
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: skyDomeVertexShader,
    fragmentShader: skyDomeFragmentShader,
    uniforms: {
      uZenithColor: { value: THEMES.gold.zenith.clone() },
      uHorizonColor: { value: THEMES.gold.horizon.clone() },
      uMistGlowColor: { value: THEMES.gold.auroraB.clone() },
    },
    side: THREE.BackSide,
    depthWrite: false,
  });
  world.skyMat = skyMat;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(195, 32, 24), skyMat));

  // --- CINEMATIC MOONLIGHT + WARM TREE ILLUMINATION ---
  const hemiLight = new THREE.HemisphereLight(0x466aa8, 0x0d1629, 0.68);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const keyLight = new THREE.DirectionalLight(0xbed8ff, 1.15);
  keyLight.position.set(-22, 34, 24);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 95;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 28;
  keyLight.shadow.camera.bottom = -28;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);
  world.keyLight = keyLight;

  const rimLight = new THREE.DirectionalLight(0x36bce8, 0.48);
  rimLight.position.set(24, 18, -32);
  scene.add(rimLight);
  world.rimLight = rimLight;

  const treeGlowLight = new THREE.PointLight(0xffb852, 18.0, 26, 1.65);
  treeGlowLight.position.set(0, 4.8, 0);
  scene.add(treeGlowLight);
  world.treeGlowLight = treeGlowLight;

  const starLight = new THREE.PointLight(0xffe49e, 11.5, 22, 1.6);
  starLight.position.set(0, 12.6, 0);
  scene.add(starLight);
  world.starLight = starLight;

  // Radial glow & soft valley mist textures
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d');
  const grad = hctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 246, 220, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 212, 138, 0.34)');
  grad.addColorStop(0.65, 'rgba(130, 185, 255, 0.08)');
  grad.addColorStop(1, 'rgba(80, 130, 255, 0.0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);

  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 256;
  mistCanvas.height = 256;
  const mctx = mistCanvas.getContext('2d');
  const mGrad = mctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  mGrad.addColorStop(0, 'rgba(165, 200, 242, 0.24)');
  mGrad.addColorStop(0.5, 'rgba(115, 155, 214, 0.09)');
  mGrad.addColorStop(1, 'rgba(80, 120, 180, 0.0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 256, 256);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  // --- NATURAL STARFIELD ---
  const starCount = 3000;
  const starPos = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starCol = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#d2e6ff'),
    new THREE.Color('#ffebc4'),
    new THREE.Color('#b6d6ff'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.06 + Math.random() * 0.94);
    const r = 95 + Math.random() * 68;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSize[i] = 0.65 + Math.pow(Math.random(), 2.9) * 3.0;
    starPhase[i] = Math.random();
    const c = starPalette[Math.floor(Math.random() * starPalette.length)];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));

  const starMat = new THREE.ShaderMaterial({
    vertexShader: starfieldVertexShader,
    fragmentShader: starfieldFragmentShader,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.uniforms.push(starMat.uniforms);
  scene.add(new THREE.Points(starGeo, starMat));

  // --- PHOTOREALISTIC FULL MOON ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-38, 36, -74);
  moonGroup.add(new THREE.Mesh(new THREE.SphereGeometry(4.4, 36, 36), new THREE.MeshBasicMaterial({ map: moonTex })));
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, color: 0xd9eaff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })
  );
  moonHalo.scale.set(30, 30, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // --- VOLUMETRIC AURORA BOREALIS CURTAINS ---
  const auroraMat = new THREE.ShaderMaterial({
    vertexShader: auroraVertexShader,
    fragmentShader: auroraFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: THEMES.gold.auroraA.clone() },
      uColorB: { value: THEMES.gold.auroraB.clone() },
      uColorC: { value: THEMES.gold.auroraC.clone() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  world.auroraMat = auroraMat;
  world.uniforms.push(auroraMat.uniforms);

  for (let i = 0; i < 4; i++) {
    const auroraGeo = new THREE.PlaneGeometry(126 - i * 14, 27 + i * 3, 110, 14);
    const pos = auroraGeo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j);
      pos.setZ(j, pos.getZ(j) - Math.pow(x * 0.032, 2) * 8.5);
    }
    auroraGeo.computeVertexNormals();
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set((i - 1.5) * 10, 30 + i * 4.2, -56 - i * 10);
    aurora.rotation.y = (i - 1.5) * 0.28;
    aurora.rotation.x = 0.16;
    scene.add(aurora);
  }

  // --- TRUE DOMAIN-WARPED 6-OCTAVE ALPINE MOUNTAINS WITH SLOPE-ACCURATE SNOW & GRANITE ---
  const terrainGeo = new THREE.PlaneGeometry(195, 195, 220, 220);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, terrainHeight(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();

  // Compute physical slope-based shading directly from computed surface normals!
  const tNorm = terrainGeo.attributes.normal;
  const tColors = new Float32Array(tPos.count * 3);
  const snowPowder = new THREE.Color('#b6cce8');
  const shadowSnow = new THREE.Color('#7490ba');
  const alpineGranite = new THREE.Color('#192438');

  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const ny = tNorm.getY(i); // 1.0 = flat snowfield, < 0.72 = steep exposed granite cliff!
    const steepRock = 1.0 - THREE.MathUtils.smoothstep(ny, 0.56, 0.86);
    const alt = THREE.MathUtils.smoothstep(y, 1.5, 18.0);
    const col = shadowSnow
      .clone()
      .lerp(snowPowder, 0.45 + alt * 0.55)
      .lerp(alpineGranite, steepRock * THREE.MathUtils.smoothstep(y, 2.0, 7.0) * 0.88);
    tColors[i * 3] = col.r;
    tColors[i * 3 + 1] = col.g;
    tColors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: snowTex.map,
    normalMap: snowTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: snowTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- REAL-TIME PLANAR MIRROR REFLECTOR FROZEN LAKE + ANISOTROPIC FROST ICE GLAZE ---
  const lakeReflector = new Reflector(new THREE.CircleGeometry(22.5, 64), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x627ba6,
  });
  lakeReflector.rotation.x = -Math.PI / 2;
  lakeReflector.position.y = 0.0;
  scene.add(lakeReflector);

  const iceGlazeMat = new THREE.ShaderMaterial({
    vertexShader: iceGlazeVertexShader,
    fragmentShader: iceGlazeFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAuroraA: { value: THEMES.gold.auroraA.clone() },
    },
    transparent: true,
    depthWrite: false,
  });
  world.iceGlazeMat = iceGlazeMat;
  world.uniforms.push(iceGlazeMat.uniforms);
  const iceGlaze = new THREE.Mesh(new THREE.CircleGeometry(23.8, 96), iceGlazeMat);
  iceGlaze.rotation.x = -Math.PI / 2;
  iceGlaze.position.y = 0.03;
  scene.add(iceGlaze);

  // --- ORGANIC GROUNDED COBBLESTONE PLAZA + SNOW-DRIFTED BOULDERS & VICTORIAN LAMPS ---
  const plazaGroup = new THREE.Group();
  scene.add(plazaGroup);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex.map,
    normalMap: cobbleTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.78,
    metalness: 0.08,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0x7c92b0,
    roughness: 0.82,
  });
  const snowDriftMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    normalMap: snowTex.normalMap,
    roughnessMap: snowTex.roughnessMap,
    color: 0xbcd0ea,
    roughness: 0.76,
  });

  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.95, 0.34, 64), graniteMat);
  plazaBase.position.y = 0.17;
  plazaBase.receiveShadow = true;
  plazaGroup.add(plazaBase);

  const plazaTop = new THREE.Mesh(new THREE.CylinderGeometry(6.12, 6.12, 0.08, 64), cobbleMat);
  plazaTop.position.y = 0.35;
  plazaTop.receiveShadow = true;
  plazaGroup.add(plazaTop);

  const planter = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.5, 0.28, 48), graniteMat);
  planter.position.y = 0.52;
  planter.receiveShadow = true;
  plazaGroup.add(planter);

  const treeSnowMound = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.2, 0.16, 48), snowDriftMat);
  treeSnowMound.position.y = 0.69;
  treeSnowMound.receiveShadow = true;
  plazaGroup.add(treeSnowMound);

  // Organic Snowbanks & Frosted Granite Boulders hugging the island perimeter (breaks hard circular CAD edge!)
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 1);
  for (let b = 0; b < 24; b++) {
    const ang = (b / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
    const rad = 6.25 + (Math.random() - 0.5) * 0.85;
    const isSnowBank = b % 2 === 0;
    const mesh = new THREE.Mesh(boulderGeo, isSnowBank ? snowDriftMat : graniteMat);
    mesh.position.set(Math.cos(ang) * rad, isSnowBank ? 0.06 : 0.16, Math.sin(ang) * rad);
    mesh.scale.set(
      0.75 + Math.random() * 0.95,
      isSnowBank ? 0.16 + Math.random() * 0.14 : 0.28 + Math.random() * 0.28,
      0.7 + Math.random() * 0.85
    );
    mesh.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
    mesh.receiveShadow = true;
    plazaGroup.add(mesh);
  }

  // 4 Wrought-Iron Victorian Gas Streetlamps
  const wroughtIronMat = new THREE.MeshStandardMaterial({ color: 0x141a24, metalness: 0.88, roughness: 0.3 });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffefc8,
    emissive: 0xffb84d,
    emissiveIntensity: 2.5,
    roughness: 0.12,
  });

  [0.68, 2.46, 3.82, 5.6].forEach((ang, idx) => {
    const lx = Math.cos(ang) * 5.75;
    const lz = Math.sin(ang) * 5.75;
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.36, lz);

    const basePed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.65, 8), wroughtIronMat);
    basePed.position.y = 0.32;
    lamp.add(basePed);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 3.35, 10), wroughtIronMat);
    post.position.y = 2.05;
    post.castShadow = true;
    lamp.add(post);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.48, 6), lanternGlassMat);
    glass.position.y = 3.92;
    lamp.add(glass);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), wroughtIronMat);
    roof.position.y = 4.28;
    lamp.add(roof);

    const lHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, color: 0xffc66e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.58 })
    );
    lHalo.scale.set(2.1, 2.1, 1);
    lHalo.position.y = 3.92;
    lamp.add(lHalo);

    if (idx < 2) {
      const pLight = new THREE.PointLight(0xffb552, 7.0, 14, 1.85);
      pLight.position.y = 3.85;
      lamp.add(pLight);
    }
    plazaGroup.add(lamp);
  });

  // --- WEATHERED WOODEN WINTER PIER WITH WARM HANGING STORM LANTERN ---
  const pierGroup = new THREE.Group();
  pierGroup.position.set(11.5, 0.0, 7.6);
  pierGroup.rotation.y = -0.62;
  scene.add(pierGroup);

  const pierWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    normalMap: woodTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    color: 0x6b5342,
    roughness: 0.88,
  });

  // Planks extending out over the mirrored ice
  for (let p = 0; p < 16; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.34), pierWoodMat);
    plank.position.set(0, 0.38, p * 0.4 - 3.0);
    plank.rotation.y = (Math.random() - 0.5) * 0.03;
    plank.receiveShadow = true;
    pierGroup.add(plank);
  }
  // Vertical wooden pilings reflected straight down into the frozen lake!
  for (let i = 0; i < 4; i++) {
    [-0.95, 0.95].forEach((px) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 8), pierWoodMat);
      piling.position.set(px, 0.48, i * 1.9 - 2.6);
      pierGroup.add(piling);
    });
  }
  // Tall lantern post at the lake-end of the pier
  const pierPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8), pierWoodMat);
  pierPost.position.set(-0.95, 1.65, -2.6);
  pierGroup.add(pierPost);
  const pierArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), pierWoodMat);
  pierArm.position.set(-0.68, 2.82, -2.6);
  pierGroup.add(pierArm);
  const pierLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 6), lanternGlassMat);
  pierLantern.position.set(-0.42, 2.55, -2.6);
  pierGroup.add(pierLantern);
  const pierLight = new THREE.PointLight(0xffb44c, 7.5, 13, 1.8);
  pierLight.position.set(-0.42, 2.45, -2.6);
  pierGroup.add(pierLight);

  // =========================================================================
  // TRUE BRANCH-BY-BRANCH 3D NORWEGIAN SPRUCE HERO CHRISTMAS TREE (ZERO CONES!)
  // =========================================================================
  const treeGroup = new THREE.Group();
  treeGroup.position.y = 0.75;
  scene.add(treeGroup);
  world.treeGroup = treeGroup;

  // Tapering central woody trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.56, 10.6, 14),
    new THREE.MeshStandardMaterial({ map: woodTex.map, normalMap: woodTex.normalMap, color: 0x362114, roughness: 0.94 })
  );
  trunk.position.y = 5.3;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  // Dark dense interior needle shadow core (prevents seeing gaps right through center trunk)
  const coreShadow = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 9.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x05160f, roughness: 0.96 })
  );
  coreShadow.position.y = 5.85;
  treeGroup.add(coreShadow);

  // 980 Sculpted Curved Alpha-Cutout 3D Spruce Bough Fronds radiating outward & drooping naturally!
  const boughGeo = createCurvedBoughCardGeo();
  const boughMat = new THREE.MeshStandardMaterial({
    map: branchTex.map,
    normalMap: branchTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    alphaTest: 0.26,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const heroBranchCount = 980;
  const heroBranches = new THREE.InstancedMesh(boughGeo, boughMat, heroBranchCount);
  heroBranches.castShadow = true;
  heroBranches.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < heroBranchCount; i++) {
    const hNorm = Math.pow(i / heroBranchCount, 0.82); // Denser luscious lower & middle skirt
    const y = 0.95 + hNorm * 10.35 + (Math.random() - 0.5) * 0.25;
    const maxR = THREE.MathUtils.lerp(4.05, 0.45, Math.pow(hNorm, 0.93));
    const ang = i * 2.39996 + (Math.random() - 0.5) * 0.28;

    // Slight radial offset from trunk + lush length & width scaling
    const stemOffset = maxR * (0.12 + Math.random() * 0.22);
    const len = maxR * (0.78 + Math.random() * 0.28);
    const width = len * (0.62 + Math.random() * 0.25);

    dummy.position.set(Math.cos(ang) * stemOffset, y, Math.sin(ang) * stemOffset);
    // Point outward along `ang`, pitch slightly downward at base & upward near crown!
    const pitch = THREE.MathUtils.lerp(-0.28, 0.34, hNorm) + (Math.random() - 0.5) * 0.22;
    const roll = (Math.random() - 0.5) * 0.45;
    dummy.rotation.set(0, -ang + Math.PI / 2, 0);
    dummy.rotateX(pitch);
    dummy.rotateZ(roll);
    dummy.scale.set(width, 1.0, len);
    dummy.updateMatrix();
    heroBranches.setMatrixAt(i, dummy.matrix);
  }
  treeGroup.add(heroBranches);

  // Draped Beaded Gold Garland Swags looping organically around the outer spruce branches
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xffd570,
    emissive: 0x6b4205,
    emissiveIntensity: 0.42,
    metalness: 0.94,
    roughness: 0.18,
  });
  for (let g = 0; g < 2; g++) {
    const pts = [];
    const steps = 140;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const ang = g * Math.PI + u * Math.PI * 2 * 6.2;
      const swagSag = Math.abs(Math.sin(ang * 3.5)) * 0.24 * (1.0 - u * 0.5);
      const rad = THREE.MathUtils.lerp(3.92, 0.42, Math.pow(u, 0.93)) + 0.08;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, 1.3 + u * 9.8 - swagSag, Math.sin(ang) * rad));
    }
    treeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.034, 7, false), garlandMat));
  }

  // 122 Glass & Metallic Christmas Baubles tucked naturally among the pine branches
  const baubleMats = [
    new THREE.MeshPhysicalMaterial({ color: 0xb8132c, roughness: 0.1, metalness: 0.45, clearcoat: 1.0 }),
    new THREE.MeshStandardMaterial({ color: 0xf4c55c, roughness: 0.15, metalness: 0.96 }),
    new THREE.MeshPhysicalMaterial({ color: 0xdce8f8, roughness: 0.08, metalness: 0.85, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: 0x0f5c42, roughness: 0.14, metalness: 0.55, clearcoat: 1.0 }),
  ];
  const baubleGeo = new THREE.SphereGeometry(0.145, 20, 20);
  const dropGeo = new THREE.OctahedronGeometry(0.13, 0);
  const capGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.055, 8);

  for (let i = 0; i < 122; i++) {
    const t = 0.05 + (i / 122) * 0.88;
    const y = 1.3 + t * 9.6 + (Math.random() - 0.5) * 0.22;
    const r = THREE.MathUtils.lerp(3.78, 0.46, Math.pow(t, 0.93)) + (Math.random() - 0.5) * 0.16;
    const ang = i * 2.39996 + (Math.random() - 0.5) * 0.15;

    const orn = new THREE.Group();
    const isDrop = i % 5 === 0;
    const ball = new THREE.Mesh(isDrop ? dropGeo : baubleGeo, baubleMats[i % baubleMats.length]);
    if (isDrop) ball.scale.set(0.75, 1.85, 0.75);
    orn.add(ball);

    const cap = new THREE.Mesh(capGeo, garlandMat);
    cap.position.y = isDrop ? 0.23 : 0.15;
    orn.add(cap);

    const sc = (0.76 + Math.random() * 0.48) * THREE.MathUtils.lerp(1.12, 0.65, t);
    orn.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    orn.scale.setScalar(sc);
    treeGroup.add(orn);
  }

  // 4,600 Warm Filament LED Bulbs nestled into the branch tips + 1,000 subtle floating golden motes
  const bulbCount = 5600;
  const tlPos = new Float32Array(bulbCount * 3);
  const tlHeight = new Float32Array(bulbCount);
  const tlSize = new Float32Array(bulbCount);
  const tlPhase = new Float32Array(bulbCount);
  const tlKind = new Float32Array(bulbCount);

  for (let i = 0; i < bulbCount; i++) {
    const isMote = i >= 4600;
    const hNorm = Math.pow(Math.random(), isMote ? 0.9 : 0.74);
    const y = 1.05 + hNorm * 10.2;
    const baseR = THREE.MathUtils.lerp(3.92, 0.28, Math.pow(hNorm, 0.93));
    const wireAng = hNorm * Math.PI * 24.0 + (i % 3) * ((Math.PI * 2) / 3);
    const ang = isMote ? Math.random() * Math.PI * 2 : wireAng + (Math.random() - 0.5) * 0.55;
    const r = isMote ? baseR * (1.1 + Math.random() * 0.44) : baseR * (0.84 + Math.random() * 0.22);

    tlPos[i * 3] = Math.cos(ang) * r;
    tlPos[i * 3 + 1] = y;
    tlPos[i * 3 + 2] = Math.sin(ang) * r;
    tlHeight[i] = hNorm;
    tlSize[i] = isMote ? 0.42 + Math.random() * 0.82 : 0.55 + Math.pow(Math.random(), 2.2) * 1.1;
    tlPhase[i] = Math.random();
    tlKind[i] = isMote ? 1.0 : 0.0;
  }

  const tlGeo = new THREE.BufferGeometry();
  tlGeo.setAttribute('position', new THREE.BufferAttribute(tlPos, 3));
  tlGeo.setAttribute('aHeight', new THREE.BufferAttribute(tlHeight, 1));
  tlGeo.setAttribute('aSize', new THREE.BufferAttribute(tlSize, 1));
  tlGeo.setAttribute('aPhase', new THREE.BufferAttribute(tlPhase, 1));
  tlGeo.setAttribute('aKind', new THREE.BufferAttribute(tlKind, 1));

  const treeLightsMat = new THREE.ShaderMaterial({
    vertexShader: treeLightsVertexShader,
    fragmentShader: treeLightsFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAccentColor: { value: THEMES.gold.accentLight.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.treeLightsMat = treeLightsMat;
  world.uniforms.push(treeLightsMat.uniforms);
  treeGroup.add(new THREE.Points(tlGeo, treeLightsMat));

  // Sculpted Golden Bethlehem Star Topper + Subtle Volumetric God-Ray
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 11.75, 0);
  treeGroup.add(starGroup);
  world.starGroup = starGroup;

  const starMeshMat = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffcb56,
    emissiveIntensity: 2.2,
    metalness: 0.96,
    roughness: 0.1,
  });
  world.starMeshMat = starMeshMat;

  [[0.2, 1.75, 0.2], [1.45, 0.2, 0.2], [0.2, 0.2, 1.45], [0.82, 0.82, 0.82]].forEach(([sx, sy, sz], i) => {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMeshMat);
    sp.scale.set(sx, sy, sz);
    if (i === 3) sp.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    starGroup.add(sp);
  });

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, color: 0xffe49c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78 })
  );
  starHalo.scale.set(5.0, 5.0, 1);
  starGroup.add(starHalo);

  const godRayMat = new THREE.ShaderMaterial({
    vertexShader: godRayVertexShader,
    fragmentShader: godRayFragmentShader,
    uniforms: { uTime: { value: 0 }, uRayColor: { value: THEMES.gold.starColor.clone() } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  world.godRayMat = godRayMat;
  world.uniforms.push(godRayMat.uniforms);
  const rayCone = new THREE.Mesh(new THREE.ConeGeometry(7.5, 13.6, 48, 1, true), godRayMat);
  rayCone.position.set(0, 4.9, 0);
  treeGroup.add(rayCone);

  // --- SWISS ALPINE TIMBER CHALETS WITH SHUTTERS, FIREWOOD & WISPY CHIMNEY SMOKE ---
  [
    { x: -16.2, z: -13.2, rot: 0.62, scale: 1.08 },
    { x: 17.8, z: -12.6, rot: -0.74, scale: 0.98 },
  ].forEach((spec) => {
    const chalet = buildAlpineChalet({ woodTex, stoneTex, snowTex, windowTex, branchTex, haloTex });
    const cy = Math.max(terrainHeight(spec.x, spec.z), 0.1);
    chalet.position.set(spec.x, cy - 0.1, spec.z);
    chalet.rotation.y = spec.rot;
    chalet.scale.setScalar(spec.scale);
    scene.add(chalet);

    for (let s = 0; s < 16; s++) {
      const puff = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: mistTex, color: 0xd8e6fa, transparent: true, opacity: 0.28, depthWrite: false })
      );
      puff.userData = {
        age: Math.random(),
        speed: 0.11 + Math.random() * 0.06,
        driftX: (Math.random() - 0.5) * 0.55,
        originX: 1.48,
        originY: 6.18,
        originZ: -0.75,
      };
      chalet.add(puff);
      world.chimneySmoke.push(puff);
    }
  });

  // =========================================================================
  // TRUE BRANCH-CLUSTERED ALPINE SPRUCE FOREST (2,900+ RAGGED BRANCH FRONDS — ZERO CONES!)
  // =========================================================================
  const maxForestTrees = 110;
  const frondsPerTree = 38;
  const fTrunkGeo = new THREE.CylinderGeometry(0.06, 0.24, 5.4, 7);
  const fBarkMat = new THREE.MeshStandardMaterial({ color: 0x2a190e, roughness: 0.94 });

  const fTrunks = new THREE.InstancedMesh(fTrunkGeo, fBarkMat, maxForestTrees);
  const fBranches = new THREE.InstancedMesh(boughGeo, boughMat, maxForestTrees * frondsPerTree);

  let placedTrees = 0;
  let frondIdx = 0;
  let tries = 0;
  while (placedTrees < maxForestTrees && tries < 900) {
    tries++;
    const ang = Math.random() * Math.PI * 2;
    const rad = 20.5 + Math.random() * 29.0;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    if (fz > 5 && Math.abs(fx) < 12) continue;
    if (Math.hypot(fx + 16.2, fz + 13.2) < 6.8) continue;
    if (Math.hypot(fx - 17.8, fz + 12.6) < 6.8) continue;
    if (Math.hypot(fx - 11.5, fz - 7.6) < 5.5) continue;

    const fy = terrainHeight(fx, fz);
    if (fy > 9.5) continue;
    const treeScale = 0.85 + Math.random() * 1.45;
    const baseRot = Math.random() * Math.PI * 2;

    dummy.position.set(fx, fy + 2.6 * treeScale, fz);
    dummy.rotation.set(0, baseRot, 0);
    dummy.scale.setScalar(treeScale);
    dummy.updateMatrix();
    fTrunks.setMatrixAt(placedTrees, dummy.matrix);

    // Populate 38 spiraling curved spruce fronds lushly from lower skirt to crown!
    for (let f = 0; f < frondsPerTree; f++) {
      const hNorm = Math.pow(f / frondsPerTree, 0.82);
      const bY = fy + (0.45 + hNorm * 5.25) * treeScale;
      const bAng = baseRot + f * 2.39996 + (Math.random() - 0.5) * 0.25;
      const bLen = THREE.MathUtils.lerp(2.35, 0.34, hNorm) * treeScale * (0.85 + Math.random() * 0.3);
      const bWid = bLen * (0.76 + Math.random() * 0.24);

      dummy.position.set(fx, bY, fz);
      dummy.rotation.set(0, -bAng + Math.PI / 2, 0);
      dummy.rotateX(THREE.MathUtils.lerp(-0.26, 0.36, hNorm));
      dummy.rotateZ((Math.random() - 0.5) * 0.32);
      dummy.scale.set(bWid, treeScale, bLen);
      dummy.updateMatrix();
      fBranches.setMatrixAt(frondIdx++, dummy.matrix);
    }
    placedTrees++;
  }
  fTrunks.count = placedTrees;
  fBranches.count = frondIdx;
  scene.add(fTrunks, fBranches);

  // --- DRIFTING ALPINE VALLEY MIST CLOUDS ---
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const rad = 28 + Math.random() * 14;
    const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.32 }));
    mist.position.set(Math.cos(ang) * rad, 3.4 + Math.random() * 3.0, Math.sin(ang) * rad);
    mist.scale.set(25 + Math.random() * 14, 10 + Math.random() * 5, 1);
    mist.userData = { baseX: mist.position.x, phase: Math.random() * Math.PI * 2 };
    scene.add(mist);
    world.mistClouds.push(mist);
  }

  // --- LUXURY WOVEN-FABRIC 3D GIFT BOXES WITH TRUE NORMAL MAPS ---
  const giftSpecs = [
    { x: -2.65, z: 2.35, w: 1.02, h: 0.8, d: 1.02, rot: 0.35, box: 0x8f1028, ribbon: 0xeec463, id: 0 },
    { x: 2.45, z: 2.55, w: 0.86, h: 1.02, d: 0.86, rot: -0.42, box: 0x0d3b32, ribbon: 0xeec463, id: 1 },
    { x: 0.1, z: 3.35, w: 1.22, h: 0.72, d: 0.9, rot: 0.12, box: 0x152752, ribbon: 0xf4e4c1, id: 2 },
    { x: -3.25, z: 0.7, w: 0.82, h: 0.82, d: 0.82, rot: 0.72, box: 0x611234, ribbon: 0xf5d98e, id: 3 },
    { x: 3.18, z: 0.75, w: 0.96, h: 0.68, d: 0.96, rot: -0.22, box: 0xb07718, ribbon: 0x800f24, id: 4 },
    { x: -1.18, z: 3.42, w: 0.68, h: 0.6, d: 0.68, rot: -0.56, box: 0x3f184d, ribbon: 0xf5d47a, id: 5 },
  ];

  giftSpecs.forEach((g) => {
    const giftGroup = new THREE.Group();
    const dist = Math.hypot(g.x, g.z);
    const baseY = (dist < 4.1 ? 0.74 : 0.38) + g.h * 0.5;
    giftGroup.position.set(g.x, baseY, g.z);
    giftGroup.rotation.y = g.rot;

    const boxMat = new THREE.MeshStandardMaterial({
      color: g.box,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.64,
      metalness: 0.1,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: g.ribbon, roughness: 0.22, metalness: 0.8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(g.w * 1.05, g.h * 0.22, g.d * 1.05), boxMat);
    lid.position.y = g.h * 0.44;
    lid.castShadow = true;
    lid.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(lid);

    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 1.07, g.h * 1.04, g.d * 0.14), ribbonMat);
    rib1.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib1);

    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 0.14, g.h * 1.04, g.d * 1.07), ribbonMat);
    rib2.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib2);

    const bowGeo = new THREE.TorusGeometry(0.15, 0.038, 10, 22);
    const bow1 = new THREE.Mesh(bowGeo, ribbonMat);
    bow1.position.set(-0.1, g.h * 0.62, 0);
    bow1.rotation.set(0.3, 0.3, 0.6);
    giftGroup.add(bow1);

    const bow2 = new THREE.Mesh(bowGeo, ribbonMat);
    bow2.position.set(0.1, g.h * 0.62, 0);
    bow2.rotation.set(0.3, -0.3, -0.6);
    giftGroup.add(bow2);

    giftGroup.userData = { baseY, phase: Math.random() * Math.PI * 2, hoverAmount: 0, giftId: g.id };
    scene.add(giftGroup);
    world.gifts.push(giftGroup);
  });

  // --- COMET & PERIODIC SHOOTING STARS ---
  const cometGroup = new THREE.Group();
  cometGroup.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), new THREE.MeshBasicMaterial({ color: 0xfff5dc })));
  const cometHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, color: 0xffd778, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.72 })
  );
  cometHalo.scale.set(4.0, 2.5, 1);
  cometGroup.add(cometHalo);
  scene.add(cometGroup);
  world.cometGroup = cometGroup;

  for (let m = 0; m < 3; m++) {
    const meteorGeo = new THREE.CylinderGeometry(0.008, 0.065, 6.2, 6);
    meteorGeo.rotateZ(Math.PI / 2);
    const meteor = new THREE.Mesh(
      meteorGeo,
      new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    meteor.userData = { timer: m * 4.2 + 2.2, duration: 1.35, startPos: new THREE.Vector3(), vel: new THREE.Vector3() };
    scene.add(meteor);
    world.shootingStars.push(meteor);
  }

  // --- PHYSICALLY LIT NORMAL-BLENDING PHOTOGRAPHIC SNOWFALL (ZERO NEON BLOBS!) ---
  const snowCount = 3400;
  const snowPos = new Float32Array(snowCount * 3);
  const snowScale = new Float32Array(snowCount);
  const snowRand = new Float32Array(snowCount);
  const bounds = new THREE.Vector3(64, 38, 64);

  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * bounds.x;
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * bounds.y;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * bounds.z;
    snowScale[i] = 0.45 + Math.pow(Math.random(), 2.3) * 1.55;
    snowRand[i] = Math.random();
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('aScale', new THREE.BufferAttribute(snowScale, 1));
  snowGeo.setAttribute('aRandom', new THREE.BufferAttribute(snowRand, 1));

  const snowMat = new THREE.ShaderMaterial({
    vertexShader: snowVertexShader,
    fragmentShader: snowFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uFallSpeed: { value: 1.3 },
      uWindStrength: { value: 0.36 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uBounds: { value: bounds },
      uSnowTint: { value: THEMES.gold.snowTint.clone() },
      uWarmColor: { value: THEMES.gold.primaryLight.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  world.snowMat = snowMat;
  world.uniforms.push(snowMat.uniforms);
  scene.add(new THREE.Points(snowGeo, snowMat));

  // --- PARTICLE POOL FOR FIREWORKS, MOUSE WAND & MAGIC BURSTS ---
  const maxBurstParticles = 3600;
  const bPos = new Float32Array(maxBurstParticles * 3);
  const bVel = new Float32Array(maxBurstParticles * 3);
  const bColor = new Float32Array(maxBurstParticles * 3);
  const bSize = new Float32Array(maxBurstParticles);
  const bAlpha = new Float32Array(maxBurstParticles);
  const bLife = new Float32Array(maxBurstParticles);
  const bMaxLife = new Float32Array(maxBurstParticles);
  const bGrav = new Float32Array(maxBurstParticles);

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(bColor, 3));
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  burstGeo.setAttribute('aAlpha', new THREE.BufferAttribute(bAlpha, 1));

  const burstMat = new THREE.ShaderMaterial({
    vertexShader: burstParticleVertexShader,
    fragmentShader: burstParticleFragmentShader,
    uniforms: { uPixelRatio: { value: pixelRatio } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);

  let nextParticleIndex = 0;

  function spawnBurst(origin, count, speedRange, colors, gravityScale = 1.0, sizeScale = 1.0, lifeRange = [1.1, 2.2]) {
    for (let i = 0; i < count; i++) {
      const idx = nextParticleIndex;
      nextParticleIndex = (nextParticleIndex + 1) % maxBurstParticles;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);

      bPos[idx * 3] = origin.x;
      bPos[idx * 3 + 1] = origin.y;
      bPos[idx * 3 + 2] = origin.z;

      bVel[idx * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      bVel[idx * 3 + 1] = Math.cos(phi) * speed + (gravityScale < 0.4 ? 0.5 : 0.35);
      bVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = colors[Math.floor(Math.random() * colors.length)];
      bColor[idx * 3] = c.r;
      bColor[idx * 3 + 1] = c.g;
      bColor[idx * 3 + 2] = c.b;

      bSize[idx] = (0.95 + Math.random() * 1.65) * sizeScale;
      bLife[idx] = 0;
      bMaxLife[idx] = lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0]);
      bGrav[idx] = gravityScale;
      bAlpha[idx] = 1.0;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.aColor.needsUpdate = true;
    burstGeo.attributes.aSize.needsUpdate = true;
    burstGeo.attributes.aAlpha.needsUpdate = true;
  }

  function updateBurstParticles(dt) {
    let anyActive = false;
    for (let i = 0; i < maxBurstParticles; i++) {
      if (bAlpha[i] <= 0.001) continue;
      anyActive = true;
      bLife[i] += dt;
      const progress = bLife[i] / bMaxLife[i];
      if (progress >= 1.0) {
        bAlpha[i] = 0;
        continue;
      }
      bVel[i * 3] *= 1 - dt * 1.1;
      bVel[i * 3 + 1] = bVel[i * 3 + 1] * (1 - dt * 1.05) - dt * 2.6 * bGrav[i];
      bVel[i * 3 + 2] *= 1 - dt * 1.1;

      bPos[i * 3] += bVel[i * 3] * dt;
      bPos[i * 3 + 1] += bVel[i * 3 + 1] * dt;
      bPos[i * 3 + 2] += bVel[i * 3 + 2] * dt;
      bAlpha[i] = Math.pow(1.0 - progress, 1.5);
    }
    if (anyActive) {
      burstGeo.attributes.position.needsUpdate = true;
      burstGeo.attributes.aAlpha.needsUpdate = true;
    }
  }

  const shockGeo = new THREE.RingGeometry(0.16, 0.25, 48);
  function spawnShockwave(origin, color = 0xffe082, lookAtCam = null) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(shockGeo, mat);
    ring.position.copy(origin);
    if (lookAtCam) ring.lookAt(lookAtCam);
    else ring.rotation.x = -Math.PI / 2;
    ring.userData = { age: 0, maxAge: 0.9 };
    scene.add(ring);
    world.shockwaves.push(ring);
  }

  // --- FLOATING 3D PAPER SKY LANTERNS ---
  const lanternBodyGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.56, 12);
  const lanternMatBase = new THREE.MeshStandardMaterial({
    color: 0xffd275,
    emissive: 0xff922b,
    emissiveIntensity: 2.1,
    roughness: 0.45,
    transparent: true,
    opacity: 0.94,
  });

  function spawnWishLantern(wishText = '', customColor = null) {
    const group = new THREE.Group();
    const mat = lanternMatBase.clone();
    if (customColor) {
      mat.color.set(customColor);
      mat.emissive.set(customColor);
    }
    group.add(new THREE.Mesh(lanternBodyGeo, mat));

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: customColor || 0xffb84d,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    glow.scale.set(2.0, 2.0, 1);
    group.add(glow);

    const startAngle = Math.random() * Math.PI * 2;
    const startRadius = 3.6 + Math.random() * 6.5;
    group.position.set(Math.cos(startAngle) * startRadius, 2.2 + Math.random() * 1.4, Math.sin(startAngle) * startRadius);
    group.userData = {
      wishText,
      riseSpeed: 0.62 + Math.random() * 0.42,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.52 + Math.random() * 0.52,
      baseX: group.position.x,
      baseZ: group.position.z,
      maxY: 22 + Math.random() * 14,
    };

    scene.add(group);
    world.lanterns.push(group);
    if (world.lanterns.length > 42) scene.remove(world.lanterns.shift());

    spawnBurst(group.position, 34, [0.8, 2.7], [new THREE.Color('#ffe082'), new THREE.Color('#ff9d47'), new THREE.Color('#ffffff')], 0.3, 0.88);
    return group;
  }

  for (let i = 0; i < 10; i++) {
    const l = spawnWishLantern('');
    l.position.y = 9.5 + Math.random() * 16;
    l.position.x = (Math.random() - 0.5) * 34;
    l.position.z = -8 - Math.random() * 24;
    l.userData.baseX = l.position.x;
    l.userData.baseZ = l.position.z;
  }

  world.spawnBurst = spawnBurst;
  world.updateBurstParticles = updateBurstParticles;
  world.spawnWishLantern = spawnWishLantern;
  world.spawnShockwave = spawnShockwave;

  return world;
}
