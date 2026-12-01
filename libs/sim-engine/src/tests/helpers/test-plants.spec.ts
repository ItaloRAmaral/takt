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
      reworkLoopPlant(5),
      fullPlant,
    ];

    const validities = plants.map((plant) => validatePlant(plant).valid);

    expect(validities).toEqual([true, true, true, true, true]);
  });

  it('reworkLoopPlant runs the replications asked for', () => {
    const plant = reworkLoopPlant(5);

    expect(
      plant.scenarios.map(({ replicationCount }) => replicationCount),
    ).toEqual([5]);
  });
});
