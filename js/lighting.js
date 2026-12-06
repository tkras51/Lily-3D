import * as THREE from 'three';

// A tiny procedural studio, baked into an equirectangular map. The pale
// softboxes give petals and leaves something to reflect without loading an
// HDR file.
function createEnvironmentCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#46424f');
  sky.addColorStop(0.36, '#242029');
  sky.addColorStop(0.56, '#151219');
  sky.addColorStop(1, '#07060a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  const boxes = [
    { x: 292, y: 152, rx: 286, ry: 120, rgb: '255, 246, 236', alpha: 0.95 },
    { x: 792, y: 202, rx: 222, ry: 158, rgb: '255, 214, 228', alpha: 0.6 },
    { x: 540, y: 342, rx: 330, ry: 96, rgb: '190, 212, 255', alpha: 0.32 },
  ];

  for (const box of boxes) {
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.scale(box.rx / box.ry, 1);

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, box.ry);
    glow.addColorStop(0, `rgba(${box.rgb}, ${box.alpha})`);
    glow.addColorStop(0.5, `rgba(${box.rgb}, ${box.alpha * 0.32})`);
    glow.addColorStop(1, `rgba(${box.rgb}, 0)`);

    ctx.fillStyle = glow;
    ctx.fillRect(-box.ry * 1.7, -box.ry, box.ry * 3.4, box.ry * 2);
    ctx.restore();
  }

  const floor = ctx.createLinearGradient(0, 398, 0, 512);
  floor.addColorStop(0, 'rgba(8, 7, 10, 0)');
  floor.addColorStop(1, 'rgba(5, 4, 7, 0.9)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 398, 1024, 114);

  return canvas;
}

export function setupLighting(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const source = new THREE.CanvasTexture(createEnvironmentCanvas());
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.colorSpace = THREE.SRGBColorSpace;

  const environment = pmrem.fromEquirectangular(source);
  scene.environment = environment.texture;

  source.dispose();
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff2e8, 2.6);
  key.position.set(1.9, 3.2, 2.3);
  key.target.position.set(0, 1.1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -2.4;
  key.shadow.camera.right = 2.4;
  key.shadow.camera.top = 3.2;
  key.shadow.camera.bottom = -1.8;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.018;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(0xb9ccff, 0.5);
  fill.position.set(-2.7, 1.7, 1.5);
  fill.target.position.set(0, 1.1, 0);
  scene.add(fill, fill.target);

  // pink rim light from behind; also the direction the petal SSS hints at
  const rim = new THREE.DirectionalLight(0xffb6d2, 1.6);
  rim.position.set(-1.5, 2.4, -2.7);
  rim.target.position.set(0, 1.35, 0);
  scene.add(rim, rim.target);

  return { key, fill, rim, environment: environment.texture };
}
