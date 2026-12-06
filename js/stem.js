import * as THREE from 'three';
import { TAU, createRng, lerp, noise1 } from './util.js';

// A tube swept along a curve with a tapering radius, a gently ribbed
// cross-section and an optional cap at the base.
export function createStemGeometry(curve, options = {}) {
  const {
    radiusStart = 0.03,
    radiusEnd = 0.012,
    radialSegments = 14,
    tubularSegments = 140,
    ribs = 4,
    ribAmp = 0.04,
    squash = 0.94,
    seed = 1,
    capStart = false,
  } = options;

  const rng = createRng(seed);
  const wobble = rng.range(0, 10);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const point = curve.getPointAt(t);
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];

    const taper = lerp(radiusStart, radiusEnd, Math.pow(t, 1.15));
    const radius = taper * (1 + 0.045 * (noise1(t * 14 + wobble) - 0.5));

    for (let j = 0; j <= radialSegments; j += 1) {
      const angle = (j / radialSegments) * TAU;
      const ridge = 1 + ribAmp * (0.5 + 0.5 * Math.cos(ribs * angle + t * 5 + wobble));
      const r = radius * ridge;
      const cos = Math.cos(angle) * r;
      const sin = Math.sin(angle) * r * squash;

      positions.push(
        point.x + normal.x * cos + binormal.x * sin,
        point.y + normal.y * cos + binormal.y * sin,
        point.z + normal.z * cos + binormal.z * sin,
      );
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;

  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  if (capStart) {
    const start = curve.getPointAt(0);
    const tangent = curve.getTangentAt(0).normalize();
    const centerIndex = positions.length / 3;

    positions.push(
      start.x - tangent.x * 0.01,
      start.y - tangent.y * 0.01,
      start.z - tangent.z * 0.01,
    );
    uvs.push(0.5, 0.5);

    for (let j = 0; j < radialSegments; j += 1) {
      indices.push(centerIndex, j + 1, j);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}
