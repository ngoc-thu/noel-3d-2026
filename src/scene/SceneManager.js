import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWorld, THEMES } from './createWorld.js';

// Camera keyframes synced to scroll progress [0..1]
// Designed so the 3D scene frames beautifully alongside each editorial section
const CAMERA_WAYPOINTS = [
  {
    t: 0.0, // Hero: Christmas Tree right-center with headroom for Star, aurora & moon behind
    pos: new THREE.Vector3(-4.6, 4.9, 15.6),
    look: new THREE.Vector3(-1.3, 4.7, 0.0),
  },
  {
    t: 0.25, // Winter Mood / Lighting Showcase: closer sweeping orbit around tree & pond
    pos: new THREE.Vector3(7.6, 4.2, 10.6),
    look: new THREE.Vector3(0.4, 4.5, 0.0),
  },
  {
    t: 0.52, // Secret Gifts & Nordic Cabin: low intimate angle near gifts & warm cabin glow
    pos: new THREE.Vector3(-2.6, 2.35, 8.2),
    look: new THREE.Vector3(-1.4, 1.55, 0.2),
  },
  {
    t: 0.78, // Wish Lanterns Sky: tilt upward through tree star into aurora & floating lanterns
    pos: new THREE.Vector3(4.5, 5.4, 9.6),
    look: new THREE.Vector3(-1.0, 11.4, -10.0),
  },
  {
    t: 1.0, // Finale Fireworks Panorama: grand majestic wide orbit over whole snowy valley
    pos: new THREE.Vector3(0.0, 7.6, 18.2),
    look: new THREE.Vector3(0.0, 5.6, -2.0),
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
    this.snowMode = 'normal'; // light | normal | blizzard
    this.sleighTimer = 0;
    this.autoFireworkTimer = 0;

    this.init();
  }

  init() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    this.scene = new THREE.Scene();
    this.scene.background = THEMES.gold.bg.clone();
    this.scene.fog = new THREE.FogExp2(THEMES.gold.fog.getHex(), 0.017);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 220);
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
    this.renderer.toneMappingExposure = 0.96;

    // Procedural HDR reflections for metallic ornaments & frozen lake
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    // Post-processing with tuned HDR selective UnrealBloomPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.48, // strength — crisp cinema glow without hazing out snow
      0.45, // radius
      1.02 // HDR threshold — only true emissives (star, lights, aurora, fireworks) bloom!
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // OrbitControls for interactive Free Explore mode
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 30;
    this.controls.target.set(0, 4.2, 0);
    this.controls.enabled = false;

    // Build the entire 3D winter wonderland
    this.world = createWorld(this.scene, pixelRatio);

    // Event listeners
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
      u.uFallSpeed.value = 0.9;
      u.uWindStrength.value = 0.18;
    } else if (mode === 'blizzard') {
      u.uFallSpeed.value = 3.8;
      u.uWindStrength.value = 2.6;
    } else {
      u.uFallSpeed.value = 1.55;
      u.uWindStrength.value = 0.45;
    }
  }

  launchWishLantern(wishText) {
    const palette = ['#ffd06b', '#ff8c52', '#ff7fb8', '#7cf2ff', '#ffe699'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    return this.world.spawnWishLantern(wishText, color);
  }

  launchFireworksSalvo(count = 3) {
    const palettes = [
      [new THREE.Color('#ffd06b'), new THREE.Color('#ff8c38'), new THREE.Color('#fff5cc')],
      [new THREE.Color('#ff4d7d'), new THREE.Color('#ff9ec7'), new THREE.Color('#ffd780')],
      [new THREE.Color('#38f5c8'), new THREE.Color('#4fa8ff'), new THREE.Color('#e0ffff')],
      [new THREE.Color('#b678ff'), new THREE.Color('#ff66b5'), new THREE.Color('#ffe082')],
    ];

    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 18,
          10.5 + Math.random() * 6.5,
          -6 - Math.random() * 10
        );
        const colors = palettes[Math.floor(Math.random() * palettes.length)];
        this.world.spawnBurst(origin, 145, [3.2, 8.6], colors, 1.0, 1.35);
        if (this.callbacks.onFireworkExplode) {
          this.callbacks.onFireworkExplode();
        }
      }, i * 320);
    }
  }

  triggerGiftSparkle(giftId) {
    const gift = this.world.gifts.find((g) => g.userData.giftId === giftId) || this.world.gifts[0];
    if (!gift) return;
    const pos = gift.position.clone().add(new THREE.Vector3(0, 0.5, 0));
    this.world.spawnBurst(
      pos,
      85,
      [1.8, 5.5],
      [new THREE.Color('#ffd56b'), new THREE.Color('#ff4d6d'), new THREE.Color('#ffffff')],
      0.5,
      1.15
    );
  }

  onPointerMove = (e) => {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

    // Check hover on 3D gifts for cursor feedback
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
    // Ignore clicks on UI buttons/inputs/cards
    if (e.target.closest('button, a, input, textarea, .interactive-card, .modal-card, .hud-dock, nav')) {
      return;
    }

    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1) Check if a 3D Gift Box was clicked!
    const giftHits = this.raycaster.intersectObjects(this.world.gifts, true);
    if (giftHits.length > 0 && giftHits[0].object.userData.isGift) {
      const giftId = giftHits[0].object.userData.giftId;
      this.triggerGiftSparkle(giftId);
      if (this.callbacks.onGiftClick) {
        this.callbacks.onGiftClick(giftId);
      }
      return;
    }

    // 2) Otherwise emit a 3D magical stardust burst where the user clicked in 3D space
    const ray = this.raycaster.ray;
    const burstPoint = ray.origin.clone().add(ray.direction.clone().multiplyScalar(11.5));
    const theme = THEMES[this.currentThemeKey];
    this.world.spawnBurst(
      burstPoint,
      36,
      [0.9, 3.2],
      [theme.primaryLight, theme.accentLight, new THREE.Color('#ffffff')],
      0.3,
      0.85
    );
    if (this.callbacks.onMagicClick) {
      this.callbacks.onMagicClick();
    }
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
    // Find segment in CAMERA_WAYPOINTS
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
    // Smoothstep easing for cinematic camera glide
    const eased = localT * localT * (3 - 2 * localT);

    const pos = new THREE.Vector3().lerpVectors(start.pos, end.pos, eased);
    const look = new THREE.Vector3().lerpVectors(start.look, end.look, eased);
    return { pos, look };
  }

  updateThemeLerp(dt) {
    if (!this.targetTheme) return;
    const lerpRate = Math.min(dt * 3.2, 1);
    const t = this.targetTheme;

    this.scene.background.lerp(t.bg, lerpRate);
    this.scene.fog.color.lerp(t.fog, lerpRate);
    this.world.auroraMat.uniforms.uColorA.value.lerp(t.auroraA, lerpRate);
    this.world.auroraMat.uniforms.uColorB.value.lerp(t.auroraB, lerpRate);
    this.world.auroraMat.uniforms.uColorC.value.lerp(t.auroraC, lerpRate);
    this.world.spiralMat.uniforms.uPrimaryColor.value.lerp(t.primaryLight, lerpRate);
    this.world.spiralMat.uniforms.uAccentColor.value.lerp(t.accentLight, lerpRate);
    this.world.snowMat.uniforms.uSnowTint.value.lerp(t.snowTint, lerpRate);
    this.world.treeGlowLight.color.lerp(t.primaryLight, lerpRate);
    this.world.starLight.color.lerp(t.starColor, lerpRate);
    this.world.starMeshMat.color.lerp(t.starColor, lerpRate);
    this.world.starMeshMat.emissive.lerp(t.primaryLight, lerpRate);
    this.world.hemiLight.color.lerp(t.ambientColor, lerpRate);
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Update shader times
    this.world.uniforms.forEach((u) => {
      if (u.uTime) u.uTime.value = elapsed;
    });

    // Smooth pointer parallax & snow wind swirl
    this.smoothPointer.lerp(this.pointer, Math.min(dt * 4.5, 1));
    this.world.snowMat.uniforms.uMouse.value.copy(this.smoothPointer);

    // Smooth theme transitions
    this.updateThemeLerp(dt);

    // Animate Star Topper rotation & subtle glow pulse
    this.world.starGroup.rotation.y = elapsed * 0.72;
    this.world.starGroup.position.y = 9.35 + Math.sin(elapsed * 2.0) * 0.06;
    this.world.treeGlowLight.intensity = 9.2 + Math.sin(elapsed * 2.6) * 1.4;
    this.world.starLight.intensity = 8.2 + Math.cos(elapsed * 3.1) * 1.3;

    // Gentle tree alive rotation
    this.world.treeGroup.rotation.y = Math.sin(elapsed * 0.16) * 0.08;

    // Animate 3D Gift boxes hover bounce
    this.world.gifts.forEach((gift) => {
      const isHovered = this.hoveredGift === gift;
      gift.userData.hoverAmount = THREE.MathUtils.lerp(
        gift.userData.hoverAmount,
        isHovered ? 1 : 0,
        Math.min(dt * 8, 1)
      );
      const lift = gift.userData.hoverAmount * 0.35;
      gift.position.y = gift.userData.baseY + lift + Math.sin(elapsed * 2.4 + gift.userData.phase) * 0.03 * gift.userData.hoverAmount;
      gift.scale.setScalar(1 + gift.userData.hoverAmount * 0.09);
    });

    // Animate Chimney Smoke
    this.world.chimneySmoke.forEach((puff) => {
      puff.userData.age += dt * puff.userData.speed;
      if (puff.userData.age >= 1) {
        puff.userData.age = 0;
      }
      const a = puff.userData.age;
      puff.position.set(
        1.05 + Math.sin(elapsed + a * 6.0) * 0.25 + puff.userData.driftX * a * 2.2,
        4.45 + a * 3.8,
        -0.55 + puff.userData.driftZ * a * 2.2
      );
      const scale = 0.45 + a * 2.1;
      puff.scale.setScalar(scale);
      puff.material.opacity = Math.sin(a * Math.PI) * 0.25;
    });

    // Animate Santa's Sleigh gliding across the aurora sky with stardust trail
    const sleighCycle = (elapsed * 0.055) % 1.0;
    const sleighAngle = THREE.MathUtils.lerp(-0.9, 0.9, sleighCycle);
    const sx = Math.sin(sleighAngle) * 38;
    const sz = -18 - Math.cos(sleighAngle) * 14;
    const sy = 14.5 + Math.sin(sleighCycle * Math.PI) * 5.2 + Math.sin(elapsed * 2.4) * 0.35;
    const prevPos = this.world.sleighGroup.position.clone();
    this.world.sleighGroup.position.set(sx, sy, sz);
    const tangent = this.world.sleighGroup.position.clone().sub(prevPos);
    if (tangent.lengthSq() > 0.00001) {
      this.world.sleighGroup.rotation.y = Math.atan2(-tangent.z, tangent.x);
    }
    this.sleighTimer += dt;
    if (this.sleighTimer > 0.09 && sleighCycle > 0.05 && sleighCycle < 0.95) {
      this.sleighTimer = 0;
      this.world.spawnBurst(
        this.world.sleighGroup.position.clone().add(new THREE.Vector3(-0.6, -0.2, 0)),
        3,
        [0.15, 0.65],
        [new THREE.Color('#ffe082'), new THREE.Color('#ffffff')],
        0.15,
        0.65
      );
    }

    // Animate floating 3D Wish Lanterns
    this.world.lanterns.forEach((l) => {
      l.position.y += l.userData.riseSpeed * dt;
      l.position.x = l.userData.baseX + Math.sin(elapsed * 0.7 + l.userData.swayPhase) * l.userData.swayAmp;
      l.position.z = l.userData.baseZ + Math.cos(elapsed * 0.55 + l.userData.swayPhase) * l.userData.swayAmp;
      l.rotation.y = elapsed * 0.4 + l.userData.swayPhase;
      if (l.position.y > l.userData.maxY) {
        l.position.y = 4.5 + Math.random() * 2.5;
      }
    });

    // Update Fireworks & Magic Burst particles
    this.world.updateBurstParticles(dt);

    // Subtle celebratory firework near bottom section automatically every few seconds
    if (this.scrollProgress > 0.88) {
      this.autoFireworkTimer += dt;
      if (this.autoFireworkTimer > 4.2) {
        this.autoFireworkTimer = 0;
        this.launchFireworksSalvo(1);
      }
    }

    // Camera choreography vs Free Explore OrbitControls
    if (this.freeExplore) {
      this.controls.update();
    } else {
      this.scrollProgress = THREE.MathUtils.lerp(
        this.scrollProgress,
        this.targetScrollProgress,
        Math.min(dt * 4.2, 1)
      );
      const { pos, look } = this.interpolateCamera(this.scrollProgress);

      // Gentle ambient idle drift + smooth mouse parallax
      const ambientX = Math.sin(elapsed * 0.28) * 0.35;
      const ambientY = Math.cos(elapsed * 0.34) * 0.16;
      const parallaxX = this.smoothPointer.x * 1.15;
      const parallaxY = this.smoothPointer.y * 0.6;

      this.camera.position.set(
        pos.x + ambientX + parallaxX,
        pos.y + ambientY + parallaxY,
        pos.z
      );
      this.currentLookAt.lerp(look, Math.min(dt * 6, 1));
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
