# Lilium — a procedural 3D lily

A single pink lily, grown entirely in code and rendered in the browser with
[Three.js](https://threejs.org/). There is no model file, no texture image and no CDN
request: every tepal, leaf, stem, bud, speckle, vein and pollen grain is generated at
start-up, and Three.js r160.1 is vendored in `vendor/`.

Three blooms and two closed buds stand on one arching stem, with twelve leaves in loose
whorls. The plant turns slowly on its own and you can orbit it, zoom in on the speckles
near a petal's throat, and watch the tepals breathe.

## Quick start

ES modules and the import map need to be served over HTTP — opening `index.html` from the
file system will not work.

```bash
git clone https://github.com/tkras51/Lily-3D.git
cd Lily-3D
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static server works:

```bash
npx serve .          # Node
php -S localhost:8000 # PHP
```

No build step, no `npm install`, no dependencies to download at run time.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the plant |
| Scroll | Zoom in and out |
| Pinch (touch) | Zoom |
| — | The plant turns by itself, one revolution every ~37 seconds |

The spin is driven by the frame delta, so its speed does not change with frame rate.
Pinching and dragging keep working while it turns. `prefers-reduced-motion` drops the turn to
a crawl and removes almost all of the secondary movement.

## What is in the scene

- **Three flowers.** Six tepals each, in two alternating whorls of three: the outer whorl is
  slightly longer and more recurved, the inner more upright. Every tepal has its own
  geometry, seeded differently, so no two are identical.
- **Six stamens per flower.** Curved filaments (swept tubes) with capsule anthers tilted on
  their tangents and a pollen texture, plus a pistil with a style, ovary and three stigma
  lobes.
- **Two closed buds.** Ribbed spindles with three spiralling tepal seams, a blush towards
  the tip and a small calyx where they meet their pedicels.
- **Twelve leaves.** Four whorls of four, three, three and two, each leaf lanceolate with a
  raised midrib, folded blade, wavy margin and a visible vein pattern.
- **One stem and five pedicels.** Swept tubes with a tapering, slightly ribbed,
  very slightly flattened cross-section, capped at the base.

## How it is put together

```
plant.js ─┬─ stem.js      swept, tapering, ribbed tube
          ├─ leaf.js      parametric lanceolate blade
          ├─ flower.js ─┬─ petal.js   parametric tepal
          │             └─ materials.js ── textures.js  canvas-painted maps
          └─ bud.js      ribbed closed bud

main.js ──── lighting.js   procedural environment map + key / fill / rim lights
```

Everything is deterministic: each seed in `util.js` produces the same petal, leaf or bud on
every load.

### The tepal surface

A petal is a small parametric surface, not a flat card. Its centre line is built by
integrating a bending angle from the base to the tip:

```
θ(u) = startAngle + recurve·u^1.7 + curl·u^6
```

`u` runs from the claw (0) to the tip (1), so the petal leaves the flower almost upright
and recurves back over itself near the tip. The half-width follows a pointed, lanceolate
profile with a slightly wavy, noisy margin:

```
w(u) = width/2 · sin(π·u^0.68)^0.85 · tipTaper · noise
```

Each cross-section is given a depth along the petal's inner normal: a raised midrib

```
keel · w · (0.55 v² − 0.45)
```

a cupped margin `cup · w · |v|^1.6`, and a fluting term driven by the same noise as the
margin. The whole cross-section is then rotated about the centre line by a small twist, which
gives the blade its organic asymmetry:

```
x' = x·cos φ − d·sin φ
d' = x·sin φ + d·cos φ
```

The result is a surface with a naturally folded, curled and ruffled edge rather than a bent
plane. Vertex colours add a warm, faintly green throat, a darker attachment and a subtle
mottle, which multiply the painted map.

### The painted maps

`textures.js` paints five sets of canvas textures at load:

| Surface | Colour map | Bump | Roughness |
| --- | --- | --- | --- |
| Petal | 1024² pale throat, pink throat, magenta tip, veins, speckles, mottling, grain | 512² grooves for veins, raised midrib, skin grain | 512² glossier veins, rougher speckles |
| Leaf | 512² deep green, lighter midrib, lateral veins, pale imperfections | 256² midrib ridge and veins | — |
| Stem | 256×512 vertical fibres, cylindrical shading | — | — |
| Bud | 512² green-to-blush gradient, three spiralling seams | — | — |
| Anther | 256² granular yellow-orange pollen | — | — |

Maps are repeated and sampled with anisotropic filtering (up to 8×), and only colour maps
are tagged sRGB — bump and roughness maps stay linear.

### Materials and the subsurface term

Petals use `MeshPhysicalMaterial` with sheen, a light clearcoat, and a small shader patch
that adds a warm, backlit scattering term. The patch replaces two stock chunks:

```glsl
// after #include <lights_fragment_end>
vec3 sssDir = normalize((viewMatrix * vec4(uSssDirection, 0.0)).xyz);
float through = pow(clamp(dot(-geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
float wrap = clamp(dot(geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0);
reflectedLight.directDiffuse += diffuseColor.rgb * uSssColor * uSssStrength
  * (through * 1.35 + wrap * 0.10);
```

The direction points at the pink rim light, so a petal glows when it sits between the
camera and that light. It is a deliberate fake — cheap, fixed cost, and easily turned off —
rather than a real translucency model.

Lighting is a baked equirectangular environment made from a few soft canvas blobs (fed
through `PMREMGenerator`), a warm key light with a 2048² soft shadow map, a cool fill and
the pink rim.

### The plant

`plant.js` places everything on a `CatmullRomCurve3` stem. Pedicels leave the stem along a
blend of its tangent and an outward direction, then arch upward. Each flower's local **+Y**
is pointed outward and slightly down by a quaternion, so the blooms face into the room, and
each rests on its pedicel with a small overlap. Leaves sit on the stem surface in whorls and
roll and droop outwards.

### Camera and interaction

The camera is framed once from the plant's bounding box, then reframed on resize while
preserving the user's zoom:

```js
const fitHeight = (size.y * 0.5) / Math.tan(vFov / 2);
const fitWidth  = (Math.max(size.x, size.z) * 0.5) / Math.tan(hFov / 2);
baseDistance = Math.max(fitHeight, fitWidth) * 1.3;
```

Yaw and pitch are damped towards their targets with an exponential smoother, and the plant
itself turns underneath, so dragging never fights the automatic rotation.

## File layout

```
index.html            page shell, canvas, overlay, import map
css/styles.css        dark radial background, vignette, title
js/main.js            renderer, camera, input, animation loop, adaptive resolution
js/lighting.js        procedural environment map, key/fill/rim lights
js/textures.js        canvas-painted petal, leaf, stem, bud and pollen maps
js/materials.js       physical materials and the petal SSS shader patch
js/petal.js           parametric tepal geometry
js/flower.js          one flower: tepals, stamens, pistil
js/bud.js             closed bud geometry and mesh
js/leaf.js            parametric leaf geometry
js/stem.js            swept, tapering tube
js/plant.js           stem, pedicels, flowers, buds, leaf whorls
js/util.js            seeded RNG, smoothing, value noise
vendor/three.module.js  Three.js r160.1 (MIT)
vendor/LICENSE          Three.js licence text
```

## Making it your own

Most of the look is a number in one of these places:

| Change | Where |
| --- | --- |
| Petal length, width, cup, recurve, twist | `flower.js`, the `createPetalGeometry({...})` call |
| Petal count or whorl arrangement | `flower.js`, the `for (let i = 0; i < 6; i += 1)` loop |
| Petal colours, speckles, veins | `textures.js`, `createPetalTextures` gradients |
| Flower scale, position and facing | `plant.js`, `flowerSpecs` |
| Bud count, position and size | `plant.js`, `budSpecs` |
| Leaf whorls, sizes and droop | `plant.js`, `whorls` |
| Stem shape | `plant.js`, the `mainCurve` control points |
| Subsurface strength and colour | `materials.js`, `addSubsurface(...)` |
| Spin speed and sway | `main.js`, `tick()` |
| Lighting and shadows | `lighting.js` |
| Framing margin | `main.js`, `fitDistance()` |

For example, a paler, whiter lily:

```js
base.addColorStop(0.5, '#f3e7ee');
base.addColorStop(0.86, '#e8d0dd');
base.addColorStop(1.0, '#d9bccd');
```

## Browser support and performance

Three.js r160 renders with WebGL 2 by default. Recent Chrome, Edge, Firefox and Safari are
all fine on desktop; on mobile the scene runs at a reduced pixel ratio.

- Textures are painted once, at load, and then reused.
- Shadows come from one 2048² cascade of a single directional light, not from many lights.
- The pixel ratio adapts between 1 and the device ratio based on measured frame times: if the
  frame rate drops below ~45 fps the scene loses sharpness before it loses smoothness.
- There is no post-processing, no per-frame geometry work and no per-frame allocations in the
  loop.

## Checks

The geometry pipeline is tested without a browser: the vendored Three.js runs in Node with
only the 2D canvas stubbed, and it builds the plant, counts it and looks for broken vertices.

```
3 flowers, 2 buds, 94 meshes, 47,941 vertices
0 non-finite coordinates
bounds 1.06 × 2.63 × 1.05 units
```

Render output (colours, lighting, framing) is not covered by an automated test; it is checked
by eye in a browser.

## Releases

Version 1.0.0 is the first release; see [CHANGELOG.md](CHANGELOG.md) and
[docs/releases/v1.0.0.md](docs/releases/v1.0.0.md).

## Credits

- [Three.js](https://threejs.org/) r160.1, MIT licensed — its licence is in
  `vendor/LICENSE`.
- Everything else here — geometry, textures, lighting and the page — is procedural and
  original to this project.
