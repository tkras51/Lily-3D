import * as THREE from 'three';
import { TAU, createRng } from './util.js';
import { createPetalGeometry } from './petal.js';
import { enableShadows } from './flower.js';

// A daisy: a domed disc packed with tiny florets, ringed by two rows of narrow
// white ray florets, with a green calyx and small sepals beneath.
export function createDaisy({ materials, seed = 1, scale = 1 }) {
  const rng = createRng(seed);
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);

  const discRadius = 0.1;
  const domeHeight = 0.5 * discRadius;

  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), materials.receptacle);
  cup.scale.set(1, 0.6, 1);
  cup.position.y = -0.016;
  pivot.add(cup);

  // the disc: a yellow dome of packed florets
  const disc = new THREE.Mesh(
    new THREE.SphereGeometry(discRadius, 36, 18, 0, TAU, 0, Math.PI * 0.5),
    materials.daisyDisc,
  );
  disc.scale.set(1, 0.5, 1);
  pivot.add(disc);

  const floretCount = 140;
  const florets = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.0062, 0.0115, 6),
    materials.daisyFloret,
    floretCount,
  );
  const dummy = new THREE.Object3D();

  for (let i = 0; i < floretCount; i += 1) {
    const radius = discRadius * Math.sqrt((i + 0.5) / floretCount);
    const angle = i * 2.399963;
    const edge = radius / discRadius;
    const height = domeHeight * Math.sqrt(Math.max(0, 1 - edge * edge));

    dummy.position.set(
      Math.cos(angle) * radius,
      height + 0.0035,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(
      Math.cos(angle) * edge * 0.7,
      angle,
      Math.sin(angle) * edge * 0.7,
    );
    const size = 0.85 + rng.range(0, 0.3);
    dummy.scale.set(size, size * (0.9 + rng.range(0, 0.5)), size);
    dummy.updateMatrix();
    florets.setMatrixAt(i, dummy.matrix);
  }

  florets.instanceMatrix.needsUpdate = true;
  pivot.add(florets);

  // the ray florets: long, narrow and slightly drooping
  const petals = [];
  const rows = [
    { count: 22, length: 0.48, width: 0.05, start: 1.34, recurve: 0.2, offset: 0.055 },
    { count: 26, length: 0.42, width: 0.045, start: 1.46, recurve: 0.24, offset: 0.075 },
  ];

  let index = 0;

  for (const row of rows) {
    for (let i = 0; i < row.count; i += 1) {
      const azimuth = (i / row.count) * TAU + (index % 2 === 0 ? 0 : Math.PI / row.count) + rng.spread(0.03);

      const geometry = createPetalGeometry({
        length: row.length * rng.range(0.94, 1.06),
        width: row.width * rng.range(0.9, 1.1),
        startAngle: row.start + rng.spread(0.03),
        recurve: row.recurve + rng.spread(0.04),
        curl: rng.range(0.04, 0.16),
        cup: rng.range(0.03, 0.08),
        keel: rng.range(0.04, 0.1),
        ruffle: rng.range(0.004, 0.012),
        twist: rng.spread(0.08),
        segmentsU: 26,
        segmentsV: 8,
        seed: seed * 71 + index,
      });

      const petal = new THREE.Mesh(geometry, materials.daisyPetal);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = azimuth;
      petal.position.set(
        Math.sin(azimuth) * row.offset,
        0.006,
        Math.cos(azimuth) * row.offset,
      );

      pivot.add(petal);
      petals.push({
        mesh: petal,
        phase: rng.range(0, TAU),
        amplitude: rng.range(0.004, 0.01),
      });
      index += 1;
    }
  }

  // narrow sepals tucked under the disc
  for (let i = 0; i < 8; i += 1) {
    const azimuth = (i / 8) * TAU + rng.spread(0.1);
    const sepal = new THREE.Mesh(createPetalGeometry({
      length: 0.16,
      width: 0.028,
      startAngle: 2.2,
      recurve: 0.3,
      cup: 0.3,
      keel: 0.15,
      ruffle: 0.006,
      twist: 0.06,
      segmentsU: 20,
      segmentsV: 8,
      seed: seed * 89 + i,
    }), materials.leaf);
    sepal.rotation.order = 'YXZ';
    sepal.rotation.y = azimuth;
    sepal.position.set(Math.sin(azimuth) * 0.05, -0.006, Math.cos(azimuth) * 0.05);
    pivot.add(sepal);
  }

  group.scale.setScalar(scale);
  enableShadows(group);

  return { group, pivot, petals, stamens: [], pistil: null };
}
