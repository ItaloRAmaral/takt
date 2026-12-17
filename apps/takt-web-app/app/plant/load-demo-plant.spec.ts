import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { catchError } from '../tests/helpers/catch-error.js';
import { loadDemoPlant } from './load-demo-plant.js';

describe('loadDemoPlant', () => {
  it('loads the demo plant when it is valid', () => {
    const plant = loadDemoPlant(demoLine);

    expect(plant.elements).toHaveLength(12);
    expect(plant).toMatchObject({
      scenarios: [{ id: 'base' }, { id: 'm3_faster' }, { id: 'with_failures' }],
    });
  });

  it('throws with the schema issues as the cause when the demo plant is invalid', () => {
    const error = catchError(() => loadDemoPlant({}));

    expect(error).toBeInstanceOf(Error);
    expect(error).toHaveProperty(
      'cause',
      expect.arrayContaining([{ path: ['id'], code: 'REQUIRED' }]),
    );
  });
});
