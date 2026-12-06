import * as THREE from 'three';
import {
  createBudTextures,
  createDaisyPetalTextures,
  createLeafTextures,
  createPetalTextures,
  createPollenTexture,
  createRosePetalTextures,
  createStemTextures,
  createWrapTextures,
} from './textures.js';

// A cheap, art-directable stand-in for subsurface scattering: a warm term
// added to the direct diffuse light after the physical lights have run. The
// direction points at the back light, so petals glow when they are between
// the camera and it.
function addSubsurface(material, { color, strength, direction }) {
  const sssColor = new THREE.Color(color);
  const sssDirection = direction.clone().normalize();

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = { value: sssColor };
    shader.uniforms.uSssStrength = { value: strength };
    shader.uniforms.uSssDirection = { value: sssDirection };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSssColor;
        uniform float uSssStrength;
        uniform vec3 uSssDirection;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          vec3 sssDir = normalize((viewMatrix * vec4(uSssDirection, 0.0)).xyz);
          float through = pow(clamp(dot(-geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
          float wrap = clamp(dot(geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0);
          reflectedLight.directDiffuse += diffuseColor.rgb * uSssColor * uSssStrength
            * (through * 1.35 + wrap * 0.10);
        }`,
      );
  };

  // Keep the patched shader distinct from the stock physical material.
  material.customProgramCacheKey = () => `lily-sss-${material.uuid}`;
  material.needsUpdate = true;

  return material;
}

export function createMaterials(renderer) {
  const anisotropy = Math.min(
    8,
    renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function'
      ? renderer.capabilities.getMaxAnisotropy()
      : 4,
  );

  const petalTextures = createPetalTextures({ anisotropy });
  const leafTextures = createLeafTextures({ anisotropy });
  const stemTextures = createStemTextures({ anisotropy });
  const budTextures = createBudTextures({ anisotropy });
  const pollenTexture = createPollenTexture({ anisotropy });
  const rosePetalTextures = createRosePetalTextures({ anisotropy });
  const daisyPetalTextures = createDaisyPetalTextures({ anisotropy });
  const wrapTextures = createWrapTextures({ anisotropy });

  const petal = addSubsurface(new THREE.MeshPhysicalMaterial({
    map: petalTextures.map,
    roughnessMap: petalTextures.roughness,
    bumpMap: petalTextures.bump,
    bumpScale: 0.18,
    roughness: 0.72,
    metalness: 0,
    sheen: 0.6,
    sheenColor: new THREE.Color('#ffd3e1'),
    sheenRoughness: 0.42,
    clearcoat: 0.16,
    clearcoatRoughness: 0.7,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), {
    color: '#ff5b8d',
    strength: 0.42,
    direction: new THREE.Vector3(-0.5, 0.45, -0.85),
  });

  const leaf = new THREE.MeshPhysicalMaterial({
    map: leafTextures.map,
    bumpMap: leafTextures.bump,
    bumpScale: 0.05,
    roughness: 0.62,
    metalness: 0,
    sheen: 0.4,
    sheenColor: new THREE.Color('#dff3b8'),
    sheenRoughness: 0.55,
    clearcoat: 0.24,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const stem = new THREE.MeshPhysicalMaterial({
    map: stemTextures.map,
    roughness: 0.78,
    metalness: 0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.6,
    envMapIntensity: 0.85,
  });

  // no vertex colours here: the bud map already carries the green-to-blush
  // gradient and the seams, and the calyx cone has no colour attribute.
  const bud = new THREE.MeshPhysicalMaterial({
    map: budTextures.map,
    roughness: 0.6,
    metalness: 0,
    sheen: 0.55,
    sheenColor: new THREE.Color('#ffd9e4'),
    sheenRoughness: 0.5,
    clearcoat: 0.12,
    clearcoatRoughness: 0.6,
    envMapIntensity: 1,
    side: THREE.DoubleSide,
  });

  const receptacle = new THREE.MeshPhysicalMaterial({
    color: '#7f9b52',
    roughness: 0.7,
    metalness: 0,
    sheen: 0.3,
    sheenColor: new THREE.Color('#d6e6a8'),
    sheenRoughness: 0.6,
    envMapIntensity: 0.9,
  });

  const filament = new THREE.MeshPhysicalMaterial({
    color: '#f1e8cc',
    roughness: 0.62,
    metalness: 0,
    sheen: 0.5,
    sheenColor: new THREE.Color('#fff2d0'),
    sheenRoughness: 0.5,
    clearcoat: 0.12,
    clearcoatRoughness: 0.6,
    emissive: new THREE.Color('#3a2a12'),
    emissiveIntensity: 0.35,
  });

  const anther = new THREE.MeshPhysicalMaterial({
    map: pollenTexture.map,
    bumpMap: pollenTexture.map,
    bumpScale: 0.05,
    roughness: 0.9,
    metalness: 0,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffe6a0'),
    sheenRoughness: 0.5,
    envMapIntensity: 0.7,
  });

  const style = new THREE.MeshPhysicalMaterial({
    color: '#c6d79a',
    roughness: 0.6,
    metalness: 0,
    sheen: 0.35,
    sheenColor: new THREE.Color('#eaf5c8'),
    sheenRoughness: 0.5,
    envMapIntensity: 0.9,
  });

  const stigma = new THREE.MeshPhysicalMaterial({
    color: '#aec272',
    roughness: 0.55,
    metalness: 0,
    sheen: 0.3,
    envMapIntensity: 0.9,
  });

  const ovary = new THREE.MeshPhysicalMaterial({
    color: '#9fb56f',
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: 0.85,
  });

  // deep red, velvet-soft rose petals; the crimson lives in the map
  const rosePetal = addSubsurface(new THREE.MeshPhysicalMaterial({
    map: rosePetalTextures.map,
    bumpMap: rosePetalTextures.bump,
    bumpScale: 0.12,
    roughness: 0.84,
    metalness: 0,
    sheen: 0.9,
    sheenColor: new THREE.Color('#ff6d8c'),
    sheenRoughness: 0.34,
    clearcoat: 0.06,
    clearcoatRoughness: 0.75,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), {
    color: '#c2103a',
    strength: 0.28,
    direction: new THREE.Vector3(-0.5, 0.45, -0.85),
  });

  const daisyPetal = new THREE.MeshPhysicalMaterial({
    map: daisyPetalTextures.map,
    bumpMap: daisyPetalTextures.bump,
    bumpScale: 0.06,
    roughness: 0.66,
    metalness: 0,
    sheen: 0.5,
    sheenColor: new THREE.Color('#fffbe8'),
    sheenRoughness: 0.5,
    clearcoat: 0.1,
    clearcoatRoughness: 0.6,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const daisyDisc = new THREE.MeshPhysicalMaterial({
    map: pollenTexture.map,
    bumpMap: pollenTexture.map,
    bumpScale: 0.1,
    roughness: 0.9,
    metalness: 0,
    sheen: 0.3,
    sheenColor: new THREE.Color('#ffe28a'),
    sheenRoughness: 0.5,
    envMapIntensity: 0.7,
  });

  const daisyFloret = new THREE.MeshPhysicalMaterial({
    color: '#e0a92c',
    roughness: 0.82,
    metalness: 0,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffd97a'),
    sheenRoughness: 0.5,
    envMapIntensity: 0.75,
  });

  const wrap = new THREE.MeshPhysicalMaterial({
    map: wrapTextures.map,
    roughness: 0.92,
    metalness: 0,
    sheen: 0.2,
    sheenColor: new THREE.Color('#fff4e2'),
    sheenRoughness: 0.7,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });

  const ribbon = new THREE.MeshPhysicalMaterial({
    color: '#6d1631',
    roughness: 0.42,
    metalness: 0,
    sheen: 0.7,
    sheenColor: new THREE.Color('#ff9db4'),
    sheenRoughness: 0.4,
    clearcoat: 0.4,
    clearcoatRoughness: 0.35,
    envMapIntensity: 1.1,
  });

  return {
    petal,
    rosePetal,
    daisyPetal,
    daisyDisc,
    daisyFloret,
    leaf,
    stem,
    bud,
    wrap,
    ribbon,
    receptacle,
    filament,
    anther,
    style,
    stigma,
    ovary,
  };
}
