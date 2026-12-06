import * as THREE from 'three';
import { TAU, createRng } from './util.js';
import { createPetalGeometry } from './petal.js';

const UP = new THREE.Vector3(0, 1, 0);

export function enableShadows(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return root;
}

// One lily flower: six tepals in two alternating whorls, six stamens and a
// three-lobed stigma. The flower's local +Y is the direction it faces.
export function createFlower({ materials, seed = 1, scale = 1, openness = 1 }) {
  const rng = createRng(seed);
  const flower = new THREE.Group();
  const pivot = new THREE.Group();
  flower.add(pivot);

  const receptacle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), materials.receptacle);
  receptacle.scale.set(1, 0.86, 1);
  receptacle.position.y = -0.012;
  pivot.add(receptacle);

  const petals = [];

  for (let i = 0; i < 6; i += 1) {
    const outer = i % 2 === 0;
    const azimuth = (i / 6) * TAU + rng.spread(0.05);

    const geometry = createPetalGeometry({
      length: 0.7 * rng.range(0.95, 1.06),
      width: (outer ? 0.235 : 0.215) * rng.range(0.94, 1.08),
      startAngle: (outer ? 0.93 : 0.8) * openness,
      recurve: (outer ? 1.18 : 1.06) * openness,
      curl: rng.range(0.08, 0.32),
      cup: rng.range(0.18, 0.3),
      keel: rng.range(0.1, 0.18),
      ruffle: rng.range(0.032, 0.062),
      twist: rng.range(-0.28, 0.28),
      segmentsU: 46,
      segmentsV: 22,
      seed: seed * 7919 + i * 131,
    });

    const petal = new THREE.Mesh(geometry, materials.petal);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = azimuth;
    petal.position.set(Math.sin(azimuth) * 0.03, 0.004, Math.cos(azimuth) * 0.03);

    pivot.add(petal);
    petals.push({
      mesh: petal,
      phase: rng.range(0, TAU),
      amplitude: rng.range(0.005, 0.014),
    });
  }

  const stamens = [];

  for (let i = 0; i < 6; i += 1) {
    const stamen = new THREE.Group();
    stamen.rotation.y = (i / 6) * TAU + rng.spread(0.18) + 0.3;
    stamen.position.y = 0.012;

    const reach = rng.range(0.25, 0.32);
    const rise = rng.range(0.28, 0.36);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.012, 0.0, 0.0),
      new THREE.Vector3(reach * 0.3, rise * 0.24, 0.0),
      new THREE.Vector3(reach * 0.78, rise * 0.6, 0.0),
      new THREE.Vector3(reach * 1.0, rise * 0.9, 0.0),
      new THREE.Vector3(reach * 0.9, rise * 1.06, 0.0),
    ], false, 'catmullrom', 0.5);

    const filament = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 30, 0.0085, 7, false),
      materials.filament,
    );
    stamen.add(filament);

    const tip = curve.getPoint(1);
    const tangent = curve.getTangent(1).normalize();

    const anther = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.016, 0.052, 6, 14),
      materials.anther,
    );
    anther.position.copy(tip).addScaledVector(tangent, 0.024);
    anther.quaternion.setFromUnitVectors(UP, tangent);
    anther.rotateZ(rng.range(0.25, 0.7));
    stamen.add(anther);

    pivot.add(stamen);
    stamens.push({
      group: stamen,
      phase: rng.range(0, TAU),
      amplitude: rng.range(0.012, 0.026),
    });
  }

  // pistil, a little taller than the stamens
  const pistil = new THREE.Group();
  const styleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.012, 0.14, 0.006),
    new THREE.Vector3(0.004, 0.27, 0.002),
    new THREE.Vector3(-0.006, 0.37, -0.004),
  ], false, 'catmullrom', 0.5);

  pistil.add(new THREE.Mesh(
    new THREE.TubeGeometry(styleCurve, 26, 0.0105, 8, false),
    materials.style,
  ));

  const ovary = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), materials.ovary);
  ovary.scale.set(1, 0.8, 1);
  ovary.position.y = -0.008;
  pistil.add(ovary);

  const stigmaPoint = styleCurve.getPoint(1);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * TAU + 0.4;
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), materials.stigma);
    lobe.scale.set(1, 1.9, 0.72);
    lobe.position.set(
      stigmaPoint.x + Math.cos(angle) * 0.016,
      stigmaPoint.y + 0.012,
      stigmaPoint.z + Math.sin(angle) * 0.016,
    );
    lobe.rotation.set(Math.sin(angle) * 0.9, 0, -Math.cos(angle) * 0.9);
    pistil.add(lobe);
  }

  pivot.add(pistil);

  flower.scale.setScalar(scale);
  enableShadows(flower);

  return { group: flower, pivot, petals, stamens, pistil, scale };
}
