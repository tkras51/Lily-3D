# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] — 2026-12-06

### Added

- A **rose**: four whorls of crimson petals on a golden-angle spiral, a tightly rolled
  core, five sepals and a green cup, with velvet crimson petal maps and a backlit
  subsurface tint.
- A **daisy**: a yellow dome packed with 140 instanced florets and two offset rings of
  narrow white ray florets, with creamy petal maps and a green calyx.
- A **mixed bouquet**: fifteen blooms (six lilies, five roses, four daisies) on bowed stems
  inside a folded paper wrap with a torn rim, a ribbon band, a knot and two loops, and
  leaves spilling over the edge, with a pressed-paper texture.
- A scene menu and `?scene=` links to switch between the four arrangements, with a fade,
  geometry disposal and automatic reframing.

### Changed

- `createPlant` now builds a lily, rose or daisy specimen; buds are lily-only.
- The page, README and release documentation now describe a small flower studio rather than
  a single lily.

[1.1.0]: https://github.com/tkras51/Lily-3D/releases/tag/v1.1.0

## [1.0.0] — 2026-12-06

### Added

- A complete procedural lily: three flowers, two closed buds and twelve leaves on one stem.
- Parametric tepals with a recurved centre line, cupped and keeled cross-section, ruffled
  margins, per-petal twist and per-petal seeded variation.
- Canvas-painted petal maps: pale throat to magenta tip, fanning veins, throat speckles,
  mottling, fine grain, matching bump and roughness maps.
- Six stamens per flower with curved filaments, pollen-textured anthers, and a pistil with a
  style, ovary and three stigma lobes.
- Leaf, stem, bud and pollen textures; ribbed, tapering swept stems and pedicels; lanceolate
  leaves with a midrib, folded blade and wavy margin.
- `MeshPhysicalMaterial` surfaces with sheen and clearcoat, plus a shader patch that adds a
  backlit subsurface-scattering term to petals.
- A procedural equirectangular environment map and key, fill and pink rim lights with a soft
  2048² shadow map.
- Smooth, delta-timed rotation of the plant, gentle sway, petal breathing, stamen wobble and
  flower nods, with `prefers-reduced-motion` support.
- Drag-to-orbit, wheel and pinch zoom, bounding-box framing, and adaptive pixel ratio.
- A responsive page with a dark radial background and vignette.
- Three.js r160.1 vendored locally, so the piece runs with no network access at run time.

[1.0.0]: https://github.com/tkras51/Lily-3D/releases/tag/v1.0.0
