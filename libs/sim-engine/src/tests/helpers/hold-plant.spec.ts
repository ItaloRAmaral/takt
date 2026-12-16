import { validatePlant } from '@takt/plant-schema';
import { makeHoldPlant } from './hold-plant.js';

describe('makeHoldPlant', () => {
  it('builds a plant the schema accepts with the given number of lines', () => {
    const plant = makeHoldPlant(50);

    const validation = validatePlant(plant);

    expect(validation).toMatchObject({ valid: true });
    expect(plant.elements).toHaveLength(150);
  });

  it('builds each line as a source of fixed arrivals every 1 s with a queue of 10,000, a station of a one-year cycle and a sink', () => {
    const plant = makeHoldPlant(2);

    expect(plant.elements.slice(3)).toMatchObject([
      {
        type: 'production.source',
        params: {
          interarrival: { dist: 'fixed', valueSec: 1 },
          queueCapacity: 10_000,
        },
      },
      {
        type: 'production.station',
        params: { cycle: { dist: 'fixed', valueSec: 31_536_000 } },
      },
      { type: 'production.sink' },
    ]);
  });

  it('runs one 8 h shift scenario with 5 replications', () => {
    const plant = makeHoldPlant(1);

    expect(plant.scenarios).toMatchObject([
      { mode: 'shift', durationH: 8, replicationCount: 5 },
    ]);
  });
});
