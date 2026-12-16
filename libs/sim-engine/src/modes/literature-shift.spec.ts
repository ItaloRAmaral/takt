import type { Plant } from '@takt/plant-schema';
import { compilePlant } from '../model/compile-plant.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import {
  makeLinePlant,
  makeScenario,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { meanOverReplications } from '../tests/helpers/mean-over-replications.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

function mm1Plant(durationSec: number): Plant {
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
      makeScenario({ durationSec }),
    ),
  );
}

describe('shift mode against the literature', { timeout: 30_000 }, () => {
  it('UC-SIM-002: M/M/1 with ρ = 0.8 over 480 time units from empty averages 3.7918, not 4', () => {
    const compiled = compilePlant(mm1Plant(28_800), 'base', options);

    const meanWip = meanOverReplications(
      compiled,
      1000,
      options,
      (result) => result.indicators.wipAverage,
    );

    expect(meanWip).toBeGreaterThan(3.5981);
    expect(meanWip).toBeLessThan(3.9855);
  });

  it('UC-SIM-002: M/M/1 with ρ = 0.8 holds 2.030 parts at 10 time units from empty', () => {
    const compiled = compilePlant(mm1Plant(600), 'base', options);

    const meanParts = meanOverReplications(
      compiled,
      10_000,
      options,
      (result) => result.finalState.parts.length,
    );

    expect(meanParts).toBeGreaterThan(1.9443);
    expect(meanParts).toBeLessThan(2.1157);
  });
});
