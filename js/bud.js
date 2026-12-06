import * as THREE from 'three';
import { TAU, createRng, noise1, smoothstep } from './util.js';

// A closed bud: a ribbed spindle whose three tepal seams spiral slightly as
// they run to the tip.
export function createBudGeometry(options = {}) {
  const {
    length = 0.26,
    width = 0.078,
    segmentsU = 34,
    segmentsV = 44,
    ribs = 3,
    ribDepth = 0.12,
    twist = 0.7,
    seed = 1,
  } = options;

  const rng = createRng(seed);
  const phase = rng.range(0, 10);

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const green = new THREE.Color('#e6eccb');
  const blush = new THREE.Color('#ffe4ec');
  const color = new THREE.Color();

  const radiusAt = (u) => {
    const bulge = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.66)), 0.75);
    const taper = 1 - 0.82 * smoothstep(0.7, 1, u);
    return width * (0.16 + 0.84 * bulge) * taper;
  };

  for (let i = 0; i <= segmentsU; i += 1) {
    const u = i / segmentsU;
    const y = u * length;
    const baseRadius = radiusAt(u);

    for (let j = 0; j <= segmentsV; j += 1) {
      const angle = (j / segmentsV) * TAU;
      const seam = 0.5 + 0.5 * Math.cos(ribs * angle + twist * u * TAU + phase);
      const rib = 1 + ribDepth * seam;
      const wobble = 1 + 0.03 * (noise1(u * 11 + angle * 1.7) - 0.5);
      const radius = baseRadius * rib * wobble;

      positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      uvs.push(j / segmentsV, u);

      color.copy(green).lerp(blush, smoothstep(0.22, 0.95, u) * 0.75);
      color.multiplyScalar(0.9 + 0.1 * seam);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let i = 0; i < segmentsU; i += 1) {
    for (let j = 0; j < segmentsV; j += 1) {
      const a = i * (segmentsV + 1) + j;
      const b = a + 1;
      const c = a + segmentsV + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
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

export function createBud({ materials, seed = 1, scale = 1 }) {
  const rng = createRng(seed);
  const group = new THREE.Group();

  const bud = new THREE.Mesh(createBudGeometry({ seed }), materials.bud);
  group.add(bud);

  // small cup where the bud meets the pedicel
  const calyx = new THREE.Mesh(
    new THREE.ConeGeometry(0.033, 0.06, 12, 1, true),
    materials.bud,
  );
  calyx.position.y = 0.026;
  group.add(calyx);

  group.scale.setScalar(scale);
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return { group, phase: rng.range(0, TAU) };
}
