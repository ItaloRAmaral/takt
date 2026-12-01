import { validatePlant } from '@takt/plant-schema';
import fc from 'fast-check';
import { arbitraryLine, arbitraryPlant } from './arbitrary-line.js';

describe('arbitrary line', () => {
  it('generates only plants that validatePlant accepts', () => {
    const line = arbitraryLine();

    fc.assert(
      fc.property(line, (plant) => {
        expect(validatePlant(plant).valid).toBe(true);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('arbitraryPlant generates only plants that validatePlant accepts', () => {
    const plants = arbitraryPlant();

    fc.assert(
      fc.property(plants, (plant) => {
        expect(validatePlant(plant).valid).toBe(true);
      }),
      { seed: 42, numRuns: 100 },
    );
  });
});
