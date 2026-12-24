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
  createSnowTextures,
  createCobblestoneTextures,
  createWoodLogTextures,
  createStoneChimneyTextures,
  createPineNeedleTextures,
  createWarmWindowTexture,
  createMoonTexture,
  createFabricBumpTexture,
} from './textures.js';

export const THEMES = {
  gold: {
    id: 'gold',
    name: 'Hoàng Kim Đế Vương',
    zenith: new THREE.Color('#020612'),
    horizon: new THREE.Color('#0c1b36'),
    fog: new THREE.Color('#0a162b'),
    auroraA: new THREE.Color('#18d99a'),
    auroraB: new THREE.Color('#447fff'),
    auroraC: new THREE.Color('#8e52f5'),
    primaryLight: new THREE.Color('#ffd074'),
    accentLight: new THREE.Color('#ff5a52'),
    starColor: new THREE.Color('#ffe8a8'),
    snowTint: new THREE.Color('#e6f2ff'),
    ambientColor: new THREE.Color('#3b5a94'),
  },
  aurora: {
    id: 'aurora',
    name: 'Bắc Cực Quang',
    zenith: new THREE.Color('#020b14'),
    horizon: new THREE.Color('#082436'),
    fog: new THREE.Color('#061b29'),
    auroraA: new THREE.Color('#1ef5b2'),
    auroraB: new THREE.Color('#00c8f5'),
    auroraC: new THREE.Color('#9552ff'),
    primaryLight: new THREE.Color('#66ffe8'),
    accentLight: new THREE.Color('#7ca8ff'),
    starColor: new THREE.Color('#c8fff7'),
    snowTint: new THREE.Color('#d2f8ff'),
    ambientColor: new THREE.Color('#286980'),
  },
  rose: {
    id: 'rose',
    name: 'Hồng Phấn Couture',
    zenith: new THREE.Color('#0c0514'),
    horizon: new THREE.Color('#261233'),
    fog: new THREE.Color('#1a0c26'),
    auroraA: new THREE.Color('#ff6eb4'),
    auroraB: new THREE.Color('#ffbd78'),
    auroraC: new THREE.Color('#9e54ff'),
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
    horizon: new THREE.Color('#0d2242'),
    fog: new THREE.Color('#08172e'),
    auroraA: new THREE.Color('#6ae0ff'),
    auroraB: new THREE.Color('#3a7aff'),
    auroraC: new THREE.Color('#dcf2ff'),
    primaryLight: new THREE.Color('#bce6ff'),
    accentLight: new THREE.Color('#80b2ff'),
    starColor: new THREE.Color('#eef9ff'),
    snowTint: new THREE.Color('#edf8ff'),
    ambientColor: new THREE.Color('#3e6ea8'),
  },
};

function alpineRidgedNoise(x, z) {
  const r1 = 1.0 - Math.abs(Math.sin(x * 0.072 + Math.cos(z * 0.068)));
  const r2 = 1.0 - Math.abs(Math.cos(x * 0.145 - z * 0.132 + 0.7));
  const r3 = 1.0 - Math.abs(Math.sin((x + z) * 0.24));
  const macro = 0.6 + 0.55 * Math.sin(x * 0.032 - z * 0.028);
  return (Math.pow(r1, 1.9) * 0.52 + Math.pow(r2, 2.1) * 0.34 + Math.pow(r3, 2.4) * 0.14) * macro;
}

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r < 17.5) return -0.58;
  const shoreRamp = THREE.MathUtils.smoothstep(r, 17.2, 29.0);
  const mountainRamp = THREE.MathUtils.smoothstep(r, 27.0, 64.0);
  const foothills = (Math.sin(x * 0.11) * Math.cos(z * 0.1) * 1.45 + 1.35) * shoreRamp;
  const peaks = alpineRidgedNoise(x, z) * 29.5 * mountainRamp;
  return -0.58 + foothills + peaks;
}

// Helper: build an organic ruffled spruce foliage tier with drooping irregular boughs
function createOrganicBoughGeometry(radius, height, radialSegs = 28, heightSegs = 6, seed = 0) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const radial = Math.hypot(vx, vz);
    const ang = Math.atan2(vz, vx);
    const normY = (vy + height * 0.5) / height; // 0 at bottom tip, 1 at top

    if (radial > 0.04) {
      // Multi-frequency bough fronds & natural gravity droop near outer branch tips
      const branchLobes =
        Math.sin(ang * 9.0 + seed) * 0.13 +
        Math.cos(ang * 15.0 - seed * 1.7) * 0.065 +
        Math.sin(ang * 23.0 + normY * 6.0) * 0.03;
      const tipWeight = 1.0 - normY;
      const rScale = 1.0 + branchLobes * (0.4 + 0.6 * tipWeight);
      const droop = -Math.pow(tipWeight, 1.5) * (0.22 + Math.max(0, branchLobes) * 0.9);
      pos.setXYZ(i, vx * rScale, vy + droop, vz * rScale);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// Helper: build an authentic architectural Swiss Alpine Timber Chalet
function buildAlpineChalet({ woodTex, stoneTex, snowTex, windowTex, pineTex }) {
  const chalet = new THREE.Group();

  const logMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.12,
    roughness: 0.85,
    metalness: 0.04,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: 0x26160d,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.88,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.92,
  });
  const roofSnowMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    bumpMap: snowTex.bumpMap,
    roughnessMap: snowTex.roughnessMap,
    bumpScale: 0.08,
    color: 0xc2d4ec,
    roughness: 0.72,
    metalness: 0.05,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissiveMap: windowTex,
    emissive: new THREE.Color('#ffbe66'),
    emissiveIntensity: 1.95,
    roughness: 0.15,
    metalness: 0.1,
  });

  // 1) Stone foundation plinth
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.75, 4.4), stoneMat);
  foundation.position.y = 0.375;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  chalet.add(foundation);

  // 2) Main timber-log walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.9, 2.55, 4.1), logMat);
  walls.position.y = 0.75 + 1.275;
  walls.castShadow = true;
  walls.receiveShadow = true;
  chalet.add(walls);

  // Corner vertical timber posts (authentic chalet joinery)
  [
    [-2.48, -2.08],
    [2.48, -2.08],
    [-2.48, 2.08],
    [2.48, 2.08],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.65, 0.24), darkTimberMat);
    post.position.set(px, 2.02, pz);
    chalet.add(post);
  });

  // 3) True triangular front & back gable walls
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.45, 0);
  gableShape.lineTo(2.45, 0);
  gableShape.lineTo(0, 2.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 4.1, bevelEnabled: false });
  gableGeo.translate(0, 0, -2.05);
  const gable = new THREE.Mesh(gableGeo, logMat);
  gable.position.y = 3.3;
  gable.castShadow = true;
  chalet.add(gable);

  // 4) Overhanging Pitched Gable Roof + Thick Organic Snow Blanket + Rafters
  const roofSlopeLen = 3.55;
  const roofAngle = Math.atan2(2.05, 2.45);
  const roofLength = 5.45; // generous front & back eaves overhang!

  [-1, 1].forEach((side) => {
    // Dark timber roof deck underside
    const deck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, 0.18, roofLength), darkTimberMat);
    deck.position.set(side * 1.38, 4.22, 0.15);
    deck.rotation.z = -side * roofAngle;
    deck.castShadow = true;
    chalet.add(deck);

    // Thick pillowy snow drift blanket resting atop roof slope
    const snowDeck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen + 0.14, 0.3, roofLength + 0.16), roofSnowMat);
    snowDeck.position.set(side * 1.42, 4.44, 0.15);
    snowDeck.rotation.z = -side * roofAngle;
    snowDeck.receiveShadow = true;
    chalet.add(snowDeck);
  });

  // Ridge snow beam capping the peak cleanly
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, roofLength + 0.16, 12), roofSnowMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 5.46, 0.15);
  chalet.add(ridge);

  // Delicate glistening icicles hanging along front eaves
  const icicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = -2.2; i <= 2.2; i += 0.38) {
    const icicleH = 0.22 + Math.random() * 0.34;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.035, icicleH, 5), icicleMat);
    icicle.rotation.x = Math.PI;
    const yAlongGable = 5.2 - Math.abs(i) * (2.05 / 2.45) - 0.12;
    icicle.position.set(i * 1.15, yAlongGable - icicleH * 0.5, 2.86);
    chalet.add(icicle);
  }

  // 5) Covered Front Wooden Porch with Timber Columns & Steps
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.35), darkTimberMat);
  porchFloor.position.set(0, 0.68, 2.65);
  chalet.add(porchFloor);

  [-1.35, 1.35].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.5, 8), darkTimberMat);
    col.position.set(px, 1.98, 3.15);
    chalet.add(col);
  });

  // 6) Recessed Warm 6-Pane Windows (Front + Attic Gable + Side)
  const addWindow = (w, h, x, y, z, rotY = 0) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), darkTimberMat);
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    chalet.add(frame);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
    const normalOffset = 0.07;
    glass.position.set(x + Math.sin(rotY) * normalOffset, y, z + Math.cos(rotY) * normalOffset);
    glass.rotation.y = rotY;
    chalet.add(glass);

    // Snow-dusted wooden sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.09, 0.22), roofSnowMat);
    sill.position.set(x + Math.sin(rotY) * 0.06, y - h * 0.5 - 0.07, z + Math.cos(rotY) * 0.06);
    sill.rotation.y = rotY;
    chalet.add(sill);
  };

  addWindow(0.95, 1.05, -1.45, 2.15, 2.06, 0);
  addWindow(0.95, 1.05, 1.45, 2.15, 2.06, 0);
  addWindow(0.85, 0.85, 0, 4.1, 2.06, 0); // Cozy upper attic window!
  addWindow(1.05, 1.05, 2.46, 2.15, 0.2, Math.PI / 2);
  addWindow(1.05, 1.05, -2.46, 2.15, 0.2, -Math.PI / 2);

  // Front oak door + evergreen Christmas wreath with red ribbon!
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.82, 0.12), darkTimberMat);
  door.position.set(0, 1.7, 2.05);
  chalet.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.075, 8, 20),
    new THREE.MeshStandardMaterial({ map: pineTex.map, color: 0x165239, roughness: 0.78 })
  );
  wreath.position.set(0, 1.98, 2.14);
  chalet.add(wreath);

  // Hanging porch lantern casting warm amber light
  const porchBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe29a })
  );
  porchBulb.position.set(0, 3.05, 2.65);
  chalet.add(porchBulb);

  const porchLight = new THREE.PointLight(0xffaa44, 11, 18, 1.75);
  porchLight.position.set(0, 2.4, 3.1);
  chalet.add(porchLight);

  // 7) Stacked River-Stone Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.5, 0.82), stoneMat);
  chimney.position.set(1.48, 4.75, -0.75);
  chimney.castShadow = true;
  chalet.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 0.96), roofSnowMat);
  chimneyCap.position.set(1.48, 6.02, -0.75);
  chalet.add(chimneyCap);

  return chalet;
}

export function createWorld(scene, pixelRatio) {
  // Synthesize high-res Procedural PBR Textures once
  const snowTex = createSnowTextures();
  const cobbleTex = createCobblestoneTextures();
  const woodTex = createWoodLogTextures();
  const stoneTex = createStoneChimneyTextures();
  const pineTex = createPineNeedleTextures();
  const windowTex = createWarmWindowTexture();
  const moonTex = createMoonTexture();
  const fabricBump = createFabricBumpTexture();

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

  // --- PHOTOREALISTIC DEEP ARCTIC NIGHT SKY DOME ---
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
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(185, 32, 24), skyMat));

  // --- PHOTOGRAPHIC MOONLIGHT + WARM TREE LIGHTING RIG ---
  const hemiLight = new THREE.HemisphereLight(0x4164a3, 0x0d1629, 0.62);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const keyLight = new THREE.DirectionalLight(0xb8d4ff, 1.05);
  keyLight.position.set(-22, 32, 22);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 28;
  keyLight.shadow.camera.bottom = -28;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);
  world.keyLight = keyLight;

  const rimLight = new THREE.DirectionalLight(0x30b8e6, 0.45);
  rimLight.position.set(24, 18, -32);
  scene.add(rimLight);
  world.rimLight = rimLight;

  const treeGlowLight = new THREE.PointLight(0xffb852, 16.5, 24, 1.65);
  treeGlowLight.position.set(0, 4.5, 0);
  scene.add(treeGlowLight);
  world.treeGlowLight = treeGlowLight;

  const starLight = new THREE.PointLight(0xffe49e, 11.5, 22, 1.6);
  starLight.position.set(0, 12.6, 0);
  scene.add(starLight);
  world.starLight = starLight;

  // Soft radial glow sprite texture
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d');
  const grad = hctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 246, 220, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 212, 138, 0.36)');
  grad.addColorStop(0.65, 'rgba(130, 185, 255, 0.1)');
  grad.addColorStop(1, 'rgba(80, 130, 255, 0.0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);

  // Soft drifting alpine valley mist texture
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 256;
  mistCanvas.height = 256;
  const mctx = mistCanvas.getContext('2d');
  const mGrad = mctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  mGrad.addColorStop(0, 'rgba(155, 192, 238, 0.22)');
  mGrad.addColorStop(0.55, 'rgba(110, 152, 212, 0.08)');
  mGrad.addColorStop(1, 'rgba(80, 120, 180, 0.0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 256, 256);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  // --- NATURAL STARFIELD (3,000 crisp stars) ---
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
    const r = 90 + Math.random() * 65;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSize[i] = 0.65 + Math.pow(Math.random(), 2.9) * 3.1;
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

  // --- PHOTOREALISTIC FULL MOON WITH LUNAR CRATERS ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-36, 36, -70);
  moonGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 36, 36),
      new THREE.MeshBasicMaterial({ map: moonTex })
    )
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xd9eaff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  moonHalo.scale.set(32, 32, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // --- SWEEPING VOLUMETRIC AURORA BOREALIS CURTAINS ---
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
    const auroraGeo = new THREE.PlaneGeometry(122 - i * 14, 26 + i * 3, 110, 14);
    const pos = auroraGeo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j);
      pos.setZ(j, pos.getZ(j) - Math.pow(x * 0.032, 2) * 8.5);
    }
    auroraGeo.computeVertexNormals();
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set((i - 1.5) * 10, 29 + i * 4.2, -52 - i * 10);
    aurora.rotation.y = (i - 1.5) * 0.28;
    aurora.rotation.x = 0.16;
    scene.add(aurora);
  }

  // --- HIGH-RES 360° RIDGED ALPINE MOUNTAIN RANGE WITH MICRO-SPARKLE SNOW PBR ---
  const terrainGeo = new THREE.PlaneGeometry(185, 185, 200, 200);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const snowShore = new THREE.Color('#8ea8cc');
  const graniteRock = new THREE.Color('#1a263f');
  const peakWhite = new THREE.Color('#bfd6f2');

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = terrainHeight(x, z);
    tPos.setY(i, y);

    // Realistic steep-cliff exposed granite vs snow-packed gullies & peaks
    const cliffFactor = THREE.MathUtils.smoothstep(y, 2.2, 11.0);
    const summitSnow = THREE.MathUtils.smoothstep(y, 9.5, 21.0);
    const col = snowShore.clone().lerp(graniteRock, cliffFactor * 0.68).lerp(peakWhite, summitSnow * 0.85);
    tColors[i * 3] = col.r;
    tColors[i * 3 + 1] = col.g;
    tColors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: snowTex.map,
    bumpMap: snowTex.bumpMap,
    roughnessMap: snowTex.roughnessMap,
    bumpScale: 0.14,
    roughness: 0.88,
    metalness: 0.05,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- REAL-TIME PLANAR MIRROR REFLECTOR LAKE + FROSTED BLACK-ICE GLAZE ---
  const lakeReflectorGeo = new THREE.CircleGeometry(22.2, 64);
  const lakeReflector = new Reflector(lakeReflectorGeo, {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x627ba6,
  });
  lakeReflector.rotation.x = -Math.PI / 2;
  lakeReflector.position.y = 0.0;
  scene.add(lakeReflector);

  // Organic semi-transparent frosted ice & snow-scratched surface sitting just above the mirror reflection!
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
  const iceGlaze = new THREE.Mesh(new THREE.CircleGeometry(23.5, 96), iceGlazeMat);
  iceGlaze.rotation.x = -Math.PI / 2;
  iceGlaze.position.y = 0.03;
  scene.add(iceGlaze);

  // --- HAND-LAID EUROPEAN COBBLESTONE WINTER PLAZA & VICTORIAN STREETLAMPS ---
  const plazaGroup = new THREE.Group();
  scene.add(plazaGroup);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex.map,
    bumpMap: cobbleTex.bumpMap,
    bumpScale: 0.1,
    roughness: 0.76,
    metalness: 0.08,
  });
  const graniteCurbMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.08,
    color: 0x8ea4c2,
    roughness: 0.72,
  });
  const snowDriftMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    bumpMap: snowTex.bumpMap,
    roughnessMap: snowTex.roughnessMap,
    bumpScale: 0.08,
    color: 0xbcd0ea,
    roughness: 0.75,
  });

  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.85, 0.32, 64), graniteCurbMat);
  plazaBase.position.y = 0.16;
  plazaBase.receiveShadow = true;
  plazaGroup.add(plazaBase);

  const plazaTop = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.08, 64), cobbleMat);
  plazaTop.position.y = 0.34;
  plazaTop.receiveShadow = true;
  plazaGroup.add(plazaTop);

  // Inner circular raised stone planter around tree trunk
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.45, 0.3, 48), graniteCurbMat);
  planter.position.y = 0.52;
  planter.receiveShadow = true;
  plazaGroup.add(planter);

  // Snow blanket piled softly at the base of the spruce
  const treeSnowMound = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.15, 0.16, 48), snowDriftMat);
  treeSnowMound.position.y = 0.69;
  treeSnowMound.receiveShadow = true;
  plazaGroup.add(treeSnowMound);

  // 4 Ornate Wrought-Iron Victorian Gas Streetlamps framing the cobblestone plaza
  const wroughtIronMat = new THREE.MeshStandardMaterial({ color: 0x161c26, metalness: 0.85, roughness: 0.32 });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffebc2,
    emissive: 0xffb84d,
    emissiveIntensity: 2.6,
    roughness: 0.12,
  });

  const lampAngles = [0.68, 2.46, 3.82, 5.6];
  lampAngles.forEach((ang, idx) => {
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

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), wroughtIronMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 3.58;
    lamp.add(collar);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.48, 6), lanternGlassMat);
    glass.position.y = 3.92;
    lamp.add(glass);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), wroughtIronMat);
    roof.position.y = 4.28;
    lamp.add(roof);

    // Subtle warm halo & actual PointLight on front lamps for realistic pools on cobblestones
    const lHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, color: 0xffc66e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 })
    );
    lHalo.scale.set(2.2, 2.2, 1);
    lHalo.position.y = 3.92;
    lamp.add(lHalo);

    if (idx < 2) {
      const pLight = new THREE.PointLight(0xffb552, 6.5, 13, 1.9);
      pLight.position.y = 3.85;
      lamp.add(pLight);
    }

    plazaGroup.add(lamp);
  });

  // =========================================================================
  // PHOTOREALISTIC MONUMENTAL NORWEGIAN SPRUCE CHRISTMAS TREE (12.5m)
  // =========================================================================
  const treeGroup = new THREE.Group();
  treeGroup.position.y = 0.75;
  scene.add(treeGroup);
  world.treeGroup = treeGroup;

  // Real dark bark trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.56, 2.4, 14),
    new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.14, color: 0x3b2618, roughness: 0.94 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  // 11 Lush, Dense, Ruffled Organic Spruce Bough Tiers with Pine-Needle PBR + Frosted Tips
  const spruceMat = new THREE.MeshStandardMaterial({
    map: pineTex.map,
    bumpMap: pineTex.bumpMap,
    bumpScale: 0.16,
    roughness: 0.84,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const tierCount = 11;
  for (let t = 0; t < tierCount; t++) {
    const progress = t / (tierCount - 1);
    const y = 1.85 + progress * 8.65;
    const radius = THREE.MathUtils.lerp(3.85, 0.42, Math.pow(progress, 0.94));
    const height = THREE.MathUtils.lerp(2.55, 1.05, progress);

    const boughGeo = createOrganicBoughGeometry(radius, height, 30, 6, t * 2.17);
    const boughMesh = new THREE.Mesh(boughGeo, spruceMat);
    boughMesh.position.y = y;
    boughMesh.rotation.y = t * 0.62;
    boughMesh.castShadow = true;
    boughMesh.receiveShadow = true;
    treeGroup.add(boughMesh);
  }

  // Real Draped Beaded Gold Garland Swags looping organically around the spruce boughs
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xffd570,
    emissive: 0x704605,
    emissiveIntensity: 0.45,
    metalness: 0.94,
    roughness: 0.18,
  });
  for (let g = 0; g < 2; g++) {
    const pts = [];
    const steps = 140;
    const turns = 6.2;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const ang = g * Math.PI + u * Math.PI * 2 * turns;
      // Natural catenary sag between boughs
      const swagSag = Math.abs(Math.sin(ang * 3.5)) * 0.22 * (1.0 - u * 0.5);
      const rad = THREE.MathUtils.lerp(3.82, 0.38, Math.pow(u, 0.93)) + 0.08;
      const y = 1.25 + u * 9.85 - swagSag;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.036, 7, false), garlandMat);
    treeGroup.add(tube);
  }

  // 116 Realistic Glass & Metallic Christmas Baubles with Gold Hanger Caps
  const baubleMats = [
    new THREE.MeshPhysicalMaterial({ color: 0xb8132c, roughness: 0.12, metalness: 0.45, clearcoat: 1.0, clearcoatRoughness: 0.08 }), // Deep Glass Ruby
    new THREE.MeshStandardMaterial({ color: 0xf4c55c, roughness: 0.16, metalness: 0.96 }), // Brushed Champagne Gold
    new THREE.MeshPhysicalMaterial({ color: 0xdce8f8, roughness: 0.08, metalness: 0.82, clearcoat: 1.0 }), // Mercury Silver
    new THREE.MeshPhysicalMaterial({ color: 0x0f5c42, roughness: 0.14, metalness: 0.55, clearcoat: 1.0 }), // Emerald Glass
  ];
  const baubleGeo = new THREE.SphereGeometry(0.145, 20, 20);
  const icicleOrnGeo = new THREE.OctahedronGeometry(0.13, 0);
  const capGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.055, 8);

  for (let i = 0; i < 116; i++) {
    const t = 0.05 + (i / 116) * 0.88;
    const y = 1.25 + t * 9.65 + (Math.random() - 0.5) * 0.2;
    const r = THREE.MathUtils.lerp(3.68, 0.44, Math.pow(t, 0.93)) + (Math.random() - 0.5) * 0.14;
    const ang = i * 2.39996 + (Math.random() - 0.5) * 0.15;

    const orn = new THREE.Group();
    const isDrop = i % 5 === 0;
    const ball = new THREE.Mesh(isDrop ? icicleOrnGeo : baubleGeo, baubleMats[i % baubleMats.length]);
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

  // 4,400 Realistic Warm Fairy-Light Bulbs nestled inside the spruce tips + 1,200 delicate golden motes
  const bulbCount = 5600;
  const tlPos = new Float32Array(bulbCount * 3);
  const tlHeight = new Float32Array(bulbCount);
  const tlSize = new Float32Array(bulbCount);
  const tlPhase = new Float32Array(bulbCount);
  const tlKind = new Float32Array(bulbCount);

  for (let i = 0; i < bulbCount; i++) {
    const isMote = i >= 4400;
    const hNorm = Math.pow(Math.random(), isMote ? 0.9 : 0.74);
    const y = 1.0 + hNorm * 10.25;
    const baseR = THREE.MathUtils.lerp(3.82, 0.26, Math.pow(hNorm, 0.93));

    // Nestled bulbs hug natural spiral wires wrapped around boughs; motes drift softly outside
    const wireAng = hNorm * Math.PI * 24.0 + (i % 3) * ((Math.PI * 2) / 3);
    const ang = isMote ? Math.random() * Math.PI * 2 : wireAng + (Math.random() - 0.5) * 0.55;
    const r = isMote ? baseR * (1.08 + Math.random() * 0.45) : baseR * (0.86 + Math.random() * 0.2);

    tlPos[i * 3] = Math.cos(ang) * r;
    tlPos[i * 3 + 1] = y;
    tlPos[i * 3 + 2] = Math.sin(ang) * r;
    tlHeight[i] = hNorm;
    tlSize[i] = isMote ? 0.45 + Math.random() * 0.9 : 0.55 + Math.pow(Math.random(), 2.2) * 1.15;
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

  // Refined Sculpted Golden Bethlehem Star Topper + Subtle Volumetric God-Ray
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 11.75, 0);
  treeGroup.add(starGroup);
  world.starGroup = starGroup;

  const starMeshMat = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffcb56,
    emissiveIntensity: 2.3,
    metalness: 0.96,
    roughness: 0.1,
  });
  world.starMeshMat = starMeshMat;

  [
    [0.2, 1.75, 0.2],
    [1.45, 0.2, 0.2],
    [0.2, 0.2, 1.45],
    [0.82, 0.82, 0.82],
  ].forEach(([sx, sy, sz], i) => {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMeshMat);
    sp.scale.set(sx, sy, sz);
    if (i === 3) sp.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    starGroup.add(sp);
  });

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffe49c,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  starHalo.scale.set(5.2, 5.2, 1);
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
  const rayCone = new THREE.Mesh(new THREE.ConeGeometry(7.6, 13.8, 48, 1, true), godRayMat);
  rayCone.position.set(0, 4.9, 0);
  treeGroup.add(rayCone);

  // --- AUTHENTIC ARCHITECTURAL SWISS ALPINE CHALETS ALONG THE LAKE SHORE ---
  const chaletSpecs = [
    { x: -16.2, z: -13.2, rot: 0.62, scale: 1.08, smoke: true },
    { x: 17.8, z: -12.6, rot: -0.74, scale: 0.98, smoke: true },
  ];

  chaletSpecs.forEach((spec) => {
    const chalet = buildAlpineChalet({ woodTex, stoneTex, snowTex, windowTex, pineTex });
    const cy = Math.max(terrainHeight(spec.x, spec.z), 0.1);
    chalet.position.set(spec.x, cy - 0.1, spec.z);
    chalet.rotation.y = spec.rot;
    chalet.scale.setScalar(spec.scale);
    scene.add(chalet);

    if (spec.smoke) {
      for (let s = 0; s < 16; s++) {
        const puff = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: mistTex,
            color: 0xd8e6fa,
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
          })
        );
        puff.userData = {
          age: Math.random(),
          speed: 0.11 + Math.random() * 0.06,
          driftX: (Math.random() - 0.5) * 0.55,
          originX: 1.48,
          originY: 6.15,
          originZ: -0.75,
        };
        chalet.add(puff);
        world.chimneySmoke.push(puff);
      }
    }
  });

  // --- REALISTIC MULTI-TIERED SNOW-LADEN SPRUCE FOREST (InstancedMesh with Needle PBR!) ---
  const forestCount = 125;
  const fTrunkGeo = new THREE.CylinderGeometry(0.14, 0.25, 1.5, 7);
  const fTier1 = createOrganicBoughGeometry(1.55, 2.35, 14, 3, 1.0);
  const fTier2 = createOrganicBoughGeometry(1.24, 2.1, 14, 3, 2.4);
  const fTier3 = createOrganicBoughGeometry(0.92, 1.8, 12, 3, 4.1);
  const fTier4 = createOrganicBoughGeometry(0.56, 1.45, 10, 2, 5.7);

  const fBarkMat = new THREE.MeshStandardMaterial({ color: 0x2e1c11, roughness: 0.94 });
  const fSpruceMat = new THREE.MeshStandardMaterial({
    map: pineTex.map,
    bumpMap: pineTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });

  const fTrunks = new THREE.InstancedMesh(fTrunkGeo, fBarkMat, forestCount);
  const fMeshes = [fTier1, fTier2, fTier3, fTier4].map((g) => new THREE.InstancedMesh(g, fSpruceMat, forestCount));

  const dummy = new THREE.Object3D();
  let placed = 0;
  let tries = 0;
  while (placed < forestCount && tries < 800) {
    tries++;
    const ang = Math.random() * Math.PI * 2;
    const rad = 20.5 + Math.random() * 28.0;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    if (fz > 6 && Math.abs(fx) < 11) continue; // Keep camera view corridor clear
    if (Math.hypot(fx + 16.2, fz + 13.2) < 6.5) continue;
    if (Math.hypot(fx - 17.8, fz + 12.6) < 6.5) continue;

    const fy = terrainHeight(fx, fz);
    if (fy > 9.0) continue;
    const s = 0.85 + Math.random() * 1.35;
    const rot = Math.random() * Math.PI * 2;

    dummy.position.set(fx, fy + 0.65 * s, fz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    fTrunks.setMatrixAt(placed, dummy.matrix);

    const tierYs = [1.85, 2.95, 3.95, 4.82];
    tierYs.forEach((ty, idx) => {
      dummy.position.set(fx, fy + ty * s, fz);
      dummy.rotation.set(0, rot + idx * 0.7, 0);
      dummy.updateMatrix();
      fMeshes[idx].setMatrixAt(placed, dummy.matrix);
    });
    placed++;
  }
  fTrunks.count = placed;
  fMeshes.forEach((m) => {
    m.count = placed;
    scene.add(m);
  });
  scene.add(fTrunks);

  // --- SOFT DRIFTING ALPINE VALLEY MIST CLOUDS (Photographic Aerial Perspective) ---
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const rad = 28 + Math.random() * 14;
    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.34,
      })
    );
    mist.position.set(Math.cos(ang) * rad, 3.2 + Math.random() * 3.0, Math.sin(ang) * rad);
    mist.scale.set(24 + Math.random() * 14, 10 + Math.random() * 5, 1);
    mist.userData = { baseX: mist.position.x, phase: Math.random() * Math.PI * 2 };
    scene.add(mist);
    world.mistClouds.push(mist);
  }

  // --- LUXURY WOVEN-FABRIC 3D GIFT BOXES ON THE COBBLESTONE PLAZA ---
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
    const groundTop = dist < 4.1 ? 0.74 : 0.38;
    const baseY = groundTop + g.h * 0.5;
    giftGroup.position.set(g.x, baseY, g.z);
    giftGroup.rotation.y = g.rot;

    const boxMat = new THREE.MeshStandardMaterial({
      color: g.box,
      bumpMap: fabricBump,
      bumpScale: 0.03,
      roughness: 0.62,
      metalness: 0.12,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: g.ribbon,
      roughness: 0.24,
      metalness: 0.78,
    });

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

  // --- ETHEREAL GOLDEN COMET + PERIODIC SHOOTING STARS ---
  const cometGroup = new THREE.Group();
  cometGroup.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: 0xfff5dc })));
  const cometHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, color: 0xffd778, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })
  );
  cometHalo.scale.set(4.5, 2.8, 1);
  cometGroup.add(cometHalo);
  scene.add(cometGroup);
  world.cometGroup = cometGroup;

  for (let m = 0; m < 3; m++) {
    const meteorGeo = new THREE.CylinderGeometry(0.008, 0.07, 6.2, 6);
    meteorGeo.rotateZ(Math.PI / 2);
    const meteor = new THREE.Mesh(
      meteorGeo,
      new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    meteor.userData = { timer: m * 4.0 + 2.0, duration: 1.35, startPos: new THREE.Vector3(), vel: new THREE.Vector3() };
    scene.add(meteor);
    world.shootingStars.push(meteor);
  }

  // --- PHOTOGRAPHIC BOKEH 3D SNOWFALL (3,600 snowflakes) ---
  const snowCount = 3600;
  const snowPos = new Float32Array(snowCount * 3);
  const snowScale = new Float32Array(snowCount);
  const snowRand = new Float32Array(snowCount);
  const bounds = new THREE.Vector3(64, 38, 64);

  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * bounds.x;
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * bounds.y;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * bounds.z;
    snowScale[i] = 0.5 + Math.pow(Math.random(), 2.2) * 1.9;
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
      uFallSpeed: { value: 1.35 },
      uWindStrength: { value: 0.38 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uBounds: { value: bounds },
      uSnowTint: { value: THEMES.gold.snowTint.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.snowMat = snowMat;
  world.uniforms.push(snowMat.uniforms);
  scene.add(new THREE.Points(snowGeo, snowMat));

  // --- 3,600-PARTICLE POOL FOR FIREWORKS, MOUSE WAND & MAGIC BURSTS ---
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

      bSize[idx] = (0.95 + Math.random() * 1.7) * sizeScale;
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
      opacity: 0.78,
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
    emissiveIntensity: 2.2,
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
        opacity: 0.78,
      })
    );
    glow.scale.set(2.1, 2.1, 1);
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

    spawnBurst(group.position, 36, [0.8, 2.8], [new THREE.Color('#ffe082'), new THREE.Color('#ff9d47'), new THREE.Color('#ffffff')], 0.3, 0.9);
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
