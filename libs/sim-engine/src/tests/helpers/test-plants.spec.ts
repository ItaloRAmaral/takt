import { validatePlant } from '@takt/plant-schema';
import { makeLinePlant, makeScenario } from './make-plant.js';
import {
  failingPlantElements,
  fullPlant,
  plantA,
  reworkLoopPlant,
} from './test-plants.js';

describe('test plants', () => {
  it('every test plant passes the plant schema', () => {
    const plants = [
      plantA,
      makeLinePlant(failingPlantElements, makeScenario({ durationSec: 400 })),
      reworkLoopPlant(),
      reworkLoopPlant({
        replicationCount: 5,
        defectRate: 0.2,
        durationSec: 300,
        seed: 4,
      }),
      fullPlant,
    ];

    const validities = plants.map((plant) => validatePlant(plant).valid);

    expect(validities).toEqual([true, true, true, true, true]);
  });

  it('reworkLoopPlant takes the replications, defect rate, duration and seed asked for', () => {
    const plant = reworkLoopPlant({
      replicationCount: 5,
      defectRate: 0.2,
      durationSec: 300,
      seed: 4,
    });

    expect([plant.scenarios, plant.elements[1]]).toMatchObject([
      [{ replicationCount: 5, durationH: 0.08333333333333333, seed: 4 }],
      { id: 'm1', params: { defectRate: 0.2 } },
    ]);
  });
});
