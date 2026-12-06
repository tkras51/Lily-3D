import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { createSpecimen, SCENES } from './scenes.js';
import { setupLighting } from './lighting.js';
import { clamp, damp } from './util.js';

const canvas = document.querySelector('#scene');
const fallback = document.querySelector('#fallback');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (error) {
  console.error('Could not create a WebGL context.', error);
}

if (!renderer) {
  if (fallback) fallback.hidden = false;
  throw new Error('WebGL is not available in this browser.');
}

let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.05, 60);

setupLighting(renderer, scene);

const materials = createMaterials(renderer);

const spinGroup = new THREE.Group();
const swayGroup = new THREE.Group();
const plantGroup = new THREE.Group();

swayGroup.add(plantGroup);
spinGroup.add(swayGroup);
scene.add(spinGroup);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const target = new THREE.Vector3(0, 1.05, 0);
const sceneSize = new THREE.Vector3(1, 1, 1);

const view = {
  cameraYaw: 0,
  pitch: 0.12,
  targetPitch: 0.12,
  distance: 4.4,
  targetDistance: 4.4,
  baseDistance: 4.4,
  spin: 0,
  spinSpeed: 0.17,
  dragging: false,
  pointerId: null,
  lastX: 0,
  lastY: 0,
};

let active = null;
let currentKind = 'lily';
let swapToken = 0;

function fitDistance() {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const fitHeight = (sceneSize.y * 0.5) / Math.tan(vFov / 2);
  const fitWidth = (Math.max(sceneSize.x, sceneSize.z) * 0.5) / Math.tan(hFov / 2);
  return Math.max(fitHeight, fitWidth) * 1.28;
}

function updateCamera() {
  const cosPitch = Math.cos(view.pitch);
  camera.position.set(
    target.x + Math.sin(view.cameraYaw) * cosPitch * view.distance,
    target.y + Math.sin(view.pitch) * view.distance,
    target.z + Math.cos(view.cameraYaw) * cosPitch * view.distance,
  );
  camera.lookAt(target);
}

function clampDistance(value) {
  return clamp(value, view.baseDistance * 0.45, view.baseDistance * 2.4);
}

// --- specimen swapping ---------------------------------------------------

function disposeSpecimen(specimen) {
  plantGroup.remove(specimen.group);

  specimen.group.traverse((object) => {
    if (!object.isMesh && !object.isInstancedMesh) return;
    object.geometry.dispose();
    if (object.isInstancedMesh) object.dispose();
  });
}

function build(kind) {
  if (active) {
    disposeSpecimen(active);
    active = null;
  }

  active = createSpecimen({ materials, kind, seed: 20241206 });
  plantGroup.add(active.group);

  const box = new THREE.Box3().setFromObject(active.group);
  box.getSize(sceneSize);
  const center = box.getCenter(new THREE.Vector3());

  target.set(0, center.y, 0);
  view.baseDistance = fitDistance();
  view.targetDistance = view.baseDistance;
  view.distance = view.baseDistance;
  updateCamera();
}

const nav = document.querySelector('.scenes');
const buttons = nav ? Array.from(nav.querySelectorAll('[data-scene]')) : [];

function updateNav() {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.scene === currentKind));
  }
}

function select(kind, { immediate = false } = {}) {
  const next = SCENES.includes(kind) ? kind : 'lily';
  const changed = next !== currentKind || !active;

  currentKind = next;
  updateNav();

  if (!changed) return;

  if (immediate) {
    build(next);
    return;
  }

  const token = swapToken + 1;
  swapToken = token;
  document.body.classList.add('is-swapping');

  window.setTimeout(() => {
    if (token !== swapToken) return;
    build(next);
    document.body.classList.remove('is-swapping');
  }, 220);
}

for (const button of buttons) {
  button.addEventListener('click', () => select(button.dataset.scene));
}

const initialKind = new URLSearchParams(window.location.search).get('scene') || 'lily';
select(initialKind, { immediate: true });

camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
updateCamera();

// --- pointer interaction ------------------------------------------------

const pointers = new Map();
let pinchDistance = 0;

function pointerSpread() {
  const values = Array.from(pointers.values());
  if (values.length < 2) return 0;
  return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
}

canvas.addEventListener('pointerdown', (event) => {
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // pointer capture is a nicety, not a requirement
  }

  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 1) {
    view.dragging = true;
    view.pointerId = event.pointerId;
    view.lastX = event.clientX;
    view.lastY = event.clientY;
  } else if (pointers.size === 2) {
    view.dragging = false;
    pinchDistance = pointerSpread();
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (pointers.has(event.pointerId)) {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  if (pointers.size >= 2) {
    const spread = pointerSpread();
    if (pinchDistance > 0 && spread > 0) {
      view.targetDistance = clampDistance(view.targetDistance * (pinchDistance / spread));
    }
    pinchDistance = spread;
    return;
  }

  if (!view.dragging || event.pointerId !== view.pointerId) return;

  const dx = event.clientX - view.lastX;
  const dy = event.clientY - view.lastY;
  view.lastX = event.clientX;
  view.lastY = event.clientY;

  view.cameraYaw -= dx * 0.0055;
  view.targetPitch = clamp(view.targetPitch + dy * 0.0045, -0.06, 0.9);
});

function endPointer(event) {
  pointers.delete(event.pointerId);
  if (pointers.size < 2) pinchDistance = 0;

  if (event.pointerId === view.pointerId) {
    view.dragging = false;
    view.pointerId = null;
  }

  try {
    canvas.releasePointerCapture(event.pointerId);
  } catch {
    // already released
  }
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  view.targetDistance = clampDistance(
    view.targetDistance * Math.exp(event.deltaY * 0.0011),
  );
}, { passive: false });

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
});

// --- responsive framing -------------------------------------------------

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const zoom = view.baseDistance > 0 ? view.targetDistance / view.baseDistance : 1;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height, false);

  view.baseDistance = fitDistance();
  view.targetDistance = clampDistance(view.baseDistance * zoom);
  view.distance = view.targetDistance;
  updateCamera();
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// --- animation ----------------------------------------------------------

const clock = new THREE.Clock();
let elapsed = 0;
let qualityTime = 0;
let qualityFrames = 0;
let firstFrame = true;

function adaptQuality(delta) {
  qualityTime += delta;
  qualityFrames += 1;
  if (qualityFrames < 45) return;

  const fps = qualityFrames / qualityTime;
  qualityFrames = 0;
  qualityTime = 0;

  const maxRatio = Math.min(window.devicePixelRatio || 1, 2);

  if (fps < 45 && pixelRatio > 1) {
    pixelRatio = Math.max(1, pixelRatio - 0.15);
    renderer.setPixelRatio(pixelRatio);
  } else if (fps > 58 && pixelRatio < maxRatio) {
    pixelRatio = Math.min(maxRatio, pixelRatio + 0.1);
    renderer.setPixelRatio(pixelRatio);
  }
}

function tick() {
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;

  // one slow, constant turn around the arrangement's vertical axis
  const spinTarget = reduceMotion.matches ? 0.05 : 0.17;
  view.spinSpeed = damp(view.spinSpeed, spinTarget, 2.2, delta);
  view.spin += view.spinSpeed * delta;
  spinGroup.rotation.y = view.spin;

  // very small secondary movement so the specimen breathes
  const sway = reduceMotion.matches ? 0.0015 : 0.0062;
  swayGroup.rotation.z = Math.sin(elapsed * 0.52) * sway;
  swayGroup.rotation.x = Math.sin(elapsed * 0.41 + 1.7) * sway * 0.7;

  if (active) {
    for (const flower of active.flowers) {
      flower.pivot.rotation.x = Math.sin(elapsed * 0.63 + flower.phase) * flower.amplitude;

      for (const petal of flower.petals) {
        petal.mesh.rotation.x = Math.sin(elapsed * 1.05 + petal.phase) * petal.amplitude;
      }

      for (const stamen of flower.stamens) {
        stamen.group.rotation.z = Math.sin(elapsed * 0.9 + stamen.phase) * stamen.amplitude;
      }
    }
  }

  view.pitch = damp(view.pitch, view.targetPitch, 5.5, delta);
  view.distance = damp(view.distance, view.targetDistance, 6, delta);
  updateCamera();

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  }

  adaptQuality(delta);
}

renderer.setAnimationLoop(tick);
