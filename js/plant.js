import * as THREE from 'three';
import { TAU, createRng } from './util.js';
import { createStemGeometry } from './stem.js';
import { createLeafGeometry } from './leaf.js';
import { createFlower, enableShadows } from './flower.js';
import { createRose } from './rose.js';
import { createDaisy } from './daisy.js';
import { createBud } from './bud.js';

const UP = new THREE.Vector3(0, 1, 0);

// A pedicel leaves the main stem smoothly, then arches outward and up.
function pedicelCurve(start, stemTangent, azimuth, reach, rise) {
  const outward = new THREE.Vector3(Math.sin(azimuth), 0, Math.cos(azimuth));
  const direction = stemTangent.clone().lerp(outward, 0.8).normalize();

  const points = [
    start.clone(),
    start.clone().addScaledVector(direction, reach * 0.34).addScaledVector(UP, rise * 0.34),
    start.clone().addScaledVector(direction, reach * 0.72).addScaledVector(UP, rise * 0.76),
    start.clone().addScaledVector(direction, reach).addScaledVector(UP, rise),
  ];

  return new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
}

export function createPlant({ materials, seed = 20241206, bloom = 'lily' }) {
  const rng = createRng(seed);
  const group = new THREE.Group();

  // --- main stem ---------------------------------------------------------
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.02, 0.0),
    new THREE.Vector3(0.035, 0.34, 0.02),
    new THREE.Vector3(-0.02, 0.68, -0.035),
    new THREE.Vector3(0.055, 1.02, 0.02),
    new THREE.Vector3(0.0, 1.32, 0.05),
    new THREE.Vector3(0.06, 1.6, 0.02),
    new THREE.Vector3(-0.02, 1.82, -0.02),
    new THREE.Vector3(0.02, 1.98, 0.04),
  ], false, 'catmullrom', 0.5);

  const stem = new THREE.Mesh(createStemGeometry(mainCurve, {
    radiusStart: 0.031,
    radiusEnd: 0.013,
    radialSegments: 16,
    tubularSegments: 180,
    ribs: 4,
    ribAmp: 0.035,
    seed: 5,
    capStart: true,
  }), materials.stem);

  group.add(stem);

  const pointAt = (t) => mainCurve.getPointAt(t);
  const tangentAt = (t) => mainCurve.getTangentAt(t).normalize();

  // --- flowers on pedicels ----------------------------------------------
  const flowerSpecs = bloom === 'rose'
    ? [
        { t: 0.955, azimuth: 0.5, reach: 0.2, rise: 0.23, scale: 0.52, seed: 11, flop: 0.2 },
        { t: 0.76, azimuth: 3.7, reach: 0.3, rise: 0.2, scale: 0.48, seed: 23, flop: 0.28 },
        { t: 0.62, azimuth: 1.4, reach: 0.36, rise: 0.18, scale: 0.44, seed: 37, flop: 0.34 },
      ]
    : bloom === 'daisy'
      ? [
          { t: 0.955, azimuth: 0.5, reach: 0.2, rise: 0.24, scale: 0.5, seed: 11, flop: 0.2 },
          { t: 0.76, azimuth: 3.7, reach: 0.32, rise: 0.21, scale: 0.46, seed: 23, flop: 0.28 },
          { t: 0.62, azimuth: 1.4, reach: 0.38, rise: 0.18, scale: 0.42, seed: 37, flop: 0.34 },
        ]
      : [
          { t: 0.955, azimuth: 0.5, reach: 0.24, rise: 0.24, scale: 0.6, seed: 11, flop: 0.22 },
          { t: 0.75, azimuth: 3.7, reach: 0.34, rise: 0.22, scale: 0.55, seed: 23, flop: 0.3 },
          { t: 0.6, azimuth: 1.4, reach: 0.4, rise: 0.18, scale: 0.5, seed: 37, flop: 0.36 },
        ];

  const createBloom = bloom === 'rose'
    ? createRose
    : bloom === 'daisy'
      ? createDaisy
      : createFlower;

  const flowers = [];

  for (const spec of flowerSpecs) {
    const start = pointAt(spec.t);
    const curve = pedicelCurve(start, tangentAt(spec.t), spec.azimuth, spec.reach, spec.rise);

    const pedicel = new THREE.Mesh(createStemGeometry(curve, {
      radiusStart: 0.0125,
      radiusEnd: 0.0095,
      radialSegments: 8,
      tubularSegments: 48,
      ribs: 3,
      ribAmp: 0.02,
      seed: spec.seed,
    }), materials.stem);

    group.add(pedicel);

    const tip = curve.getPointAt(1);
    const tipTangent = curve.getTangentAt(1).normalize();
    const outward = new THREE.Vector3(Math.sin(spec.azimuth), 0, Math.cos(spec.azimuth));

    // face outward, with a little droop so the flower opens towards the viewer
    const facing = tipTangent.clone().multiplyScalar(0.5)
      .addScaledVector(outward, 0.72)
      .addScaledVector(UP, 0.2 - spec.flop)
      .normalize();

    const flower = createBloom({ materials, seed: spec.seed * 97, scale: spec.scale });
    flower.group.position.copy(tip).addScaledVector(facing, -0.045);
    flower.group.quaternion.setFromUnitVectors(UP, facing);
    flower.group.rotateY(rng.spread(0.5));

    group.add(flower.group);

    flowers.push({
      ...flower,
      phase: rng.range(0, TAU),
      amplitude: rng.range(0.006, 0.016),
    });
  }

  // --- buds -------------------------------------------------------------
  const budSpecs = [
    { t: 0.87, azimuth: 5.0, reach: 0.26, rise: 0.32, scale: 0.82, seed: 51 },
    { t: 0.68, azimuth: 5.8, reach: 0.24, rise: 0.24, scale: 0.56, seed: 63 },
  ];

  const buds = [];

  for (const spec of (bloom === 'lily' ? budSpecs : [])) {
    const start = pointAt(spec.t);
    const curve = pedicelCurve(start, tangentAt(spec.t), spec.azimuth, spec.reach, spec.rise);

    const pedicel = new THREE.Mesh(createStemGeometry(curve, {
      radiusStart: 0.011,
      radiusEnd: 0.0085,
      radialSegments: 8,
      tubularSegments: 40,
      ribs: 3,
      ribAmp: 0.02,
      seed: spec.seed + 1,
    }), materials.stem);

    group.add(pedicel);

    const tip = curve.getPointAt(1);
    const direction = curve.getTangentAt(1).normalize().lerp(UP, 0.45).normalize();

    const bud = createBud({ materials, seed: spec.seed, scale: spec.scale });
    bud.group.position.copy(tip).addScaledVector(direction, -0.012);
    bud.group.quaternion.setFromUnitVectors(UP, direction);
    bud.group.rotateY(rng.range(0, TAU));

    group.add(bud.group);
    buds.push(bud);
  }

  // --- leaves in loose whorls ------------------------------------------
  const whorls = [
    { t: 0.17, count: 4, length: 0.46, droop: 0.78 },
    { t: 0.31, count: 3, length: 0.42, droop: 0.86 },
    { t: 0.44, count: 3, length: 0.36, droop: 0.94 },
    { t: 0.56, count: 2, length: 0.29, droop: 1.0 },
  ];

  for (const whorl of whorls) {
    const offset = rng.range(0, TAU);
    const anchor = pointAt(whorl.t);

    for (let i = 0; i < whorl.count; i += 1) {
      const azimuth = offset + (i / whorl.count) * TAU + rng.spread(0.14);
      const leafLength = whorl.length * rng.range(0.88, 1.12);

      const leaf = new THREE.Mesh(createLeafGeometry({
        length: leafLength,
        width: leafLength * 0.19 * rng.range(0.9, 1.1),
        droop: whorl.droop + rng.spread(0.12),
        lift: rng.range(0.16, 0.3),
        fold: rng.range(0.3, 0.5),
        keel: rng.range(0.14, 0.26),
        waveAmp: rng.range(0.008, 0.018),
        waveFreq: rng.range(2.2, 3.4),
        twist: rng.spread(0.16),
        seed: Math.floor(rng.range(1, 1e6)),
      }), materials.leaf);

      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = azimuth - Math.PI / 2;
      leaf.rotation.x = rng.spread(0.3);
      leaf.position.copy(anchor)
        .addScaledVector(new THREE.Vector3(Math.sin(azimuth), 0, Math.cos(azimuth)), 0.026)
        .addScaledVector(UP, rng.spread(0.012));

      group.add(leaf);
    }
  }

  enableShadows(group);

  return { group, flowers, buds, stem, mainCurve, kind: bloom };
}
