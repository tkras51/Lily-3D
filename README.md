# Lilium — a procedural flower studio

Four arrangements, grown entirely in code and rendered in the browser with
[Three.js](https://threejs.org/): a pink **lily**, a crimson **rose**, a white **daisy**
and a large mixed **bouquet** in a folded paper wrap. There is no model file, no texture
image and no CDN request — every petal, leaf, stem, bud, speckle, vein and pollen grain
is generated at start-up, and Three.js r160.1 is vendored in `vendor/`.

Pick an arrangement from the small menu in the corner (or link straight to one with
`?scene=rose`), then orbit it, zoom into the speckles near a petal's throat, and watch the
petals breathe as the arrangement turns.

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

## The arrangements

| Scene | Link | What it is |
| --- | --- | --- |
| Lily | [`?scene=lily`](http://localhost:8000/?scene=lily) | Three lilies and two buds on one arching stem, with twelve leaves |
| Rose | [`?scene=rose`](http://localhost:8000/?scene=rose) | Three crimson roses, each four spiral whorls of petals with five sepals |
| Daisy | [`?scene=daisy`](http://localhost:8000/?scene=daisy) | Three daisies, each two rings of white ray florets around a domed disc of 140 florets |
| Bouquet | [`?scene=bouquet`](http://localhost:8000/?scene=bouquet) | Fifteen blooms — six lilies, five roses, four daisies — in a paper wrap with a ribbon |

The menu in the bottom-right corner switches arrangements in place; on a narrow screen it
moves to the top. Switching fades the canvas out, rebuilds the arrangement, frees the old
geometry and fades back in. The camera reframes itself to the new specimen.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the arrangement |
| Scroll | Zoom in and out |
| Pinch (touch) | Zoom |
| Menu | Switch arrangement |
| — | The arrangement turns by itself, one revolution every ~37 seconds |

The spin is driven by the frame delta, so its speed does not change with frame rate.
Pinching and dragging keep working while it turns. `prefers-reduced-motion` drops the turn
to a crawl and removes almost all of the secondary movement.

## What is in each arrangement

- **Lily.** Six tepals per flower in two alternating whorls of three — the outer whorl
  slightly longer and more recurved, the inner more upright. Six stamens on curved
  filaments with pollen-textured anthers and a pistil with a style, ovary and three stigma
  lobes. Two ribbed buds with spiralling seams and twelve leaves in four whorls.
- **Rose.** Four whorls of five, six, seven and eight petals laid out on a golden-angle
  spiral: nearly upright and tightly cupped at the centre, then opening and curling back at
  the rim. Three tightly rolled core petals, five sepals curling out below, and a small
  green cup.
- **Daisy.** A yellow dome packed with 140 instanced florets (one draw call), ringed by two
  offset rows of 22 and 26 narrow white ray florets, with eight sepals and a green calyx.
- **Bouquet.** Fifteen blooms on individual bowed stems gathered inside a folded paper
  cone: six lilies, five roses and four daisies at varied heights and angles, a ribbon
  band with a knot and two loops, and seven leaves spilling over the rim.

## How it is put together

```
scenes.js ─┬─ plant.js ─┬─ stem.js      swept, tapering, ribbed tube
           │             ├─ leaf.js      parametric lanceolate blade
           │             ├─ flower.js ─┬─ petal.js   parametric tepal
           │             │            └─ bud.js     ribbed closed bud
           │             ├─ rose.js      spiral petal whorls + sepals
           │             └─ daisy.js     disc florets + ray florets
           └─ bouquet.js ─ wrap geometry, stems, lilies, roses, daisies

materials.js ── textures.js   canvas-painted petal, rose, daisy, leaf, stem, bud,
                              pollen and wrap maps
main.js ─────── lighting.js   procedural environment map + key / fill / rim lights
```

Everything is deterministic: each seed in `util.js` produces the same petal, leaf or bud on
every load.

### The tepal surface (shared by lilies, roses and daisies)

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

Each cross-section gets a depth along the petal's inner normal: a raised midrib

```
keel · w · (0.55 v² − 0.45)
```

a cupped margin `cup · w · |v|^1.6`, and a fluting term driven by the same noise as the
margin. The whole cross-section is then rotated about the centre line by a small twist,
which gives the blade its organic asymmetry:

```
x' = x·cos φ − d·sin φ
d' = x·sin φ + d·cos φ
```

This one builder drives every species — only the parameters change. The rose stacks whorls
of short, deeply cupped petals with a strong twist and a mostly vertical start; the daisy
uses very narrow petals at almost 90° with almost no cup.

### The rose

Rose petals are laid out in four whorls on a rotating offset (`w · 0.618 · τ`), so they
spiral rather than stack. Each whorl is longer, flatter and further from the centre than
the one inside it, and the twist alternates sign between whorls. The bloom is dominated by
the petal map: deep crimson with a velvety dark margin, soft veins and a fine grain, all
multiplied by a near-white vertex tint so the map keeps its colour.

### The daisy

The disc is a hemisphere held at half height, and the florets are one `InstancedMesh` of
small cones placed on a golden-angle spiral across it. Each cone is tilted along the dome
and scaled a little differently. The ray florets are two offset rings of very narrow
petals at roughly horizontal, slightly drooping, with a faint grey-green vein pattern.

### The bouquet

The wrap is a parametric cone with nine folds, a flare towards the rim and a torn, wavy
top edge. Fifteen stems share a set of bowed curves leaving one point inside the wrap and
spreading to heights and radii that keep every head clear of the rim. The ribbon is a band
with a knot and two loops, and the leaves are the same parametric blades used on the
plants.

### The painted maps

`textures.js` paints nine sets of canvas textures at load:

| Surface | Colour map | Bump |
| --- | --- | --- |
| Lily petal | 1024² pale throat → magenta tip, veins, speckles, mottling, grain | 512² vein grooves, raised midrib, grain |
| Rose petal | 512² dark crimson → scarlet, velvet mottling, soft veins, grain | 256² vein grooves, grain |
| Daisy petal | 512² creamy throat → white blade, faint veins, mottling | 256² vein grooves, grain |
| Leaf | 512² deep green, lighter midrib, lateral veins, imperfections | 256² midrib ridge and veins |
| Stem | 256×512 vertical fibres, cylindrical shading | — |
| Bud | 512² green → blush with three spiralling seams | — |
| Pollen (anther and disc) | 256² granular yellow-orange | — |
| Wrap | 512² pressed paper fibres, creases, pulp marks | — |

Maps are repeated and sampled with anisotropic filtering (up to 8×), and only colour maps
are tagged sRGB — bump and roughness maps stay linear. The rose has no roughness map; its
velvet comes from sheen and clearcoat instead.

### Materials and the subsurface term

All blooms use `MeshPhysicalMaterial` with sheen and a light clearcoat. Lily and rose
petals also get a small shader patch that adds a warm, backlit scattering term after the
physical lights have run:

```glsl
// after #include <lights_fragment_end>
vec3 sssDir = normalize((viewMatrix * vec4(uSssDirection, 0.0)).xyz);
float through = pow(clamp(dot(-geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
float wrap = clamp(dot(geometryNormal, sssDir) * 0.5 + 0.5, 0.0, 1.0);
reflectedLight.directDiffuse += diffuseColor.rgb * uSssColor * uSssStrength
  * (through * 1.35 + wrap * 0.10);
```

The direction points at the pink rim light, so a petal glows when it sits between the
camera and that light. It is a deliberate fake — cheap, fixed cost, and easy to turn off —
rather than a real translucency model. The daisy is deliberately excluded: white ray
florets look wrong with a pink scatter.

Lighting is a baked equirectangular environment made from a few soft canvas blobs (fed
through `PMREMGenerator`), a warm key light with a 2048² soft shadow map, a cool fill and
the pink rim.

### Camera, input and switching

The camera is framed from the current arrangement's bounding box, then reframed on resize
while preserving the user's zoom:

```js
const fitHeight = (sceneSize.y * 0.5) / Math.tan(vFov / 2);
const fitWidth  = (Math.max(sceneSize.x, sceneSize.z) * 0.5) / Math.tan(hFov / 2);
baseDistance = Math.max(fitHeight, fitWidth) * 1.28;
```

Yaw and pitch are damped towards their targets with an exponential smoother, and the
arrangement itself turns underneath, so dragging never fights the automatic rotation.

Switching a scene removes the old group, disposes every geometry (and the daisy's
`InstancedMesh`), builds the new specimen, measures it and resets the framing. Shared
materials and the environment map are reused.

## File layout

```
index.html            page shell, canvas, overlay, scene menu, import map
css/styles.css        dark radial background, vignette, title, scene menu
js/main.js            renderer, camera, input, scene switching, animation, resolution
js/scenes.js          specimen factory: lily / rose / daisy / bouquet
js/plant.js           stem, pedicels, blooms, buds and leaf whorls
js/flower.js          the lily flower
js/rose.js            the rose flower
js/daisy.js           the daisy flower
js/bouquet.js         the paper wrap, ribbon and the mixed bouquet
js/petal.js           parametric petal geometry (all species)
js/bud.js             closed bud geometry and mesh
js/leaf.js            parametric leaf geometry
js/stem.js            swept, tapering tube
js/textures.js        canvas-painted maps (petal, rose, daisy, leaf, stem, bud, pollen, wrap)
js/materials.js       physical materials and the petal SSS shader patch
js/lighting.js        procedural environment map, key/fill/rim lights
js/util.js            seeded RNG, smoothing, value noise
vendor/three.module.js  Three.js r160.1 (MIT)
vendor/LICENSE          Three.js licence text
```

## Making it your own

Most of the look is a number in one of these places:

| Change | Where |
| --- | --- |
| Petal length, width, cup, recurve, twist | `flower.js`, `rose.js`, `daisy.js` — the `createPetalGeometry({...})` calls |
| Lily petal count or whorl arrangement | `flower.js`, the `for (let i = 0; i < 6; i += 1)` loop |
| Rose whorls, counts and spiral | `rose.js`, the `whorls` array |
| Daisy disc size and ray count | `daisy.js`, `discRadius` and the `rows` array |
| Bouquet size, blooms and mix | `bouquet.js`, `pattern`, the wrap `height`, and the bloom scales |
| Colours, speckles, veins | `textures.js` (petal, rose, daisy maps) |
| Subsurface strength and colour | `materials.js`, `addSubsurface(...)` |
| Spin speed and sway | `main.js`, `tick()` |
| Lighting and shadows | `lighting.js` |
| Framing margin | `main.js`, `fitDistance()` |

For example, a paler lily:

```js
base.addColorStop(0.5, '#f3e7ee');
base.addColorStop(0.86, '#e8d0dd');
base.addColorStop(1.0, '#d9bccd');
```

or a deeper, darker rose:

```js
base.addColorStop(0.45, '#6a0018');
base.addColorStop(0.7, '#8a0022');
base.addColorStop(0.9, '#a30029');
```

## Browser support and performance

Three.js r160 renders with WebGL 2 by default. Recent Chrome, Edge, Firefox and Safari are
all fine on desktop; on mobile the scene runs at a reduced pixel ratio.

| Scene | Meshes | Vertices |
| --- | --- | --- |
| Lily | 94 | 47,941 |
| Rose | 121 | 64,080 |
| Daisy | 193 (+420 floret instances) | 51,696 |
| Bouquet | 582 (+560 floret instances) | 226,476 |

- Textures are painted once, at load, and then reused by every arrangement.
- Shadows come from one 2048² cascade of a single directional light.
- The pixel ratio adapts between 1 and the device ratio based on measured frame times, so a
  weaker GPU loses sharpness before it loses smoothness.
- The bouquet is the heaviest scene (582 draw calls); the lily and rose are the lightest.
- There is no post-processing and no per-frame geometry work.

## Checks

The geometry pipeline is tested without a browser: the vendored Three.js runs in Node with
only the 2D canvas stubbed, and it builds every arrangement, counts it and looks for broken
vertices.

```
lily     3 flowers,  94 meshes,        47,941 vertices, 0 non-finite
rose     3 flowers, 121 meshes,        64,080 vertices, 0 non-finite
daisy    3 flowers, 193 meshes (+420),  51,696 vertices, 0 non-finite
bouquet  15 flowers, 582 meshes (+560), 226,476 vertices, 0 non-finite
```

Render output (colours, lighting, framing) is not covered by an automated test; it is
checked by eye in a browser.

## Releases

- **1.1.0** — rose, daisy and bouquet, plus the scene menu. See
  [the release notes](docs/releases/v1.1.0.md).
- **1.0.0** — the first release, a single lily. See
  [the release notes](docs/releases/v1.0.0.md).

The full history is in [CHANGELOG.md](CHANGELOG.md).

## Credits

- [Three.js](https://threejs.org/) r160.1, MIT licensed — its licence is in
  `vendor/LICENSE`.
- Everything else here — geometry, textures, lighting and the page — is procedural and
  original to this project.
