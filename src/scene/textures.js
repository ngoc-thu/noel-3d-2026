import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1. Fresh Wind-Swept Alpine Powder Snow (Albedo + Bump + Micro-Sparkle Roughness)
export function createSnowTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bumpCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#c8d8ee';
  colCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#d4d4d4';
  roughCtx.fillRect(0, 0, size, size);

  // Soft wind-blown snow drifts (layered translucent ellipses)
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 28 + Math.random() * 85;
    const ry = 8 + Math.random() * 26;
    const bright = Math.random() > 0.5;

    const gCol = colCtx.createRadialGradient(x, y, 2, x, y, rx);
    gCol.addColorStop(0, bright ? 'rgba(235, 244, 255, 0.22)' : 'rgba(130, 158, 198, 0.16)');
    gCol.addColorStop(1, 'rgba(200, 218, 240, 0)');
    colCtx.fillStyle = gCol;
    colCtx.beginPath();
    colCtx.ellipse(x, y, rx, ry, 0.12, 0, Math.PI * 2);
    colCtx.fill();

    const gBump = bumpCtx.createRadialGradient(x, y, 1, x, y, rx);
    gBump.addColorStop(0, bright ? 'rgba(225,225,225,0.28)' : 'rgba(45,45,45,0.24)');
    gBump.addColorStop(1, 'rgba(128,128,128,0)');
    bumpCtx.fillStyle = gBump;
    bumpCtx.beginPath();
    bumpCtx.ellipse(x, y, rx, ry, 0.12, 0, Math.PI * 2);
    bumpCtx.fill();
  }

  // Micro ice-crystal sparkle glints in roughness & albedo
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const isGlint = Math.random() > 0.86;
    colCtx.fillStyle = isGlint ? 'rgba(255,255,255,0.55)' : 'rgba(170,192,224,0.16)';
    colCtx.fillRect(x, y, isGlint ? 1.5 : 2, isGlint ? 1.5 : 2);

    if (isGlint) {
      // Shiny micro-facet in roughness map (dark = low roughness = sharp specular glint!)
      roughCtx.fillStyle = '#181818';
      roughCtx.fillRect(x, y, 2, 2);
      bumpCtx.fillStyle = '#ffffff';
      bumpCtx.fillRect(x, y, 1.5, 1.5);
    }
  }

  return {
    map: finalizeTexture(colC, 14, 14, true),
    bumpMap: finalizeTexture(bumpC, 14, 14, false),
    roughnessMap: finalizeTexture(roughC, 14, 14, false),
  };
}

// 2. European Winter Cobblestone Plaza (Granite Stones + Snow-Filled Seams)
export function createCobblestoneTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bumpCtx } = makeCanvas(size, size);

  // Snow-packed mortar joints
  colCtx.fillStyle = '#b4c9e4';
  colCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#252525';
  bumpCtx.fillRect(0, 0, size, size);

  const rows = 12;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 8;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      const shade = 48 + Math.floor(Math.random() * 34);
      const blueTint = Math.floor(Math.random() * 14);

      colCtx.fillStyle = `rgb(${shade}, ${shade + 7}, ${shade + 22 + blueTint})`;
      colCtx.beginPath();
      colCtx.roundRect(x, y, w, h, 6);
      colCtx.fill();

      // Subtle snow dusting on stone edge
      const dust = colCtx.createLinearGradient(x, y, x, y + h);
      dust.addColorStop(0, 'rgba(205, 224, 248, 0.34)');
      dust.addColorStop(0.5, 'rgba(205, 224, 248, 0.0)');
      colCtx.fillStyle = dust;
      colCtx.fill();

      bumpCtx.fillStyle = `rgb(${180 + Math.floor(Math.random() * 45)}, ${180 + Math.floor(Math.random() * 45)}, ${180 + Math.floor(Math.random() * 45)})`;
      bumpCtx.beginPath();
      bumpCtx.roundRect(x + 1, y + 1, w - 2, h - 2, 5);
      bumpCtx.fill();
    }
  }

  return {
    map: finalizeTexture(colC, 4, 4, true),
    bumpMap: finalizeTexture(bumpC, 4, 4, false),
  };
}

// 3. Weathered Alpine Chalet Timber Logs (Albedo + Bump)
export function createWoodLogTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bumpCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#3b2416';
  colCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#606060';
  bumpCtx.fillRect(0, 0, size, size);

  const planks = 10;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    const baseR = 68 + Math.floor(Math.random() * 24);
    const baseG = 42 + Math.floor(Math.random() * 16);
    const baseB = 26 + Math.floor(Math.random() * 10);

    // Cylindrical log shading
    const grad = colCtx.createLinearGradient(0, y, 0, y + plankH);
    grad.addColorStop(0, `rgb(${baseR - 26}, ${baseG - 18}, ${baseB - 12})`);
    grad.addColorStop(0.28, `rgb(${baseR + 14}, ${baseG + 10}, ${baseB + 6})`);
    grad.addColorStop(0.78, `rgb(${baseR}, ${baseG}, ${baseB})`);
    grad.addColorStop(1, '#1a0e08');
    colCtx.fillStyle = grad;
    colCtx.fillRect(0, y, size, plankH);

    const bGrad = bumpCtx.createLinearGradient(0, y, 0, y + plankH);
    bGrad.addColorStop(0, '#202020');
    bGrad.addColorStop(0.4, '#e0e0e0');
    bGrad.addColorStop(0.85, '#999999');
    bGrad.addColorStop(1, '#121212');
    bumpCtx.fillStyle = bGrad;
    bumpCtx.fillRect(0, y, size, plankH);

    // Fine wood grain fibers
    for (let g = 0; g < 35; g++) {
      const gy = y + 3 + Math.random() * (plankH - 6);
      colCtx.fillStyle = Math.random() > 0.5 ? 'rgba(20, 10, 4, 0.22)' : 'rgba(130, 88, 56, 0.16)';
      colCtx.fillRect(0, gy, size, 1 + Math.random() * 1.4);
      bumpCtx.fillStyle = 'rgba(255,255,255,0.12)';
      bumpCtx.fillRect(0, gy, size, 1);
    }
  }

  return {
    map: finalizeTexture(colC, 1.5, 1.5, true),
    bumpMap: finalizeTexture(bumpC, 1.5, 1.5, false),
  };
}

// 4. Stacked Alpine River-Stone Chimney Texture
export function createStoneChimneyTextures() {
  const size = 256;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bumpCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#3a3f4a';
  colCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#303030';
  bumpCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < 10; r++) {
    const y = r * 25.6;
    for (let c = 0; c < 5; c++) {
      const x = c * 52 + (r % 2) * 24 - 12;
      const v = 64 + Math.floor(Math.random() * 44);
      colCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
      colCtx.beginPath();
      colCtx.roundRect(x + 2, y + 2, 46, 21, 5);
      colCtx.fill();

      bumpCtx.fillStyle = `rgb(${175 + Math.floor(Math.random() * 55)}, ${175 + Math.floor(Math.random() * 55)}, ${175 + Math.floor(Math.random() * 55)})`;
      bumpCtx.beginPath();
      bumpCtx.roundRect(x + 2, y + 2, 46, 21, 5);
      bumpCtx.fill();
    }
  }

  return {
    map: finalizeTexture(colC, 1, 2, true),
    bumpMap: finalizeTexture(bumpC, 1, 2, false),
  };
}

// 5. Realistic Frosted Norwegian Spruce Foliage Texture (Needles + Snow-Tipped Boughs)
export function createPineNeedleTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bumpCtx } = makeCanvas(size, size);

  // Deep forest evergreen base
  colCtx.fillStyle = '#09241a';
  colCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#404040';
  bumpCtx.fillRect(0, 0, size, size);

  // Thousands of overlapping directional spruce needles
  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 10 + Math.random() * 18;
    const angle = Math.PI * 0.5 + (Math.random() - 0.5) * 1.15;

    // Snow accumulates more densely on upper & outer bough areas (lower y on cone UV = top)
    const snowChance = y < size * 0.42 ? 0.34 : y > size * 0.8 ? 0.25 : 0.08;
    const isSnowy = Math.random() < snowChance;

    colCtx.strokeStyle = isSnowy
      ? `rgba(${198 + Math.random() * 40}, ${216 + Math.random() * 34}, ${240 + Math.random() * 15}, ${0.55 + Math.random() * 0.35})`
      : `rgba(${10 + Math.random() * 24}, ${46 + Math.random() * 44}, ${32 + Math.random() * 28}, ${0.7 + Math.random() * 0.3})`;
    colCtx.lineWidth = isSnowy ? 2.2 : 1.5;
    colCtx.beginPath();
    colCtx.moveTo(x, y);
    colCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    colCtx.stroke();

    bumpCtx.strokeStyle = isSnowy ? 'rgba(245,245,245,0.75)' : 'rgba(165,165,165,0.55)';
    bumpCtx.lineWidth = 1.6;
    bumpCtx.beginPath();
    bumpCtx.moveTo(x, y);
    bumpCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    bumpCtx.stroke();
  }

  return {
    map: finalizeTexture(colC, 3, 2, true),
    bumpMap: finalizeTexture(bumpC, 3, 2, false),
  };
}

// 6. Warm Cozy Chalet Window with Interior Depth, Curtains & Wooden Mullions
export function createWarmWindowTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  // Cozy fireplace amber interior gradient
  const bg = ctx.createRadialGradient(128, 150, 14, 128, 128, 165);
  bg.addColorStop(0, '#fff2c2');
  bg.addColorStop(0.4, '#ffbe55');
  bg.addColorStop(0.78, '#c96818');
  bg.addColorStop(1, '#4d1e06');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft silhouetted curtains on upper left/right corners
  ctx.fillStyle = 'rgba(74, 24, 14, 0.52)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(74, 0);
  ctx.quadraticCurveTo(54, 115, 0, 175);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(size - 74, 0);
  ctx.quadraticCurveTo(size - 54, 115, size, 175);
  ctx.closePath();
  ctx.fill();

  // Subtle Christmas candle / wreath silhouette inside window
  ctx.fillStyle = 'rgba(255, 248, 215, 0.85)';
  ctx.beginPath();
  ctx.arc(128, 188, 12, 0, Math.PI * 2);
  ctx.fill();

  // Frost along bottom glass pane edges
  const frost = ctx.createLinearGradient(0, size - 36, 0, size);
  frost.addColorStop(0, 'rgba(220, 238, 255, 0)');
  frost.addColorStop(1, 'rgba(220, 238, 255, 0.45)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, size - 36, size, 36);

  // Dark wooden window frame & mullions (6-pane Nordic window)
  ctx.strokeStyle = '#24130a';
  ctx.lineWidth = 18;
  ctx.strokeRect(0, 0, size, size);
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size * 0.48);
  ctx.lineTo(size, size * 0.48);
  ctx.stroke();

  return finalizeTexture(canvas, 1, 1, true);
}

// 7. Photorealistic Full Moon Surface (Maria + Craters)
export function createMoonTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  const bg = ctx.createRadialGradient(110, 105, 18, 128, 128, 132);
  bg.addColorStop(0, '#fff9eb');
  bg.addColorStop(0.75, '#e8e2d2');
  bg.addColorStop(1, '#c8c4b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Lunar maria patches
  for (let i = 0; i < 28; i++) {
    const x = 35 + Math.random() * 185;
    const y = 35 + Math.random() * 185;
    const r = 12 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(148, 152, 162, 0.24)');
    g.addColorStop(1, 'rgba(148, 152, 162, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine craters
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 7;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true);
}

// 8. Luxury Woven Fabric Bump Texture for Gift Boxes
export function createFabricBumpTexture() {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 0, 1, size);
  }
  return finalizeTexture(canvas, 4, 4, false);
}
