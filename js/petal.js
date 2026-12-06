import * as THREE from 'three';
import { createRng, fbm1, noise1, smoothstep } from './util.js';

// A single tepal is a parametric surface:
//
//   u — runs from the claw at the base (0) to the tip (1)
//   v — runs across the blade, -1 (one margin) to 1 (the other)
//
// The centre line is built by integrating a growing angle, which gives the
// natural outward-then-back recurve of a lily petal. The cross-section is
// cupped, keeps a raised midrib and is twisted slightly about its own axis.
export function createPetalGeometry(options = {}) {
  const {
    length = 0.7,
    width = 0.24,
    segmentsU = 46,
    segmentsV = 22,
    startAngle = 0.85,
    recurve = 1.15,
    curl = 0.2,
    cup = 0.26,
    keel = 0.16,
    ruffle = 0.05,
    twist = 0.25,
    seed = 1,
  } = options;

  const rng = createRng(seed);
  const phaseA = rng.range(0, 100);
  const phaseB = rng.range(0, 100);
  const phaseC = rng.range(0, 100);
  const twistJitter = rng.spread(0.06);

  // --- centre line ------------------------------------------------------
  const spine = new Array(segmentsU + 1);
  const step = length / segmentsU;
  let y = 0;
  let z = 0;

  const angleAt = (u) => startAngle + recurve * Math.pow(u, 1.7) + curl * Math.pow(u, 6);

  for (let i = 0; i <= segmentsU; i += 1) {
    const u = i / segmentsU;
    spine[i] = { y, z, angle: angleAt(u) };

    const mid = (i + 0.5) / segmentsU;
    const midAngle = angleAt(mid);
    y += Math.cos(midAngle) * step;
    z += Math.sin(midAngle) * step;
  }

  // --- surface ----------------------------------------------------------
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const throatTint = new THREE.Color('#fff1d6'); // warm, almost cream at the throat
  const bodyTint = new THREE.Color('#ffffff');
  const rimTint = new THREE.Color('#f9d1e0');
  const color = new THREE.Color();

  for (let i = 0; i <= segmentsU; i += 1) {
    const u = i / segmentsU;
    const node = spine[i];
    const cos = Math.cos(node.angle);
    const sin = Math.sin(node.angle);

    const shape = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.68)), 0.85);
    const tipTaper = 1 - 0.32 * smoothstep(0.84, 1, u);
    const widthNoise = 1 + 0.05 * (noise1(u * 7.3 + phaseB) - 0.5);
    const halfWidth = Math.max(0.006, width * 0.5 * shape * tipTaper * widthNoise);

    const twistAngle = twist * Math.pow(u, 1.2) + twistJitter * Math.sin(u * 5.1 + phaseC);
    const cosTwist = Math.cos(twistAngle);
    const sinTwist = Math.sin(twistAngle);

    for (let j = 0; j <= segmentsV; j += 1) {
      const v = (j / segmentsV) * 2 - 1;
      const edge = Math.abs(v);
      const edgeSq = v * v;

      // soft, irregular margin
      const wave = fbm1(u * 3.4 + phaseA, 3) - 0.5;
      const fine = noise1(u * 23.7 + v * 1.7 + phaseC) - 0.5;
      const margin = ruffle * (wave * 0.85 + fine * 0.15)
        * Math.pow(edge, 2.2) * (0.35 + 0.65 * smoothstep(0.08, 0.55, u));

      // cross-section: raised midrib, cupped margins and faint fluting
      const depth = keel * halfWidth * (edgeSq * 0.55 - 0.45)
        + cup * halfWidth * Math.pow(edge, 1.6)
        + ruffle * 1.3 * (wave + fine * 0.4) * Math.pow(edge, 1.5);

      const x = v * halfWidth + margin;

      // twist the blade about the centre line
      const xr = x * cosTwist - depth * sinTwist;
      const dr = x * sinTwist + depth * cosTwist;

      positions.push(xr, node.y + sin * dr, node.z - cos * dr);
      uvs.push((v + 1) * 0.5, u);

      color.copy(throatTint).lerp(bodyTint, smoothstep(0.01, 0.32, u));
      color.lerp(rimTint, 0.34 * smoothstep(0.42, 0.96, u));
      const occlusion = 0.56 + 0.44 * smoothstep(0, 0.12, u);
      const mottle = 0.97 + 0.03 * (noise1(u * 13.3 + v * 7.1) - 0.5);
      color.multiplyScalar(occlusion * mottle);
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
