import { catchError } from './catch-error.js';
import { makePlant } from './make-plant.js';
import { requireValidPlant } from './require-valid-plant.js';

describe('requireValidPlant', () => {
  it('returns a valid plant', () => {
    const plant = makePlant();

    const valid = requireValidPlant(plant);

    expect(valid).toEqual(plant);
  });

  it('refuses an invalid document', () => {
    const error = catchError(() => requireValidPlant({ schemaVersion: 2 }));

    expect(error).toBeInstanceOf(Error);
  });
});
