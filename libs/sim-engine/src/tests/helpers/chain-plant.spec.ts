import { validatePlant } from '@takt/plant-schema';
import { makeChainPlant } from './chain-plant.js';

describe('makeChainPlant', () => {
  it('builds a serial line the schema accepts with the given number of stations', () => {
    const plant = makeChainPlant(249);

    const validation = validatePlant(plant);

    expect(validation).toMatchObject({ valid: true });
    expect(plant.elements).toHaveLength(500);
  });

  it('puts a buffer of capacity 1 before each station, fixed 1 s cycles and a last cycle of 600 s', () => {
    const plant = makeChainPlant(2);

    expect(plant.elements).toMatchObject([
      {
        type: 'production.source',
        params: {
          interarrival: { dist: 'exponential', meanSec: 1 },
          queueCapacity: 10_000,
        },
      },
      { type: 'production.buffer', params: { capacity: 1 } },
      { params: { cycle: { dist: 'fixed', valueSec: 1 } } },
      { type: 'production.buffer', params: { capacity: 1 } },
      { params: { cycle: { dist: 'fixed', valueSec: 600 } } },
      { type: 'production.sink' },
    ]);
  });

  it('runs one 8 h shift scenario with 5 replications', () => {
    const plant = makeChainPlant(1);

    expect(plant.scenarios).toMatchObject([
      { mode: 'shift', durationH: 8, replicationCount: 5 },
    ]);
  });
});
