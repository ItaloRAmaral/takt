import { validatePlant } from '@takt/plant-schema';
import { makeWidePlant } from './wide-plant.js';

describe('makeWidePlant', () => {
  it('builds a plant the schema accepts with the given number of lines', () => {
    const plant = makeWidePlant(50);

    const validation = validatePlant(plant);

    expect(validation).toMatchObject({ valid: true });
    expect(plant.elements).toHaveLength(500);
  });

  it('builds each line as a source, four stations each followed by a buffer, and a sink', () => {
    const plant = makeWidePlant(2);

    expect(plant.elements.slice(10).map(({ type }) => type)).toEqual([
      'production.source',
      'production.station',
      'production.buffer',
      'production.station',
      'production.buffer',
      'production.station',
      'production.buffer',
      'production.station',
      'production.buffer',
      'production.sink',
    ]);
  });

  it('runs one 8 h shift scenario with 5 replications', () => {
    const plant = makeWidePlant(1);

    expect(plant.scenarios).toMatchObject([
      { mode: 'shift', durationH: 8, replicationCount: 5 },
    ]);
  });
});
