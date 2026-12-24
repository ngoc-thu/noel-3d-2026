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

// Converts a grayscale height canvas into a true Tangent-Space RGB Normal Map via Sobel filter
function heightToNormalTexture(heightCanvas, strength = 2.6, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const { canvas: outC, ctx: outCtx } = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255.0;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeTexture(outC, repeatX, repeatY, false);
}

// 1. Alpha-Cutout Photographic Norwegian Spruce Branch Spray (Jagged Needles + Snow Frost + Normal Map)
export function createSpruceBranchTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);

  colCtx.clearRect(0, 0, size, size);
  hCtx.fillStyle = '#000000';
  hCtx.fillRect(0, 0, size, size);

  // Draw central woody twig + 5 radiating lateral sub-twigs with hundreds of fine needles
  const drawTwigWithNeedles = (x0, y0, x1, y1, width, snowWeight) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const baseAng = Math.atan2(dy, dx);

    // Dark woody stem
    colCtx.strokeStyle = '#2d1c11';
    colCtx.lineWidth = width;
    colCtx.lineCap = 'round';
    colCtx.beginPath();
    colCtx.moveTo(x0, y0);
    colCtx.lineTo(x1, y1);
    colCtx.stroke();

    const needleCount = Math.floor(len * 1.45);
    for (let i = 0; i < needleCount; i++) {
      const t = i / needleCount;
      const bx = x0 + dx * t;
      const by = y0 + dy * t;
      const side = i % 2 === 0 ? 1 : -1;
      const spread = (0.48 + Math.random() * 0.52) * side;
      const nAng = baseAng + spread;
      const nLen = (16 + Math.random() * 28) * (1.0 - t * 0.45);

      // Rich layered evergreen hues
      const r = 10 + Math.floor(Math.random() * 20);
      const g = 42 + Math.floor(Math.random() * 44);
      const b = 28 + Math.floor(Math.random() * 26);

      colCtx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
      colCtx.lineWidth = 2.0 + Math.random() * 1.6;
      colCtx.beginPath();
      colCtx.moveTo(bx, by);
      colCtx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen);
      colCtx.stroke();

      // Height relief for normal map
      const hv = 135 + Math.floor(Math.random() * 80);
      hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.lineWidth = 2.2;
      hCtx.beginPath();
      hCtx.moveTo(bx, by);
      hCtx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen);
      hCtx.stroke();

      // Natural frosty snow accumulation clinging to outer/upper needles
      if (Math.random() < snowWeight * (0.35 + t * 0.65)) {
        const sx = bx + Math.cos(nAng) * nLen * 0.55;
        const sy = by + Math.sin(nAng) * nLen * 0.55;
        colCtx.strokeStyle = `rgba(218, 232, 248, ${0.72 + Math.random() * 0.25})`;
        colCtx.lineWidth = 2.6 + Math.random() * 2.2;
        colCtx.beginPath();
        colCtx.moveTo(sx, sy);
        colCtx.lineTo(bx + Math.cos(nAng) * nLen * 1.06, by + Math.sin(nAng) * nLen * 1.06);
        colCtx.stroke();

        hCtx.strokeStyle = '#f4f4f4';
        hCtx.lineWidth = 3.0;
        hCtx.beginPath();
        hCtx.moveTo(sx, sy);
        hCtx.lineTo(bx + Math.cos(nAng) * nLen * 1.06, by + Math.sin(nAng) * nLen * 1.06);
        hCtx.stroke();
      }
    }
  };

  // Main spine growing from bottom-center (256, 488) to tip (256, 32)
  drawTwigWithNeedles(256, 488, 256, 36, 9, 0.36);
  // 8 lush lateral branchlets fanning outward to form a realistic ragged spruce bough
  const branches = [
    [256, 445, 92, 330, 6, 0.32],
    [256, 445, 420, 330, 6, 0.32],
    [256, 375, 68, 240, 5.5, 0.38],
    [256, 375, 444, 240, 5.5, 0.38],
    [256, 295, 95, 165, 5, 0.44],
    [256, 295, 417, 165, 5, 0.44],
    [256, 210, 140, 102, 4, 0.5],
    [256, 210, 372, 102, 4, 0.5],
    [256, 130, 188, 56, 3.2, 0.55],
    [256, 130, 324, 56, 3.2, 0.55],
  ];
  branches.forEach((b) => drawTwigWithNeedles(...b));

  // Soft pillowy snow clumps nestled along center spine of the spray
  for (let i = 0; i < 24; i++) {
    const t = 0.15 + Math.random() * 0.72;
    const cx = 256 + (Math.random() - 0.5) * (1.0 - t) * 260;
    const cy = 440 - t * 365;
    const rad = 10 + Math.random() * 18;
    const g = colCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0, 'rgba(224, 236, 250, 0.78)');
    g.addColorStop(0.65, 'rgba(202, 220, 242, 0.38)');
    g.addColorStop(1, 'rgba(202, 220, 242, 0)');
    colCtx.fillStyle = g;
    colCtx.beginPath();
    colCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    colCtx.fill();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = heightToNormalTexture(hC, 2.2, 1, 1);
  normalMap.wrapS = THREE.ClampToEdgeWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, normalMap };
}

// 2. Fresh Wind-Swept Alpine Powder Snow (Albedo + Sobel Normal + Micro-Glint Roughness)
export function createSnowTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: roughCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#c4d4ea';
  colCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#dcdcdc';
  roughCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 28 + Math.random() * 90;
    const ry = 8 + Math.random() * 26;
    const bright = Math.random() > 0.5;

    const gCol = colCtx.createRadialGradient(x, y, 2, x, y, rx);
    gCol.addColorStop(0, bright ? 'rgba(235, 244, 255, 0.24)' : 'rgba(126, 154, 196, 0.18)');
    gCol.addColorStop(1, 'rgba(200, 218, 240, 0)');
    colCtx.fillStyle = gCol;
    colCtx.beginPath();
    colCtx.ellipse(x, y, rx, ry, 0.14, 0, Math.PI * 2);
    colCtx.fill();

    const gH = hCtx.createRadialGradient(x, y, 1, x, y, rx);
    gH.addColorStop(0, bright ? 'rgba(232,232,232,0.32)' : 'rgba(38,38,38,0.28)');
    gH.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = gH;
    hCtx.beginPath();
    hCtx.ellipse(x, y, rx, ry, 0.14, 0, Math.PI * 2);
    hCtx.fill();
  }

  for (let i = 0; i < 4600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const isGlint = Math.random() > 0.87;
    if (isGlint) {
      colCtx.fillStyle = 'rgba(255,255,255,0.58)';
      colCtx.fillRect(x, y, 1.5, 1.5);
      roughCtx.fillStyle = '#121212';
      roughCtx.fillRect(x, y, 2, 2);
      hCtx.fillStyle = '#ffffff';
      hCtx.fillRect(x, y, 1.5, 1.5);
    }
  }

  return {
    map: finalizeTexture(colC, 16, 16, true),
    normalMap: heightToNormalTexture(hC, 2.0, 16, 16),
    roughnessMap: finalizeTexture(roughC, 16, 16, false),
  };
}

// 3. Hand-Laid European Cobblestone Plaza (Albedo + True Sobel Normal Map)
export function createCobblestoneTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#b6cbe6';
  colCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#181818';
  hCtx.fillRect(0, 0, size, size);

  const rows = 12;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 8;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3.5;
      const y = r * rowH + 3.5;
      const w = colW - 7;
      const h = rowH - 7;
      const shade = 44 + Math.floor(Math.random() * 34);
      const blueTint = Math.floor(Math.random() * 14);

      colCtx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 20 + blueTint})`;
      colCtx.beginPath();
      colCtx.roundRect(x, y, w, h, 6);
      colCtx.fill();

      const dust = colCtx.createLinearGradient(x, y, x, y + h);
      dust.addColorStop(0, 'rgba(210, 228, 250, 0.36)');
      dust.addColorStop(0.45, 'rgba(210, 228, 250, 0.0)');
      colCtx.fillStyle = dust;
      colCtx.fill();

      const hv = 190 + Math.floor(Math.random() * 50);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.beginPath();
      hCtx.roundRect(x + 1, y + 1, w - 2, h - 2, 5);
      hCtx.fill();
    }
  }

  return {
    map: finalizeTexture(colC, 4, 4, true),
    normalMap: heightToNormalTexture(hC, 3.2, 4, 4),
  };
}

// 4. Weathered Alpine Chalet Timber Logs (Albedo + True Sobel Normal Map)
export function createWoodLogTextures() {
  const size = 512;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#382114';
  colCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#505050';
  hCtx.fillRect(0, 0, size, size);

  const planks = 10;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    const baseR = 66 + Math.floor(Math.random() * 24);
    const baseG = 40 + Math.floor(Math.random() * 15);
    const baseB = 24 + Math.floor(Math.random() * 10);

    const grad = colCtx.createLinearGradient(0, y, 0, y + plankH);
    grad.addColorStop(0, `rgb(${baseR - 28}, ${baseG - 18}, ${baseB - 12})`);
    grad.addColorStop(0.28, `rgb(${baseR + 16}, ${baseG + 11}, ${baseB + 7})`);
    grad.addColorStop(0.76, `rgb(${baseR}, ${baseG}, ${baseB})`);
    grad.addColorStop(1, '#140a05');
    colCtx.fillStyle = grad;
    colCtx.fillRect(0, y, size, plankH);

    const bGrad = hCtx.createLinearGradient(0, y, 0, y + plankH);
    bGrad.addColorStop(0, '#101010');
    bGrad.addColorStop(0.42, '#efefef');
    bGrad.addColorStop(0.84, '#9a9a9a');
    bGrad.addColorStop(1, '#080808');
    hCtx.fillStyle = bGrad;
    hCtx.fillRect(0, y, size, plankH);

    for (let g = 0; g < 42; g++) {
      const gy = y + 3 + Math.random() * (plankH - 6);
      colCtx.fillStyle = Math.random() > 0.5 ? 'rgba(18, 8, 3, 0.24)' : 'rgba(135, 92, 58, 0.16)';
      colCtx.fillRect(0, gy, size, 1 + Math.random() * 1.4);
      hCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)';
      hCtx.fillRect(0, gy, size, 1);
    }
  }

  return {
    map: finalizeTexture(colC, 1.5, 1.5, true),
    normalMap: heightToNormalTexture(hC, 3.4, 1.5, 1.5),
  };
}

// 5. Stacked Alpine River-Stone & Granite Rock (Albedo + True Sobel Normal Map)
export function createStoneTextures() {
  const size = 256;
  const { canvas: colC, ctx: colCtx } = makeCanvas(size, size);
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);

  colCtx.fillStyle = '#313742';
  colCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#202020';
  hCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < 10; r++) {
    const y = r * 25.6;
    for (let c = 0; c < 5; c++) {
      const x = c * 52 + (r % 2) * 24 - 12;
      const v = 56 + Math.floor(Math.random() * 48);
      colCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
      colCtx.beginPath();
      colCtx.roundRect(x + 2, y + 2, 46, 21, 5);
      colCtx.fill();

      const hv = 175 + Math.floor(Math.random() * 65);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.beginPath();
      hCtx.roundRect(x + 2, y + 2, 46, 21, 5);
      hCtx.fill();
    }
  }

  return {
    map: finalizeTexture(colC, 1, 2, true),
    normalMap: heightToNormalTexture(hC, 3.0, 1, 2),
  };
}

// 6. Cozy Illuminated Chalet Window (Interior Fireplace Glow + Mini Christmas Tree + Curtains + Frost)
export function createWarmWindowTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  const bg = ctx.createRadialGradient(128, 152, 12, 128, 128, 165);
  bg.addColorStop(0, '#fff5cc');
  bg.addColorStop(0.38, '#ffc15a');
  bg.addColorStop(0.76, '#bf5f14');
  bg.addColorStop(1, '#3d1604');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle silhouette of a tiny glowing Christmas tree inside the warm room!
  ctx.fillStyle = 'rgba(42, 22, 10, 0.35)';
  ctx.beginPath();
  ctx.moveTo(154, 90);
  ctx.lineTo(116, 224);
  ctx.lineTo(192, 224);
  ctx.closePath();
  ctx.fill();
  // Tiny warm fairy lights on the indoor tree
  ctx.fillStyle = '#fff9d8';
  [
    [154, 96], [142, 134], [164, 144], [134, 176], [168, 182], [148, 206],
  ].forEach(([lx, ly]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draped interior curtains
  ctx.fillStyle = 'rgba(66, 20, 12, 0.56)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(74, 0);
  ctx.quadraticCurveTo(50, 118, 0, 182);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(size - 74, 0);
  ctx.quadraticCurveTo(size - 50, 118, size, 182);
  ctx.closePath();
  ctx.fill();

  // Frosted snow condensation along bottom glass corners
  const frost = ctx.createLinearGradient(0, size - 42, 0, size);
  frost.addColorStop(0, 'rgba(220, 238, 255, 0)');
  frost.addColorStop(1, 'rgba(220, 238, 255, 0.52)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, size - 42, size, 42);

  // Crisp timber 6-pane mullions
  ctx.strokeStyle = '#201008';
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

// 7. Photorealistic Full Moon Surface
export function createMoonTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const bg = ctx.createRadialGradient(108, 102, 16, 128, 128, 134);
  bg.addColorStop(0, '#fffaf0');
  bg.addColorStop(0.74, '#e6e0cf');
  bg.addColorStop(1, '#c4bfb2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 32; i++) {
    const x = 35 + Math.random() * 185;
    const y = 35 + Math.random() * 185;
    const r = 10 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(138, 144, 156, 0.28)');
    g.addColorStop(1, 'rgba(138, 144, 156, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 1, 1, true);
}

// 8. Woven Luxury Velvet/Linen Normal Map for Gift Wrapping
export function createFabricNormalTexture() {
  const size = 128;
  const { canvas: hC, ctx: hCtx } = makeCanvas(size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    hCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.18)';
    hCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    hCtx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
    hCtx.fillRect(x, 0, 1, size);
  }
  return heightToNormalTexture(hC, 1.8, 4, 4);
}
