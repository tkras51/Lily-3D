// Small, dependency-free helpers shared by the geometry builders.
// Everything here is deterministic so the same flower is grown on every load.

export const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Frame-rate independent exponential smoothing.
export function damp(current, target, lambda, delta) {
  return lerp(current, target, 1 - Math.exp(-lambda * delta));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// --- deterministic RNG -------------------------------------------------

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed = 1) {
  const next = mulberry32(seed);
  const rng = () => next();

  rng.range = (min, max) => min + next() * (max - min);
  rng.spread = (amount) => (next() * 2 - 1) * amount;
  rng.normal = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = next();
    while (v === 0) v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  rng.pick = (items) => items[Math.floor(next() * items.length)];
  rng.chance = (probability) => next() < probability;
  rng.sign = () => (next() < 0.5 ? -1 : 1);

  return rng;
}

// --- cheap, smooth value noise ----------------------------------------

function fract(value) {
  return value - Math.floor(value);
}

function hash1(x) {
  return fract(Math.sin(x * 127.1 + 311.7) * 43758.5453123);
}

function hash2(x, y) {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
}

export function noise1(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u);
}

export function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function fbm1(x, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i += 1) {
    value += noise1(x * frequency + i * 17.3) * amplitude;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.03;
  }

  return value / norm;
}

export function fbm2(x, y, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i += 1) {
    value += noise2(x * frequency + i * 9.1, y * frequency - i * 4.7) * amplitude;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.01;
  }

  return value / norm;
}
