import * as THREE from 'three';
import { TAU, createRng } from './util.js';
import { createPetalGeometry } from './petal.js';
import { enableShadows } from './flower.js';

// A rose: four whorls of petals laid out on a spiral, tight and upright at the
// centre, opening and falling back at the rim, with five sepals beneath.
export function createRose({ materials, seed = 1, scale = 1, openness = 1 }) {
  const rng = createRng(seed);
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);

  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), materials.receptacle);
  cup.scale.set(1, 0.62, 1);
  cup.position.y = -0.012;
  pivot.add(cup);

  const petals = [];
  let index = 0;

  const whorls = [
    { count: 5, length: 0.19, width: 0.1, start: 0.14, recurve: 0.5, cup: 0.62, twist: 0.5, radius: 0.012 },
    { count: 6, length: 0.26, width: 0.125, start: 0.42, recurve: 0.72, cup: 0.46, twist: 0.32, radius: 0.03 },
    { count: 7, length: 0.34, width: 0.15, start: 0.7, recurve: 0.94, cup: 0.32, twist: 0.16, radius: 0.05 },
    { count: 8, length: 0.42, width: 0.17, start: 0.98, recurve: 1.16, cup: 0.22, twist: 0.04, radius: 0.07 },
  ];

  for (let w = 0; w < whorls.length; w += 1) {
    const whorl = whorls[w];
    const offset = w * 0.618 * TAU;

    for (let i = 0; i < whorl.count; i += 1) {
      const azimuth = offset + (i / whorl.count) * TAU + rng.spread(0.05);

      const geometry = createPetalGeometry({
        length: whorl.length * rng.range(0.92, 1.08),
        width: whorl.width * rng.range(0.9, 1.1),
        startAngle: whorl.start * openness,
        recurve: whorl.recurve * openness,
        curl: rng.range(0.12, 0.4),
        cup: whorl.cup * rng.range(0.9, 1.1),
        keel: rng.range(0.1, 0.2),
        ruffle: rng.range(0.018, 0.04),
        twist: (whorl.twist + rng.spread(0.1)) * (w % 2 === 0 ? 1 : -1),
        segmentsU: 34,
        segmentsV: 16,
        seed: seed * 13 + index,
      });

      const petal = new THREE.Mesh(geometry, materials.rosePetal);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = azimuth;
      petal.position.set(
        Math.sin(azimuth) * whorl.radius,
        -0.008 + w * 0.007,
        Math.cos(azimuth) * whorl.radius,
      );

      pivot.add(petal);
      petals.push({
        mesh: petal,
        phase: rng.range(0, TAU),
        amplitude: rng.range(0.0025, 0.006),
      });
      index += 1;
    }
  }

  // tightly rolled core
  for (let i = 0; i < 3; i += 1) {
    const azimuth = (i / 3) * TAU + 0.5;
    const geometry = createPetalGeometry({
      length: 0.14,
      width: 0.085,
      startAngle: 0.06,
      recurve: 0.24,
      cup: 0.72,
      keel: 0.16,
      ruffle: 0.012,
      twist: 0.5,
      segmentsU: 26,
      segmentsV: 14,
      seed: seed * 31 + i,
    });
    const petal = new THREE.Mesh(geometry, materials.rosePetal);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = azimuth;
    petal.position.set(Math.sin(azimuth) * 0.006, 0.006, Math.cos(azimuth) * 0.006);
    pivot.add(petal);
    petals.push({ mesh: petal, phase: rng.range(0, TAU), amplitude: rng.range(0.0015, 0.004) });
    index += 1;
  }

  // sepals curl out and down under the bloom
  for (let i = 0; i < 5; i += 1) {
    const azimuth = (i / 5) * TAU + rng.spread(0.1);
    const sepal = new THREE.Mesh(createPetalGeometry({
      length: 0.28,
      width: 0.045,
      startAngle: 2.1,
      recurve: 0.4,
      cup: 0.4,
      keel: 0.2,
      ruffle: 0.015,
      twist: 0.1,
      segmentsU: 24,
      segmentsV: 10,
      seed: seed * 97 + i,
    }), materials.leaf);
    sepal.rotation.order = 'YXZ';
    sepal.rotation.y = azimuth;
    sepal.position.set(Math.sin(azimuth) * 0.036, -0.004, Math.cos(azimuth) * 0.036);
    pivot.add(sepal);
  }

  group.scale.setScalar(scale);
  enableShadows(group);

  return { group, pivot, petals, stamens: [], pistil: null };
}
