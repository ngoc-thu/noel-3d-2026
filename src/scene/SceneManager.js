import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWorld, THEMES } from './createWorld.js';
import { cinemaGradeShader } from './shaders.js';

// 5-Act Photographic Cinema Camera Rig synced to scroll [0..1]
const CAMERA_WAYPOINTS = [
  {
    t: 0.0, // Act I: Low-angle photographic reveal showing REAL mirror reflection in frozen lake + towering Spruce + Chalets + Alps
    pos: new THREE.Vector3(0.0, 4.4, 21.8),
    look: new THREE.Vector3(0.0, 5.4, 0.0),
  },
  {
    t: 0.25, // Act II: Gliding low across the mirrored frozen lake catching chalet & aurora reflections
    pos: new THREE.Vector3(12.2, 2.9, 15.8),
    look: new THREE.Vector3(-1.4, 5.2, 0.0),
  },
  {
    t: 0.5, // Act III: Intimate cobblestone plaza & velvet luxury gift boxes under warm Victorian lamps
    pos: new THREE.Vector3(-4.2, 2.7, 9.8),
    look: new THREE.Vector3(-0.5, 1.8, 0.8),
  },
  {
    t: 0.76, // Act IV: Looking upward through snow-dusted spruce crown & Bethlehem star into Aurora & Sky Lanterns
    pos: new THREE.Vector3(5.6, 6.8, 12.2),
    look: new THREE.Vector3(-1.5, 14.8, -14.0),
  },
  {
    t: 1.0, // Act V: Wide Alpine Valley Panorama for 3D Fireworks
    pos: new THREE.Vector3(-2.4, 8.6, 25.5),
    look: new THREE.Vector3(0.0, 6.8, -2.0),
  },
];

export class SceneManager {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();
    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    this.freeExplore = false;
    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.hoveredGift = null;
    this.currentThemeKey = 'gold';
    this.snowMode = 'normal';
    this.cometTimer = 0;
    this.wandTimer = 0;
    this.lastMouseMoveTime = 0;
    this.autoFireworkTimer = 0;

    this.init();
  }

  init() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    this.scene = new THREE.Scene();
    this.scene.background = THEMES.gold.zenith.clone();
    this.scene.fog = new THREE.FogExp2(THEMES.gold.fog.getHex(), 0.0115);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 300);
    this.camera.position.copy(CAMERA_WAYPOINTS[0].pos);
    this.currentLookAt = CAMERA_WAYPOINTS[0].look.clone();
    this.camera.lookAt(this.currentLookAt);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    // Realistic PBR specular reflections on baubles, snow glints & wrought iron
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    // Photographic Post-Processing Pipeline: Render -> Selective HDR Bloom -> ACES Output -> Cinema Grade
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.38, // natural optical halation around fairy bulbs, gas lamps & star
      0.46,
      0.98
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.cinemaPass = new ShaderPass(cinemaGradeShader);
    this.composer.addPass(this.cinemaPass);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxPolarAngle = Math.PI * 0.488;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 42;
    this.controls.target.set(0, 5.5, 0);
    this.controls.enabled = false;

    this.world = createWorld(this.scene, pixelRatio);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('click', this.onCanvasClick);

    this.animate();
  }

  setScrollProgress(p) {
    this.targetScrollProgress = THREE.MathUtils.clamp(p, 0, 1);
  }

  setFreeExplore(enabled) {
    this.freeExplore = enabled;
    this.controls.enabled = enabled;
    if (enabled) {
      this.controls.target.copy(this.currentLookAt);
      this.controls.update();
    }
  }

  setTheme(themeKey) {
    const theme = THEMES[themeKey];
    if (!theme) return;
    this.currentThemeKey = themeKey;
    this.targetTheme = theme;
  }

  setSnowMode(mode) {
    this.snowMode = mode;
    const u = this.world.snowMat.uniforms;
    if (mode === 'light') {
      u.uFallSpeed.value = 0.8;
      u.uWindStrength.value = 0.14;
    } else if (mode === 'blizzard') {
      u.uFallSpeed.value = 3.8;
      u.uWindStrength.value = 2.7;
    } else {
      u.uFallSpeed.value = 1.35;
      u.uWindStrength.value = 0.38;
    }
  }

  launchWishLantern(wishText) {
    const palette = ['#ffd470', '#ff9452', '#ff85c0', '#70f2ff', '#ffeaa3'];
    return this.world.spawnWishLantern(wishText, palette[Math.floor(Math.random() * palette.length)]);
  }

  launchFireworksSalvo(count = 4) {
    const palettes = [
      [new THREE.Color('#ffd372'), new THREE.Color('#ff8c38'), new THREE.Color('#fff5d6')],
      [new THREE.Color('#ff4d7d'), new THREE.Color('#ff9ec7'), new THREE.Color('#ffd780')],
      [new THREE.Color('#28f7c8'), new THREE.Color('#4fa8ff'), new THREE.Color('#e0ffff')],
      [new THREE.Color('#bd7eff'), new THREE.Color('#ff66b5'), new THREE.Color('#ffe082')],
    ];

    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 24,
          13.0 + Math.random() * 7.5,
          -8 - Math.random() * 12
        );
        const colors = palettes[Math.floor(Math.random() * palettes.length)];
        this.world.spawnBurst(origin, 175, [3.6, 9.8], colors, 0.95, 1.35, [1.4, 2.5]);
        this.world.spawnShockwave(origin, colors[0].getHex(), this.camera.position);
        if (this.callbacks.onFireworkExplode) this.callbacks.onFireworkExplode();
      }, i * 310);
    }
  }

  triggerGiftSparkle(giftId) {
    const gift = this.world.gifts.find((g) => g.userData.giftId === giftId) || this.world.gifts[0];
    if (!gift) return;
    const pos = gift.position.clone().add(new THREE.Vector3(0, 0.55, 0));
    this.world.spawnBurst(pos, 95, [1.8, 5.5], [new THREE.Color('#ffe082'), new THREE.Color('#ff4d6d'), new THREE.Color('#ffffff')], 0.45, 1.15);
    this.world.spawnShockwave(pos, 0xffe082, null);
  }

  onPointerMove = (e) => {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.lastMouseMoveTime = performance.now();

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.world.gifts, true);
    if (hits.length > 0 && hits[0].object.userData.isGift) {
      this.hoveredGift = hits[0].object.userData.giftGroup;
      document.body.style.cursor = 'pointer';
    } else {
      this.hoveredGift = null;
      document.body.style.cursor = '';
    }
  };

  onCanvasClick = (e) => {
    if (e.target.closest('button, a, input, textarea, .interactive-card, .modal-card, .hud-dock, nav, header, .chapter-rail')) {
      return;
    }

    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const giftHits = this.raycaster.intersectObjects(this.world.gifts, true);
    if (giftHits.length > 0 && giftHits[0].object.userData.isGift) {
      const giftId = giftHits[0].object.userData.giftId;
      this.triggerGiftSparkle(giftId);
      if (this.callbacks.onGiftClick) this.callbacks.onGiftClick(giftId);
      return;
    }

    const ray = this.raycaster.ray;
    const burstPoint = ray.origin.clone().add(ray.direction.clone().multiplyScalar(13.5));
    const theme = THEMES[this.currentThemeKey];
    this.world.spawnBurst(burstPoint, 50, [1.2, 4.0], [theme.primaryLight, theme.accentLight, new THREE.Color('#ffffff')], 0.28, 0.9);
    this.world.spawnShockwave(burstPoint, theme.primaryLight.getHex(), this.camera.position);
    if (this.callbacks.onMagicClick) this.callbacks.onMagicClick();
  };

  onResize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);

    this.world.uniforms.forEach((u) => {
      if (u.uPixelRatio) u.uPixelRatio.value = pixelRatio;
    });
  };

  interpolateCamera(progress) {
    let start = CAMERA_WAYPOINTS[0];
    let end = CAMERA_WAYPOINTS[CAMERA_WAYPOINTS.length - 1];
    for (let i = 0; i < CAMERA_WAYPOINTS.length - 1; i++) {
      if (progress >= CAMERA_WAYPOINTS[i].t && progress <= CAMERA_WAYPOINTS[i + 1].t) {
        start = CAMERA_WAYPOINTS[i];
        end = CAMERA_WAYPOINTS[i + 1];
        break;
      }
    }
    const span = Math.max(end.t - start.t, 0.0001);
    const localT = THREE.MathUtils.clamp((progress - start.t) / span, 0, 1);
    const eased = localT * localT * localT * (localT * (localT * 6 - 15) + 10);
    return {
      pos: new THREE.Vector3().lerpVectors(start.pos, end.pos, eased),
      look: new THREE.Vector3().lerpVectors(start.look, end.look, eased),
    };
  }

  updateThemeLerp(dt) {
    if (!this.targetTheme) return;
    const rate = Math.min(dt * 3.0, 1);
    const t = this.targetTheme;

    this.scene.background.lerp(t.zenith, rate);
    this.scene.fog.color.lerp(t.fog, rate);
    this.world.skyMat.uniforms.uZenithColor.value.lerp(t.zenith, rate);
    this.world.skyMat.uniforms.uHorizonColor.value.lerp(t.horizon, rate);
    this.world.skyMat.uniforms.uMistGlowColor.value.lerp(t.auroraB, rate);
    this.world.auroraMat.uniforms.uColorA.value.lerp(t.auroraA, rate);
    this.world.auroraMat.uniforms.uColorB.value.lerp(t.auroraB, rate);
    this.world.auroraMat.uniforms.uColorC.value.lerp(t.auroraC, rate);
    this.world.treeLightsMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, rate);
    this.world.treeLightsMat.uniforms.uAccentColor.value.lerp(t.accentLight, rate);
    this.world.godRayMat.uniforms.uRayColor.value.lerp(t.starColor, rate);
    this.world.iceGlazeMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, rate);
    this.world.iceGlazeMat.uniforms.uAuroraA.value.lerp(t.auroraA, rate);
    this.world.snowMat.uniforms.uSnowTint.value.lerp(t.snowTint, rate);
    this.world.snowMat.uniforms.uWarmColor.value.lerp(t.primaryLight, rate);
    this.world.treeGlowLight.color.lerp(t.primaryLight, rate);
    this.world.starLight.color.lerp(t.starColor, rate);
    this.world.starMeshMat.color.lerp(t.starColor, rate);
    this.world.starMeshMat.emissive.lerp(t.primaryLight, rate);
    this.world.hemiLight.color.lerp(t.ambientColor, rate);
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    this.world.uniforms.forEach((u) => {
      if (u.uTime) u.uTime.value = elapsed;
    });
    this.cinemaPass.uniforms.uTime.value = elapsed;

    this.smoothPointer.lerp(this.pointer, Math.min(dt * 4.5, 1));
    this.world.snowMat.uniforms.uMouse.value.copy(this.smoothPointer);
    this.world.treeLightsMat.uniforms.uMouse.value.copy(this.smoothPointer);

    // Subtle 3D Golden Stardust Wand Trail when moving mouse
    this.wandTimer += dt;
    if (performance.now() - this.lastMouseMoveTime < 140 && this.wandTimer > 0.05) {
      this.wandTimer = 0;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const wandPt = this.raycaster.ray.origin.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(11.5));
      const theme = THEMES[this.currentThemeKey];
      this.world.spawnBurst(wandPt, 2, [0.1, 0.45], [theme.primaryLight, new THREE.Color('#ffffff')], 0.14, 0.52, [0.5, 0.95]);
    }

    this.updateThemeLerp(dt);

    // Star topper gentle shimmer & natural wind sway on tree
    this.world.starGroup.rotation.y = elapsed * 0.45;
    this.world.treeGlowLight.intensity = 15.8 + Math.sin(elapsed * 2.2) * 1.4;
    this.world.starLight.intensity = 10.8 + Math.cos(elapsed * 2.6) * 1.2;

    // Drifting valley mist clouds
    this.world.mistClouds.forEach((m) => {
      m.position.x = m.userData.baseX + Math.sin(elapsed * 0.08 + m.userData.phase) * 3.5;
    });

    // Gift hover lift
    this.world.gifts.forEach((gift) => {
      const isHovered = this.hoveredGift === gift;
      gift.userData.hoverAmount = THREE.MathUtils.lerp(gift.userData.hoverAmount, isHovered ? 1 : 0, Math.min(dt * 8, 1));
      const lift = gift.userData.hoverAmount * 0.34;
      gift.position.y = gift.userData.baseY + lift + Math.sin(elapsed * 2.5 + gift.userData.phase) * 0.025 * gift.userData.hoverAmount;
      gift.scale.setScalar(1 + gift.userData.hoverAmount * 0.08);
    });

    // Chalet chimney smoke
    this.world.chimneySmoke.forEach((puff) => {
      puff.userData.age += dt * puff.userData.speed;
      if (puff.userData.age >= 1) puff.userData.age = 0;
      const a = puff.userData.age;
      puff.position.set(
        puff.userData.originX + Math.sin(elapsed * 0.9 + a * 5.0) * 0.3 + puff.userData.driftX * a * 2.5,
        puff.userData.originY + a * 4.5,
        puff.userData.originZ
      );
      puff.scale.setScalar(0.95 + a * 3.1);
      puff.material.opacity = Math.sin(a * Math.PI) * 0.34;
    });

    // Ethereal comet across the sky
    const cometCycle = (elapsed * 0.048) % 1.0;
    const cometAngle = THREE.MathUtils.lerp(-1.05, 1.05, cometCycle);
    this.world.cometGroup.position.set(
      Math.sin(cometAngle) * 44,
      20.5 + Math.sin(cometCycle * Math.PI) * 6.0,
      -26 - Math.cos(cometAngle) * 16
    );
    this.cometTimer += dt;
    if (this.cometTimer > 0.06 && cometCycle > 0.04 && cometCycle < 0.96) {
      this.cometTimer = 0;
      const theme = THEMES[this.currentThemeKey];
      this.world.spawnBurst(this.world.cometGroup.position, 3, [0.14, 0.6], [theme.starColor, new THREE.Color('#ffffff')], 0.08, 0.65, [0.8, 1.5]);
    }

    // Periodic shooting stars
    this.world.shootingStars.forEach((meteor) => {
      meteor.userData.timer -= dt;
      if (meteor.userData.timer <= 0) {
        if (meteor.userData.timer < -meteor.userData.duration) {
          meteor.userData.timer = 5.0 + Math.random() * 8.0;
          meteor.material.opacity = 0;
          const sx = (Math.random() - 0.5) * 72;
          const sy = 28 + Math.random() * 20;
          const sz = -48 - Math.random() * 24;
          meteor.userData.startPos.set(sx, sy, sz);
          const dirX = sx > 0 ? -1 : 1;
          meteor.userData.vel.set(dirX * (28 + Math.random() * 14), -12 - Math.random() * 6, 4);
          meteor.position.copy(meteor.userData.startPos);
          meteor.lookAt(meteor.position.clone().add(meteor.userData.vel));
          meteor.rotateY(Math.PI / 2);
        } else {
          const p = -meteor.userData.timer / meteor.userData.duration;
          meteor.position.addScaledVector(meteor.userData.vel, dt);
          meteor.material.opacity = Math.sin(p * Math.PI) * 0.8;
        }
      }
    });

    // Expanding shockwaves
    for (let i = this.world.shockwaves.length - 1; i >= 0; i--) {
      const ring = this.world.shockwaves[i];
      ring.userData.age += dt;
      const p = ring.userData.age / ring.userData.maxAge;
      if (p >= 1) {
        this.scene.remove(ring);
        ring.material.dispose();
        this.world.shockwaves.splice(i, 1);
      } else {
        ring.scale.setScalar(1 + Math.pow(p, 0.65) * 13.0);
        ring.material.opacity = (1 - p) * 0.68;
      }
    }

    // Floating lanterns
    this.world.lanterns.forEach((l) => {
      l.position.y += l.userData.riseSpeed * dt;
      l.position.x = l.userData.baseX + Math.sin(elapsed * 0.6 + l.userData.swayPhase) * l.userData.swayAmp;
      l.position.z = l.userData.baseZ + Math.cos(elapsed * 0.48 + l.userData.swayPhase) * l.userData.swayAmp;
      l.rotation.y = elapsed * 0.3 + l.userData.swayPhase;
      if (l.position.y > l.userData.maxY) l.position.y = 5.5 + Math.random() * 3.0;
    });

    this.world.updateBurstParticles(dt);

    if (this.scrollProgress > 0.88) {
      this.autoFireworkTimer += dt;
      if (this.autoFireworkTimer > 4.0) {
        this.autoFireworkTimer = 0;
        this.launchFireworksSalvo(1);
      }
    }

    if (this.freeExplore) {
      this.controls.update();
    } else {
      this.scrollProgress = THREE.MathUtils.lerp(this.scrollProgress, this.targetScrollProgress, Math.min(dt * 4.0, 1));
      const { pos, look } = this.interpolateCamera(this.scrollProgress);
      const ambientX = Math.sin(elapsed * 0.22) * 0.45;
      const ambientY = Math.cos(elapsed * 0.28) * 0.18;
      this.camera.position.set(
        pos.x + ambientX + this.smoothPointer.x * 1.25,
        pos.y + ambientY + this.smoothPointer.y * 0.6,
        pos.z
      );
      this.currentLookAt.lerp(look, Math.min(dt * 5.5, 1));
      this.camera.lookAt(this.currentLookAt);
    }

    this.composer.render();
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('click', this.onCanvasClick);
    this.renderer.dispose();
  }
}
