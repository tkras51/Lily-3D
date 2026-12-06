import { createPlant } from './plant.js';
import { createBouquet } from './bouquet.js';

export const SCENES = ['lily', 'rose', 'daisy', 'bouquet'];

// Builds one arrangement. Every specimen exposes `group` plus `flowers`, and each
// flower has a `pivot` and `petals` so the render loop can move all of them.
export function createSpecimen({ materials, kind = 'lily', seed = 20241206 }) {
  if (kind === 'bouquet') return createBouquet({ materials, seed });
  return createPlant({ materials, seed, bloom: kind });
}
