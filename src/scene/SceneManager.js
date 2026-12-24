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

// 5-Act Monumental Cinema Camera Waypoints synced to scroll [0..1]
const CAMERA_WAYPOINTS = [
  {
    t: 0.0, // Act I: Grand Monumental Reveal — entire Celestial Tree, Mirror Lake & Alpine Peaks in full glory
    pos: new THREE.Vector3(0.0, 6.2, 22.8),
    look: new THREE.Vector3(0.0, 6.3, 0.0),
  },
  {
    t: 0.25, // Act II: Low Glacial Ice Sweep — right over Voronoi frozen lake catching golden & aurora reflections
    pos: new THREE.Vector3(12.4, 3.4, 15.6),
    look: new THREE.Vector3(-1.4, 5.8, 0.0),
  },
  {
    t: 0.5, // Act III: Royal Velvet Gifts on the Marble Observatory Plinth
    pos: new THREE.Vector3(-4.2, 2.85, 10.2),
    look: new THREE.Vector3(-0.6, 1.9, 0.8),
  },
  {
    t: 0.76, // Act IV: Celestial Cathedral Tilt — looking past rotating astrolabe crown & Bethlehem star into Aurora
    pos: new THREE.Vector3(5.6, 7.6, 11.8),
    look: new THREE.Vector3(-1.5, 15.2, -14.0),
  },
  {
    t: 1.0, // Act V: IMAX Grand Finale Panorama
    pos: new THREE.Vector3(-2.5, 9.4, 25.5),
    look: new THREE.Vector3(0.0, 7.2, -2.0),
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
    this.scene.background = THEMES.gold.bg.clone();
    this.scene.fog = new THREE.FogExp2(THEMES.gold.fog.getHex(), 0.0125);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 280);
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
    this.renderer.toneMappingExposure = 0.98;

    // HDR reflections for gold astrolabe rings, ornaments & crystal spires
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    // Cinema Post-Processing Pipeline: Render -> Selective HDR Bloom -> Output ToneMap -> Film Grade
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.44, // crisp fine-art glow keeping tree facets & star geometry razor sharp
      0.48, // silky radius
      0.96  // selective HDR threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.cinemaPass = new ShaderPass(cinemaGradeShader);
    this.composer.addPass(this.cinemaPass);

    // OrbitControls for 360° Free Explore Mode
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxPolarAngle = Math.PI * 0.488;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 42;
    this.controls.target.set(0, 6.2, 0);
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
      u.uFallSpeed.value = 0.85;
      u.uWindStrength.value = 0.16;
    } else if (mode === 'blizzard') {
      u.uFallSpeed.value = 3.9;
      u.uWindStrength.value = 2.8;
    } else {
      u.uFallSpeed.value = 1.45;
      u.uWindStrength.value = 0.42;
    }
  }

  launchWishLantern(wishText) {
    const palette = ['#ffd470', '#ff9452', '#ff85c0', '#70f2ff', '#ffeaa3'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    return this.world.spawnWishLantern(wishText, color);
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
        this.world.spawnBurst(origin, 175, [3.6, 9.8], colors, 0.95, 1.4, [1.4, 2.5]);
        this.world.spawnShockwave(origin, colors[0].getHex(), this.camera.position);
        if (this.callbacks.onFireworkExplode) {
          this.callbacks.onFireworkExplode();
        }
      }, i * 310);
    }
  }

  triggerGiftSparkle(giftId) {
    const gift = this.world.gifts.find((g) => g.userData.giftId === giftId) || this.world.gifts[0];
    if (!gift) return;
    const pos = gift.position.clone().add(new THREE.Vector3(0, 0.55, 0));
    this.world.spawnBurst(
      pos,
      100,
      [1.8, 5.8],
      [new THREE.Color('#ffe082'), new THREE.Color('#ff4d6d'), new THREE.Color('#ffffff')],
      0.45,
      1.2
    );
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
    if (e.target.closest('button, a, input, textarea, .interactive-card, .modal-card, .hud-dock, nav, .chapter-rail')) {
      return;
    }

    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1) Check click on 3D Gift Boxes
    const giftHits = this.raycaster.intersectObjects(this.world.gifts, true);
    if (giftHits.length > 0 && giftHits[0].object.userData.isGift) {
      const giftId = giftHits[0].object.userData.giftId;
      this.triggerGiftSparkle(giftId);
      if (this.callbacks.onGiftClick) this.callbacks.onGiftClick(giftId);
      return;
    }

    // 2) Artistic 3D Stardust Bloom + Expanding Golden Shockwave Ring
    const ray = this.raycaster.ray;
    const burstPoint = ray.origin.clone().add(ray.direction.clone().multiplyScalar(13.5));
    const theme = THEMES[this.currentThemeKey];
    this.world.spawnBurst(
      burstPoint,
      54,
      [1.2, 4.2],
      [theme.primaryLight, theme.accentLight, new THREE.Color('#ffffff')],
      0.28,
      0.95
    );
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
    // Quintic smootherstep for museum-grade glide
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

    this.scene.background.lerp(t.bg, rate);
    this.scene.fog.color.lerp(t.fog, rate);
    this.world.auroraMat.uniforms.uColorA.value.lerp(t.auroraA, rate);
    this.world.auroraMat.uniforms.uColorB.value.lerp(t.auroraB, rate);
    this.world.auroraMat.uniforms.uColorC.value.lerp(t.auroraC, rate);
    this.world.treeParticleMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, rate);
    this.world.treeParticleMat.uniforms.uAccentColor.value.lerp(t.accentLight, rate);
    this.world.treeParticleMat.uniforms.uDeepColor.value.lerp(t.deepColor, rate);
    this.world.ribbonMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, rate);
    this.world.ribbonMat.uniforms.uAccentColor.value.lerp(t.accentLight, rate);
    this.world.godRayMat.uniforms.uRayColor.value.lerp(t.starColor, rate);
    this.world.lakeMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, rate);
    this.world.lakeMat.uniforms.uAuroraA.value.lerp(t.auroraA, rate);
    this.world.lakeMat.uniforms.uAuroraB.value.lerp(t.auroraB, rate);
    this.world.snowMat.uniforms.uSnowTint.value.lerp(t.snowTint, rate);
    this.world.treeGlowLight.color.lerp(t.primaryLight, rate);
    this.world.starLight.color.lerp(t.starColor, rate);
    this.world.starMeshMat.color.lerp(t.starColor, rate);
    this.world.starMeshMat.emissive.lerp(t.primaryLight, rate);
    this.world.plinthRingMat.emissive.lerp(t.primaryLight, rate);
    this.world.hemiLight.color.lerp(t.ambientColor, rate);
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Update all GLSL shader clocks
    this.world.uniforms.forEach((u) => {
      if (u.uTime) u.uTime.value = elapsed;
    });
    this.cinemaPass.uniforms.uTime.value = elapsed;

    // Smooth mouse parallax & tree/snow magnetic reaction
    this.smoothPointer.lerp(this.pointer, Math.min(dt * 4.5, 1));
    this.world.snowMat.uniforms.uMouse.value.copy(this.smoothPointer);
    this.world.treeParticleMat.uniforms.uMouse.value.copy(this.smoothPointer);

    // Subtle 3D Golden Stardust Mouse Wand Trail when cursor actively moves
    this.wandTimer += dt;
    if (performance.now() - this.lastMouseMoveTime < 140 && this.wandTimer > 0.045) {
      this.wandTimer = 0;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const wandPt = this.raycaster.ray.origin.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(11.5));
      const theme = THEMES[this.currentThemeKey];
      this.world.spawnBurst(
        wandPt,
        2,
        [0.12, 0.55],
        [theme.primaryLight, new THREE.Color('#ffffff')],
        0.15,
        0.58,
        [0.55, 1.05]
      );
    }

    this.updateThemeLerp(dt);

    // Animate Bethlehem Star & Rotating Golden Astrolabe Rings
    this.world.starGroup.rotation.y = elapsed * 0.65;
    this.world.starGroup.position.y = 12.0 + Math.sin(elapsed * 1.9) * 0.08;
    this.world.treeGlowLight.intensity = 11.5 + Math.sin(elapsed * 2.4) * 1.8;
    this.world.starLight.intensity = 10.2 + Math.cos(elapsed * 2.9) * 1.6;
    this.world.treeGroup.rotation.y = Math.sin(elapsed * 0.12) * 0.1;

    this.world.astrolabeRings.forEach((ring) => {
      ring.rotation.y += ring.userData.speedY * dt;
      ring.rotation.x += Math.sin(elapsed * 0.5) * ring.userData.speedX * dt * 0.5;
    });

    // Animate 3D Luxury Gift Boxes hover elevation
    this.world.gifts.forEach((gift) => {
      const isHovered = this.hoveredGift === gift;
      gift.userData.hoverAmount = THREE.MathUtils.lerp(
        gift.userData.hoverAmount,
        isHovered ? 1 : 0,
        Math.min(dt * 8, 1)
      );
      const lift = gift.userData.hoverAmount * 0.38;
      gift.position.y = gift.userData.baseY + lift + Math.sin(elapsed * 2.5 + gift.userData.phase) * 0.03 * gift.userData.hoverAmount;
      gift.scale.setScalar(1 + gift.userData.hoverAmount * 0.1);
    });

    // Animate Chalet Chimney Smoke
    this.world.chimneySmoke.forEach((puff) => {
      puff.userData.age += dt * puff.userData.speed;
      if (puff.userData.age >= 1) puff.userData.age = 0;
      const a = puff.userData.age;
      puff.position.set(1.0 + Math.sin(elapsed + a * 5.0) * 0.25 + puff.userData.driftX * a * 2.4, 4.1 + a * 4.2, -0.5);
      puff.scale.setScalar(0.45 + a * 2.3);
      puff.material.opacity = Math.sin(a * Math.PI) * 0.22;
    });

    // Animate Ethereal Stardust Comet gliding across the Aurora Dome
    const cometCycle = (elapsed * 0.05) % 1.0;
    const cometAngle = THREE.MathUtils.lerp(-1.05, 1.05, cometCycle);
    const cx = Math.sin(cometAngle) * 44;
    const cz = -24 - Math.cos(cometAngle) * 16;
    const cy = 19.5 + Math.sin(cometCycle * Math.PI) * 6.5 + Math.sin(elapsed * 2.1) * 0.4;
    this.world.cometGroup.position.set(cx, cy, cz);
    this.cometTimer += dt;
    if (this.cometTimer > 0.055 && cometCycle > 0.03 && cometCycle < 0.97) {
      this.cometTimer = 0;
      const theme = THEMES[this.currentThemeKey];
      this.world.spawnBurst(
        this.world.cometGroup.position,
        4,
        [0.18, 0.75],
        [theme.starColor, theme.primaryLight, new THREE.Color('#ffffff')],
        0.1,
        0.72,
        [0.9, 1.7]
      );
    }

    // Animate Periodic Shooting Stars (Meteors)
    this.world.shootingStars.forEach((meteor) => {
      meteor.userData.timer -= dt;
      if (meteor.userData.timer <= 0) {
        if (meteor.userData.timer < -meteor.userData.duration) {
          // Reset meteor for next appearance
          meteor.userData.timer = 4.5 + Math.random() * 8.5;
          meteor.material.opacity = 0;
          const sx = (Math.random() - 0.5) * 70;
          const sy = 26 + Math.random() * 20;
          const sz = -45 - Math.random() * 25;
          meteor.userData.startPos.set(sx, sy, sz);
          const dirX = sx > 0 ? -1 : 1;
          meteor.userData.vel.set(dirX * (28 + Math.random() * 14), -12 - Math.random() * 6, 4);
          meteor.position.copy(meteor.userData.startPos);
          meteor.lookAt(meteor.position.clone().add(meteor.userData.vel));
          meteor.rotateY(Math.PI / 2);
        } else {
          const progress = -meteor.userData.timer / meteor.userData.duration;
          meteor.position.addScaledVector(meteor.userData.vel, dt);
          meteor.material.opacity = Math.sin(progress * Math.PI) * 0.85;
        }
      }
    });

    // Animate Expanding Golden Shockwave Rings
    for (let i = this.world.shockwaves.length - 1; i >= 0; i--) {
      const ring = this.world.shockwaves[i];
      ring.userData.age += dt;
      const p = ring.userData.age / ring.userData.maxAge;
      if (p >= 1) {
        this.scene.remove(ring);
        ring.material.dispose();
        this.world.shockwaves.splice(i, 1);
      } else {
        const s = 1 + Math.pow(p, 0.65) * 14.0;
        ring.scale.setScalar(s);
        ring.material.opacity = (1 - p) * 0.72;
      }
    }

    // Animate Floating 3D Wish Lanterns
    this.world.lanterns.forEach((l) => {
      l.position.y += l.userData.riseSpeed * dt;
      l.position.x = l.userData.baseX + Math.sin(elapsed * 0.65 + l.userData.swayPhase) * l.userData.swayAmp;
      l.position.z = l.userData.baseZ + Math.cos(elapsed * 0.5 + l.userData.swayPhase) * l.userData.swayAmp;
      l.rotation.y = elapsed * 0.35 + l.userData.swayPhase;
      if (l.position.y > l.userData.maxY) {
        l.position.y = 5.0 + Math.random() * 3.0;
      }
    });

    this.world.updateBurstParticles(dt);

    // Subtle celebratory firework in Act V Finale
    if (this.scrollProgress > 0.88) {
      this.autoFireworkTimer += dt;
      if (this.autoFireworkTimer > 4.0) {
        this.autoFireworkTimer = 0;
        this.launchFireworksSalvo(1);
      }
    }

    // Camera Flight vs 360° Free Explore
    if (this.freeExplore) {
      this.controls.update();
    } else {
      this.scrollProgress = THREE.MathUtils.lerp(
        this.scrollProgress,
        this.targetScrollProgress,
        Math.min(dt * 4.0, 1)
      );
      const { pos, look } = this.interpolateCamera(this.scrollProgress);
      const ambientX = Math.sin(elapsed * 0.25) * 0.55;
      const ambientY = Math.cos(elapsed * 0.3) * 0.22;
      const parallaxX = this.smoothPointer.x * 1.45;
      const parallaxY = this.smoothPointer.y * 0.72;

      this.camera.position.set(pos.x + ambientX + parallaxX, pos.y + ambientY + parallaxY, pos.z);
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
