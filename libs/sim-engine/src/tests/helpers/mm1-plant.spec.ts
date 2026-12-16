import { makeMm1Plant } from './mm1-plant.js';

describe('makeMm1Plant', () => {
  it('builds a valid M/M/1 line with arrivals every 75 s and a service of 60 s', () => {
    const plant = makeMm1Plant();

    expect(plant.elements).toMatchObject([
      { params: { interarrival: { dist: 'exponential', meanSec: 75 } } },
      { params: { cycle: { dist: 'exponential', meanSec: 60 } } },
      { type: 'production.sink' },
    ]);
    expect(plant.scenarios).toMatchObject([
      {
        mode: 'steadyState',
        durationH: 510_000 / 3600,
        warmupMin: 500,
        replicationCount: 10,
      },
    ]);
  });

  it('replaces the scenario fields it is given', () => {
    const plant = makeMm1Plant({ durationSec: 2_190_000, warmupMin: 100 });

    expect(plant.scenarios).toMatchObject([
      { durationH: 2_190_000 / 3600, warmupMin: 100 },
    ]);
  });

  it('sets the source queue capacity', () => {
    const plant = makeMm1Plant({}, 4);

    expect(plant.elements[0]).toMatchObject({
      params: { queueCapacity: 4 },
    });
  });
});
