import type { Plant, Scenario } from '@takt/plant-schema';
import type { RunOptions } from '../replication/run-options.js';
import type { SavedState } from '../replication/saved-state.js';
import { eventTimesSec } from '../tests/helpers/log-queries.js';
import {
  makeBuffer,
  makeFailingStation,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { fullPlant } from '../tests/helpers/test-plants.js';
import { run } from './run.js';

const options: RunOptions = { limits: testLimits, recordLog: true };

function withScenarios(plant: Plant, scenarios: readonly Scenario[]): Plant {
  return requireValidPlant({ ...plant, scenarios });
}

function continuation(
  changes: Partial<Scenario> & { readonly durationSec: number },
): Scenario {
  return makeScenario({
    id: 'next',
    mode: 'continue',
    replicationCount: 5,
    ...changes,
  });
}

const fixedLine = withScenarios(
  makeLinePlant([
    makeFixedSource({ intervalSec: 70, queueCapacity: 10 }),
    makeFixedStation({ id: 'm1', cycleSec: 50 }),
    makeFixedStation({ id: 'm2', cycleSec: 55 }),
    makeSink(),
  ]),
  [
    makeScenario({ durationSec: 28_800, replicationCount: 5 }),
    continuation({ durationSec: 28_800 }),
    continuation({
      id: 'fasterCycle',
      durationSec: 60,
      overrides: [
        {
          elementId: 'm1',
          param: 'cycle',
          value: { dist: 'fixed', valueSec: 10 },
        },
      ],
    }),
    continuation({ id: 'short', durationSec: 360 }),
  ],
);

const fullContinuation = withScenarios(fullPlant, [
  makeScenario({ durationSec: 1800, replicationCount: 5 }),
  continuation({ durationSec: 1800 }),
  makeScenario({
    id: 'steady',
    mode: 'steadyState',
    durationSec: 3600,
    warmupMin: 30,
    replicationCount: 5,
  }),
]);

const chainedContinuation = withScenarios(fullPlant, [
  makeScenario({ durationSec: 1200, replicationCount: 5 }),
  continuation({ durationSec: 1200 }),
  makeScenario({
    id: 'steady',
    mode: 'steadyState',
    durationSec: 3600,
    warmupMin: 40,
    replicationCount: 5,
  }),
]);

const fewerContinuation = withScenarios(fullPlant, [
  makeScenario({ durationSec: 1800, replicationCount: 6 }),
  continuation({ durationSec: 1800 }),
  makeScenario({
    id: 'steady',
    mode: 'steadyState',
    durationSec: 3600,
    warmupMin: 30,
    replicationCount: 5,
  }),
]);

const shortestQueueLine = makeGraphPlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeBuffer({
      params: { capacity: 2 },
      routing: { rule: 'shortestQueue' },
    }),
    makeFixedStation({ id: 'm2', cycleSec: 1000 }),
    makeFixedStation({ id: 'm3', cycleSec: 1000 }),
    makeSink(),
  ],
  [
    ['src1', 'b1'],
    ['b1', 'm2'],
    ['b1', 'm3'],
    ['m2', 'snk1'],
    ['m3', 'snk1'],
  ],
);

const routingChange = withScenarios(shortestQueueLine, [
  makeScenario({ durationSec: 1800, replicationCount: 5 }),
  continuation({
    durationSec: 300,
    overrides: [
      {
        elementId: 'b1',
        param: 'routing',
        value: {
          rule: 'byPercentage',
          shares: [
            { to: 'm2', sharePct: 50 },
            { to: 'm3', sharePct: 50 },
          ],
        },
      },
    ],
  }),
]);

const shortestQueueThenPercentage = withScenarios(
  makeGraphPlant(
    [
      makeSource({
        params: {
          interarrival: { dist: 'exponential', meanSec: 20 },
          queueCapacity: 5,
        },
      }),
      makeBuffer({
        params: { capacity: 3 },
        routing: { rule: 'shortestQueue' },
      }),
      makeStation({
        params: {
          cycle: { dist: 'fixed', valueSec: 60 },
          idealCycleSec: 60,
          defectRate: 0,
          failure: null,
        },
        routing: {
          rule: 'byPercentage',
          shares: [
            { to: 'm2', sharePct: 50 },
            { to: 'snk1', sharePct: 50 },
          ],
        },
      }),
      makeBuffer({
        id: 'bA',
        params: { capacity: 3 },
        routing: {
          rule: 'byPercentage',
          shares: [
            { to: 'm2', sharePct: 50 },
            { to: 'm3', sharePct: 50 },
          ],
        },
      }),
      makeFixedStation({ id: 'm2', cycleSec: 50 }),
      makeFixedStation({ id: 'm3', cycleSec: 50 }),
      makeSink(),
    ],
    [
      ['src1', 'b1'],
      ['b1', 'm1'],
      ['b1', 'bA'],
      ['m1', 'm2'],
      ['m1', 'snk1'],
      ['bA', 'm2'],
      ['bA', 'm3'],
      ['m2', 'snk1'],
      ['m3', 'snk1'],
    ],
  ),
  [
    makeScenario({ durationSec: 1800, replicationCount: 5 }),
    continuation({ durationSec: 1800 }),
    makeScenario({
      id: 'steady',
      mode: 'steadyState',
      durationSec: 3600,
      warmupMin: 30,
      replicationCount: 5,
    }),
  ],
);

const repairLine = withScenarios(
  makeLinePlant([
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeFailingStation({
      cycleSec: 5,
      timeToFailureSec: 3000,
      repairSec: 1200,
    }),
    makeSink(),
  ]),
  [
    makeScenario({ durationSec: 3600, replicationCount: 5 }),
    continuation({ durationSec: 7200 }),
    makeScenario({ id: 'working', durationSec: 2400, replicationCount: 5 }),
    continuation({
      id: 'noFailure',
      durationSec: 3600,
      overrides: [{ elementId: 'm1', param: 'failure', value: null }],
    }),
  ],
);

const addedFailureLine = withScenarios(
  makeLinePlant([
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 5 }),
    makeSink(),
  ]),
  [
    makeScenario({ durationSec: 1800, replicationCount: 5 }),
    continuation({
      durationSec: 600,
      overrides: [
        {
          elementId: 'm1',
          param: 'failure',
          value: {
            timeToFailure: { dist: 'fixed', valueSec: 300 },
            repairTime: { dist: 'fixed', valueSec: 60 },
          },
        },
      ],
    }),
  ],
);

const minuteLine = withScenarios(
  makeLinePlant([
    makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 30 }),
    makeSink(),
  ]),
  [
    makeScenario({ durationSec: 1800, replicationCount: 5 }),
    continuation({ durationSec: 600 }),
  ],
);

const overloadedLine = withScenarios(
  makeLinePlant([
    makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
    makeFixedStation({ cycleSec: 50 }),
    makeSink(),
  ]),
  [
    makeScenario({ durationSec: 6000, replicationCount: 5 }),
    continuation({ durationSec: 6000 }),
  ],
);

const downAtFinishLine = withScenarios(
  makeGraphPlant(
    [
      makeFixedSource({ intervalSec: 1000, queueCapacity: 10 }),
      makeStation({
        params: {
          cycle: { dist: 'fixed', valueSec: 100 },
          idealCycleSec: 100,
          defectRate: 0,
          failure: {
            timeToFailure: { dist: 'fixed', valueSec: 1100 },
            repairTime: { dist: 'fixed', valueSec: 1200 },
          },
        },
        routing: { rule: 'shortestQueue' },
      }),
      makeFixedStation({ id: 'm2', cycleSec: 10 }),
      makeSink(),
      makeScrap(),
    ],
    [
      ['src1', 'm1'],
      ['m1', 'm2'],
      ['m1', 'scr1'],
      ['m2', 'snk1'],
    ],
  ),
  [
    makeScenario({ durationSec: 1800, replicationCount: 5 }),
    continuation({
      durationSec: 1800,
      overrides: [
        {
          elementId: 'm1',
          param: 'routing',
          value: { rule: 'byQuality', good: 'm2', rework: null, scrap: 'scr1' },
        },
      ],
    }),
  ],
);

const percentageToShortest = withScenarios(
  makeGraphPlant(
    [
      makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
      makeBuffer({
        routing: {
          rule: 'byPercentage',
          shares: [
            { to: 'm2', sharePct: 50 },
            { to: 'm3', sharePct: 50 },
          ],
        },
      }),
      makeFixedStation({ id: 'm2', cycleSec: 5 }),
      makeFixedStation({ id: 'm3', cycleSec: 5 }),
      makeSink(),
    ],
    [
      ['src1', 'b1'],
      ['b1', 'm2'],
      ['b1', 'm3'],
      ['m2', 'snk1'],
      ['m3', 'snk1'],
    ],
  ),
  [
    makeScenario({ durationSec: 600, replicationCount: 5 }),
    continuation({
      durationSec: 600,
      overrides: [
        { elementId: 'b1', param: 'routing', value: { rule: 'shortestQueue' } },
      ],
    }),
  ],
);

describe('continue mode', () => {
  it('UC-SIM-002: a fixed line continued for a second shift has 411 arrivals, 412 exits, WIP 4319/2880 and lead time 105 s', () => {
    const shift = run(fixedLine, 'base', options);

    const continued = run(fixedLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.replications[0]?.indicators).toMatchObject({
      arrivalCount: 411,
      exitCount: 412,
      wipAverage: 4319 / 2880,
      leadTimeAverageSec: 105,
    });
  });

  it('UC-SIM-002: continuing a shift of the full plant equals the steady state that ran through it', () => {
    const shift = run(fullContinuation, 'base', options);
    const steady = run(fullContinuation, 'steady', options);

    const continued = run(fullContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect({
      indicators: continued.replications[0]?.indicators,
      finalState: continued.replications[0]?.finalState,
      series: continued.series,
      log: continued.log,
      saved: continued.savedState.replications,
    }).toEqual({
      indicators: steady.replications[0]?.indicators,
      finalState: steady.replications[0]?.finalState,
      series: steady.series.slice(30),
      log: steady.log?.filter(({ tSec }) => tSec >= 1800),
      saved: steady.savedState.replications,
    });
  });

  it('UC-SIM-002: continuing a continuation equals the steady state of three periods', () => {
    const shift = run(chainedContinuation, 'base', options);
    const second = run(chainedContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });
    const steady = run(chainedContinuation, 'steady', options);

    const third = run(chainedContinuation, 'next', {
      ...options,
      savedState: second.savedState,
    });

    expect({
      indicators: third.replications[0]?.indicators,
      finalState: third.replications[0]?.finalState,
      series: third.series,
      log: third.log,
      saved: third.savedState.replications,
    }).toEqual({
      indicators: steady.replications[0]?.indicators,
      finalState: steady.replications[0]?.finalState,
      series: steady.series.slice(40),
      log: steady.log?.filter(({ tSec }) => tSec >= 2400),
      saved: steady.savedState.replications,
    });
  });

  it('RN-SIM-007: a part in process keeps the end drawn before a cycle change', () => {
    const shift = run(fixedLine, 'base', options);

    const continued = run(fixedLine, 'fasterCycle', {
      ...options,
      savedState: shift.savedState,
    });

    expect(eventTimesSec(continued.log, 'finish', 'm1')).toEqual([
      28_820, 28_850,
    ]);
  });

  it('RN-SIM-007: a failure the scenario adds first fails from the start of the continuation', () => {
    const shift = run(addedFailureLine, 'base', options);

    const continued = run(addedFailureLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(eventTimesSec(continued.log, 'fail', 'm1')).toEqual([2100]);
  });

  it('RN-SIM-007: a part waiting for the shortest queue is routed again when the rule changes', () => {
    const shift = run(routingChange, 'base', options);

    const continued = run(routingChange, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.log).toContainEqual(
      expect.objectContaining({ type: 'move', partId: 5, fromId: 'b1' }),
    );
  });

  it('RN-SIM-007: a finished part waiting for the shortest queue is routed again as a good part', () => {
    const shift = run(downAtFinishLine, 'base', options);

    const continued = run(downAtFinishLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.log).toContainEqual({
      tSec: 2300,
      type: 'move',
      partId: 1,
      fromId: 'm1',
      toId: 'm2',
    });
  });

  it('RN-SIM-007: a stream the continuation does not use is saved for a later one', () => {
    const shift = run(percentageToShortest, 'base', options);

    const continued = run(percentageToShortest, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.savedState.replications[0]?.streams).toContainEqual(
      shift.savedState.replications[0]?.streams.at(-1),
    );
  });

  it('RN-SIM-019: continuing with the same rules draws no extra routing number', () => {
    const shift = run(shortestQueueThenPercentage, 'base', options);
    const steady = run(shortestQueueThenPercentage, 'steady', options);

    const continued = run(shortestQueueThenPercentage, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.savedState.replications).toEqual(
      steady.savedState.replications,
    );
  });

  it('RN-SIM-015: a station under repair in the saved state fails again only after the repair', () => {
    const shift = run(repairLine, 'base', options);

    const continued = run(repairLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(eventTimesSec(continued.log, 'fail', 'm1')).toEqual([7200]);
  });

  it('RN-SIM-007: the event limit counts only the steps of the continuation', () => {
    const shift = run(fixedLine, 'base', options);

    const continued = run(fixedLine, 'short', {
      ...options,
      limits: { ...testLimits, eventCount: 500 },
      savedState: shift.savedState,
    });

    expect(continued.replications[0]?.indicators.arrivalCount).toBe(5);
  });

  it('UC-SIM-002: a continue run counts the slices of its own duration', () => {
    const shift = run(fixedLine, 'base', options);

    const continued = run(fixedLine, 'short', {
      ...options,
      limits: { ...testLimits, sliceCount: 30 },
      savedState: shift.savedState,
    });

    expect(continued.replications).toHaveLength(5);
  });

  it('RN-SIM-007: an event at the end of the saved run happens at the start of the continuation', () => {
    const shift = run(minuteLine, 'base', options);

    const continued = run(minuteLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.log?.[0]).toEqual({
      tSec: 1800,
      type: 'arrive',
      sourceId: 'src1',
      partId: 30,
    });
  });

  it('RN-SIM-007: a station whose failure the scenario removes never fails in the continuation', () => {
    const shift = run(repairLine, 'working', options);

    const continued = run(repairLine, 'noFailure', {
      ...options,
      savedState: shift.savedState,
    });

    expect(eventTimesSec(continued.log, 'fail', 'm1')).toEqual([]);
  });

  it('UC-SIM-002: each replication continues from the saved replication with its number', () => {
    const shift = run(fewerContinuation, 'base', options);
    const steady = run(fewerContinuation, 'steady', options);

    const continued = run(fewerContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.savedState.replications).toEqual(
      steady.savedState.replications,
    );
  });

  it('UC-SIM-002: a run continued from a saved state that went through JSON gives the same result', () => {
    const shift = run(fullContinuation, 'base', options);
    const direct = run(fullContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });
    const savedState = JSON.parse(
      JSON.stringify(shift.savedState),
    ) as SavedState;

    const throughJson = run(fullContinuation, 'next', {
      ...options,
      savedState,
    });

    expect(throughJson).toEqual(direct);
  });

  it('RN-SIM-011: a continuation does not warn of a long transient', () => {
    const shift = run(overloadedLine, 'base', options);

    const continued = run(overloadedLine, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued.warnings).toEqual([]);
  });

  it('RN-SIM-001: two continuations from the same saved state give identical results', () => {
    const shift = run(fullContinuation, 'base', options);
    const first = run(fullContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    const second = run(fullContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(second).toEqual(first);
  });

  it('UC-SIM-002: a continue run returns its mode, its start and a cut of 0', () => {
    const shift = run(fullContinuation, 'base', options);

    const continued = run(fullContinuation, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(continued).toMatchObject({
      mode: 'continue',
      startSec: 1800,
      durationSec: 1800,
      warmupSec: 0,
    });
  });
});
