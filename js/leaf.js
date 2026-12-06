import * as THREE from 'three';
import { TAU, createRng, noise1 } from './util.js';

// A lanceolate leaf: it leaves the stem with a slight lift, arches over,
// keeps a raised midrib and a softly folded, wavy blade.
export function createLeafGeometry(options = {}) {
  const {
    length = 0.62,
    width = 0.13,
    segmentsU = 30,
    segmentsV = 12,
    droop = 0.75,
    lift = 0.22,
    fold = 0.4,
    keel = 0.2,
    waveAmp = 0.012,
    waveFreq = 2.6,
    twist = 0.14,
    seed = 1,
  } = options;

  const rng = createRng(seed);
  const phase = rng.range(0, TAU);

  // centre line: +X is the outward direction, the blade arches downward
  const spine = [];
  const step = length / segmentsU;
  let x = 0;
  let y = 0;

  for (let i = 0; i <= segmentsU; i += 1) {
    const u = i / segmentsU;
    spine.push({ x, y });

    const mid = (i + 0.5) / segmentsU;
    const angle = lift * Math.cos(mid * Math.PI * 0.5) - droop * Math.pow(mid, 1.35);
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
  }

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();

  for (let i = 0; i <= segmentsU; i += 1) {
    const u = i / segmentsU;
    const node = spine[i];

    const profile = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 0.85);
    const widthNoise = 1 + 0.06 * (noise1(u * 8.3 + phase) - 0.5);
    const halfWidth = Math.max(0.002, width * 0.5 * (0.12 + 0.88 * profile) * widthNoise);

    const twistAngle = twist * Math.sin(u * Math.PI) + 0.06 * Math.sin(u * 9 + phase);
    const cosTwist = Math.cos(twistAngle);
    const sinTwist = Math.sin(twistAngle);

    for (let j = 0; j <= segmentsV; j += 1) {
      const v = (j / segmentsV) * 2 - 1;
      const edge = Math.abs(v);

      const wave = Math.sin(u * waveFreq * TAU + phase) * (noise1(u * 5 + phase) * 0.5 + 0.5);
      const margin = waveAmp * wave * Math.pow(edge, 2.6);
      const height = (keel * (1 - v * v) - fold * v * v) * halfWidth;

      const z = v * halfWidth + margin;
      const dz = z * cosTwist - height * sinTwist;
      const dy = z * sinTwist + height * cosTwist;

      positions.push(node.x, node.y + dy, dz);
      uvs.push((v + 1) * 0.5, u);

      const shade = (0.84 + 0.16 * Math.pow(u, 0.35)) * (1 - 0.12 * edge)
        * (0.96 + 0.04 * (noise1(u * 15 + v * 6) - 0.5));
      color.setRGB(shade, shade, shade * 0.97);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let i = 0; i < segmentsU; i += 1) {
    for (let j = 0; j < segmentsV; j += 1) {
      const a = i * (segmentsV + 1) + j;
      const b = a + 1;
      const c = a + segmentsV + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}
