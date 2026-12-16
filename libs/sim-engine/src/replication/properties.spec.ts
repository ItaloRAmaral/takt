import type { Plant } from '@takt/plant-schema';
import fc from 'fast-check';
import { compilePlant } from '../model/compile-plant.js';
import { run } from '../modes/run.js';
import { startStepRun } from '../modes/step-run.js';
import { advanceToEach } from '../tests/helpers/advance-step-run.js';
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
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { relativeError } from '../tests/helpers/relative-error.js';
import { sumTimeInWindowSec } from '../tests/helpers/time-in-window.js';
import type { ResolvedRunOptions } from './run-options.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { exponentialFailure, fullPlant } from '../tests/helpers/test-plants.js';
import { simulateReplication } from './simulate-replication.js';

const logged: ResolvedRunOptions = { limits: testLimits, recordLog: true };

const commonNumbersLine = makeGraphPlant(
  [
    makeFixedSource({ intervalSec: 60, queueCapacity: 20 }),
    makeStation({
      params: {
        cycle: { dist: 'fixed', valueSec: 30 },
        idealCycleSec: 30,
        defectRate: 0.1,
        failure: exponentialFailure,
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

function withWarmup(plant: Plant, warmupMin: number): Plant {
  return requireValidPlant({
    ...plant,
    scenarios: [
      makeScenario({ mode: 'steadyState', durationSec: 3600, warmupMin }),
    ],
  });
}

function withContinuation(plant: Plant): Plant {
  return requireValidPlant({
    ...plant,
    scenarios: [
      makeScenario({ id: 'first', durationSec: 1800, replicationCount: 5 }),
      makeScenario({
        id: 'next',
        mode: 'continue',
        durationSec: 1800,
        replicationCount: 5,
      }),
      makeScenario({
        id: 'steady',
        mode: 'steadyState',
        durationSec: 3600,
        warmupMin: 30,
        replicationCount: 5,
      }),
    ],
  });
}

const stopInstantsSec = fc
  .array(
    fc.oneof(
      fc.integer({ min: 0, max: 3599 }),
      fc.double({ min: 0, max: 3600, maxExcluded: true, noNaN: true }),
    ),
    { maxLength: 5 },
  )
  .map((instantsSec) => [...instantsSec].sort((a, b) => a - b));

describe('replication properties', { timeout: 30_000 }, () => {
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
            sumTimeInWindowSec(result.log, [ARBITRARY_LINE_SINK_ID], 0, 3600),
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
            sumTimeInWindowSec(result.log, ARBITRARY_PLANT_EXIT_IDS, 0, 3600),
            result.indicators.wipAverage * 3600,
          ),
        ).toBeLessThan(1e-9);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-008: the warm-up changes no event, slice or final state', () => {
    const cases = fc.tuple(arbitraryPlant(), fc.integer({ min: 0, max: 59 }));

    fc.assert(
      fc.property(cases, ([plant, warmupMin]) => {
        const shift = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        const steadyState = requireCompleted(
          simulateReplication(
            compilePlant(withWarmup(plant, warmupMin), 'base', logged),
            0,
            logged,
          ),
        );

        expect({
          log: steadyState.log,
          series: steadyState.series,
          finalState: steadyState.finalState,
        }).toEqual({
          log: shift.log,
          series: shift.series,
          finalState: shift.finalState,
        });
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-007: a shift continued for the same length equals the steady state that ran through it, for any plant', () => {
    const plants = arbitraryPlant().map(withContinuation);

    fc.assert(
      fc.property(plants, (plant) => {
        const { savedState } = run(plant, 'first', {
          ...logged,
          recordLog: false,
        });
        const steady = requireCompleted(
          simulateReplication(compilePlant(plant, 'steady', logged), 0, logged),
        );
        const options: ResolvedRunOptions = { ...logged, savedState };

        const continued = requireCompleted(
          simulateReplication(compilePlant(plant, 'next', options), 0, options),
        );

        expect({
          indicators: continued.indicators,
          finalState: continued.finalState,
          saved: continued.saved,
          series: continued.series,
          log: continued.log,
        }).toEqual({
          indicators: steady.indicators,
          finalState: steady.finalState,
          saved: steady.saved,
          series: steady.series.slice(30),
          log: steady.log?.filter(({ tSec }) => tSec >= 1800),
        });
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-008: in the window after the warm-up, the time of every part inside equals the WIP area', () => {
    const cases = fc.tuple(arbitraryPlant(), fc.integer({ min: 0, max: 59 }));

    fc.assert(
      fc.property(cases, ([plant, warmupMin]) => {
        const warmupSec = warmupMin * 60;

        const result = requireCompleted(
          simulateReplication(
            compilePlant(withWarmup(plant, warmupMin), 'base', logged),
            0,
            logged,
          ),
        );

        const areaSec = result.indicators.wipAverage * (3600 - warmupSec);
        expect(
          Math.abs(
            sumTimeInWindowSec(
              result.log,
              ARBITRARY_PLANT_EXIT_IDS,
              warmupSec,
              3600,
            ) - areaSec,
          ),
        ).toBeLessThanOrEqual(1e-9 * Math.max(1, areaSec));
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

  it('UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run', () => {
    const cases = fc.tuple(arbitraryPlant(), stopInstantsSec);

    fc.assert(
      fc.property(cases, ([plant, instantsSec]) => {
        const replication = requireCompleted(
          simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
        );

        const segments = advanceToEach(
          startStepRun(plant, 'base', { limits: testLimits }),
          [...instantsSec, 3600],
        );

        expect(segments.flatMap(({ events }) => events)).toEqual(
          replication.log,
        );
        expect(segments.at(-1)).toMatchObject({
          outcome: 'completed',
          indicators: replication.indicators,
        });
      }),
      { seed: 42, numRuns: 100 },
    );
  });
});
