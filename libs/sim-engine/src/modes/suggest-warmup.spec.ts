import { PLANT_LIMITS, type Plant, type Scenario } from '@takt/plant-schema';
import { compilePlant } from '../model/compile-plant.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import { meanSeriesOf } from '../stats/mean-series.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  makeConveyor,
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { fullPlant, reworkLoopPlant } from '../tests/helpers/test-plants.js';
import { ENGINE_VERSION } from '../version.js';
import { simulateReplications } from './simulate-replications.js';
import { suggestWarmup } from './suggest-warmup.js';

const options = { limits: testLimits };

function steadyState(
  changes: {
    readonly durationSec?: number;
    readonly warmupMin?: number | null;
  } = {},
): Scenario {
  return makeScenario({
    mode: 'steadyState',
    durationSec: changes.durationSec ?? 6000,
    warmupMin: changes.warmupMin ?? null,
    replicationCount: 5,
    seed: 7,
  });
}

function balancedLine(
  changes: {
    readonly durationSec?: number;
    readonly warmupMin?: number | null;
  } = {},
): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      steadyState(changes),
    ),
  );
}

function conveyorLine(lengthM: number, durationSec: number): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeConveyor({ params: { lengthM, speedMPerMin: 1, capacity: 100 } }),
        makeSink(),
      ],
      steadyState({ durationSec }),
    ),
  );
}

const overloadedLine = requireValidPlant(
  makeLinePlant(
    [
      makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
      makeFixedStation({ cycleSec: 50 }),
      makeSink(),
    ],
    steadyState(),
  ),
);

const fullPlantInSteadyState: Plant = {
  ...fullPlant,
  scenarios: [{ ...steadyState(), seed: 3 }],
};

describe('suggestWarmup', () => {
  it('UC-SIM-003: a fixed line that fills in its first minute gets a suggestion of 5 min', () => {
    const suggestion = suggestWarmup(balancedLine(), 'base', options);

    expect(suggestion).toMatchObject({
      engineVersion: ENGINE_VERSION,
      rng: 'MRG32k3a',
      scenarioId: 'base',
      seed: 7,
      pilotReplications: [100, 101, 102, 103, 104],
      warmupMin: 5,
      attemptCount: 1,
      pilotDurationSec: 6000,
      cuts: {
        throughput: { status: 'valid', cutMin: 5 },
        wip: { status: 'valid', cutMin: 5 },
        leadTime: { status: 'valid', cutMin: 0 },
      },
    });
  });

  it('UC-SIM-003: the suggestion returns the mean series of the pilots', () => {
    const suggestion = suggestWarmup(balancedLine(), 'base', options);

    expect(suggestion.series).toHaveLength(100);
    expect(suggestion.series.slice(0, 2)).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 0,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 120,
        exitCount: 1,
        wipAverage: 50 / 60,
        leadTimeAverageSec: 50,
      },
    ]);
  });

  it.each([
    { durationSec: 3000, pilotDurationSec: 6000 },
    { durationSec: 7230, pilotDurationSec: 7260 },
  ])(
    'UC-SIM-003: the pilots run the scenario duration in whole minutes, at least 100: $durationSec s',
    ({ durationSec, pilotDurationSec }) => {
      const suggestion = suggestWarmup(
        balancedLine({ durationSec }),
        'base',
        options,
      );

      expect(suggestion.pilotDurationSec).toBe(pilotDurationSec);
    },
  );

  it('UC-SIM-003: the pilots ignore the scenario warm-up', () => {
    const withoutWarmup = suggestWarmup(balancedLine(), 'base', options);

    const withWarmup = suggestWarmup(
      balancedLine({ warmupMin: 30 }),
      'base',
      options,
    );

    expect(withWarmup).toEqual(withoutWarmup);
  });

  it('UC-SIM-003: a cut in the second half extends the pilots by 10% of the batches until it is valid', () => {
    const suggestion = suggestWarmup(conveyorLine(50, 6000), 'base', options);

    expect(suggestion).toMatchObject({
      attemptCount: 5,
      pilotDurationSec: 8400,
    });
  });

  it('RN-SIM-009: the suggestion is the largest valid cut', () => {
    const suggestion = suggestWarmup(conveyorLine(50, 6000), 'base', options);

    expect(suggestion).toMatchObject({
      warmupMin: 55,
      cuts: {
        throughput: { status: 'valid', cutMin: 55 },
        wip: { status: 'valid', cutMin: 50 },
        leadTime: { status: 'valid', cutMin: 50 },
      },
    });
  });

  it('UC-SIM-003: a suggestion may pass the duration of a scenario shorter than the pilots', () => {
    const suggestion = suggestWarmup(conveyorLine(60, 3600), 'base', options);

    expect(suggestion).toMatchObject({
      warmupMin: 65,
      attemptCount: 7,
      pilotDurationSec: 9600,
    });
  });

  it('UC-SIM-003: after 10 invalid cuts in a row the result has no suggestion', () => {
    const suggestion = suggestWarmup(overloadedLine, 'base', options);

    expect(suggestion).toMatchObject({
      warmupMin: null,
      attemptCount: 10,
      pilotDurationSec: 11_400,
      cuts: {
        throughput: { status: 'valid', cutMin: 5 },
        wip: { status: 'invalid' },
        leadTime: { status: 'invalid' },
      },
    });
  });

  it('UC-SIM-003: a line where no part leaves suggests from throughput and WIP', () => {
    const plant = requireValidPlant(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 7200, queueCapacity: 10 }),
          makeFixedStation({ cycleSec: 50 }),
          makeSink(),
        ],
        steadyState(),
      ),
    );

    const suggestion = suggestWarmup(plant, 'base', options);

    expect(suggestion).toMatchObject({
      warmupMin: 0,
      cuts: { leadTime: { status: 'noData' } },
    });
  });

  it('UC-SIM-003: pilots longer than the duration limit throw SIMULATION_LIMIT_EXCEEDED', () => {
    const error = catchError(() =>
      suggestWarmup(overloadedLine, 'base', {
        limits: { ...testLimits, durationSec: 6000 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'durationSec', replication: null },
    });
  });

  it('UC-SIM-003: a pilot past the event limit throws SIMULATION_LIMIT_EXCEEDED with its replication', () => {
    const error = catchError(() =>
      suggestWarmup(balancedLine(), 'base', {
        limits: { ...testLimits, eventCount: 50 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 100 },
    });
  });

  it('UC-SIM-003: the pilots share the event limit of an attempt', () => {
    const error = catchError(() =>
      suggestWarmup(balancedLine(), 'base', {
        limits: { ...testLimits, eventCount: 1000 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 100 },
    });
  });

  it('UC-SIM-003: the attempts of a warm-up suggestion share the event limit', () => {
    const error = catchError(() =>
      suggestWarmup(overloadedLine, 'base', {
        limits: { ...testLimits, eventCount: 5500 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 100 },
    });
  });

  it('UC-SIM-003: an extended pilot attempt past the slice limit throws SIMULATION_LIMIT_EXCEEDED without a replication', () => {
    const error = catchError(() =>
      suggestWarmup(overloadedLine, 'base', {
        limits: { ...testLimits, sliceCount: 500 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('UC-SIM-003: a suggestion without limits uses the default limits', () => {
    const suggestion = suggestWarmup(balancedLine(), 'base');

    expect(suggestion).toMatchObject({ warmupMin: 5, attemptCount: 1 });
  });

  it('RN-SIM-017: a pilot that deadlocks throws PLANT_DEADLOCK', () => {
    const plant: Plant = { ...reworkLoopPlant(), scenarios: [steadyState()] };

    const error = catchError(() => suggestWarmup(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'PLANT_DEADLOCK',
      details: {
        deadlockedCount: 5,
        replicationCount: 5,
        first: { replication: 100, tSec: 35, elementIds: ['m1', 'rw1'] },
      },
    });
  });

  it('UC-SIM-003: a scenario that is not a steady state is a defect of the caller', () => {
    const plant: Plant = {
      ...balancedLine(),
      scenarios: [makeScenario({ durationSec: 6000 })],
    };

    const error = catchError(() => suggestWarmup(plant, 'base', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-003: an unknown scenario is a defect of the caller', () => {
    const error = catchError(() =>
      suggestWarmup(balancedLine(), 'missing', options),
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-003: a plant the scenario cannot run throws INVALID_PLANT', () => {
    const plant: Plant = {
      ...balancedLine(),
      scenarios: [
        makeScenario({ id: 'shift', durationSec: 6000 }),
        {
          ...steadyState(),
          overrides: [
            {
              elementId: 'm1',
              param: 'cycle',
              value: {
                dist: 'truncatedNormal',
                meanSec: 0,
                standardDeviationSec: 1,
                minSec: 40,
                maxSec: 41,
              },
            },
          ],
        },
      ],
    };

    const error = catchError(() => suggestWarmup(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'm1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'EMPTY_TRUNCATION',
          },
        ],
      },
    });
  });

  it('UC-SIM-003: the pilots are replications 100 to 104, which no run uses', () => {
    const suggestion = suggestWarmup(balancedLine(), 'base', options);

    expect(suggestion.pilotReplications).toEqual([100, 101, 102, 103, 104]);
    expect(suggestion.pilotReplications[0]).toBe(
      PLANT_LIMITS.maxReplicationCount,
    );
  });

  it('RN-SIM-009: the mean series is the mean of pilot replications 100 to 104', () => {
    const compiled = compilePlant(
      {
        ...fullPlantInSteadyState,
        scenarios: [makeScenario({ durationSec: 6000, seed: 3 })],
      },
      'base',
      { limits: testLimits, recordLog: false },
    );
    const unlogged = { limits: testLimits, recordLog: false };
    const expected = meanSeriesOf([
      requireCompleted(simulateReplication(compiled, 100, unlogged)).series,
      requireCompleted(simulateReplication(compiled, 101, unlogged)).series,
      requireCompleted(simulateReplication(compiled, 102, unlogged)).series,
      requireCompleted(simulateReplication(compiled, 103, unlogged)).series,
      requireCompleted(simulateReplication(compiled, 104, unlogged)).series,
    ]);

    const suggestion = suggestWarmup(fullPlantInSteadyState, 'base', options);

    expect(suggestion.series).toEqual(expected);
  });

  it('RN-SIM-001: two suggestions for the same plant and scenario are identical', () => {
    const first = suggestWarmup(fullPlantInSteadyState, 'base', options);

    const second = suggestWarmup(fullPlantInSteadyState, 'base', options);

    expect(second).toEqual(first);
  });

  it('RN-SIM-009: an extended pilot repeats the slices of the shorter one', () => {
    const unlogged = { limits: testLimits, recordLog: false };
    const shorter = compilePlant(
      { ...fullPlant, scenarios: [makeScenario({ durationSec: 6000 })] },
      'base',
      unlogged,
    );
    const longer = compilePlant(
      { ...fullPlant, scenarios: [makeScenario({ durationSec: 6600 })] },
      'base',
      unlogged,
    );
    const [shorterPilot] = simulateReplications(shorter, [100], unlogged);

    const [longerPilot] = simulateReplications(longer, [100], unlogged);

    expect(longerPilot?.series.slice(0, 100)).toEqual(shorterPilot?.series);
  });

  it('UC-SIM-003: a fixed line whose cycle does not divide 5 min gets a cut longer than its transient', () => {
    const plant = requireValidPlant(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 76, queueCapacity: 10 }),
          makeFixedStation({ cycleSec: 50 }),
          makeSink(),
        ],
        steadyState(),
      ),
    );

    const suggestion = suggestWarmup(plant, 'base', options);

    expect(suggestion).toMatchObject({
      warmupMin: 35,
      attemptCount: 1,
      cuts: {
        throughput: { status: 'valid', cutMin: 35 },
        wip: { status: 'valid', cutMin: 35 },
      },
    });
  });
});
