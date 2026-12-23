import * as THREE from 'three';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function makeRepeatingTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIndustrialTextures() {
  // 1. Hazard stripe texture (Obsidian / Electric Orange / weathered)
  const hazardCanvas = createCanvas(256, 64);
  const hctx = hazardCanvas.getContext('2d');
  hctx.fillStyle = '#14161c';
  hctx.fillRect(0, 0, 256, 64);
  hctx.fillStyle = '#FF6A24';
  for (let x = -64; x < 320; x += 48) {
    hctx.beginPath();
    hctx.moveTo(x, 64);
    hctx.lineTo(x + 24, 64);
    hctx.lineTo(x + 56, 0);
    hctx.lineTo(x + 32, 0);
    hctx.closePath();
    hctx.fill();
  }
  // Grime scratches
  hctx.fillStyle = 'rgba(9,10,14,0.38)';
  for (let i = 0; i < 160; i++) {
    hctx.fillRect(Math.random() * 256, Math.random() * 64, 2 + Math.random() * 14, 1 + Math.random() * 2);
  }
  const hazardMap = makeRepeatingTexture(hazardCanvas, 4, 1, true);

  // 2. Brushed gunmetal steel plate albedo + bump
  const metalCanvas = createCanvas(512, 512);
  const mctx = metalCanvas.getContext('2d');
  mctx.fillStyle = '#20232B';
  mctx.fillRect(0, 0, 512, 512);
  // Subtle panel variation
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 256) {
      const shade = 28 + Math.floor(Math.random() * 14);
      mctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 8})`;
      mctx.fillRect(x + 3, y + 3, 250, 122);
      // Seam lines
      mctx.strokeStyle = '#0c0e13';
      mctx.lineWidth = 4;
      mctx.strokeRect(x + 2, y + 2, 252, 124);
      // Rivets
      mctx.fillStyle = '#3c414d';
      const rivets = [
        [x + 14, y + 14], [x + 242, y + 14],
        [x + 14, y + 114], [x + 242, y + 114],
        [x + 128, y + 14], [x + 128, y + 114]
      ];
      for (const [rx, ry] of rivets) {
        mctx.beginPath();
        mctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        mctx.fill();
      }
    }
  }
  // Brushed horizontal streaks
  for (let i = 0; i < 650; i++) {
    const a = 0.03 + Math.random() * 0.06;
    mctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`;
    mctx.fillRect(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 80, 1);
  }
  const gunmetalMap = makeRepeatingTexture(metalCanvas, 2, 2, true);
  const gunmetalBump = makeRepeatingTexture(metalCanvas, 2, 2, false);

  // 3. Soft radial spark / ember / glow sprite
  const glowCanvas = createCanvas(128, 128);
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 210, 140, 0.9)');
  grad.addColorStop(0.55, 'rgba(255, 106, 36, 0.35)');
  grad.addColorStop(1.0, 'rgba(200, 16, 46, 0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glowCanvas);

  // 4. Soft smoke puff sprite
  const smokeCanvas = createCanvas(128, 128);
  const sctx = smokeCanvas.getContext('2d');
  const sgrad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sgrad.addColorStop(0.0, 'rgba(180, 185, 195, 0.65)');
  sgrad.addColorStop(0.45, 'rgba(70, 74, 85, 0.35)');
  sgrad.addColorStop(1.0, 'rgba(10, 12, 16, 0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 128, 128);
  const smokeSprite = new THREE.CanvasTexture(smokeCanvas);

  // 5. Starburst muzzle flash sprite
  const flashCanvas = createCanvas(256, 256);
  const fctx = flashCanvas.getContext('2d');
  fctx.translate(128, 128);
  const fcore = fctx.createRadialGradient(0, 0, 4, 0, 0, 95);
  fcore.addColorStop(0, 'rgba(255,255,255,1)');
  fcore.addColorStop(0.18, 'rgba(255,220,145,0.95)');
  fcore.addColorStop(0.45, 'rgba(255,106,36,0.55)');
  fcore.addColorStop(1, 'rgba(200,16,46,0)');
  fctx.fillStyle = fcore;
  fctx.beginPath();
  fctx.arc(0, 0, 95, 0, Math.PI * 2);
  fctx.fill();
  // Spikes
  fctx.fillStyle = 'rgba(255,235,190,0.88)';
  const spikes = 6;
  for (let i = 0; i < spikes; i++) {
    fctx.save();
    fctx.rotate((i / spikes) * Math.PI * 2 + 0.15);
    fctx.beginPath();
    fctx.moveTo(0, -14);
    fctx.lineTo(118 - (i % 2) * 28, 0);
    fctx.lineTo(0, 14);
    fctx.closePath();
    fctx.fill();
    fctx.restore();
  }
  const muzzleSprite = new THREE.CanvasTexture(flashCanvas);

  // 6. Holographic Sector Banner texture
  function createSignTexture(title, subtitle, accentColor = '#FF6A24') {
    const c = createCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(9, 10, 14, 0.9)';
    ctx.fillRect(0, 0, 512, 160);

    // Outer frame
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 496, 144);

    // Corner red accent blocks
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(8, 8, 18, 52);
    ctx.fillRect(486, 100, 18, 52);

    // Scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < 160; y += 6) ctx.fillRect(0, y, 512, 2);

    // Text
    ctx.fillStyle = '#E8E8E8';
    ctx.font = 'bold 58px "Arial Narrow", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 70);

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(subtitle, 256, 122);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 7. Floor grime/grid overlay decal texture for wet industrial center lane
  const laneCanvas = createCanvas(512, 512);
  const lctx = laneCanvas.getContext('2d');
  lctx.clearRect(0, 0, 512, 512);
  lctx.strokeStyle = 'rgba(255, 106, 36, 0.35)';
  lctx.lineWidth = 6;
  lctx.beginPath();
  lctx.moveTo(28, 0); lctx.lineTo(28, 512);
  lctx.moveTo(484, 0); lctx.lineTo(484, 512);
  lctx.stroke();

  lctx.strokeStyle = 'rgba(200, 16, 46, 0.25)';
  lctx.lineWidth = 3;
  lctx.setLineDash([28, 28]);
  lctx.beginPath();
  lctx.moveTo(256, 0); lctx.lineTo(256, 512);
  lctx.stroke();
  lctx.setLineDash([]);

  // Chevron direction ticks
  lctx.strokeStyle = 'rgba(232, 232, 232, 0.14)';
  lctx.lineWidth = 5;
  for (let y = 80; y < 512; y += 170) {
    lctx.beginPath();
    lctx.moveTo(190, y + 36);
    lctx.lineTo(256, y);
    lctx.lineTo(322, y + 36);
    lctx.stroke();
  }
  const laneDecalMap = makeRepeatingTexture(laneCanvas, 1, 6, true);

  return {
    hazardMap,
    gunmetalMap,
    gunmetalBump,
    glowSprite,
    smokeSprite,
    muzzleSprite,
    laneDecalMap,
    signDoom: createSignTexture('DOOM WARRIORS', 'SECTOR 04 // CONTAINMENT BREACH', '#FF6A24'),
    signDanger: createSignTexture('DANGER // LETHAL', 'AUTHORIZED PERSONNEL ONLY', '#C8102E')
  };
}
