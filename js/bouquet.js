import * as THREE from 'three';
import { TAU, createRng, noise1 } from './util.js';
import { createStemGeometry } from './stem.js';
import { createLeafGeometry } from './leaf.js';
import { createFlower, enableShadows } from './flower.js';
import { createRose } from './rose.js';
import { createDaisy } from './daisy.js';

const UP = new THREE.Vector3(0, 1, 0);

// A cone of folded paper, flaring at the top and with a torn, uneven rim.
function createWrapGeometry({
  height = 0.82,
  radiusBottom = 0.09,
  radiusTop = 0.3,
  folds = 9,
  foldDepth = 0.055,
  seed = 1,
  segmentsU = 40,
  segmentsV = 26,
} = {}) {
  const rng = createRng(seed);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let j = 0; j <= segmentsV; j += 1) {
    const u = j / segmentsV;
    const top = j === segmentsV;

    for (let i = 0; i <= segmentsU; i += 1) {
      const angle = (i / segmentsU) * TAU;
      const flare = 1 + 0.24 * Math.pow(u, 2.2);
      const fold = 1 + foldDepth * Math.cos(folds * angle + 0.8 * Math.sin(u * 2.6 + angle * 0.4));
      const radius = (radiusBottom + (radiusTop - radiusBottom) * Math.pow(u, 1.15)) * fold * flare;
      const tear = top ? (noise1(angle * 3.4 + seed) - 0.5) * 0.035 : 0;

      positions.push(
        Math.cos(angle) * radius,
        u * height + tear,
        Math.sin(angle) * radius,
      );
      uvs.push(i / segmentsU, u);
    }
  }

  const stride = segmentsU + 1;

  for (let j = 0; j < segmentsV; j += 1) {
    for (let i = 0; i < segmentsU; i += 1) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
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

function makeStem(from, to, bow, seed) {
  const midpoint = from.clone().lerp(to, 0.5);
  const side = new THREE.Vector3(-(to.z - from.z), 0, to.x - from.x).normalize();
  const curve = new THREE.CatmullRomCurve3([
    from.clone(),
    from.clone().addScaledVector(UP, (to.y - from.y) * 0.34).addScaledVector(side, bow * 0.4),
    midpoint.clone().addScaledVector(side, bow),
    to.clone(),
  ], false, 'catmullrom', 0.5);

  return new THREE.Mesh(createStemGeometry(curve, {
    radiusStart: 0.0062,
    radiusEnd: 0.0042,
    radialSegments: 6,
    tubularSegments: 34,
    ribs: 3,
    ribAmp: 0.03,
    seed,
  }), null);
}

export function createBouquet({ materials, seed = 20241206 }) {
  const rng = createRng(seed);
  const group = new THREE.Group();

  const height = 0.84;

  const wrap = new THREE.Mesh(
    createWrapGeometry({ height, seed }),
    materials.wrap,
  );
  wrap.position.y = 0.0;
  group.add(wrap);

  // the ribbon band, with a small knot and two loops
  const bandRadius = 0.09 + (0.3 - 0.09) * Math.pow(0.44, 1.15);
  const band = new THREE.Mesh(new THREE.TorusGeometry(bandRadius * 1.06, 0.013, 8, 64), materials.ribbon);
  band.rotation.x = Math.PI / 2;
  band.position.y = height * 0.44;
  group.add(band);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), materials.ribbon);
  knot.scale.set(1, 0.7, 0.8);
  knot.position.set(0, height * 0.44, bandRadius * 1.06);
  group.add(knot);

  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 28, Math.PI * 1.2), materials.ribbon);
    loop.rotation.set(Math.PI / 2, side * 0.5, side * 0.4);
    loop.position.set(side * 0.035, height * 0.45, bandRadius * 1.06 + 0.005);
    group.add(loop);
  }

  const pattern = [
    'lily', 'rose', 'daisy', 'lily', 'rose', 'lily', 'daisy', 'rose',
    'lily', 'lily', 'rose', 'daisy', 'rose', 'lily', 'daisy',
  ];

  const blooms = { lily: 0, rose: 0, daisy: 0 };
  const flowers = [];

  for (let i = 0; i < pattern.length; i += 1) {
    const kind = pattern[i];
    blooms[kind] += 1;

    const azimuth = i * 2.39996 + rng.spread(0.35);
    const reach = rng.range(0.06, 0.23);
    // keep every head clear of the wrap's rim, which sits at `height`
    const top = rng.range(0.88, 1.06);

    const from = new THREE.Vector3(0, 0.03, 0);
    const to = new THREE.Vector3(
      Math.sin(azimuth) * reach,
      top,
      Math.cos(azimuth) * reach,
    );

    const stemMesh = makeStem(from, to, rng.range(0.03, 0.09), seed + i * 7);
    stemMesh.material = materials.stem;
    group.add(stemMesh);

    const tipTangent = new THREE.Vector3(
      Math.sin(azimuth) * reach,
      (to.y - from.y) * 0.8,
      Math.cos(azimuth) * reach,
    ).normalize();
    const facing = tipTangent.clone().multiplyScalar(0.6).addScaledVector(UP, 0.55).normalize();

    let flower;
    if (kind === 'rose') {
      flower = createRose({ materials, seed: seed * 13 + i * 31, scale: 0.32 });
    } else if (kind === 'daisy') {
      flower = createDaisy({ materials, seed: seed * 17 + i * 37, scale: 0.3 });
    } else {
      flower = createFlower({ materials, seed: seed * 19 + i * 41, scale: 0.42 });
    }

    flower.group.position.copy(to).addScaledVector(facing, -0.02);
    flower.group.quaternion.setFromUnitVectors(UP, facing);
    flower.group.rotateY(rng.range(0, TAU));
    group.add(flower.group);

    flowers.push({
      ...flower,
      phase: rng.range(0, TAU),
      amplitude: rng.range(0.005, 0.014),
    });
  }

  // leaves spill over the rim of the wrap
  for (let i = 0; i < 7; i += 1) {
    const azimuth = (i / 7) * TAU + rng.spread(0.2);
    const length = rng.range(0.24, 0.32);

    const leaf = new THREE.Mesh(createLeafGeometry({
      length,
      width: length * 0.2,
      droop: 1.0,
      lift: rng.range(-0.1, 0.2),
      fold: rng.range(0.3, 0.5),
      keel: rng.range(0.14, 0.24),
      waveAmp: rng.range(0.008, 0.018),
      waveFreq: rng.range(2.2, 3.2),
      twist: rng.spread(0.2),
      seed: seed + i * 71,
    }), materials.leaf);

    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = azimuth - Math.PI / 2;
    leaf.rotation.x = rng.spread(0.25);
    leaf.position.set(
      Math.sin(azimuth) * 0.33,
      height * 0.94,
      Math.cos(azimuth) * 0.33,
    );
    group.add(leaf);
  }

  enableShadows(group);

  return {
    group,
    flowers,
    buds: [],
    stem: wrap,
    kind: 'bouquet',
    blooms,
  };
}
