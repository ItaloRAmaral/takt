import type { Plant, StationElement } from '@takt/plant-schema';
import fc from 'fast-check';
import { compilePlant } from '../model/compile-plant.js';
import {
  ARBITRARY_LINE_SINK_ID,
  ARBITRARY_PLANT_EXIT_IDS,
  arbitraryLine,
  arbitraryPlant,
} from '../tests/helpers/arbitrary-line.js';
import {
  countUnaccountedParts,
  eventTimesSec,
  selectDefectFlags,
} from '../tests/helpers/log-queries.js';
import {
  makeBuffer,
  makeConveyor,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { relativeError } from '../tests/helpers/relative-error.js';
import { sumTimeInWindowSec } from '../tests/helpers/time-in-window.js';
import type { RunOptions } from './run-options.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { simulateReplication } from './simulate-replication.js';

const logged: RunOptions = { limits: testLimits, recordLog: true };

const failure: StationElement['params']['failure'] = {
  timeToFailure: { dist: 'exponential', meanSec: 600 },
  repairTime: { dist: 'exponential', meanSec: 60 },
};

const fullPlant = requireValidPlant(
  makeGraphPlant(
    [
      makeSource({
        params: {
          interarrival: { dist: 'exponential', meanSec: 40 },
          queueCapacity: 5,
        },
      }),
      makeStation({
        params: {
          cycle: { dist: 'triangular', minSec: 20, modeSec: 30, maxSec: 45 },
          idealCycleSec: 30,
          defectRate: 0.1,
          failure,
        },
        routing: {
          rule: 'byQuality',
          good: 'cv1',
          rework: 'rw1',
          scrap: 'scr1',
        },
      }),
      makeFixedStation({ id: 'rw1', cycleSec: 20 }),
      makeConveyor(),
      makeBuffer({
        id: 'd1',
        params: { capacity: 3 },
        routing: {
          rule: 'byPercentage',
          shares: [
            { to: 'm2', sharePct: 70 },
            { to: 'm3', sharePct: 30 },
          ],
        },
      }),
      makeFixedStation({ id: 'm2', cycleSec: 50 }),
      makeFixedStation({ id: 'm3', cycleSec: 70 }),
      makeSink(),
      makeScrap(),
    ],
    [
      ['src1', 'm1'],
      ['m1', 'cv1'],
      ['m1', 'rw1'],
      ['m1', 'scr1'],
      ['rw1', 'cv1'],
      ['cv1', 'd1'],
      ['d1', 'm2'],
      ['d1', 'm3'],
      ['m2', 'snk1'],
      ['m3', 'snk1'],
    ],
    makeScenario({ durationSec: 28_800 }),
  ),
);

const commonNumbersLine = makeGraphPlant(
  [
    makeFixedSource({ intervalSec: 60, queueCapacity: 20 }),
    makeStation({
      params: {
        cycle: { dist: 'fixed', valueSec: 30 },
        idealCycleSec: 30,
        defectRate: 0.1,
        failure,
      },
      routing: { rule: 'byQuality', good: 'b1', rework: null, scrap: 'scr1' },
    }),
    makeBuffer({ params: { capacity: 2 } }),
    makeFixedStation({ id: 'm3', cycleSec: 30 }),
    makeSink(),
    makeScrap(),
  ],
  [
    ['src1', 'm1'],
    ['m1', 'b1'],
    ['m1', 'scr1'],
    ['b1', 'm3'],
    ['m3', 'snk1'],
  ],
);

function withM3Cycle(seed: number, m3CycleSec: number): Plant {
  return requireValidPlant({
    ...commonNumbersLine,
    scenarios: [
      makeScenario({ durationSec: 3600, seed }),
      makeScenario({
        id: 'm3_changed',
        durationSec: 3600,
        seed,
        overrides: [
          {
            elementId: 'm3',
            param: 'cycle',
            value: { dist: 'fixed', valueSec: m3CycleSec },
          },
        ],
      }),
    ],
  });
}

describe('replication properties', () => {
  it('arrivals = lost + exits + parts left inside, for any line', () => {
    const lines = arbitraryLine();

    fc.assert(
      fc.property(lines, (plant) => {
        const result = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        expect(
          countUnaccountedParts(
            result.log,
            [ARBITRARY_LINE_SINK_ID],
            result.finalState.parts.length,
          ),
        ).toBe(0);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('arrivals = lost + exits + scrapped + parts left inside, for any plant', () => {
    const plants = arbitraryPlant();

    fc.assert(
      fc.property(plants, (plant) => {
        const result = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        expect(
          countUnaccountedParts(
            result.log,
            ARBITRARY_PLANT_EXIT_IDS,
            result.finalState.parts.length,
          ),
        ).toBe(0);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-001: two runs of the same input give identical results', () => {
    const lines = arbitraryLine();

    fc.assert(
      fc.property(lines, (plant) => {
        const first = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        const second = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        expect(second).toEqual(first);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-001: two runs of a plant with failures, defects, rework, a conveyor and percentage routing give identical results', () => {
    const first = simulateReplication(
      compilePlant(fullPlant, 'base', logged),
      0,
      logged,
    );

    const second = simulateReplication(
      compilePlant(fullPlant, 'base', logged),
      0,
      logged,
    );

    expect(second).toEqual(first);
  });

  it('the time of every part inside the shift equals the WIP area, for any line', () => {
    const lines = arbitraryLine();

    fc.assert(
      fc.property(lines, (plant) => {
        const result = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        expect(
          relativeError(
            sumTimeInWindowSec(result.log, [ARBITRARY_LINE_SINK_ID], 3600),
            result.indicators.wipAverage * 3600,
          ),
        ).toBeLessThan(1e-9);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('the time of every part inside the shift equals the WIP area, for any plant', () => {
    const plants = arbitraryPlant();

    fc.assert(
      fc.property(plants, (plant) => {
        const result = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        expect(
          relativeError(
            sumTimeInWindowSec(result.log, ARBITRARY_PLANT_EXIT_IDS, 3600),
            result.indicators.wipAverage * 3600,
          ),
        ).toBeLessThan(1e-9);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it("RN-SIM-010: changing m3's cycle leaves m1's failure instants unchanged", () => {
    const cases = fc.tuple(
      fc.integer({ min: 0, max: 4_294_967_295 }),
      fc.integer({ min: 61, max: 120 }),
    );

    fc.assert(
      fc.property(cases, ([seed, m3CycleSec]) => {
        const plant = withM3Cycle(seed, m3CycleSec);
        const base = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        const changed = requireCompleted(
          simulateReplication(
            compilePlant(plant, 'm3_changed', logged),
            0,
            logged,
          ),
        );

        expect(eventTimesSec(changed.log, 'fail', 'm1')).toEqual(
          eventTimesSec(base.log, 'fail', 'm1'),
        );
      }),
      { seed: 42, numRuns: 50 },
    );
  });

  it("RN-SIM-010: changing m3's cycle leaves m1's first 10 defect draws unchanged", () => {
    const cases = fc.tuple(
      fc.integer({ min: 0, max: 4_294_967_295 }),
      fc.integer({ min: 61, max: 120 }),
    );

    fc.assert(
      fc.property(cases, ([seed, m3CycleSec]) => {
        const plant = withM3Cycle(seed, m3CycleSec);
        const base = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        const changed = requireCompleted(
          simulateReplication(
            compilePlant(plant, 'm3_changed', logged),
            0,
            logged,
          ),
        );

        expect(selectDefectFlags(changed.log, 'm1', 10)).toEqual(
          selectDefectFlags(base.log, 'm1', 10),
        );
      }),
      { seed: 42, numRuns: 50 },
    );
  });
});
