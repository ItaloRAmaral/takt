import type { Plant, Scenario } from '@takt/plant-schema';
import { run } from '../modes/run.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  makeBuffer,
  makeConveyor,
  makeFailingStation,
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { compilePlant } from './compile-plant.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

function withContinuation(plant: Plant, changes: Partial<Scenario>): Plant {
  return requireValidPlant({
    ...plant,
    scenarios: [
      ...plant.scenarios,
      makeScenario({
        id: 'next',
        mode: 'continue',
        durationSec: 1800,
        replicationCount: 5,
        ...changes,
      }),
    ],
  });
}

const simpleLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 5 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const fullBufferLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 4 }),
    makeFixedStation({ id: 'm1', cycleSec: 5 }),
    makeBuffer({ id: 'b1', params: { capacity: 3 } }),
    makeFixedStation({ id: 'm2', cycleSec: 100 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const emptyBufferLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10_000, queueCapacity: 4 }),
    makeFixedStation({ id: 'm1', cycleSec: 5 }),
    makeBuffer({ id: 'b1', params: { capacity: 3 } }),
    makeFixedStation({ id: 'm2', cycleSec: 100 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const conveyorLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 5 }),
    makeConveyor(),
    makeBuffer(),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const emptyConveyorLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10_000, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 5 }),
    makeConveyor(),
    makeBuffer(),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const repairLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeFailingStation({
      cycleSec: 5,
      timeToFailureSec: 3000,
      repairSec: 1200,
    }),
    makeSink(),
  ],
  makeScenario({ durationSec: 3600, replicationCount: 5 }),
);

const workingRepairLine: Plant = {
  ...repairLine,
  scenarios: [makeScenario({ durationSec: 2400, replicationCount: 5 })],
};

describe('findSavedStateIssues', () => {
  it('RN-SIM-007: continuing without a saved state cannot run', () => {
    const plant = withContinuation(simpleLine, {});

    const error = catchError(() => compilePlant(plant, 'next', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 1, 'mode'], code: 'MISSING_SAVED_STATE' },
        ],
      },
    });
  });

  it('RN-SIM-007: a saved state from another engine version cannot continue, even from another plant', () => {
    const { savedState } = run(conveyorLine, 'base', options);
    const plant = withContinuation(simpleLine, { seed: 7 });

    const error = catchError(() =>
      compilePlant(plant, 'next', {
        ...options,
        savedState: { ...savedState, engineVersion: '0.0.0' },
      }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [{ path: [], code: 'SAVED_STATE_ENGINE_CHANGED' }],
      },
    });
  });

  it.each([
    {
      change: 'one more element',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
          { id: 'b1', type: 'production.buffer' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'one element fewer',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'another id',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm9', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'another type',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.buffer' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'one more connection',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'snk1' },
          { from: 'src1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'one connection fewer',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [{ from: 'src1', to: 'm1' }],
      },
    },
    {
      change: 'another connection start',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'src1', to: 'snk1' },
        ],
      },
    },
    {
      change: 'another connection end',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'src1', to: 'm1' },
          { from: 'm1', to: 'src1' },
        ],
      },
    },
    {
      change: 'the connections in another order',
      structure: {
        elements: [
          { id: 'src1', type: 'production.source' },
          { id: 'm1', type: 'production.station' },
          { id: 'snk1', type: 'production.sink' },
        ],
        connections: [
          { from: 'm1', to: 'snk1' },
          { from: 'src1', to: 'm1' },
        ],
      },
    },
  ] as const)(
    'RN-SIM-007: a saved state from a plant with $change cannot continue',
    ({ structure }) => {
      const { savedState } = run(simpleLine, 'base', options);
      const plant = withContinuation(simpleLine, { seed: 7 });

      const error = catchError(() =>
        compilePlant(plant, 'next', {
          ...options,
          savedState: { ...savedState, structure },
        }),
      );

      expect(error).toMatchObject({
        code: 'INVALID_PLANT',
        details: {
          issues: [{ path: [], code: 'SAVED_STATE_PLANT_CHANGED' }],
        },
      });
    },
  );

  it('RN-SIM-007: a saved state with another seed cannot continue', () => {
    const { savedState } = run(simpleLine, 'base', options);
    const plant = withContinuation(simpleLine, { seed: 7 });

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 1, 'seed'], code: 'SAVED_STATE_SEED_CHANGED' },
        ],
      },
    });
  });

  it('RN-SIM-007: a scenario with more replications than the saved state cannot continue', () => {
    const { savedState } = run(simpleLine, 'base', options);
    const plant = withContinuation(simpleLine, { replicationCount: 6 });

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            path: ['scenarios', 1, 'replicationCount'],
            code: 'SAVED_STATE_TOO_FEW_REPLICATIONS',
          },
        ],
      },
    });
  });

  it.each([
    {
      element: 'source queue',
      elementId: 'src1',
      param: 'queueCapacity',
      value: 3,
    },
    { element: 'buffer', elementId: 'b1', param: 'capacity', value: 2 },
  ] as const)(
    'RN-SIM-007: a $element below the parts it saved cannot continue',
    ({ elementId, param, value }) => {
      const { savedState } = run(fullBufferLine, 'base', options);
      const plant = withContinuation(fullBufferLine, {
        overrides: [{ elementId, param, value }],
      });

      const error = catchError(() =>
        compilePlant(plant, 'next', { ...options, savedState }),
      );

      expect(error).toMatchObject({
        code: 'INVALID_PLANT',
        details: {
          issues: [
            {
              elementId,
              path: ['scenarios', 1, 'overrides', 0, 'value'],
              code: 'SAVED_STATE_OVER_CAPACITY',
            },
          ],
        },
      });
    },
  );

  it('RN-SIM-007: a buffer of the plant below the parts it saved cannot continue', () => {
    const { savedState } = run(fullBufferLine, 'base', options);
    const plant = withContinuation(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 10, queueCapacity: 4 }),
          makeFixedStation({ id: 'm1', cycleSec: 5 }),
          makeBuffer({ id: 'b1', params: { capacity: 2 } }),
          makeFixedStation({ id: 'm2', cycleSec: 100 }),
          makeSink(),
        ],
        makeScenario({ durationSec: 3600, replicationCount: 5 }),
      ),
      {},
    );

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'b1',
            path: ['elements', 2, 'params', 'capacity'],
            code: 'SAVED_STATE_OVER_CAPACITY',
          },
        ],
      },
    });
  });

  it.each([
    {
      element: 'source queue',
      elementId: 'src1',
      param: 'queueCapacity',
      value: 4,
    },
    {
      element: 'source queue',
      elementId: 'src1',
      param: 'queueCapacity',
      value: 10,
    },
    { element: 'buffer', elementId: 'b1', param: 'capacity', value: 3 },
    { element: 'buffer', elementId: 'b1', param: 'capacity', value: 5 },
  ] as const)(
    'RN-SIM-007: a $element of $value, equal to or above the parts it saved, continues',
    ({ elementId, param, value }) => {
      const { savedState } = run(fullBufferLine, 'base', options);
      const plant = withContinuation(fullBufferLine, {
        overrides: [{ elementId, param, value }],
      });

      const compiled = compilePlant(plant, 'next', { ...options, savedState });

      expect(compiled.startSec).toBe(3600);
    },
  );

  it.each([
    { param: 'lengthM', value: 6 },
    { param: 'speedMPerMin', value: 12 },
    { param: 'capacity', value: 6 },
  ] as const)(
    'RN-SIM-007: a conveyor holding parts with a new $param cannot continue',
    ({ param, value }) => {
      const { savedState } = run(conveyorLine, 'base', options);
      const plant = withContinuation(conveyorLine, {
        overrides: [
          { elementId: 'b1', param: 'capacity', value: 10 },
          { elementId: 'cv1', param, value },
        ],
      });

      const error = catchError(() =>
        compilePlant(plant, 'next', { ...options, savedState }),
      );

      expect(error).toMatchObject({
        code: 'INVALID_PLANT',
        details: {
          issues: [
            {
              elementId: 'cv1',
              path: ['scenarios', 1, 'overrides', 1, 'value'],
              code: 'SAVED_STATE_CONVEYOR_CHANGED',
            },
          ],
        },
      });
    },
  );

  it('RN-SIM-007: a conveyor of the plant holding parts with a new length cannot continue', () => {
    const { savedState } = run(conveyorLine, 'base', options);
    const plant = withContinuation(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
          makeFixedStation({ cycleSec: 5 }),
          makeConveyor({
            params: { lengthM: 6, speedMPerMin: 10, capacity: 5 },
          }),
          makeBuffer(),
          makeSink(),
        ],
        makeScenario({ durationSec: 3600, replicationCount: 5 }),
      ),
      {},
    );

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'cv1',
            path: ['elements', 2, 'params'],
            code: 'SAVED_STATE_CONVEYOR_CHANGED',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: an empty conveyor with new parameters continues', () => {
    const { savedState } = run(emptyConveyorLine, 'base', options);
    const plant = withContinuation(emptyConveyorLine, {
      overrides: [
        { elementId: 'cv1', param: 'lengthM', value: 6 },
        { elementId: 'cv1', param: 'speedMPerMin', value: 12 },
        { elementId: 'cv1', param: 'capacity', value: 6 },
      ],
    });

    const compiled = compilePlant(plant, 'next', { ...options, savedState });

    expect(compiled.startSec).toBe(3600);
  });

  it('RN-SIM-007: a station under repair whose failure the scenario removes cannot continue', () => {
    const { savedState } = run(repairLine, 'base', options);
    const plant = withContinuation(repairLine, {
      overrides: [{ elementId: 'm1', param: 'failure', value: null }],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'm1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_REPAIR_REMOVED',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a working station whose failure the scenario removes continues', () => {
    const { savedState } = run(workingRepairLine, 'base', options);
    const plant = withContinuation(repairLine, {
      overrides: [{ elementId: 'm1', param: 'failure', value: null }],
    });

    const compiled = compilePlant(plant, 'next', { ...options, savedState });

    expect(compiled.startSec).toBe(2400);
  });

  it('RN-SIM-007: a station under repair in any replication that continues cannot lose its failure', () => {
    const working = run(workingRepairLine, 'base', options).savedState;
    const down = run(repairLine, 'base', options).savedState;
    const plant = withContinuation(repairLine, {
      replicationCount: 6,
      overrides: [{ elementId: 'm1', param: 'failure', value: null }],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', {
        ...options,
        savedState: {
          ...working,
          replications: [...working.replications, ...down.replications],
        },
      }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'm1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_REPAIR_REMOVED',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a conveyor holding parts in any replication that continues cannot change', () => {
    const empty = run(emptyConveyorLine, 'base', options).savedState;
    const loaded = run(conveyorLine, 'base', options).savedState;
    const plant = withContinuation(conveyorLine, {
      replicationCount: 6,
      overrides: [{ elementId: 'cv1', param: 'lengthM', value: 6 }],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', {
        ...options,
        savedState: {
          ...empty,
          replications: [...empty.replications, ...loaded.replications],
        },
      }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'cv1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_CONVEYOR_CHANGED',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a conveyor holding parts with the same belt continues', () => {
    const { savedState } = run(conveyorLine, 'base', options);
    const plant = withContinuation(conveyorLine, {
      overrides: [{ elementId: 'cv1', param: 'lengthM', value: 5 }],
    });

    const compiled = compilePlant(plant, 'next', { ...options, savedState });

    expect(compiled.startSec).toBe(3600);
  });

  it('RN-SIM-007: a conveyor holding parts with a longer belt and the same spacing cannot continue', () => {
    const { savedState } = run(conveyorLine, 'base', options);
    const plant = withContinuation(conveyorLine, {
      overrides: [
        { elementId: 'cv1', param: 'capacity', value: 10 },
        { elementId: 'cv1', param: 'lengthM', value: 10 },
      ],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'cv1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_CONVEYOR_CHANGED',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a station under repair that keeps its failure continues', () => {
    const { savedState } = run(repairLine, 'base', options);
    const plant = withContinuation(repairLine, {});

    const compiled = compilePlant(plant, 'next', { ...options, savedState });

    expect(compiled.startSec).toBe(3600);
  });

  it('RN-SIM-007: a buffer below the parts of any replication that continues cannot continue', () => {
    const empty = run(emptyBufferLine, 'base', options).savedState;
    const full = run(fullBufferLine, 'base', options).savedState;
    const plant = withContinuation(fullBufferLine, {
      replicationCount: 6,
      overrides: [{ elementId: 'b1', param: 'capacity', value: 2 }],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', {
        ...options,
        savedState: {
          ...empty,
          replications: [...empty.replications, ...full.replications],
        },
      }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'b1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_OVER_CAPACITY',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a replication that does not continue is not checked against the capacities', () => {
    const empty = run(emptyBufferLine, 'base', options).savedState;
    const full = run(fullBufferLine, 'base', options).savedState;
    const plant = withContinuation(fullBufferLine, {
      overrides: [{ elementId: 'b1', param: 'capacity', value: 2 }],
    });

    const compiled = compilePlant(plant, 'next', {
      ...options,
      savedState: {
        ...empty,
        replications: [...empty.replications, ...full.replications],
      },
    });

    expect(compiled.startSec).toBe(3600);
  });

  it('RN-SIM-007: every incompatibility is listed at once', () => {
    const { savedState } = run(fullBufferLine, 'base', options);
    const plant = withContinuation(fullBufferLine, {
      seed: 7,
      replicationCount: 6,
      overrides: [
        { elementId: 'b1', param: 'capacity', value: 2 },
        { elementId: 'src1', param: 'queueCapacity', value: 3 },
      ],
    });

    const error = catchError(() =>
      compilePlant(plant, 'next', { ...options, savedState }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 1, 'seed'], code: 'SAVED_STATE_SEED_CHANGED' },
          {
            path: ['scenarios', 1, 'replicationCount'],
            code: 'SAVED_STATE_TOO_FEW_REPLICATIONS',
          },
          {
            elementId: 'src1',
            path: ['scenarios', 1, 'overrides', 1, 'value'],
            code: 'SAVED_STATE_OVER_CAPACITY',
          },
          {
            elementId: 'b1',
            path: ['scenarios', 1, 'overrides', 0, 'value'],
            code: 'SAVED_STATE_OVER_CAPACITY',
          },
        ],
      },
    });
  });

  it('RN-SIM-007: a compatible saved state compiles a start at its end', () => {
    const { savedState } = run(simpleLine, 'base', options);
    const plant = withContinuation(simpleLine, {});

    const compiled = compilePlant(plant, 'next', { ...options, savedState });

    expect(compiled).toMatchObject({
      startSec: 3600,
      endSec: 5400,
      durationSec: 1800,
      warmupSec: 0,
      savedState,
    });
  });

  it('RN-SIM-007: a shift ignores a saved state in the options', () => {
    const { savedState } = run(conveyorLine, 'base', options);

    const compiled = compilePlant(simpleLine, 'base', {
      ...options,
      savedState,
    });

    expect(compiled).toMatchObject({
      startSec: 0,
      endSec: 3600,
      savedState: null,
    });
  });
});
