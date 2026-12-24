import * as THREE from 'three';
import {
  auroraVertexShader,
  auroraFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
  snowVertexShader,
  snowFragmentShader,
  spiralRibbonVertexShader,
  spiralRibbonFragmentShader,
  burstParticleVertexShader,
  burstParticleFragmentShader,
} from './shaders.js';

export const THEMES = {
  gold: {
    id: 'gold',
    name: 'Hoàng Kim Cổ Điển',
    bg: new THREE.Color('#050a18'),
    fog: new THREE.Color('#071024'),
    auroraA: new THREE.Color('#19e6a8'),
    auroraB: new THREE.Color('#4a86ff'),
    auroraC: new THREE.Color('#9a5cff'),
    primaryLight: new THREE.Color('#ffd06b'),
    accentLight: new THREE.Color('#ff4d6d'),
    starColor: new THREE.Color('#ffe082'),
    snowTint: new THREE.Color('#e6f2ff'),
    ambientColor: new THREE.Color('#3b558a'),
  },
  aurora: {
    id: 'aurora',
    name: 'Bắc Cực Quang',
    bg: new THREE.Color('#031018'),
    fog: new THREE.Color('#051a26'),
    auroraA: new THREE.Color('#20ffb8'),
    auroraB: new THREE.Color('#00d2ff'),
    auroraC: new THREE.Color('#a35bff'),
    primaryLight: new THREE.Color('#4fffe0'),
    accentLight: new THREE.Color('#66a6ff'),
    starColor: new THREE.Color('#b8fff4'),
    snowTint: new THREE.Color('#d2f8ff'),
    ambientColor: new THREE.Color('#286d80'),
  },
  rose: {
    id: 'rose',
    name: 'Hồng Phấn Champagne',
    bg: new THREE.Color('#120718'),
    fog: new THREE.Color('#1b0b24'),
    auroraA: new THREE.Color('#ff6eb4'),
    auroraB: new THREE.Color('#ffb870'),
    auroraC: new THREE.Color('#a45cff'),
    primaryLight: new THREE.Color('#ff9cc8'),
    accentLight: new THREE.Color('#ffd99e'),
    starColor: new THREE.Color('#ffe0eb'),
    snowTint: new THREE.Color('#ffeef7'),
    ambientColor: new THREE.Color('#70406a'),
  },
  frost: {
    id: 'frost',
    name: 'Đêm Tuyết Băng Giá',
    bg: new THREE.Color('#040c1a'),
    fog: new THREE.Color('#08172e'),
    auroraA: new THREE.Color('#6ae2ff'),
    auroraB: new THREE.Color('#3b7dff'),
    auroraC: new THREE.Color('#d4efff'),
    primaryLight: new THREE.Color('#b0e4ff'),
    accentLight: new THREE.Color('#6ea4ff'),
    starColor: new THREE.Color('#e6f7ff'),
    snowTint: new THREE.Color('#edf8ff'),
    ambientColor: new THREE.Color('#426fa6'),
  },
};

function terrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);
  // Keep central clearing around tree & frozen pond gently sloped
  const clearingFactor = THREE.MathUtils.smoothstep(distFromCenter, 4.5, 16.0);
  const hills =
    Math.sin(x * 0.14) * Math.cos(z * 0.14) * 2.1 +
    Math.sin(x * 0.06 + z * 0.08) * 2.8 +
    Math.cos(distFromCenter * 0.16) * 0.9;
  // Subtle depression for the frozen pond at x: 5.2, z: 4.5
  const pondDist = Math.hypot(x - 5.2, z - 4.5);
  const pondDip = (1.0 - THREE.MathUtils.smoothstep(pondDist, 1.8, 4.4)) * -0.45;
  return hills * clearingFactor + pondDip;
}

export function createWorld(scene, pixelRatio) {
  const world = {
    uniforms: [],
    gifts: [],
    lanterns: [],
    fireworks: null,
    sleighGroup: null,
    starGroup: null,
    treeGroup: null,
    ornamentLights: [],
    chimneySmoke: null,
    auroraMat: null,
    snowMat: null,
    spiralMat: null,
    treeGlowLight: null,
    starLight: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    starMeshMat: null,
    ornamentMaterials: [],
  };

  // --- LIGHTING (Moonlit Cinematic Night Contrast) ---
  const hemiLight = new THREE.HemisphereLight(0x3a5a96, 0x0c1428, 0.55);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const keyLight = new THREE.DirectionalLight(0xa8c9ff, 0.85);
  keyLight.position.set(-14, 24, 16);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 65;
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);
  world.keyLight = keyLight;

  const rimLight = new THREE.DirectionalLight(0x28b8e6, 0.45);
  rimLight.position.set(16, 12, -20);
  scene.add(rimLight);
  world.rimLight = rimLight;

  const treeGlowLight = new THREE.PointLight(0xffb84d, 9.5, 16, 1.8);
  treeGlowLight.position.set(0, 3.6, 0);
  scene.add(treeGlowLight);
  world.treeGlowLight = treeGlowLight;

  const starLight = new THREE.PointLight(0xffe184, 8.5, 18, 1.7);
  starLight.position.set(0, 9.7, 0);
  scene.add(starLight);
  world.starLight = starLight;

  // --- STARFIELD SKY ---
  const starCount = 2400;
  const starPos = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starCol = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe6ff'),
    new THREE.Color('#ffe4b5'),
    new THREE.Color('#b6d6ff'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // upper hemisphere
    const r = 68 + Math.random() * 55;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    starSize[i] = 0.8 + Math.pow(Math.random(), 2.6) * 3.4;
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

  // --- GLOWING CRESCENT / FULL MOON ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-28, 28, -46);
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff3d6 })
  );
  moonGroup.add(moonMesh);

  // Soft moon halo sprite
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d');
  const grad = hctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 240, 200, 0.7)');
  grad.addColorStop(0.35, 'rgba(170, 210, 255, 0.25)');
  grad.addColorStop(1, 'rgba(100, 160, 255, 0.0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  moonHalo.scale.set(26, 26, 1);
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

  for (let i = 0; i < 3; i++) {
    const auroraGeo = new THREE.PlaneGeometry(78 - i * 10, 19 + i * 3, 96, 12);
    // Curve the ribbon into a gentle sky arc
    const pos = auroraGeo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j);
      const curveZ = -Math.pow(x * 0.045, 2) * 5.2;
      pos.setZ(j, pos.getZ(j) + curveZ);
    }
    auroraGeo.computeVertexNormals();
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set((i - 1) * 8, 22 + i * 3.5, -36 - i * 8);
    aurora.rotation.y = (i - 1) * 0.24;
    aurora.rotation.x = 0.14;
    scene.add(aurora);
  }

  // --- SNOWY ALPINE TERRAIN ---
  const terrainGeo = new THREE.PlaneGeometry(110, 110, 110, 110);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    tPos.setY(i, terrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();

  const snowGroundMat = new THREE.MeshStandardMaterial({
    color: 0x7d9bc4,
    roughness: 0.85,
    metalness: 0.05,
  });
  const terrain = new THREE.Mesh(terrainGeo, snowGroundMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- FROZEN REFLECTIVE POND ---
  const pondGeo = new THREE.CircleGeometry(3.8, 48);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a365c,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    transparent: true,
    opacity: 0.92,
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.position.set(5.2, -0.22, 4.5);
  pond.receiveShadow = true;
  scene.add(pond);

  // Subtle snowy rim around pond
  const iceRimGeo = new THREE.TorusGeometry(3.82, 0.22, 10, 48);
  iceRimGeo.rotateX(Math.PI / 2);
  const iceRim = new THREE.Mesh(iceRimGeo, snowGroundMat);
  iceRim.position.set(5.2, -0.22, 4.5);
  iceRim.scale.set(1, 0.35, 1);
  scene.add(iceRim);

  // --- HERO CHRISTMAS TREE ---
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);
  world.treeGroup = treeGroup;

  // Snow mound pedestal under the tree
  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 4.2, 0.5, 32),
    snowGroundMat
  );
  mound.position.y = -0.1;
  mound.receiveShadow = true;
  treeGroup.add(mound);

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.56, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.92 })
  );
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  // 7 sculpted pine tiers with snowy frosted caps
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x0b3a2b,
    roughness: 0.74,
    metalness: 0.06,
  });
  const frostMat = new THREE.MeshStandardMaterial({
    color: 0x9ab8df,
    roughness: 0.78,
    metalness: 0.05,
  });

  const tiers = [
    { y: 2.35, r: 3.15, h: 2.35 },
    { y: 3.55, r: 2.68, h: 2.2 },
    { y: 4.7, r: 2.22, h: 2.0 },
    { y: 5.75, r: 1.78, h: 1.8 },
    { y: 6.72, r: 1.36, h: 1.55 },
    { y: 7.58, r: 0.94, h: 1.32 },
    { y: 8.32, r: 0.56, h: 1.05 },
  ];

  tiers.forEach((tier, idx) => {
    const segs = 14 + (idx % 2) * 2;
    const coneGeo = new THREE.ConeGeometry(tier.r, tier.h, segs, 4);
    // Sculpt organic drooping pine boughs on the bottom edge
    const cPos = coneGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      const angle = Math.atan2(vz, vx);
      const radial = Math.hypot(vx, vz);
      if (radial > 0.05) {
        const flute = 1.0 + Math.sin(angle * (segs / 2)) * 0.085;
        const droop = vy < -tier.h * 0.25 ? Math.sin(angle * (segs / 2)) * 0.12 : 0;
        cPos.setXYZ(i, vx * flute, vy - droop, vz * flute);
      }
    }
    coneGeo.computeVertexNormals();

    const cone = new THREE.Mesh(coneGeo, pineMat);
    cone.position.y = tier.y;
    cone.rotation.y = idx * 0.45;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);

    // Subtle frosted snow cap along the upper shoulder of each tier
    const capGeo = new THREE.ConeGeometry(tier.r * 0.72, tier.h * 0.48, segs);
    const cap = new THREE.Mesh(capGeo, frostMat);
    cap.position.y = tier.y + tier.h * 0.27;
    cap.rotation.y = idx * 0.45;
    treeGroup.add(cap);
  });

  // --- RADIANT 3D STAR TOPPER ---
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 9.35, 0);
  treeGroup.add(starGroup);
  world.starGroup = starGroup;

  const starMeshMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: 0xffc842,
    emissiveIntensity: 2.2,
    metalness: 0.9,
    roughness: 0.12,
  });
  world.starMeshMat = starMeshMat;

  // Dual interlocked octahedron/tetrahedron geometric Bethlehem star
  const coreStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMeshMat);
  coreStar.scale.set(1, 1.35, 1);
  starGroup.add(coreStar);

  const crossStar1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), starMeshMat);
  crossStar1.scale.set(0.26, 1.55, 0.26);
  starGroup.add(crossStar1);

  const crossStar2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), starMeshMat);
  crossStar2.scale.set(1.35, 0.24, 0.24);
  starGroup.add(crossStar2);

  const crossStar3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), starMeshMat);
  crossStar3.scale.set(0.24, 0.24, 1.35);
  starGroup.add(crossStar3);

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffda75,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    })
  );
  starHalo.scale.set(3.8, 3.8, 1);
  starGroup.add(starHalo);

  // --- GLOSSY METALLIC ORNAMENTS ON TREE ---
  const ornamentConfigs = [
    { color: 0xffcb5c, emissive: 0x6b4400, roughness: 0.14, metalness: 0.92 }, // Champagne Gold
    { color: 0xd92644, emissive: 0x4a0410, roughness: 0.16, metalness: 0.84 }, // Velvet Ruby
    { color: 0xf4f8ff, emissive: 0x203452, roughness: 0.12, metalness: 0.95 }, // Frosted Pearl
  ];
  const ornamentMats = ornamentConfigs.map((cfg) => {
    const m = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.emissive,
      emissiveIntensity: 0.55,
      roughness: cfg.roughness,
      metalness: cfg.metalness,
    });
    world.ornamentMaterials.push(m);
    return m;
  });

  const ornamentGeo = new THREE.SphereGeometry(0.15, 20, 20);
  const capGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.06, 8);
  const capGoldMat = new THREE.MeshStandardMaterial({ color: 0xffd76b, metalness: 0.95, roughness: 0.2 });

  const ornamentCount = 68;
  for (let i = 0; i < ornamentCount; i++) {
    const t = 0.08 + (i / ornamentCount) * 0.84;
    const y = 1.65 + t * 6.85;
    const radius = THREE.MathUtils.lerp(2.95, 0.42, t) + (Math.random() - 0.5) * 0.12;
    const angle = i * 2.39996 + Math.random() * 0.25; // Golden angle distribution

    const ornGroup = new THREE.Group();
    const scale = 0.78 + Math.random() * 0.52;
    const ball = new THREE.Mesh(ornamentGeo, ornamentMats[i % ornamentMats.length]);
    ball.castShadow = true;
    ornGroup.add(ball);

    const holder = new THREE.Mesh(capGeo, capGoldMat);
    holder.position.y = 0.155;
    ornGroup.add(holder);

    ornGroup.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    ornGroup.scale.setScalar(scale);
    treeGroup.add(ornGroup);
  }

  // --- GLOWING FAIRY-LIGHT SPIRAL RIBBON AROUND TREE ---
  const spiralCount = 920;
  const spiralPos = new Float32Array(spiralCount * 3);
  const spiralProgress = new Float32Array(spiralCount);
  const spiralSize = new Float32Array(spiralCount);
  const spiralRandom = new Float32Array(spiralCount);

  for (let i = 0; i < spiralCount; i++) {
    const p = i / spiralCount;
    const turns = 6.5;
    const angle = p * Math.PI * 2 * turns;
    const y = 1.45 + p * 7.55;
    const r = THREE.MathUtils.lerp(3.25, 0.36, p) + (Math.random() - 0.5) * 0.14;
    spiralPos[i * 3] = Math.cos(angle) * r;
    spiralPos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.1;
    spiralPos[i * 3 + 2] = Math.sin(angle) * r;

    spiralProgress[i] = p;
    spiralSize[i] = 0.65 + Math.random() * 1.05;
    spiralRandom[i] = Math.random();
  }

  const spiralGeo = new THREE.BufferGeometry();
  spiralGeo.setAttribute('position', new THREE.BufferAttribute(spiralPos, 3));
  spiralGeo.setAttribute('aProgress', new THREE.BufferAttribute(spiralProgress, 1));
  spiralGeo.setAttribute('aSize', new THREE.BufferAttribute(spiralSize, 1));
  spiralGeo.setAttribute('aRandom', new THREE.BufferAttribute(spiralRandom, 1));

  const spiralMat = new THREE.ShaderMaterial({
    vertexShader: spiralRibbonVertexShader,
    fragmentShader: spiralRibbonFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uPrimaryColor: { value: THEMES.gold.primaryLight.clone() },
      uAccentColor: { value: THEMES.gold.accentLight.clone() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  world.spiralMat = spiralMat;
  world.uniforms.push(spiralMat.uniforms);
  treeGroup.add(new THREE.Points(spiralGeo, spiralMat));

  // --- INTERACTIVE 3D GIFT BOXES UNDER THE TREE ---
  const giftSpecs = [
    { x: -1.9, z: 2.1, w: 0.95, h: 0.78, d: 0.95, rot: 0.3, box: 0xc9223d, ribbon: 0xffd26a, id: 0 },
    { x: 1.75, z: 2.35, w: 0.82, h: 0.96, d: 0.82, rot: -0.45, box: 0x164a41, ribbon: 0xffcf6e, id: 1 },
    { x: 0.15, z: 2.95, w: 1.12, h: 0.68, d: 0.84, rot: 0.12, box: 0x1d356b, ribbon: 0xf4e4c1, id: 2 },
    { x: -2.65, z: 0.55, w: 0.78, h: 0.78, d: 0.78, rot: 0.72, box: 0x9b1d42, ribbon: 0xfff0c2, id: 3 },
    { x: 2.55, z: 0.85, w: 0.92, h: 0.65, d: 0.92, rot: -0.22, box: 0xd99b26, ribbon: 0xb81d38, id: 4 },
    { x: -0.95, z: 3.1, w: 0.64, h: 0.56, d: 0.64, rot: -0.65, box: 0x7c2d64, ribbon: 0xffd780, id: 5 },
  ];

  giftSpecs.forEach((g) => {
    const giftGroup = new THREE.Group();
    const baseY = terrainHeight(g.x, g.z) + g.h * 0.5 + 0.08;
    giftGroup.position.set(g.x, baseY, g.z);
    giftGroup.rotation.y = g.rot;

    const boxMat = new THREE.MeshStandardMaterial({
      color: g.box,
      roughness: 0.35,
      metalness: 0.22,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: g.ribbon,
      emissive: g.ribbon,
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.78,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(body);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(g.w * 1.06, g.h * 0.22, g.d * 1.06),
      boxMat
    );
    lid.position.y = g.h * 0.44;
    lid.castShadow = true;
    lid.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(lid);

    // Cross satin ribbons
    const rib1 = new THREE.Mesh(
      new THREE.BoxGeometry(g.w * 1.08, g.h * 1.06, g.d * 0.17),
      ribbonMat
    );
    rib1.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib1);

    const rib2 = new THREE.Mesh(
      new THREE.BoxGeometry(g.w * 0.17, g.h * 1.06, g.d * 1.08),
      ribbonMat
    );
    rib2.userData = { isGift: true, giftId: g.id, giftGroup };
    giftGroup.add(rib2);

    // Sculpted ribbon bow on top
    const bowGeo = new THREE.TorusGeometry(0.14, 0.04, 10, 20);
    const bow1 = new THREE.Mesh(bowGeo, ribbonMat);
    bow1.position.set(-0.1, g.h * 0.62, 0);
    bow1.rotation.set(0.3, 0.3, 0.6);
    giftGroup.add(bow1);

    const bow2 = new THREE.Mesh(bowGeo, ribbonMat);
    bow2.position.set(0.1, g.h * 0.62, 0);
    bow2.rotation.set(0.3, -0.3, -0.6);
    giftGroup.add(bow2);

    giftGroup.userData = {
      baseY,
      phase: Math.random() * Math.PI * 2,
      hoverAmount: 0,
      giftId: g.id,
    };

    scene.add(giftGroup);
    world.gifts.push(giftGroup);
  });

  // --- COZY NORDIC CABIN WITH GLOWING WINDOWS & CHIMNEY SMOKE ---
  const cabinGroup = new THREE.Group();
  const cabinX = -8.4;
  const cabinZ = -5.2;
  cabinGroup.position.set(cabinX, terrainHeight(cabinX, cabinZ) + 0.15, cabinZ);
  cabinGroup.rotation.y = 0.56;
  scene.add(cabinGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x47291b, roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2a170e, roughness: 0.9 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd57a,
    emissive: 0xffae38,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.35, 3.1), woodMat);
  walls.position.y = 1.18;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cabinGroup.add(walls);

  // A-frame snowy roof
  const roofGeo = new THREE.ConeGeometry(3.35, 2.15, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, darkWoodMat);
  roof.position.y = 3.28;
  roof.scale.set(1.05, 1, 0.9);
  roof.castShadow = true;
  cabinGroup.add(roof);

  const snowRoof = new THREE.Mesh(roofGeo, frostMat);
  snowRoof.position.y = 3.42;
  snowRoof.scale.set(1.08, 0.98, 0.93);
  cabinGroup.add(snowRoof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), darkWoodMat);
  chimney.position.set(1.05, 3.7, -0.55);
  cabinGroup.add(chimney);

  // Glowing cozy windows + wooden mullions
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), warmWindowMat);
  win1.position.set(-0.95, 1.35, 1.57);
  cabinGroup.add(win1);

  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), warmWindowMat);
  win2.position.set(0.95, 1.35, 1.57);
  cabinGroup.add(win2);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.45, 0.12), darkWoodMat);
  door.position.set(0, 0.72, 1.55);
  cabinGroup.add(door);

  const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.85), warmWindowMat);
  sideWin.position.set(1.92, 1.35, 0);
  sideWin.rotation.y = Math.PI / 2;
  cabinGroup.add(sideWin);

  const cabinLight = new THREE.PointLight(0xffaa44, 9, 14, 1.8);
  cabinLight.position.set(0, 1.7, 2.6);
  cabinGroup.add(cabinLight);

  // Rising chimney smoke puffs
  const smokeCount = 26;
  const smokeParticles = [];
  const smokeGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xdce8ff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  for (let i = 0; i < smokeCount; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.userData = {
      age: Math.random(),
      speed: 0.14 + Math.random() * 0.08,
      driftX: (Math.random() - 0.5) * 0.35,
      driftZ: (Math.random() - 0.5) * 0.35,
    };
    cabinGroup.add(puff);
    smokeParticles.push(puff);
  }
  world.chimneySmoke = smokeParticles;

  // --- VINTAGE WINTER STREET LAMPS ---
  const lampPositions = [
    [-4.1, 3.8],
    [3.8, -1.6],
    [-5.8, -1.5],
  ];
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a2232, metalness: 0.8, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffba42,
    emissiveIntensity: 2.5,
  });

  lampPositions.forEach(([lx, lz]) => {
    const ly = terrainHeight(lx, lz);
    const lamp = new THREE.Group();
    lamp.position.set(lx, ly, lz);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 3.1, 10), ironMat);
    pole.position.y = 1.55;
    pole.castShadow = true;
    lamp.add(pole);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), bulbMat);
    head.position.y = 3.22;
    lamp.add(head);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), ironMat);
    cap.position.y = 3.46;
    lamp.add(cap);

    const lGlow = new THREE.PointLight(0xffc366, 5.5, 11, 2);
    lGlow.position.y = 3.2;
    lamp.add(lGlow);

    scene.add(lamp);
  });

  // --- SURROUNDING SNOW-DUSTED PINE FOREST (InstancedMesh for 60fps) ---
  const forestCount = 72;
  const trunkInstGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.2, 7);
  const cone1Geo = new THREE.ConeGeometry(1.15, 2.4, 8);
  const cone2Geo = new THREE.ConeGeometry(0.85, 2.0, 8);
  const snowCapInstGeo = new THREE.ConeGeometry(0.58, 1.1, 8);

  const forestTrunks = new THREE.InstancedMesh(trunkInstGeo, woodMat, forestCount);
  const forestLower = new THREE.InstancedMesh(cone1Geo, pineMat, forestCount);
  const forestUpper = new THREE.InstancedMesh(cone2Geo, pineMat, forestCount);
  const forestCaps = new THREE.InstancedMesh(snowCapInstGeo, frostMat, forestCount);

  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  while (placed < forestCount && attempts < 400) {
    attempts++;
    const angle = Math.random() * Math.PI * 2;
    const radius = 10.5 + Math.random() * 28;
    const fx = Math.cos(angle) * radius;
    const fz = Math.sin(angle) * radius;

    // Avoid overlapping cabin or pond or camera hero corridor
    if (Math.hypot(fx - cabinX, fz - cabinZ) < 5.5) continue;
    if (Math.hypot(fx - 5.2, fz - 4.5) < 5.2) continue;
    if (fz > 4 && Math.abs(fx) < 6.5) continue;

    const fy = terrainHeight(fx, fz);
    const s = 0.72 + Math.random() * 1.15;
    const rot = Math.random() * Math.PI * 2;

    dummy.position.set(fx, fy + 0.5 * s, fz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    forestTrunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(fx, fy + 1.85 * s, fz);
    dummy.updateMatrix();
    forestLower.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(fx, fy + 3.05 * s, fz);
    dummy.updateMatrix();
    forestUpper.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(fx, fy + 3.56 * s, fz);
    dummy.updateMatrix();
    forestCaps.setMatrixAt(placed, dummy.matrix);

    placed++;
  }
  forestTrunks.count = placed;
  forestLower.count = placed;
  forestUpper.count = placed;
  forestCaps.count = placed;
  scene.add(forestTrunks, forestLower, forestUpper, forestCaps);

  // --- SANTA'S MAGICAL SLEIGH ARCING ACROSS THE NIGHT SKY ---
  const sleighGroup = new THREE.Group();
  const sleighGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd275,
    emissive: 0xffb838,
    emissiveIntensity: 1.8,
    metalness: 0.9,
    roughness: 0.2,
  });
  const sleighRedMat = new THREE.MeshStandardMaterial({
    color: 0xe62b4a,
    emissive: 0xa6122b,
    emissiveIntensity: 1.2,
  });

  // Stylized sleigh body
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.7), sleighRedMat);
  sleighGroup.add(sBody);
  const runner1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.08), sleighGoldMat);
  runner1.position.set(0, -0.35, 0.34);
  sleighGroup.add(runner1);
  const runner2 = runner1.clone();
  runner2.position.z = -0.34;
  sleighGroup.add(runner2);

  // 3 glowing stylized reindeer ahead of sleigh
  for (let r = 0; r < 3; r++) {
    const deer = new THREE.Group();
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.3, 0.26), sleighGoldMat);
    deer.add(dBody);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), sleighGoldMat);
    dHead.position.set(0.38, 0.24, 0);
    deer.add(dHead);
    // Rudolph glowing red nose on the lead reindeer!
    if (r === 2) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff2244 })
      );
      nose.position.set(0.54, 0.24, 0);
      deer.add(nose);
    }
    deer.position.set(2.0 + r * 1.15, 0.1 + r * 0.08, (r % 2 === 0 ? 1 : -1) * 0.24);
    deer.userData = { index: r };
    sleighGroup.add(deer);
  }

  const sleighHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffd57a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  sleighHalo.scale.set(6, 3.2, 1);
  sleighGroup.add(sleighHalo);

  sleighGroup.position.set(-30, 16, -24);
  scene.add(sleighGroup);
  world.sleighGroup = sleighGroup;

  // --- GPU 3D SNOWFALL SYSTEM (3,600 snowflakes) ---
  const snowCount = 3600;
  const snowPos = new Float32Array(snowCount * 3);
  const snowScale = new Float32Array(snowCount);
  const snowRand = new Float32Array(snowCount);
  const bounds = new THREE.Vector3(58, 34, 58);

  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * bounds.x;
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * bounds.y;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * bounds.z;
    snowScale[i] = 0.55 + Math.pow(Math.random(), 2.0) * 2.1;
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
      uFallSpeed: { value: 1.55 },
      uWindStrength: { value: 0.45 },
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

  // --- SHARED 3D PARTICLE POOL FOR FIREWORKS + CLICK STARDUST BURSTS ---
  const maxBurstParticles = 2400;
  const bPos = new Float32Array(maxBurstParticles * 3);
  const bVel = new Float32Array(maxBurstParticles * 3);
  const bColor = new Float32Array(maxBurstParticles * 3);
  const bSize = new Float32Array(maxBurstParticles);
  const bAlpha = new Float32Array(maxBurstParticles);
  const bLife = new Float32Array(maxBurstParticles);
  const bMaxLife = new Float32Array(maxBurstParticles);

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(bColor, 3));
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  burstGeo.setAttribute('aAlpha', new THREE.BufferAttribute(bAlpha, 1));

  const burstMat = new THREE.ShaderMaterial({
    vertexShader: burstParticleVertexShader,
    fragmentShader: burstParticleFragmentShader,
    uniforms: {
      uPixelRatio: { value: pixelRatio },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);

  let nextParticleIndex = 0;

  function spawnBurst(origin, count, speedRange, colors, gravityScale = 1.0, sizeScale = 1.0) {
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
      bVel[idx * 3 + 1] = Math.cos(phi) * speed + (gravityScale < 0.5 ? 1.2 : 0.4);
      bVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = colors[Math.floor(Math.random() * colors.length)];
      bColor[idx * 3] = c.r;
      bColor[idx * 3 + 1] = c.g;
      bColor[idx * 3 + 2] = c.b;

      bSize[idx] = (1.1 + Math.random() * 1.9) * sizeScale;
      bLife[idx] = 0;
      bMaxLife[idx] = 1.3 + Math.random() * 1.3;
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
      // Air drag + gentle gravity
      bVel[i * 3] *= 1 - dt * 1.15;
      bVel[i * 3 + 1] = bVel[i * 3 + 1] * (1 - dt * 1.05) - dt * 2.8;
      bVel[i * 3 + 2] *= 1 - dt * 1.15;

      bPos[i * 3] += bVel[i * 3] * dt;
      bPos[i * 3 + 1] += bVel[i * 3 + 1] * dt;
      bPos[i * 3 + 2] += bVel[i * 3 + 2] * dt;

      bAlpha[i] = Math.pow(1.0 - progress, 1.45);
    }
    if (anyActive) {
      burstGeo.attributes.position.needsUpdate = true;
      burstGeo.attributes.aAlpha.needsUpdate = true;
    }
  }

  // --- FLOATING 3D WISH LANTERNS SPAWNER ---
  const lanternBodyGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.56, 12, 1, false);
  const lanternMatBase = new THREE.MeshStandardMaterial({
    color: 0xffcc66,
    emissive: 0xff8c2b,
    emissiveIntensity: 2.2,
    roughness: 0.4,
    transparent: true,
    opacity: 0.92,
  });

  function spawnWishLantern(wishText = '', customColor = null) {
    const group = new THREE.Group();
    const mat = lanternMatBase.clone();
    if (customColor) {
      mat.color.set(customColor);
      mat.emissive.set(customColor);
    }

    const body = new THREE.Mesh(lanternBodyGeo, mat);
    group.add(body);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: customColor || 0xffb347,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    glow.scale.set(2.2, 2.2, 1);
    group.add(glow);

    // Start near foreground/tree and gently rise into the starry aurora sky
    const startAngle = Math.random() * Math.PI * 2;
    const startRadius = 2.6 + Math.random() * 5.2;
    group.position.set(
      Math.cos(startAngle) * startRadius,
      1.6 + Math.random() * 1.2,
      Math.sin(startAngle) * startRadius
    );

    group.userData = {
      wishText,
      riseSpeed: 0.65 + Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.45 + Math.random() * 0.5,
      baseX: group.position.x,
      baseZ: group.position.z,
      maxY: 16 + Math.random() * 12,
    };

    scene.add(group);
    world.lanterns.push(group);

    // Cap total lanterns cleanly
    if (world.lanterns.length > 36) {
      const oldest = world.lanterns.shift();
      scene.remove(oldest);
    }

    // Golden sparkle burst on release
    spawnBurst(
      group.position,
      36,
      [0.8, 2.8],
      [new THREE.Color('#ffe082'), new THREE.Color('#ff9d47'), new THREE.Color('#ffffff')],
      0.35,
      0.9
    );
    return group;
  }

  // Pre-seed 8 serene floating lanterns in the night sky so the world feels alive immediately
  for (let i = 0; i < 8; i++) {
    const l = spawnWishLantern('');
    l.position.y = 7.5 + Math.random() * 13;
    l.position.x = (Math.random() - 0.5) * 24;
    l.position.z = -4 - Math.random() * 18;
    l.userData.baseX = l.position.x;
    l.userData.baseZ = l.position.z;
  }

  world.spawnBurst = spawnBurst;
  world.updateBurstParticles = updateBurstParticles;
  world.spawnWishLantern = spawnWishLantern;
  world.haloTex = haloTex;

  return world;
}
