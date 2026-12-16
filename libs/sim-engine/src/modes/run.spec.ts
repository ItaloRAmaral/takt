import type { Plant } from '@takt/plant-schema';
import fc from 'fast-check';
import { compilePlant } from '../model/compile-plant.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import { arbitraryPlant } from '../tests/helpers/arbitrary-line.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makePlant,
  makeScenario,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { plantA, reworkLoopPlant } from '../tests/helpers/test-plants.js';
import { ENGINE_VERSION } from '../version.js';
import { run } from './run.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

const logged: ResolvedRunOptions = { limits: testLimits, recordLog: true };

const randomLine = makeLinePlant(
  [makeSource(), makeStation(), makeSink()],
  makeScenario({ durationSec: 600, replicationCount: 5, seed: 4 }),
);

function withScenario(
  plant: Plant,
  changes: { readonly durationSec: number; readonly replicationCount: number },
): Plant {
  return { ...plant, scenarios: [makeScenario(changes)] };
}

const fiveFixedRuns = withScenario(plantA, {
  durationSec: 300,
  replicationCount: 5,
});

const deadlockingPlant = reworkLoopPlant({
  replicationCount: 5,
  defectRate: 0.2,
  durationSec: 300,
  seed: 4,
});

describe('run', () => {
  it('UC-SIM-002: a run returns the version, generator, seed, mode and a cut of 0 in a shift', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario(),
        makeScenario({
          id: 'fast',
          durationSec: 300,
          replicationCount: 5,
          seed: 7,
        }),
      ],
    });

    const result = run(plant, 'fast', options);

    expect(result).toMatchObject({
      engineVersion: ENGINE_VERSION,
      rng: 'MRG32k3a',
      scenarioId: 'fast',
      mode: 'shift',
      seed: 7,
      replicationCount: 5,
      durationSec: 300,
      warmupSec: 0,
      replications: [
        { replication: 0 },
        { replication: 1 },
        { replication: 2 },
        { replication: 3 },
        { replication: 4 },
      ],
    });
  });

  it('UC-SIM-002: a steady-state run returns its mode and its cut', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario({
          mode: 'steadyState',
          durationSec: 600,
          warmupMin: 2.5,
          replicationCount: 5,
        }),
      ],
    });

    const result = run(plant, 'base', options);

    expect(result).toMatchObject({ mode: 'steadyState', warmupSec: 150 });
  });

  it('UC-SIM-002: a run returns its start and the state it saved', () => {
    const result = run(randomLine, 'base', options);

    expect(result).toMatchObject({
      startSec: 0,
      savedState: {
        engineVersion: ENGINE_VERSION,
        seed: 4,
        endSec: 600,
        structure: {
          elements: [
            { id: 'src1', type: 'production.source' },
            { id: 'm1', type: 'production.station' },
            { id: 'snk1', type: 'production.sink' },
          ],
          connections: [
            { from: 'src1', to: 'm1' },
            { from: 'm1', to: 'snk1' },
          ],
        },
      },
    });
    expect(result.savedState.replications).toHaveLength(5);
  });

  it('RN-SIM-007: a warm-up of 0 gives the indicators of the shift', () => {
    const steadyLine = makeLinePlant(
      [makeSource(), makeStation(), makeSink()],
      makeScenario({
        mode: 'steadyState',
        durationSec: 600,
        warmupMin: 0,
        replicationCount: 5,
        seed: 4,
      }),
    );
    const shift = run(randomLine, 'base', options);

    const steadyState = run(steadyLine, 'base', options);

    expect(steadyState.indicators).toEqual(shift.indicators);
  });

  it('UC-SIM-002: the log of a run is the log of replication 0', () => {
    const first = simulateReplication(
      compilePlant(randomLine, 'base', logged),
      0,
      logged,
    );

    const result = run(randomLine, 'base', logged);

    expect(result.log).toEqual(first.log);
  });

  it('UC-SIM-002: a run that does not ask for the log has none', () => {
    const result = run(randomLine, 'base', options);

    expect(result.log).toBeNull();
  });

  it('UC-SIM-002: a replication alone equals the same replication in the run', () => {
    const alone = requireCompleted(
      simulateReplication(
        compilePlant(randomLine, 'base', options),
        3,
        options,
      ),
    );

    const result = run(randomLine, 'base', options);

    expect(result.replications[3]).toEqual({
      replication: 3,
      indicators: alone.indicators,
      series: alone.series,
      finalState: alone.finalState,
    });
  });

  it('RN-SIM-017: a run where some replications deadlock throws PLANT_DEADLOCK with the count and the first deadlock', () => {
    const error = catchError(() => run(deadlockingPlant, 'base', options));

    expect(error).toMatchObject({
      code: 'PLANT_DEADLOCK',
      details: {
        deadlockedCount: 4,
        replicationCount: 5,
        first: { replication: 0, tSec: 75, elementIds: ['m1', 'rw1'] },
      },
    });
  });

  it('UC-SIM-002: a limit after a deadlock throws the limit error', () => {
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 500 },
      recordLog: false,
    };

    const error = catchError(() => run(deadlockingPlant, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 3 },
    });
  });

  it('UC-SIM-002: a run whose replication 3 passes the event limit throws SIMULATION_LIMIT_EXCEEDED for replication 3', () => {
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 225 },
      recordLog: false,
    };

    const error = catchError(() => run(randomLine, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 3 },
    });
  });

  it('UC-SIM-002: a run without limits uses the default limits', () => {
    const plant = withScenario(plantA, {
      durationSec: 2_592_000,
      replicationCount: 100,
    });

    const error = catchError(() => run(plant, 'base', { recordLog: false }));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('UC-SIM-002: the event limit is shared evenly among the replications of a run', () => {
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 224 },
      recordLog: false,
    };

    const error = catchError(() => run(fiveFixedRuns, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('UC-SIM-002: a run whose replications reach exactly their share of the event limit completes', () => {
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 225 },
      recordLog: false,
    };

    const result = run(fiveFixedRuns, 'base', limited);

    expect(result.replications).toHaveLength(5);
  });

  it('UC-SIM-002: a limit below the replication count stops replication 0 at its first event', () => {
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 4 },
      recordLog: false,
    };

    const error = catchError(() => run(fiveFixedRuns, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('UC-SIM-002: a run whose replications times slices pass the limit throws SIMULATION_LIMIT_EXCEEDED before any replication', () => {
    const plant = withScenario(plantA, {
      durationSec: 3600,
      replicationCount: 5,
    });
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 0, sliceCount: 299 },
      recordLog: false,
    };

    const error = catchError(() => run(plant, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('UC-SIM-002: accepts a run whose slices reach exactly the limit', () => {
    const plant = withScenario(plantA, {
      durationSec: 3600,
      replicationCount: 5,
    });
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, sliceCount: 300 },
      recordLog: false,
    };

    const result = run(plant, 'base', limited);

    expect(result.replications).toHaveLength(5);
  });

  it('UC-SIM-002: a shorter last slice counts whole against the slice limit', () => {
    const plant = withScenario(plantA, {
      durationSec: 61,
      replicationCount: 5,
    });
    const limited: ResolvedRunOptions = {
      limits: { ...testLimits, sliceCount: 9 },
      recordLog: false,
    };

    const error = catchError(() => run(plant, 'base', limited));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('RN-SIM-020: a run of a plant without stations has no bottleneck, no line OEE and no warning', () => {
    const plant = requireValidPlant(
      makeLinePlant(
        [makeSource(), makeSink()],
        makeScenario({ durationSec: 300, replicationCount: 5 }),
      ),
    );

    const result = run(plant, 'base', options);

    expect(result).toMatchObject({
      indicators: { stations: [], oee: null, bottleneck: { elementId: null } },
      warnings: [],
    });
  });

  it('RN-SIM-011: an overloaded shift warns of a long transient', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 6000, replicationCount: 5 }),
    );

    const result = run(plant, 'base', options);

    expect(result.warnings).toMatchObject([{ code: 'LONG_TRANSIENT' }]);
    expect(result.warnings[0]?.wipAverage).toBeCloseTo(40.595, 9);
    expect(result.warnings[0]?.secondHalfWipAverage).toBeCloseTo(60.6, 9);
  });

  it('RN-SIM-011: a balanced shift does not warn', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 6000, replicationCount: 5 }),
    );

    const result = run(plant, 'base', options);

    expect(result.warnings).toEqual([]);
  });

  it('RN-SIM-011: a steady state does not warn', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({
        mode: 'steadyState',
        durationSec: 6000,
        warmupMin: 10,
        replicationCount: 5,
      }),
    );

    const result = run(plant, 'base', options);

    expect(result.warnings).toEqual([]);
  });

  it(
    'RN-SIM-001: two runs of the same plant give identical results',
    { timeout: 30_000 },
    () => {
      const plants = arbitraryPlant().map((plant) => ({
        ...plant,
        scenarios: [makeScenario({ durationSec: 3600, replicationCount: 5 })],
      }));

      fc.assert(
        fc.property(plants, (plant) => {
          const first = run(plant, 'base', logged);

          const second = run(plant, 'base', logged);

          expect(second).toEqual(first);
        }),
        { seed: 42, numRuns: 20 },
      );
    },
  );
});
