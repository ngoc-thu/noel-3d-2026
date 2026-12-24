import * as THREE from 'three';
import {
  auroraVertexShader,
  auroraFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
  celestialTreeVertexShader,
  celestialTreeFragmentShader,
  goldRibbonVertexShader,
  goldRibbonFragmentShader,
  godRayVertexShader,
  godRayFragmentShader,
  glacialLakeVertexShader,
  glacialLakeFragmentShader,
  snowVertexShader,
  snowFragmentShader,
  burstParticleVertexShader,
  burstParticleFragmentShader,
} from './shaders.js';

export const THEMES = {
  gold: {
    id: 'gold',
    name: 'Hoàng Kim Đế Vương',
    bg: new THREE.Color('#030712'),
    fog: new THREE.Color('#050b1c'),
    auroraA: new THREE.Color('#19e6a8'),
    auroraB: new THREE.Color('#4a86ff'),
    auroraC: new THREE.Color('#9a5cff'),
    primaryLight: new THREE.Color('#ffd372'),
    accentLight: new THREE.Color('#ff5474'),
    deepColor: new THREE.Color('#216e54'),
    starColor: new THREE.Color('#ffe7a0'),
    snowTint: new THREE.Color('#e6f2ff'),
    ambientColor: new THREE.Color('#345088'),
  },
  aurora: {
    id: 'aurora',
    name: 'Bắc Cực Quang',
    bg: new THREE.Color('#020c14'),
    fog: new THREE.Color('#041522'),
    auroraA: new THREE.Color('#20ffb8'),
    auroraB: new THREE.Color('#00d2ff'),
    auroraC: new THREE.Color('#a35bff'),
    primaryLight: new THREE.Color('#54ffe6'),
    accentLight: new THREE.Color('#7aa8ff'),
    deepColor: new THREE.Color('#0e5468'),
    starColor: new THREE.Color('#c8fff7'),
    snowTint: new THREE.Color('#d2f8ff'),
    ambientColor: new THREE.Color('#24667c'),
  },
  rose: {
    id: 'rose',
    name: 'Hồng Phấn Couture',
    bg: new THREE.Color('#0e0514'),
    fog: new THREE.Color('#160820'),
    auroraA: new THREE.Color('#ff6eb4'),
    auroraB: new THREE.Color('#ffbe78'),
    auroraC: new THREE.Color('#a45cff'),
    primaryLight: new THREE.Color('#ffa8cf'),
    accentLight: new THREE.Color('#ffe0a3'),
    deepColor: new THREE.Color('#6b2050'),
    starColor: new THREE.Color('#ffe6f0'),
    snowTint: new THREE.Color('#ffeef7'),
    ambientColor: new THREE.Color('#6e3a68'),
  },
  frost: {
    id: 'frost',
    name: 'Băng Đăng Hoàng Gia',
    bg: new THREE.Color('#030916'),
    fog: new THREE.Color('#061226'),
    auroraA: new THREE.Color('#70e6ff'),
    auroraB: new THREE.Color('#3b7dff'),
    auroraC: new THREE.Color('#e0f4ff'),
    primaryLight: new THREE.Color('#bae6ff'),
    accentLight: new THREE.Color('#78abff'),
    deepColor: new THREE.Color('#1e4b85'),
    starColor: new THREE.Color('#eef9ff'),
    snowTint: new THREE.Color('#edf8ff'),
    ambientColor: new THREE.Color('#3b6aa4'),
  },
};

function ridgedNoise(x, z) {
  const n1 = 1.0 - Math.abs(Math.sin(x * 0.085 + Math.cos(z * 0.07)));
  const n2 = 1.0 - Math.abs(Math.cos(x * 0.16 - z * 0.14));
  const n3 = Math.sin(x * 0.035 + z * 0.04) * 0.5 + 0.5;
  return Math.pow(n1 * 0.55 + n2 * 0.45, 2.2) * (0.65 + 0.55 * n3);
}

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  // Central glacial lake basin (flat below ice level y=0)
  if (r < 17.5) return -0.55;
  // Snow shore rises gently around lake from r=17.5..32, then towers into dramatic Alpine peaks!
  const shoreRamp = THREE.MathUtils.smoothstep(r, 17.5, 30.0);
  const mountainRamp = THREE.MathUtils.smoothstep(r, 28.0, 62.0);
  const gentleHills = (Math.sin(x * 0.12) * Math.cos(z * 0.11) * 1.4 + 1.2) * shoreRamp;
  const alpinePeaks = ridgedNoise(x, z) * 26.0 * mountainRamp;
  return -0.55 + gentleHills + alpinePeaks;
}

export function createWorld(scene, pixelRatio) {
  const world = {
    uniforms: [],
    gifts: [],
    lanterns: [],
    astrolabeRings: [],
    shootingStars: [],
    shockwaves: [],
    chimneySmoke: [],
    starGroup: null,
    treeGroup: null,
    cometGroup: null,
    auroraMat: null,
    snowMat: null,
    treeParticleMat: null,
    ribbonMat: null,
    godRayMat: null,
    lakeMat: null,
    treeGlowLight: null,
    starLight: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    starMeshMat: null,
    plinthRingMat: null,
  };

  // --- LIGHTING (Dramatic Fine-Art Chiaroscuro Night) ---
  const hemiLight = new THREE.HemisphereLight(0x345088, 0x091022, 0.52);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const keyLight = new THREE.DirectionalLight(0xaecbff, 0.85);
  keyLight.position.set(-18, 28, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 80;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 28;
  keyLight.shadow.camera.bottom = -28;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);
  world.keyLight = keyLight;

  const rimLight = new THREE.DirectionalLight(0x28c6f0, 0.55);
  rimLight.position.set(22, 16, -28);
  scene.add(rimLight);
  world.rimLight = rimLight;

  const treeGlowLight = new THREE.PointLight(0xffc25c, 12.0, 22, 1.7);
  treeGlowLight.position.set(0, 4.8, 0);
  scene.add(treeGlowLight);
  world.treeGlowLight = treeGlowLight;

  const starLight = new THREE.PointLight(0xffe699, 10.5, 24, 1.6);
  starLight.position.set(0, 12.8, 0);
  scene.add(starLight);
  world.starLight = starLight;

  // Soft radial glow sprite texture
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d');
  const grad = hctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 246, 214, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 212, 130, 0.42)');
  grad.addColorStop(0.65, 'rgba(120, 185, 255, 0.12)');
  grad.addColorStop(1, 'rgba(80, 130, 255, 0.0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);

  // --- DEEP STARFIELD DOME (3,200 twinkling stars) ---
  const starCount = 3200;
  const starPos = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starCol = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cce4ff'),
    new THREE.Color('#ffe8bc'),
    new THREE.Color('#b6d6ff'),
    new THREE.Color('#ffd4e5'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.05 + Math.random() * 0.95);
    const r = 82 + Math.random() * 68;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSize[i] = 0.7 + Math.pow(Math.random(), 2.8) * 3.6;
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
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.uniforms.push(starMat.uniforms);
  scene.add(new THREE.Points(starGeo, starMat));

  // --- LUMINOUS FULL MOON WITH ETHEREAL HALO ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-34, 34, -64);
  moonGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff5dc })
    )
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  moonHalo.scale.set(34, 34, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // --- SWEEPING FBM VOLUMETRIC AURORA BOREALIS CATHEDRAL ---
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
    const auroraGeo = new THREE.PlaneGeometry(118 - i * 14, 26 + i * 3, 110, 14);
    const pos = auroraGeo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j);
      const curveZ = -Math.pow(x * 0.032, 2) * 8.5;
      pos.setZ(j, pos.getZ(j) + curveZ);
    }
    auroraGeo.computeVertexNormals();
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set((i - 1.5) * 10, 27 + i * 4.2, -46 - i * 10);
    aurora.rotation.y = (i - 1.5) * 0.28;
    aurora.rotation.x = 0.16;
    scene.add(aurora);
  }

  // --- 360° RIDGED ALPINE MOUNTAIN RANGE & SNOW VALLEY ---
  const terrainGeo = new THREE.PlaneGeometry(175, 175, 160, 160);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const valleySnow = new THREE.Color('#5a77a8');
  const peakSnow = new THREE.Color('#9cbce6');
  const darkRock = new THREE.Color('#14203b');

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = terrainHeight(x, z);
    tPos.setY(i, y);

    // Height-based snow & alpine cliff shading
    const snowCap = THREE.MathUtils.smoothstep(y, 2.0, 14.0);
    const cliffBlend = THREE.MathUtils.smoothstep(y, 0.5, 6.5);
    const col = valleySnow.clone().lerp(darkRock, cliffBlend * 0.55).lerp(peakSnow, snowCap);
    tColors[i * 3] = col.r;
    tColors[i * 3 + 1] = col.g;
    tColors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.06,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- VAST FROZEN GLACIAL MIRROR LAKE (Custom Voronoi Frost + Golden Reflection Shader) ---
  const lakeGeo = new THREE.CircleGeometry(23.5, 96);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.ShaderMaterial({
    vertexShader: glacialLakeVertexShader,
    fragmentShader: glacialLakeFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAuroraA: { value: THEMES.gold.auroraA.clone() },
      uAuroraB: { value: THEMES.gold.auroraB.clone() },
    },
    transparent: true,
    depthWrite: false,
  });
  world.lakeMat = lakeMat;
  world.uniforms.push(lakeMat.uniforms);
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.position.y = 0.02;
  scene.add(lakeMesh);

  // --- SCULPTED MARBLE & GOLD CELESTIAL OBSERVATORY PLINTH ---
  const plinthGroup = new THREE.Group();
  scene.add(plinthGroup);

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0x8da6cc,
    roughness: 0.32,
    metalness: 0.18,
  });
  const goldMetalMat = new THREE.MeshStandardMaterial({
    color: 0xffd578,
    emissive: 0x8a5810,
    emissiveIntensity: 0.45,
    metalness: 0.94,
    roughness: 0.15,
  });
  const plinthRingMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffc652,
    emissiveIntensity: 1.55,
    metalness: 0.9,
    roughness: 0.14,
  });
  world.plinthRingMat = plinthRingMat;

  // 3 stepped circular marble tiers rising from the mirror lake
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.4, 0.28, 64), marbleMat);
  step1.position.y = 0.14;
  step1.receiveShadow = true;
  plinthGroup.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.26, 64), marbleMat);
  step2.position.y = 0.41;
  step2.receiveShadow = true;
  plinthGroup.add(step2);

  const step3 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.24, 64), marbleMat);
  step3.position.y = 0.66;
  step3.receiveShadow = true;
  plinthGroup.add(step3);

  // Glowing golden filigree rings inlaid around plinth steps & extending onto the frozen lake
  [6.1, 5.0, 3.95, 9.8, 14.5].forEach((rad, i) => {
    const rGeo = new THREE.TorusGeometry(rad, i < 3 ? 0.045 : 0.032, 12, 96);
    rGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(rGeo, i < 3 ? plinthRingMat : goldMetalMat);
    ring.position.y = i === 0 ? 0.29 : i === 1 ? 0.55 : i === 2 ? 0.79 : 0.06;
    plinthGroup.add(ring);
  });

  // =========================================================================
  // THE MONUMENTAL CELESTIAL TREE OF LIGHT (13.5m Generative Fine-Art Sculpture)
  // =========================================================================
  const treeGroup = new THREE.Group();
  treeGroup.position.y = 0.78;
  scene.add(treeGroup);
  world.treeGroup = treeGroup;

  // 1) Dark Emerald Velvet Sculpted Inner Silhouette (gives lush architectural depth behind stardust)
  const corePineMat = new THREE.MeshStandardMaterial({
    color: 0x06211a,
    roughness: 0.78,
    metalness: 0.18,
  });
  const coreTiers = [
    { y: 2.1, r: 3.35, h: 3.0 },
    { y: 3.85, r: 2.8, h: 2.75 },
    { y: 5.45, r: 2.25, h: 2.5 },
    { y: 6.95, r: 1.72, h: 2.2 },
    { y: 8.3, r: 1.22, h: 1.9 },
    { y: 9.5, r: 0.76, h: 1.6 },
    { y: 10.55, r: 0.36, h: 1.25 },
  ];
  coreTiers.forEach((tier, idx) => {
    const segs = 18;
    const coneGeo = new THREE.ConeGeometry(tier.r, tier.h, segs, 5);
    const p = coneGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const ang = Math.atan2(vz, vx);
      const rad = Math.hypot(vx, vz);
      if (rad > 0.05) {
        const flute = 1.0 + Math.sin(ang * 9.0) * 0.095;
        const sweep = vy < -tier.h * 0.2 ? Math.sin(ang * 9.0) * 0.14 : 0;
        p.setXYZ(i, vx * flute, vy - sweep, vz * flute);
      }
    }
    coneGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(coneGeo, corePineMat);
    mesh.position.y = tier.y;
    mesh.rotation.y = idx * 0.35;
    mesh.castShadow = true;
    treeGroup.add(mesh);
  });

  // 2) 15,000-Particle Generative Celestial Stardust & Bough Sculpture (GPU GLSL)
  const particleCount = 15000;
  const pPos = new Float32Array(particleCount * 3);
  const pHeight = new Float32Array(particleCount);
  const pAngle = new Float32Array(particleCount);
  const pRadius = new Float32Array(particleCount);
  const pSize = new Float32Array(particleCount);
  const pRandom = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    // 70% sculpted pine-bough spirals + 30% ethereal aura halo particles around silhouette
    const isHalo = i > particleCount * 0.72;
    const hNorm = Math.pow(Math.random(), isHalo ? 0.85 : 0.76);
    const y = 0.65 + hNorm * 10.85;

    // Sculpted silhouette with subtle terraced baroque scallops
    const scallop = 1.0 + Math.sin(hNorm * Math.PI * 14.0) * 0.12;
    const baseRadius = THREE.MathUtils.lerp(4.05, 0.12, hNorm) * scallop;

    const spiralBranch = Math.floor(Math.random() * 5);
    const spiralAngle = hNorm * Math.PI * 13.0 + (spiralBranch * Math.PI * 2) / 5;
    const angle = isHalo
      ? Math.random() * Math.PI * 2
      : spiralAngle + (Math.random() - 0.5) * 0.68;

    const radius = isHalo
      ? baseRadius * (1.02 + Math.random() * 0.36)
      : baseRadius * (0.68 + Math.random() * 0.38);

    pPos[i * 3] = Math.cos(angle) * radius;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = Math.sin(angle) * radius;
    pHeight[i] = hNorm;
    pAngle[i] = angle;
    pRadius[i] = radius;
    pSize[i] = isHalo ? 0.45 + Math.random() * 1.15 : 0.65 + Math.pow(Math.random(), 2.2) * 1.85;
    pRandom[i] = Math.random();
  }

  const treePartGeo = new THREE.BufferGeometry();
  treePartGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  treePartGeo.setAttribute('aHeight', new THREE.BufferAttribute(pHeight, 1));
  treePartGeo.setAttribute('aAngle', new THREE.BufferAttribute(pAngle, 1));
  treePartGeo.setAttribute('aRadius', new THREE.BufferAttribute(pRadius, 1));
  treePartGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  treePartGeo.setAttribute('aRandom', new THREE.BufferAttribute(pRandom, 1));

  const treeParticleMat = new THREE.ShaderMaterial({
    vertexShader: celestialTreeVertexShader,
    fragmentShader: celestialTreeFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAccentColor: { value: THEMES.gold.accentLight.clone() },
      uDeepColor: { value: THEMES.gold.deepColor.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.treeParticleMat = treeParticleMat;
  world.uniforms.push(treeParticleMat.uniforms);
  treeGroup.add(new THREE.Points(treePartGeo, treeParticleMat));

  // 3) 3 Sweeping 3D Gold-Leaf Silk Ribbons spiraling majestically around the tree
  const ribbonMat = new THREE.ShaderMaterial({
    vertexShader: goldRibbonVertexShader,
    fragmentShader: goldRibbonFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAccentColor: { value: THEMES.gold.accentLight.clone() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  world.ribbonMat = ribbonMat;
  world.uniforms.push(ribbonMat.uniforms);

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const pts = [];
    const offsetAngle = (rIdx * Math.PI * 2) / 3;
    const steps = 110;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const turns = 4.2;
      const ang = offsetAngle + t * Math.PI * 2 * turns;
      const rad = THREE.MathUtils.lerp(4.45, 0.25, Math.pow(t, 0.92)) + Math.sin(t * 14.0) * 0.16;
      const y = 0.2 + t * 11.4;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 180, rIdx === 0 ? 0.068 : 0.042, 8, false);
    treeGroup.add(new THREE.Mesh(tubeGeo, ribbonMat));
  }

  // 4) Faceted Luxury Ornaments & Crystal Prisms (Gold, Velvet Ruby, Faceted Diamond)
  const ornamentMats = [
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x6b4100, emissiveIntensity: 0.45, metalness: 0.95, roughness: 0.12 }),
    new THREE.MeshStandardMaterial({ color: 0xd61f42, emissive: 0x520413, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.15 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe6f4ff, emissive: 0x2a4f7a, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.05, clearcoat: 1.0, reflectivity: 1.0 }),
  ];
  const ballGeo = new THREE.SphereGeometry(0.16, 18, 18);
  const crystalGeo = new THREE.OctahedronGeometry(0.17, 0);

  for (let i = 0; i < 86; i++) {
    const t = 0.08 + (i / 86) * 0.84;
    const y = 1.15 + t * 9.8;
    const r = THREE.MathUtils.lerp(3.65, 0.48, t) + (Math.random() - 0.5) * 0.18;
    const ang = i * 2.39996;
    const isCrystal = i % 3 === 2;
    const m = new THREE.Mesh(isCrystal ? crystalGeo : ballGeo, ornamentMats[i % 3]);
    m.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    const sc = (0.75 + Math.random() * 0.55) * THREE.MathUtils.lerp(1.15, 0.65, t);
    m.scale.set(sc, isCrystal ? sc * 1.55 : sc, sc);
    treeGroup.add(m);
  }

  // 5) Rotating Golden Celestial Astrolabe Rings orbiting the tree like a Place Vendôme sculpture
  const astrolabeConfigs = [
    { radius: 2.35, y: 11.95, tiltX: 0.52, tiltZ: 0.25, speedY: 0.35, speedX: 0.18 },
    { radius: 1.65, y: 11.95, tiltX: -0.68, tiltZ: 0.42, speedY: -0.48, speedX: 0.24 },
    { radius: 5.2, y: 5.2, tiltX: 0.32, tiltZ: -0.22, speedY: 0.16, speedX: 0.05 },
  ];
  astrolabeConfigs.forEach((cfg) => {
    const ringGroup = new THREE.Group();
    ringGroup.position.y = cfg.y;
    ringGroup.rotation.set(cfg.tiltX, 0, cfg.tiltZ);

    const torus = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, 0.028, 10, 96), goldMetalMat);
    ringGroup.add(torus);

    // Tiny luminous star jewels mounted along the astrolabe ring
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI * 2) / 6;
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), plinthRingMat);
      jewel.position.set(Math.cos(a) * cfg.radius, Math.sin(a) * cfg.radius, 0);
      ringGroup.add(jewel);
    }

    ringGroup.userData = cfg;
    treeGroup.add(ringGroup);
    world.astrolabeRings.push(ringGroup);
  });

  // 6) Sacred Geometry Bethlehem Star Crown + Volumetric God-Ray Light Shafts
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 12.0, 0);
  treeGroup.add(starGroup);
  world.starGroup = starGroup;

  const starMeshMat = new THREE.MeshStandardMaterial({
    color: 0xffebb0,
    emissive: 0xffcd52,
    emissiveIntensity: 2.6,
    metalness: 0.95,
    roughness: 0.08,
  });
  world.starMeshMat = starMeshMat;

  const starSpikes = [
    [0.24, 2.0, 0.24],
    [1.65, 0.22, 0.22],
    [0.22, 0.22, 1.65],
    [0.95, 0.95, 0.95],
  ];
  starSpikes.forEach(([sx, sy, sz], i) => {
    const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), starMeshMat);
    spike.scale.set(sx, sy, sz);
    if (i === 3) spike.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    starGroup.add(spike);
  });

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffe28a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.95,
    })
  );
  starHalo.scale.set(6.2, 6.2, 1);
  starGroup.add(starHalo);

  // Volumetric God-Ray Light Shaft Cone descending gently over the tree
  const godRayMat = new THREE.ShaderMaterial({
    vertexShader: godRayVertexShader,
    fragmentShader: godRayFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uRayColor: { value: THEMES.gold.starColor.clone() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  world.godRayMat = godRayMat;
  world.uniforms.push(godRayMat.uniforms);

  const rayCone = new THREE.Mesh(new THREE.ConeGeometry(8.2, 14.5, 48, 1, true), godRayMat);
  rayCone.position.set(0, 5.2, 0);
  treeGroup.add(rayCone);

  // --- CRYSTALLINE ICE CATHEDRAL SPIRES RINGING THE GLACIAL LAKE ---
  const crystalSpireMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea6de,
    emissive: 0x0f274a,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });

  const spireCount = 10;
  for (let i = 0; i < spireCount; i++) {
    const ang = (i / spireCount) * Math.PI * 2 + 0.28;
    // Keep front-hero camera corridor completely open!
    if (Math.sin(ang) > 0.55 && Math.abs(Math.cos(ang)) < 0.65) continue;

    const rad = 16.5 + (i % 2) * 3.8;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const spireGroup = new THREE.Group();
    spireGroup.position.set(sx, 0, sz);

    const h = 4.5 + (i % 3) * 2.2;
    const mainCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.82, h, 5), crystalSpireMat);
    mainCrystal.position.y = h * 0.5;
    mainCrystal.rotation.y = i * 0.7;
    spireGroup.add(mainCrystal);

    const subCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.48, h * 0.58, 5), crystalSpireMat);
    subCrystal.position.set(0.65, h * 0.28, 0.3);
    subCrystal.rotation.z = -0.22;
    spireGroup.add(subCrystal);

    // Subtle golden beacon crystal at base
    const lampOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), plinthRingMat);
    lampOrb.position.set(-0.55, 0.55, 0.45);
    spireGroup.add(lampOrb);

    scene.add(spireGroup);
  }

  // --- COZY DISTANT NORDIC CHALETS NESTLED ALONG THE SNOWY SHORE ---
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x381f15, roughness: 0.88 });
  const roofSnowMat = new THREE.MeshStandardMaterial({ color: 0x9ab8df, roughness: 0.72 });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffdb84,
    emissive: 0xffae38,
    emissiveIntensity: 2.5,
  });

  const chaletCoords = [
    { x: -15.2, z: -13.5, rot: 0.65, scale: 1.1 },
    { x: 17.5, z: -12.0, rot: -0.78, scale: 0.92 },
  ];

  chaletCoords.forEach((c, idx) => {
    const chalet = new THREE.Group();
    const cy = Math.max(terrainHeight(c.x, c.z), 0.15);
    chalet.position.set(c.x, cy, c.z);
    chalet.rotation.y = c.rot;
    chalet.scale.setScalar(c.scale);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.3, 3.1), woodMat);
    walls.position.y = 1.15;
    chalet.add(walls);

    const roofGeo = new THREE.ConeGeometry(3.35, 2.25, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofSnowMat);
    roof.position.y = 3.35;
    chalet.add(roof);

    [-0.95, 0.95].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.82), warmWinMat);
      win.position.set(wx, 1.32, 1.57);
      chalet.add(win);
    });

    const chaletLight = new THREE.PointLight(0xffae42, 7.5, 16, 1.8);
    chaletLight.position.set(0, 1.8, 2.8);
    chalet.add(chaletLight);

    if (idx === 0) {
      const smokeGeo = new THREE.SphereGeometry(0.22, 8, 8);
      for (let s = 0; s < 18; s++) {
        const puff = new THREE.Mesh(
          smokeGeo,
          new THREE.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0.2, depthWrite: false })
        );
        puff.userData = { age: Math.random(), speed: 0.14 + Math.random() * 0.08, driftX: (Math.random() - 0.5) * 0.4 };
        chalet.add(puff);
        world.chimneySmoke.push(puff);
      }
    }
    scene.add(chalet);
  });

  // --- DISTANT SNOW-DUSTED ALPINE PINE FOREST (InstancedMesh) ---
  const forestCount = 110;
  const darkPineMat = new THREE.MeshStandardMaterial({ color: 0x0a2922, roughness: 0.82 });
  const trunkInstGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.3, 6);
  const cone1Geo = new THREE.ConeGeometry(1.25, 2.7, 7);
  const cone2Geo = new THREE.ConeGeometry(0.92, 2.2, 7);

  const forestTrunks = new THREE.InstancedMesh(trunkInstGeo, woodMat, forestCount);
  const forestLower = new THREE.InstancedMesh(cone1Geo, darkPineMat, forestCount);
  const forestUpper = new THREE.InstancedMesh(cone2Geo, darkPineMat, forestCount);

  const dummy = new THREE.Object3D();
  let placed = 0;
  let tries = 0;
  while (placed < forestCount && tries < 600) {
    tries++;
    const ang = Math.random() * Math.PI * 2;
    const rad = 21.5 + Math.random() * 26.0;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    if (fz > 8 && Math.abs(fx) < 10) continue; // keep camera corridor unobstructed
    if (Math.hypot(fx + 15.2, fz + 13.5) < 5.5) continue;

    const fy = terrainHeight(fx, fz);
    if (fy > 8.5) continue;
    const s = 0.8 + Math.random() * 1.35;
    const rot = Math.random() * Math.PI * 2;

    dummy.position.set(fx, fy + 0.55 * s, fz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    forestTrunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(fx, fy + 2.0 * s, fz);
    dummy.updateMatrix();
    forestLower.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(fx, fy + 3.4 * s, fz);
    dummy.updateMatrix();
    forestUpper.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  forestTrunks.count = placed;
  forestLower.count = placed;
  forestUpper.count = placed;
  scene.add(forestTrunks, forestLower, forestUpper);

  // --- INTERACTIVE LUXURY VELVET & GOLD 3D GIFT BOXES ON THE MARBLE PLINTH ---
  const giftSpecs = [
    { x: -2.55, z: 2.35, w: 1.05, h: 0.84, d: 1.05, rot: 0.35, box: 0x9e122c, ribbon: 0xffd573, id: 0 },
    { x: 2.35, z: 2.55, w: 0.88, h: 1.05, d: 0.88, rot: -0.42, box: 0x0e4238, ribbon: 0xffd573, id: 1 },
    { x: 0.1, z: 3.45, w: 1.24, h: 0.74, d: 0.92, rot: 0.14, box: 0x162b5c, ribbon: 0xfff0c8, id: 2 },
    { x: -3.25, z: 0.65, w: 0.82, h: 0.82, d: 0.82, rot: 0.72, box: 0x6e133b, ribbon: 0xffe49e, id: 3 },
    { x: 3.15, z: 0.75, w: 0.98, h: 0.7, d: 0.98, rot: -0.22, box: 0xc2861d, ribbon: 0x8f1128, id: 4 },
    { x: -1.15, z: 3.55, w: 0.7, h: 0.62, d: 0.7, rot: -0.58, box: 0x451c54, ribbon: 0xffdc85, id: 5 },
  ];

  giftSpecs.forEach((g) => {
    const giftGroup = new THREE.Group();
    const dist = Math.hypot(g.x, g.z);
    const stepTop = dist < 3.8 ? 0.78 : 0.54;
    const baseY = stepTop + g.h * 0.5;
    giftGroup.position.set(g.x, baseY, g.z);
    giftGroup.rotation.y = g.rot;

    const boxMat = new THREE.MeshStandardMaterial({ color: g.box, roughness: 0.42, metalness: 0.25 });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: g.ribbon,
      emissive: g.ribbon,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.88,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
    body.castShadow = true;
    body.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(g.w * 1.06, g.h * 0.22, g.d * 1.06), boxMat);
    lid.position.y = g.h * 0.44;
    lid.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(lid);

    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 1.08, g.h * 1.06, g.d * 0.15), ribbonMat);
    rib1.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib1);

    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 0.15, g.h * 1.06, g.d * 1.08), ribbonMat);
    rib2.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib2);

    const bowGeo = new THREE.TorusGeometry(0.16, 0.042, 10, 22);
    const bow1 = new THREE.Mesh(bowGeo, ribbonMat);
    bow1.position.set(-0.11, g.h * 0.63, 0);
    bow1.rotation.set(0.3, 0.3, 0.6);
    giftGroup.add(bow1);

    const bow2 = new THREE.Mesh(bowGeo, ribbonMat);
    bow2.position.set(0.11, g.h * 0.63, 0);
    bow2.rotation.set(0.3, -0.3, -0.6);
    giftGroup.add(bow2);

    giftGroup.userData = { baseY, phase: Math.random() * Math.PI * 2, hoverAmount: 0, giftId: g.id };
    scene.add(giftGroup);
    world.gifts.push(giftGroup);
  });

  // --- ETHEREAL GOLDEN STARDUST COMET GLIDING ACROSS THE AURORA ---
  const cometGroup = new THREE.Group();
  const cometCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff5d6 })
  );
  cometGroup.add(cometCore);
  const cometHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffd778,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    })
  );
  cometHalo.scale.set(5.5, 3.2, 1);
  cometGroup.add(cometHalo);
  scene.add(cometGroup);
  world.cometGroup = cometGroup;

  // --- PERIODIC SHOOTING STARS (METEORS) ---
  for (let m = 0; m < 3; m++) {
    const meteorGeo = new THREE.CylinderGeometry(0.01, 0.08, 6.5, 6);
    meteorGeo.rotateZ(Math.PI / 2);
    const meteorMat = new THREE.MeshBasicMaterial({
      color: 0xfff0c2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const meteor = new THREE.Mesh(meteorGeo, meteorMat);
    meteor.userData = {
      timer: m * 3.5 + 1.5,
      duration: 1.4,
      startPos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    };
    scene.add(meteor);
    world.shootingStars.push(meteor);
  }

  // --- GPU 3D SNOWFALL (3,800 bokeh snowflakes) ---
  const snowCount = 3800;
  const snowPos = new Float32Array(snowCount * 3);
  const snowScale = new Float32Array(snowCount);
  const snowRand = new Float32Array(snowCount);
  const bounds = new THREE.Vector3(64, 38, 64);

  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * bounds.x;
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * bounds.y;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * bounds.z;
    snowScale[i] = 0.55 + Math.pow(Math.random(), 2.2) * 2.0;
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
      uFallSpeed: { value: 1.45 },
      uWindStrength: { value: 0.42 },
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

  // --- 3,600-PARTICLE POOL FOR FIREWORKS, MOUSE WAND TRAILS & MAGIC BURSTS ---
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
      bVel[idx * 3 + 1] = Math.cos(phi) * speed + (gravityScale < 0.4 ? 0.55 : 0.35);
      bVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = colors[Math.floor(Math.random() * colors.length)];
      bColor[idx * 3] = c.r;
      bColor[idx * 3 + 1] = c.g;
      bColor[idx * 3 + 2] = c.b;

      bSize[idx] = (1.0 + Math.random() * 1.8) * sizeScale;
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

  // --- EXPANDING GOLDEN SHOCKWAVE RING ON MAGIC CLICK / GIFT OPEN ---
  const shockGeo = new THREE.RingGeometry(0.18, 0.28, 48);
  function spawnShockwave(origin, color = 0xffe082, lookAtCam = null) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(shockGeo, mat);
    ring.position.copy(origin);
    if (lookAtCam) {
      ring.lookAt(lookAtCam);
    } else {
      ring.rotation.x = -Math.PI / 2;
    }
    ring.userData = { age: 0, maxAge: 0.95 };
    scene.add(ring);
    world.shockwaves.push(ring);
  }

  // --- FLOATING 3D WISH LANTERNS SPAWNER ---
  const lanternBodyGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.56, 12);
  const lanternMatBase = new THREE.MeshStandardMaterial({
    color: 0xffd275,
    emissive: 0xff922b,
    emissiveIntensity: 2.3,
    roughness: 0.35,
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
        opacity: 0.88,
      })
    );
    glow.scale.set(2.4, 2.4, 1);
    group.add(glow);

    const startAngle = Math.random() * Math.PI * 2;
    const startRadius = 3.5 + Math.random() * 6.5;
    group.position.set(Math.cos(startAngle) * startRadius, 2.0 + Math.random() * 1.4, Math.sin(startAngle) * startRadius);
    group.userData = {
      wishText,
      riseSpeed: 0.65 + Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.55 + Math.random() * 0.55,
      baseX: group.position.x,
      baseZ: group.position.z,
      maxY: 20 + Math.random() * 14,
    };

    scene.add(group);
    world.lanterns.push(group);
    if (world.lanterns.length > 42) {
      scene.remove(world.lanterns.shift());
    }

    spawnBurst(
      group.position,
      40,
      [0.8, 3.0],
      [new THREE.Color('#ffe082'), new THREE.Color('#ff9d47'), new THREE.Color('#ffffff')],
      0.3,
      0.95
    );
    return group;
  }

  for (let i = 0; i < 12; i++) {
    const l = spawnWishLantern('');
    l.position.y = 8.5 + Math.random() * 16;
    l.position.x = (Math.random() - 0.5) * 32;
    l.position.z = -5 - Math.random() * 24;
    l.userData.baseX = l.position.x;
    l.userData.baseZ = l.position.z;
  }

  world.spawnBurst = spawnBurst;
  world.updateBurstParticles = updateBurstParticles;
  world.spawnWishLantern = spawnWishLantern;
  world.spawnShockwave = spawnShockwave;

  return world;
}
