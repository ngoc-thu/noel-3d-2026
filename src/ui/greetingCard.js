// Generates a high-resolution luxury Christmas 2026 Greeting Card PNG for download

export function downloadGreetingCard({ title, message, sender = 'Lumière Noël 2026' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d');

  // Deep midnight luxury background gradient
  const bg = ctx.createRadialGradient(600, 420, 80, 600, 750, 980);
  bg.addColorStop(0, '#13254a');
  bg.addColorStop(0.5, '#091229');
  bg.addColorStop(1, '#040814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 1500);

  // Aurora veil
  const aurora = ctx.createLinearGradient(0, 160, 1200, 480);
  aurora.addColorStop(0, 'rgba(25, 230, 168, 0.0)');
  aurora.addColorStop(0.35, 'rgba(25, 230, 168, 0.22)');
  aurora.addColorStop(0.68, 'rgba(90, 140, 255, 0.22)');
  aurora.addColorStop(1, 'rgba(154, 92, 255, 0.0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 120, 1200, 420);

  // Twinkling gold & snow stars
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 1200;
    const y = Math.random() * 1450;
    const r = Math.random() * 2.4 + 0.6;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 215, 118, 0.8)' : 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate double champagne-gold border
  ctx.strokeStyle = 'rgba(244, 208, 120, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, 1088, 1388);

  ctx.strokeStyle = 'rgba(244, 208, 120, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(74, 74, 1052, 1352);

  // Golden star emblem at top
  ctx.save();
  ctx.translate(600, 220);
  const starGlow = ctx.createRadialGradient(0, 0, 5, 0, 0, 105);
  starGlow.addColorStop(0, 'rgba(255, 224, 130, 0.75)');
  starGlow.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffe184';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? 52 : 16;
    const ang = (i * Math.PI) / 4 - Math.PI / 2;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Header label
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4d078';
  ctx.font = '600 26px "Be Vietnam Pro", sans-serif';
  ctx.fillText('M E R R Y   C H R I S T M A S   •   2 0 2 6', 600, 355);

  // Main Festive Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 68px "Playfair Display", Georgia, serif';
  wrapText(ctx, title, 600, 480, 920, 86);

  // Subtle gold divider
  ctx.strokeStyle = 'rgba(244, 208, 120, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(460, 665);
  ctx.lineTo(740, 665);
  ctx.stroke();

  // Message body
  ctx.fillStyle = '#dce8ff';
  ctx.font = '400 36px "Be Vietnam Pro", sans-serif';
  wrapText(ctx, message, 600, 775, 880, 58);

  // Signature footer
  ctx.fillStyle = '#f4d078';
  ctx.font = 'italic 600 34px "Playfair Display", Georgia, serif';
  ctx.fillText(`— ${sender} —`, 600, 1240);

  ctx.fillStyle = 'rgba(216, 232, 255, 0.55)';
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('Đêm Giáng Sinh An Lành • Lumière Noël 3D', 600, 1345);

  const link = document.createElement('a');
  link.download = 'thiep-giang-sinh-2026.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}
