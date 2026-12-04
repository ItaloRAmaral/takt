import type { Plant, Scenario } from '@takt/plant-schema';
import type { RunOptions } from '../replication/run-options.js';
import type { Estimate } from '../stats/estimate.js';
import { countCoveringSeeds } from '../tests/helpers/count-covering-seeds.js';
import {
  makeFixedSource,
  makeLinePlant,
  makeScenario,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { run } from './run.js';

const options: RunOptions = { limits: testLimits, recordLog: false };

const seeds = Array.from(new Array<number>(200).keys(), (index) => index + 1);

function makeMm1Plant(scenario: Scenario): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'exponential', meanSec: 75 },
            queueCapacity: 10_000,
          },
        }),
        makeStation({
          params: {
            cycle: { dist: 'exponential', meanSec: 60 },
            idealCycleSec: 60,
            defectRate: 0,
            failure: null,
          },
        }),
        makeSink(),
      ],
      scenario,
    ),
  );
}

function makeAvailabilityPlant(scenario: Scenario): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 55, queueCapacity: 1000 }),
        makeStation({
          params: {
            cycle: { dist: 'fixed', valueSec: 60 },
            idealCycleSec: 60,
            defectRate: 0,
            failure: {
              timeToFailure: { dist: 'exponential', meanSec: 14_400 },
              repairTime: { dist: 'exponential', meanSec: 900 },
            },
          },
        }),
        makeSink(),
      ],
      scenario,
    ),
  );
}

function estimateAvailability(seed: number): Estimate {
  const plant = makeAvailabilityPlant(
    makeScenario({
      mode: 'steadyState',
      durationSec: 1_506_000,
      warmupMin: 100,
      replicationCount: 10,
      seed,
    }),
  );
  const station = run(plant, 'base', options).indicators.stations[0];

  if (station === undefined) {
    throw new Error('The plant has no station.');
  }

  return station.oee.availability;
}

describe('steady-state mode against the literature, long runs', () => {
  it('UC-SIM-002: M/M/1 with ρ = 0.8 over 20 long replications holds 4 parts within 5% and keeps each 5 time units within 5%', () => {
    const plant = makeMm1Plant(
      makeScenario({
        mode: 'steadyState',
        durationSec: 2_190_000,
        warmupMin: 500,
        replicationCount: 20,
      }),
    );

    const result = run(plant, 'base', options);

    const { wipAverage, leadTimeAverageSec } = result.indicators;
    expect(wipAverage.mean).toBeGreaterThan(3.8);
    expect(wipAverage.mean).toBeLessThan(4.2);
    expect(leadTimeAverageSec.mean).toBeGreaterThan(285);
    expect(leadTimeAverageSec.mean).toBeLessThan(315);
  });

  it('UC-SIM-002: the 95% interval of the availability holds 240/255 in at least 177 of 200 seeds', () => {
    const coveringCount = countCoveringSeeds(
      seeds,
      240 / 255,
      estimateAvailability,
    );

    expect(coveringCount).toBeGreaterThanOrEqual(177);
  });
});
