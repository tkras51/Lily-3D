import * as THREE from 'three';
import { TAU, clamp, createRng } from './util.js';

// Every surface texture in the scene is painted into a canvas at load time, so
// the piece has no binary assets and no external image requests.

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function toTexture(canvas, { srgb = false, anisotropy = 4, repeat = [1, 1] } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.needsUpdate = true;
  return texture;
}

function blob(ctx, x, y, radius, inner, outer = 'rgba(0, 0, 0, 0)', mid = null) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  if (mid) gradient.addColorStop(0.6, mid);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

// --- petals -------------------------------------------------------------

export function createPetalTextures({ anisotropy = 4, seed = 11 } = {}) {
  const size = 1024;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const X = (v) => v * size;
  const Y = (u) => size * (1 - u); // u = 0 at the base of the petal

  // base colour: pale, faintly green throat to a deep magenta tip
  const base = ctx.createLinearGradient(0, size, 0, 0);
  base.addColorStop(0.0, '#f8f3e0');
  base.addColorStop(0.06, '#f9ead9');
  base.addColorStop(0.14, '#f7d3db');
  base.addColorStop(0.3, '#f0a8c0');
  base.addColorStop(0.5, '#e9749f');
  base.addColorStop(0.7, '#da5088');
  base.addColorStop(0.86, '#c32b6d');
  base.addColorStop(1.0, '#a61757');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // both margins sit a little deeper in tone
  for (const side of [0, 1]) {
    const margin = ctx.createLinearGradient(side * size, 0, size * 0.5, 0);
    margin.addColorStop(0, 'rgba(104, 8, 48, 0.32)');
    margin.addColorStop(0.55, 'rgba(104, 8, 48, 0.08)');
    margin.addColorStop(1, 'rgba(104, 8, 48, 0)');
    ctx.fillStyle = margin;
    ctx.fillRect(0, 0, size, size);
  }

  // broad mottling keeps the flat fill from looking like plastic
  for (let i = 0; i < 110; i += 1) {
    const u = rng.range(0.04, 1);
    const v = 0.5 + rng.spread(0.44);
    const radius = rng.range(26, 140) * (1 - u * 0.18);
    blob(
      ctx,
      X(v),
      Y(u),
      radius,
      rng.chance(0.4) ? 'rgba(255, 231, 214, 0.07)' : 'rgba(255, 255, 255, 0.055)',
    );
  }

  // veins fanning out of the throat
  ctx.lineCap = 'round';
  for (let i = 0; i < 58; i += 1) {
    const v0 = 0.5 + rng.spread(0.045);
    const dir = (i % 2 === 0 ? 1 : -1) * rng.range(0.25, 1.1);
    const reach = rng.range(0.38, 0.99);
    const bend = rng.range(0.06, 0.42);
    const endV = clamp(v0 + dir * rng.range(0.12, 0.5) * reach, 0.02, 0.98);

    ctx.beginPath();
    ctx.moveTo(X(v0), Y(rng.range(0, 0.05)));
    ctx.bezierCurveTo(
      X(v0 + dir * bend * 0.35),
      Y(reach * 0.38),
      X(v0 + dir * bend * 0.8),
      Y(reach * 0.74),
      X(endV),
      Y(reach),
    );
    ctx.strokeStyle = `rgba(120, 9, 55, ${rng.range(0.045, 0.16)})`;
    ctx.lineWidth = rng.range(0.7, 2.3);
    ctx.stroke();
  }

  // paler, finer vein network on top
  for (let i = 0; i < 90; i += 1) {
    const v0 = rng.range(0.06, 0.94);
    const dir = v0 < 0.5 ? 1 : -1;
    const reach = rng.range(0.3, 0.95);
    ctx.beginPath();
    ctx.moveTo(X(0.5), Y(rng.range(0, 0.08)));
    ctx.quadraticCurveTo(X(v0 + dir * 0.1), Y(reach * 0.6), X(v0), Y(reach));
    ctx.strokeStyle = `rgba(255, 236, 240, ${rng.range(0.02, 0.06)})`;
    ctx.lineWidth = rng.range(0.5, 1.2);
    ctx.stroke();
  }

  // the dark speckles lilies carry near the throat
  for (let i = 0; i < 320; i += 1) {
    const u = 0.02 + Math.pow(rng(), 2.15) * 0.62;
    const spread = 0.2 + u * 0.34;
    const v = 0.5 + rng.spread(spread);
    if (v < 0.03 || v > 0.97) continue;

    const radius = rng.range(1.2, 6) * (1 - u * 0.3);
    blob(
      ctx,
      X(v),
      Y(u),
      radius,
      `rgba(92, 5, 43, ${rng.range(0.24, 0.58)})`,
      'rgba(126, 12, 56, 0)',
      `rgba(124, 12, 56, ${rng.range(0.08, 0.24)})`,
    );
  }

  // a few sparse speckles further up the blade
  for (let i = 0; i < 130; i += 1) {
    const u = rng.range(0.3, 0.95);
    const v = 0.5 + rng.spread(0.44);
    blob(ctx, X(v), Y(u), rng.range(0.8, 2.4), `rgba(96, 6, 44, ${rng.range(0.12, 0.3)})`);
  }

  const midrib = ctx.createLinearGradient(X(0.5) - 14, 0, X(0.5) + 14, 0);
  midrib.addColorStop(0, 'rgba(255, 240, 240, 0)');
  midrib.addColorStop(0.5, 'rgba(255, 244, 236, 0.12)');
  midrib.addColorStop(1, 'rgba(255, 240, 240, 0)');
  ctx.fillStyle = midrib;
  ctx.fillRect(X(0.5) - 14, 0, 28, size);

  // worn patches and tiny blemishes
  for (let i = 0; i < 16; i += 1) {
    blob(
      ctx,
      X(rng.range(0.12, 0.88)),
      Y(rng.range(0.18, 0.97)),
      rng.range(30, 110),
      rng.chance(0.5) ? 'rgba(255, 247, 238, 0.05)' : 'rgba(88, 0, 38, 0.055)',
    );
  }

  for (let i = 0; i < 40; i += 1) {
    blob(
      ctx,
      X(rng.range(0.05, 0.95)),
      Y(rng.range(0.1, 0.95)),
      rng.range(1.5, 4),
      `rgba(70, 0, 30, ${rng.range(0.08, 0.2)})`,
    );
  }

  // fine skin grain
  for (let i = 0; i < 5200; i += 1) {
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(255, 241, 246, ${rng.range(0.012, 0.045)})`
      : `rgba(64, 0, 32, ${rng.range(0.012, 0.045)})`;
    ctx.fillRect(X(rng()), Y(rng()), rng.range(0.6, 1.8), rng.range(0.6, 1.8));
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });

  // --- bump: veins as shallow grooves, a raised midrib, fine grain -------
  const bumpSize = 512;
  const bumpCanvas = createCanvas(bumpSize, bumpSize);
  const bctx = bumpCanvas.getContext('2d');
  const BX = (v) => v * bumpSize;
  const BY = (u) => bumpSize * (1 - u);
  const bumpRng = createRng(seed + 101);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, bumpSize, bumpSize);
  bctx.filter = 'blur(1.2px)';
  bctx.lineCap = 'round';

  for (let i = 0; i < 52; i += 1) {
    const v0 = 0.5 + bumpRng.spread(0.05);
    const dir = (i % 2 === 0 ? 1 : -1) * bumpRng.range(0.3, 1.1);
    const reach = bumpRng.range(0.4, 0.98);
    bctx.beginPath();
    bctx.moveTo(BX(v0), BY(0.02));
    bctx.quadraticCurveTo(BX(v0 + dir * 0.2), BY(reach * 0.55), BX(v0 + dir * 0.32), BY(reach));
    bctx.strokeStyle = `rgba(44, 44, 44, ${bumpRng.range(0.16, 0.34)})`;
    bctx.lineWidth = bumpRng.range(1, 3.4);
    bctx.stroke();
  }

  const ridge = bctx.createLinearGradient(BX(0.5) - 16, 0, BX(0.5) + 16, 0);
  ridge.addColorStop(0, 'rgba(128, 128, 128, 0)');
  ridge.addColorStop(0.5, 'rgba(214, 214, 214, 0.6)');
  ridge.addColorStop(1, 'rgba(128, 128, 128, 0)');
  bctx.fillStyle = ridge;
  bctx.fillRect(BX(0.5) - 16, 0, 32, bumpSize);
  bctx.filter = 'none';

  for (let i = 0; i < 9000; i += 1) {
    bctx.fillStyle = bumpRng.chance(0.5)
      ? 'rgba(255, 255, 255, 0.07)'
      : 'rgba(0, 0, 0, 0.07)';
    bctx.fillRect(bumpRng() * bumpSize, bumpRng() * bumpSize, 1.3, 1.3);
  }

  const bump = toTexture(bumpCanvas, { anisotropy });

  // --- roughness: veins glossier, speckles a touch rougher ---------------
  const roughSize = 512;
  const roughCanvas = createCanvas(roughSize, roughSize);
  const rctx = roughCanvas.getContext('2d');
  const RX = (v) => v * roughSize;
  const RY = (u) => roughSize * (1 - u);
  const roughRng = createRng(seed + 202);

  rctx.fillStyle = '#9a9a9a';
  rctx.fillRect(0, 0, roughSize, roughSize);
  rctx.filter = 'blur(2px)';
  rctx.lineCap = 'round';

  for (let i = 0; i < 52; i += 1) {
    const v0 = 0.5 + roughRng.spread(0.05);
    const dir = (i % 2 === 0 ? 1 : -1) * roughRng.range(0.3, 1.1);
    const reach = roughRng.range(0.4, 0.98);
    rctx.beginPath();
    rctx.moveTo(RX(v0), RY(0.02));
    rctx.quadraticCurveTo(RX(v0 + dir * 0.2), RY(reach * 0.55), RX(v0 + dir * 0.32), RY(reach));
    rctx.strokeStyle = 'rgba(116, 116, 116, 0.5)';
    rctx.lineWidth = roughRng.range(1, 4);
    rctx.stroke();
  }

  rctx.filter = 'none';
  for (let i = 0; i < 240; i += 1) {
    const u = 0.02 + Math.pow(roughRng(), 2) * 0.7;
    const v = 0.5 + roughRng.spread(0.4);
    blob(rctx, RX(v), RY(u), roughRng.range(3, 12), 'rgba(184, 184, 184, 0.28)');
  }

  for (let i = 0; i < 140; i += 1) {
    blob(
      rctx,
      RX(roughRng()),
      RY(roughRng()),
      roughRng.range(12, 46),
      roughRng.chance(0.5) ? 'rgba(196, 196, 196, 0.12)' : 'rgba(120, 120, 120, 0.12)',
    );
  }

  const roughness = toTexture(roughCanvas, { anisotropy });

  return { map, bump, roughness };
}

// --- leaves -------------------------------------------------------------

export function createLeafTextures({ anisotropy = 4, seed = 21 } = {}) {
  const size = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const X = (v) => v * size;
  const Y = (u) => size * (1 - u);

  // deeper at the margins, lighter over the midrib
  const base = ctx.createLinearGradient(0, 0, size, 0);
  base.addColorStop(0, '#2b4a20');
  base.addColorStop(0.5, '#3f6a2f');
  base.addColorStop(1, '#2a4720');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const lengthGradient = ctx.createLinearGradient(0, size, 0, 0);
  lengthGradient.addColorStop(0, 'rgba(24, 40, 16, 0.35)');
  lengthGradient.addColorStop(0.25, 'rgba(24, 40, 16, 0)');
  lengthGradient.addColorStop(1, 'rgba(120, 150, 70, 0.15)');
  ctx.fillStyle = lengthGradient;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 70; i += 1) {
    blob(
      ctx,
      X(rng.range(0, 1)),
      Y(rng.range(0, 1)),
      rng.range(15, 70),
      rng.chance(0.5) ? 'rgba(150, 178, 92, 0.06)' : 'rgba(20, 36, 12, 0.07)',
    );
  }

  ctx.lineCap = 'round';

  // lateral veins
  const veins = 22;
  for (let i = 0; i < veins; i += 1) {
    const u = 0.08 + (i / veins) * 0.78 + rng.spread(0.015);
    const dir = i % 2 === 0 ? 1 : -1;
    const endV = 0.5 + dir * rng.range(0.3, 0.49);
    const endU = u + rng.range(0.05, 0.16);

    ctx.beginPath();
    ctx.moveTo(X(0.5), Y(u));
    ctx.quadraticCurveTo(X(0.5 + dir * 0.2), Y(u + 0.03), X(endV), Y(endU));
    ctx.strokeStyle = `rgba(178, 205, 132, ${rng.range(0.16, 0.32)})`;
    ctx.lineWidth = rng.range(0.8, 1.8);
    ctx.stroke();
  }

  // secondary net
  for (let i = 0; i < 60; i += 1) {
    const u = rng.range(0.1, 0.9);
    const dir = rng.chance(0.5) ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(X(0.5), Y(u));
    ctx.lineTo(X(0.5 + dir * rng.range(0.04, 0.2)), Y(u + rng.range(0.02, 0.08)));
    ctx.strokeStyle = `rgba(170, 198, 126, ${rng.range(0.06, 0.16)})`;
    ctx.lineWidth = rng.range(0.5, 1.1);
    ctx.stroke();
  }

  const midrib = ctx.createLinearGradient(X(0.5) - 10, 0, X(0.5) + 10, 0);
  midrib.addColorStop(0, 'rgba(190, 215, 140, 0)');
  midrib.addColorStop(0.5, 'rgba(196, 220, 148, 0.5)');
  midrib.addColorStop(1, 'rgba(190, 215, 140, 0)');
  ctx.fillStyle = midrib;
  ctx.fillRect(X(0.5) - 10, 0, 20, size);

  // a few pale, dry imperfections
  for (let i = 0; i < 26; i += 1) {
    blob(
      ctx,
      X(rng.range(0.08, 0.92)),
      Y(rng.range(0.05, 0.95)),
      rng.range(2, 9),
      rng.chance(0.4) ? 'rgba(196, 190, 120, 0.16)' : 'rgba(18, 32, 10, 0.14)',
    );
  }

  for (let i = 0; i < 3600; i += 1) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(190, 220, 150, 0.03)' : 'rgba(10, 26, 8, 0.04)';
    ctx.fillRect(X(rng()), Y(rng()), 1, 1.6);
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });

  const bumpSize = 256;
  const bumpCanvas = createCanvas(bumpSize, bumpSize);
  const bctx = bumpCanvas.getContext('2d');
  const BX = (v) => v * bumpSize;
  const BY = (u) => bumpSize * (1 - u);
  const bumpRng = createRng(seed + 31);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, bumpSize, bumpSize);
  bctx.filter = 'blur(1px)';
  bctx.lineCap = 'round';

  for (let i = 0; i < 20; i += 1) {
    const u = 0.1 + (i / 20) * 0.76;
    const dir = i % 2 === 0 ? 1 : -1;
    bctx.beginPath();
    bctx.moveTo(BX(0.5), BY(u));
    bctx.quadraticCurveTo(BX(0.5 + dir * 0.2), BY(u + 0.03), BX(0.5 + dir * 0.45), BY(u + 0.13));
    bctx.strokeStyle = 'rgba(52, 52, 52, 0.35)';
    bctx.lineWidth = 2;
    bctx.stroke();
  }

  const ridge = bctx.createLinearGradient(BX(0.5) - 8, 0, BX(0.5) + 8, 0);
  ridge.addColorStop(0, 'rgba(128, 128, 128, 0)');
  ridge.addColorStop(0.5, 'rgba(220, 220, 220, 0.55)');
  ridge.addColorStop(1, 'rgba(128, 128, 128, 0)');
  bctx.fillStyle = ridge;
  bctx.fillRect(BX(0.5) - 8, 0, 16, bumpSize);
  bctx.filter = 'none';

  const bump = toTexture(bumpCanvas, { anisotropy });

  return { map, bump };
}

// --- stems --------------------------------------------------------------

export function createStemTextures({ anisotropy = 4, seed = 31 } = {}) {
  const width = 256;
  const height = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // cylindrical shading across the tube
  const base = ctx.createLinearGradient(0, 0, width, 0);
  base.addColorStop(0, '#2c4420');
  base.addColorStop(0.35, '#4b6c31');
  base.addColorStop(0.5, '#567a38');
  base.addColorStop(0.68, '#476a2e');
  base.addColorStop(1, '#2a4120');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // vertical fibres
  for (let i = 0; i < 460; i += 1) {
    const x = rng() * width;
    const y = rng() * height;
    const length = rng.range(20, 160);
    ctx.strokeStyle = rng.chance(0.5)
      ? `rgba(146, 178, 92, ${rng.range(0.05, 0.16)})`
      : `rgba(20, 34, 12, ${rng.range(0.05, 0.18)})`;
    ctx.lineWidth = rng.range(0.6, 2.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + rng.spread(3), y + length * 0.35,
      x + rng.spread(4), y + length * 0.7,
      x + rng.spread(2), y + length,
    );
    ctx.stroke();
  }

  for (let i = 0; i < 40; i += 1) {
    blob(
      ctx,
      rng() * width,
      rng() * height,
      rng.range(10, 46),
      rng.chance(0.5) ? 'rgba(150, 178, 100, 0.05)' : 'rgba(14, 26, 10, 0.08)',
    );
  }

  for (let i = 0; i < 4200; i += 1) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(200, 222, 150, 0.035)' : 'rgba(8, 18, 6, 0.045)';
    ctx.fillRect(rng() * width, rng() * height, 1, rng.range(1, 3));
  }

  const map = toTexture(canvas, { srgb: true, anisotropy, repeat: [2, 5] });
  return { map };
}

// --- buds ---------------------------------------------------------------

export function createBudTextures({ anisotropy = 4, seed = 41 } = {}) {
  const size = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const X = (v) => v * size;
  const Y = (u) => size * (1 - u);

  const base = ctx.createLinearGradient(0, size, 0, 0);
  base.addColorStop(0, '#93ad63');
  base.addColorStop(0.35, '#a9c077');
  base.addColorStop(0.62, '#c3c98a');
  base.addColorStop(0.82, '#e2a9b8');
  base.addColorStop(1, '#c9557f');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // the three seams between the closed tepals (0 and 1 wrap onto each other)
  for (const v of [0, 1 / 3, 2 / 3, 1]) {
    const seam = ctx.createLinearGradient(X(v) - 8, 0, X(v) + 8, 0);
    seam.addColorStop(0, 'rgba(52, 74, 30, 0)');
    seam.addColorStop(0.5, 'rgba(52, 74, 30, 0.4)');
    seam.addColorStop(1, 'rgba(52, 74, 30, 0)');
    ctx.fillStyle = seam;
    ctx.fillRect(X(v) - 8, 0, 16, size);
  }

  for (let i = 0; i < 60; i += 1) {
    blob(
      ctx,
      rng() * size,
      rng() * size,
      rng.range(6, 40),
      rng.chance(0.5) ? 'rgba(236, 210, 200, 0.06)' : 'rgba(70, 90, 40, 0.06)',
    );
  }

  for (let i = 0; i < 2200; i += 1) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(245, 230, 220, 0.04)' : 'rgba(40, 60, 26, 0.05)';
    ctx.fillRect(rng() * size, rng() * size, 1, 1.4);
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });
  return { map };
}

// --- pollen (anthers) ---------------------------------------------------

export function createPollenTexture({ anisotropy = 4, seed = 51 } = {}) {
  const size = 256;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e9b531';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 260; i += 1) {
    blob(
      ctx,
      rng() * size,
      rng() * size,
      rng.range(2, 9),
      rng.chance(0.5) ? 'rgba(250, 214, 96, 0.5)' : 'rgba(168, 116, 20, 0.35)',
    );
  }

  for (let i = 0; i < 4200; i += 1) {
    ctx.fillStyle = rng.chance(0.6) ? 'rgba(255, 232, 140, 0.5)' : 'rgba(150, 98, 14, 0.45)';
    ctx.beginPath();
    ctx.arc(rng() * size, rng() * size, rng.range(0.6, 1.8), 0, TAU);
    ctx.fill();
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });
  return { map };
}

// --- rose petals ---------------------------------------------------------

export function createRosePetalTextures({ anisotropy = 4, seed = 61 } = {}) {
  const size = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const X = (v) => v * size;
  const Y = (u) => size * (1 - u);

  // deep, velvety crimson: dark where the petal is hidden, brighter at the rim
  const base = ctx.createLinearGradient(0, size, 0, 0);
  base.addColorStop(0.0, '#40040f');
  base.addColorStop(0.18, '#6b0620');
  base.addColorStop(0.45, '#9a0a2c');
  base.addColorStop(0.7, '#ba0f37');
  base.addColorStop(0.9, '#cc1741');
  base.addColorStop(1.0, '#a20d31');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // both margins sink into shadow a little
  for (const side of [0, 1]) {
    const margin = ctx.createLinearGradient(side * size, 0, size * 0.5, 0);
    margin.addColorStop(0, 'rgba(24, 0, 5, 0.36)');
    margin.addColorStop(0.6, 'rgba(24, 0, 5, 0.06)');
    margin.addColorStop(1, 'rgba(24, 0, 5, 0)');
    ctx.fillStyle = margin;
    ctx.fillRect(0, 0, size, size);
  }

  // velvet mottling
  for (let i = 0; i < 80; i += 1) {
    blob(
      ctx,
      X(rng.range(0.02, 0.98)),
      Y(rng.range(0.04, 1)),
      rng.range(12, 80),
      rng.chance(0.5) ? 'rgba(255, 70, 100, 0.05)' : 'rgba(22, 0, 5, 0.07)',
    );
  }

  // soft veins
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i += 1) {
    const v0 = 0.5 + rng.spread(0.04);
    const dir = (i % 2 === 0 ? 1 : -1) * rng.range(0.3, 1.1);
    const reach = rng.range(0.4, 1);
    ctx.beginPath();
    ctx.moveTo(X(v0), Y(0.02));
    ctx.quadraticCurveTo(X(v0 + dir * 0.18), Y(reach * 0.55), X(v0 + dir * 0.3), Y(reach));
    ctx.strokeStyle = `rgba(255, 126, 148, ${rng.range(0.02, 0.07)})`;
    ctx.lineWidth = rng.range(0.6, 1.6);
    ctx.stroke();
  }

  // skin grain
  for (let i = 0; i < 3200; i += 1) {
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(255, 90, 120, ${rng.range(0.012, 0.04)})`
      : `rgba(18, 0, 4, ${rng.range(0.012, 0.04)})`;
    ctx.fillRect(X(rng()), Y(rng()), rng.range(0.6, 1.6), rng.range(0.6, 1.6));
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });

  const bumpSize = 256;
  const bumpCanvas = createCanvas(bumpSize, bumpSize);
  const bctx = bumpCanvas.getContext('2d');
  const BX = (v) => v * bumpSize;
  const BY = (u) => bumpSize * (1 - u);
  const bumpRng = createRng(seed + 17);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, bumpSize, bumpSize);
  bctx.filter = 'blur(1.4px)';
  bctx.lineCap = 'round';

  for (let i = 0; i < 30; i += 1) {
    const v0 = 0.5 + bumpRng.spread(0.05);
    const dir = (i % 2 === 0 ? 1 : -1) * bumpRng.range(0.3, 1.1);
    const reach = bumpRng.range(0.4, 1);
    bctx.beginPath();
    bctx.moveTo(BX(v0), BY(0.02));
    bctx.quadraticCurveTo(BX(v0 + dir * 0.18), BY(reach * 0.55), BX(v0 + dir * 0.3), BY(reach));
    bctx.strokeStyle = `rgba(40, 40, 40, ${bumpRng.range(0.14, 0.3)})`;
    bctx.lineWidth = bumpRng.range(1, 3);
    bctx.stroke();
  }

  bctx.filter = 'none';
  for (let i = 0; i < 5000; i += 1) {
    bctx.fillStyle = bumpRng.chance(0.5) ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';
    bctx.fillRect(bumpRng() * bumpSize, bumpRng() * bumpSize, 1.2, 1.2);
  }

  const bump = toTexture(bumpCanvas, { anisotropy });
  return { map, bump };
}

// --- daisy petals -------------------------------------------------------

export function createDaisyPetalTextures({ anisotropy = 4, seed = 71 } = {}) {
  const size = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const X = (v) => v * size;
  const Y = (u) => size * (1 - u);

  // creamy throat into a white blade with a faint warm edge
  const base = ctx.createLinearGradient(0, size, 0, 0);
  base.addColorStop(0.0, '#e7e2bf');
  base.addColorStop(0.18, '#f3f0dc');
  base.addColorStop(0.45, '#fbfaf2');
  base.addColorStop(0.8, '#f7f5ea');
  base.addColorStop(1.0, '#eee8d5');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // the faintest grey-green veins, wider towards the tip
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i += 1) {
    const v0 = 0.5 + rng.spread(0.05);
    const dir = (i % 2 === 0 ? 1 : -1) * rng.range(0.3, 1.05);
    const reach = rng.range(0.4, 1);
    ctx.beginPath();
    ctx.moveTo(X(v0), Y(0.02));
    ctx.quadraticCurveTo(X(v0 + dir * 0.2), Y(reach * 0.6), X(v0 + dir * 0.34), Y(reach));
    ctx.strokeStyle = `rgba(176, 178, 140, ${rng.range(0.04, 0.12)})`;
    ctx.lineWidth = rng.range(0.6, 1.6);
    ctx.stroke();
  }

  for (let i = 0; i < 40; i += 1) {
    blob(
      ctx,
      X(rng.range(0.05, 0.95)),
      Y(rng.range(0.05, 0.95)),
      rng.range(10, 46),
      rng.chance(0.5) ? 'rgba(255, 252, 238, 0.16)' : 'rgba(210, 205, 175, 0.06)',
    );
  }

  for (let i = 0; i < 2400; i += 1) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(255, 255, 246, 0.06)' : 'rgba(198, 196, 165, 0.05)';
    ctx.fillRect(X(rng()), Y(rng()), 1, 1.4);
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });

  const bumpSize = 256;
  const bumpCanvas = createCanvas(bumpSize, bumpSize);
  const bctx = bumpCanvas.getContext('2d');
  const BX = (v) => v * bumpSize;
  const BY = (u) => bumpSize * (1 - u);
  const bumpRng = createRng(seed + 23);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, bumpSize, bumpSize);
  bctx.filter = 'blur(1.2px)';

  for (let i = 0; i < 26; i += 1) {
    const v0 = 0.5 + bumpRng.spread(0.05);
    const dir = (i % 2 === 0 ? 1 : -1) * bumpRng.range(0.3, 1.05);
    const reach = bumpRng.range(0.4, 1);
    bctx.beginPath();
    bctx.moveTo(BX(v0), BY(0.02));
    bctx.quadraticCurveTo(BX(v0 + dir * 0.2), BY(reach * 0.6), BX(v0 + dir * 0.34), BY(reach));
    bctx.strokeStyle = `rgba(46, 46, 46, ${bumpRng.range(0.12, 0.26)})`;
    bctx.lineWidth = bumpRng.range(0.8, 2.4);
    bctx.stroke();
  }

  bctx.filter = 'none';
  for (let i = 0; i < 3200; i += 1) {
    bctx.fillStyle = bumpRng.chance(0.5) ? 'rgba(255, 255, 255, 0.055)' : 'rgba(0, 0, 0, 0.055)';
    bctx.fillRect(bumpRng() * bumpSize, bumpRng() * bumpSize, 1.2, 1.2);
  }

  const bump = toTexture(bumpCanvas, { anisotropy });
  return { map, bump };
}

// --- bouquet wrapping paper ----------------------------------------------

export function createWrapTextures({ anisotropy = 4, seed = 81 } = {}) {
  const width = 512;
  const height = 512;
  const rng = createRng(seed);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  const base = ctx.createLinearGradient(0, height, 0, 0);
  base.addColorStop(0, '#cbb896');
  base.addColorStop(0.3, '#e3d2b4');
  base.addColorStop(0.7, '#efe1c8');
  base.addColorStop(1, '#e6d5ba');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // pressed fibres running up the paper
  for (let i = 0; i < 900; i += 1) {
    const x = rng() * width;
    const y = rng() * height;
    ctx.strokeStyle = rng.chance(0.5)
      ? `rgba(255, 248, 230, ${rng.range(0.05, 0.14)})`
      : `rgba(120, 96, 66, ${rng.range(0.04, 0.12)})`;
    ctx.lineWidth = rng.range(0.5, 1.4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng.spread(1.4), y + rng.range(20, 140));
    ctx.stroke();
  }

  // soft creases where the paper folds
  for (let i = 0; i < 22; i += 1) {
    const x = rng() * width;
    const crease = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
    crease.addColorStop(0, 'rgba(120, 96, 66, 0)');
    crease.addColorStop(0.5, rng.chance(0.5) ? 'rgba(120, 96, 66, 0.14)' : 'rgba(255, 248, 232, 0.16)');
    crease.addColorStop(1, 'rgba(120, 96, 66, 0)');
    ctx.fillStyle = crease;
    ctx.fillRect(x - 12, 0, 24, height);
  }

  // a few darker marks in the pulp
  for (let i = 0; i < 40; i += 1) {
    blob(
      ctx,
      rng() * width,
      rng() * height,
      rng.range(2, 16),
      rng.chance(0.4) ? 'rgba(120, 96, 66, 0.08)' : 'rgba(255, 250, 236, 0.06)',
    );
  }

  for (let i = 0; i < 5200; i += 1) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(255, 250, 238, 0.05)' : 'rgba(112, 90, 62, 0.045)';
    ctx.fillRect(rng() * width, rng() * height, 1, 1.4);
  }

  const map = toTexture(canvas, { srgb: true, anisotropy });
  return { map };
}
