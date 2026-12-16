import { compilePlant } from '../model/compile-plant.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import { advanceToEach, stepToEnd } from '../tests/helpers/advance-step-run.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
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
import { fullPlant, reworkLoopPlant } from '../tests/helpers/test-plants.js';
import { ENGINE_VERSION } from '../version.js';
import { run } from './run.js';
import { startStepRun, type StepRunOptions } from './step-run.js';

const options: StepRunOptions = { limits: testLimits };

const runOptions: ResolvedRunOptions = { limits: testLimits, recordLog: true };

const fixedLine = makeLinePlant(
  [
    makeFixedSource({ id: 's1', intervalSec: 60, queueCapacity: 10 }),
    makeFixedStation({ id: 'm1', cycleSec: 50 }),
    makeSink({ id: 'k1' }),
  ],
  makeScenario({ durationSec: 600 }),
);

const zeroCycleLine = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
    makeFixedStation({ cycleSec: 0 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 15 }),
);

const zeroCycleEvents = [
  { tSec: 10, type: 'arrive', sourceId: 'src1', partId: 1 },
  { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
  { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
  { tSec: 10, type: 'finish', stationId: 'm1', partId: 1, defective: false },
  { tSec: 10, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
];

const failingLine = makeLinePlant(
  [
    makeFixedSource({ id: 's1', intervalSec: 60, queueCapacity: 10 }),
    makeFailingStation({
      id: 'm1',
      cycleSec: 50,
      timeToFailureSec: 100,
      repairSec: 30,
    }),
    makeConveyor({ id: 'cv1' }),
    makeSink({ id: 'k1' }),
  ],
  makeScenario({ durationSec: 600 }),
);

const fullHour = requireValidPlant({
  ...fullPlant,
  scenarios: [
    makeScenario({ durationSec: 3600, replicationCount: 5 }),
    makeScenario({
      id: 'steady',
      mode: 'steadyState',
      durationSec: 3600,
      warmupMin: 10,
      replicationCount: 5,
    }),
    makeScenario({
      id: 'next',
      mode: 'continue',
      durationSec: 3600,
      replicationCount: 5,
    }),
  ],
});

describe('startStepRun', () => {
  it('UC-SIM-004: a step run starts at the start of its mode, with the engine version, the seed and the mode', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);

    expect(stepRun).toMatchObject({
      engineVersion: ENGINE_VERSION,
      rng: 'MRG32k3a',
      scenarioId: 'base',
      mode: 'shift',
      seed: 42,
      startSec: 0,
      durationSec: 600,
      warmupSec: 0,
    });
  });

  it('UC-SIM-004: a continue step run starts where its saved state ended', () => {
    const shift = run(fullHour, 'base', runOptions);

    const stepRun = startStepRun(fullHour, 'next', {
      ...options,
      savedState: shift.savedState,
    });

    expect(stepRun).toMatchObject({ mode: 'continue', startSec: 3600 });
  });

  it('UC-SIM-004: a step run refuses what the run refuses', () => {
    const plant = requireValidPlant({
      ...fixedLine,
      scenarios: [makeScenario({ mode: 'steadyState', warmupMin: null })],
    });

    const error = catchError(() => startStepRun(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 0, 'warmupMin'], code: 'MISSING_WARMUP' },
        ],
      },
    });
  });

  it('UC-SIM-004: advancing to an event instant leaves its events for the next call', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);

    const segment = stepRun.advanceUntil(60);

    expect(segment).toEqual({
      outcome: 'running',
      tSec: 60,
      events: [],
      state: {
        parts: [],
        stations: [
          {
            elementId: 'm1',
            status: 'starved',
            remainingSec: null,
            repairRemainingSec: null,
            nextFailureSec: null,
          },
        ],
        conveyors: [],
        sources: [{ elementId: 's1', nextArrivalSec: 60 }],
      },
    });
  });

  it('UC-SIM-004: advancing returns the events of the segment and the state at its end', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(60);

    const segment = stepRun.advanceUntil(90);

    expect(segment).toEqual({
      outcome: 'running',
      tSec: 90,
      events: [
        { tSec: 60, type: 'arrive', sourceId: 's1', partId: 1 },
        { tSec: 60, type: 'move', partId: 1, fromId: 's1', toId: 'm1' },
        { tSec: 60, type: 'start', stationId: 'm1', partId: 1 },
      ],
      state: {
        parts: [{ partId: 1, elementId: 'm1', arrivalSec: 60, reworkCount: 0 }],
        stations: [
          {
            elementId: 'm1',
            status: 'busy',
            remainingSec: 20,
            repairRemainingSec: null,
            nextFailureSec: null,
          },
        ],
        conveyors: [],
        sources: [{ elementId: 's1', nextArrivalSec: 120 }],
      },
    });
  });

  it('UC-SIM-004: a step processes the next instant with events', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);

    const segment = stepRun.step();

    expect(segment).toMatchObject({
      outcome: 'running',
      tSec: 60,
      events: [
        { tSec: 60, type: 'arrive' },
        { tSec: 60, type: 'move' },
        { tSec: 60, type: 'start' },
      ],
      state: { stations: [{ status: 'busy', remainingSec: 50 }] },
    });
  });

  it('UC-SIM-004: advancing to the clock returns an empty segment', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(90);

    const segment = stepRun.advanceUntil(90);

    expect(segment).toMatchObject({ outcome: 'running', tSec: 90, events: [] });
  });

  it('UC-SIM-004: a step with no event before the end completes the replication', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ id: 's1', intervalSec: 7200, queueCapacity: 10 }),
        makeFixedStation({ id: 'm1', cycleSec: 50 }),
        makeSink({ id: 'k1' }),
      ],
      makeScenario({ durationSec: 600 }),
    );
    const stepRun = startStepRun(plant, 'base', options);

    const segment = stepRun.step();

    expect(segment).toMatchObject({
      outcome: 'completed',
      tSec: 600,
      events: [],
      indicators: { arrivalCount: 0, exitCount: 0 },
    });
  });

  it('UC-SIM-004: a step to an event at the end completes the replication without it', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(595);

    const segment = stepRun.step();

    expect(segment).toMatchObject({
      outcome: 'completed',
      tSec: 600,
      events: [],
    });
  });

  it('RN-SIM-018: a step processes every pass of an instant', () => {
    const stepRun = startStepRun(zeroCycleLine, 'base', options);

    const segment = stepRun.step();

    expect(segment).toMatchObject({ tSec: 10, events: zeroCycleEvents });
  });

  it('RN-SIM-018: advancing across an instant processes every pass of it', () => {
    const stepRun = startStepRun(zeroCycleLine, 'base', options);

    const segment = stepRun.advanceUntil(11);

    expect(segment).toMatchObject({ tSec: 11, events: zeroCycleEvents });
  });

  it('UC-SIM-004: segments of a shift give the log of the first replication of the run', () => {
    const { log } = run(fullHour, 'base', runOptions);
    const stepRun = startStepRun(fullHour, 'base', options);

    const segments = advanceToEach(stepRun, [600, 601.5, 1200, 3000, 3600]);

    expect(segments.flatMap(({ events }) => events)).toEqual(log);
  });

  it('UC-SIM-004: steps of a shift give the log of the first replication of the run', () => {
    const { log } = run(fullHour, 'base', runOptions);
    const stepRun = startStepRun(fullHour, 'base', options);

    const segments = stepToEnd(stepRun);

    expect(segments.flatMap(({ events }) => events)).toEqual(log);
  });

  it('UC-SIM-004: steps and advances mixed give the log of the run', () => {
    const { log } = run(fullHour, 'base', runOptions);
    const stepRun = startStepRun(fullHour, 'base', options);
    const first = stepRun.step();
    const second = stepRun.advanceUntil(1200);
    const third = stepRun.step();

    const last = stepRun.advanceUntil(3600);

    expect(
      [first, second, third, last].flatMap(({ events }) => events),
    ).toEqual(log);
  });

  it('UC-SIM-004: the last segment of a shift has the indicators, the series and the final state of the first replication of the run', () => {
    const result = run(fullHour, 'base', runOptions);
    const stepRun = startStepRun(fullHour, 'base', options);

    const segment = stepRun.advanceUntil(3600);

    expect(segment).toEqual({
      outcome: 'completed',
      tSec: 3600,
      events: result.log,
      state: result.replications[0]?.finalState,
      indicators: result.replications[0]?.indicators,
      series: result.replications[0]?.series,
    });
  });

  it('RN-SIM-008: a steady-state step run ends with the indicators of the window, stopped before and after the cut', () => {
    const result = run(fullHour, 'steady', runOptions);
    const stepRun = startStepRun(fullHour, 'steady', options);
    stepRun.advanceUntil(300);
    stepRun.advanceUntil(601.5);

    const segment = stepRun.advanceUntil(3600);

    expect(segment).toMatchObject({
      outcome: 'completed',
      indicators: result.replications[0]?.indicators,
    });
  });

  it('RN-SIM-007: a continue step run gives the events and the indicators of the continue run', () => {
    const shift = run(fullHour, 'base', runOptions);
    const continueOptions = { ...options, savedState: shift.savedState };
    const continued = run(fullHour, 'next', {
      ...continueOptions,
      recordLog: true,
    });
    const stepRun = startStepRun(fullHour, 'next', continueOptions);

    const segments = advanceToEach(stepRun, [4200, 4201.5, 4800, 6600, 7200]);

    expect(segments.flatMap(({ events }) => events)).toEqual(continued.log);
    expect(segments.at(-1)).toMatchObject({
      outcome: 'completed',
      indicators: continued.replications[0]?.indicators,
    });
  });

  it('UC-SIM-004: advancing to an instant before the clock is a defect', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(90);

    const error = catchError(() => stepRun.advanceUntil(60));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-004: advancing to NaN is a defect', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);

    const error = catchError(() => stepRun.advanceUntil(Number.NaN));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-004: a step run goes on after a call with an instant before the clock', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(90);
    catchError(() => stepRun.advanceUntil(60));

    const segment = stepRun.advanceUntil(120);

    expect(segment).toMatchObject({
      outcome: 'running',
      tSec: 120,
      events: [
        { tSec: 110, type: 'finish', stationId: 'm1', partId: 1 },
        { tSec: 110, type: 'move', partId: 1, fromId: 'm1', toId: 'k1' },
      ],
    });
  });

  it.each([[Number.POSITIVE_INFINITY], [601]])(
    'UC-SIM-004: advancing past the duration to %s stops at the duration and completes',
    (untilSec) => {
      const stepRun = startStepRun(fixedLine, 'base', options);

      const segment = stepRun.advanceUntil(untilSec);

      expect(segment).toMatchObject({ outcome: 'completed', tSec: 600 });
    },
  );

  it('UC-SIM-004: a call after the replication completed is a defect', () => {
    const stepRun = startStepRun(fixedLine, 'base', options);
    stepRun.advanceUntil(600);

    const error = catchError(() => stepRun.step());

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('RN-SIM-017: advancing into a deadlock returns the events up to it, the instant and the elements of the cycle', () => {
    const plant = reworkLoopPlant();
    const deadlocked = simulateReplication(
      compilePlant(plant, 'base', runOptions),
      0,
      runOptions,
    );
    const stepRun = startStepRun(plant, 'base', options);

    const segment = stepRun.advanceUntil(100);

    expect(segment).toMatchObject({
      outcome: 'deadlocked',
      tSec: 35,
      events: deadlocked.log,
      deadlockedElementIds: ['m1', 'rw1'],
    });
  });

  it('RN-SIM-017: stepping into a deadlock returns the same', () => {
    const plant = reworkLoopPlant();
    const deadlocked = simulateReplication(
      compilePlant(plant, 'base', runOptions),
      0,
      runOptions,
    );
    const stepRun = startStepRun(plant, 'base', options);

    const segments = stepToEnd(stepRun);

    expect(segments.flatMap(({ events }) => events)).toEqual(deadlocked.log);
    expect(segments.at(-1)).toMatchObject({
      outcome: 'deadlocked',
      tSec: 35,
      deadlockedElementIds: ['m1', 'rw1'],
    });
  });

  it('RN-SIM-017: a call after a deadlock is a defect', () => {
    const stepRun = startStepRun(reworkLoopPlant(), 'base', options);
    stepRun.advanceUntil(100);

    const error = catchError(() => stepRun.advanceUntil(100));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-004: a step run past the event limit throws SIMULATION_LIMIT_EXCEEDED', () => {
    const stepRun = startStepRun(fixedLine, 'base', {
      limits: { ...testLimits, eventCount: 30 },
    });

    const error = catchError(() => stepRun.advanceUntil(90));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('UC-SIM-004: the event limit counts the events of every call', () => {
    const stepRun = startStepRun(fixedLine, 'base', {
      limits: { ...testLimits, eventCount: 90 },
    });
    stepRun.advanceUntil(90);

    const error = catchError(() => stepRun.advanceUntil(115));

    expect(error).toMatchObject({ code: 'SIMULATION_LIMIT_EXCEEDED' });
  });

  it('UC-SIM-004: a step run gets the event limit of replication 0 of the run', () => {
    const stepRun = startStepRun(fixedLine, 'base', {
      limits: { ...testLimits, eventCount: 600 },
    });

    const error = catchError(() => stepRun.advanceUntil(600));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('UC-SIM-004: a step run counts the slices of every replication of its scenario', () => {
    const error = catchError(() =>
      startStepRun(fixedLine, 'base', {
        limits: { ...testLimits, sliceCount: 299 },
      }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('UC-SIM-004: a step run without limits uses the default limits', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 2_592_000, replicationCount: 100 }),
    );

    const error = catchError(() => startStepRun(plant, 'base', {}));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'sliceCount', replication: null },
    });
  });

  it('UC-SIM-004: a call after an error is a defect', () => {
    const stepRun = startStepRun(fixedLine, 'base', {
      limits: { ...testLimits, eventCount: 30 },
    });
    catchError(() => stepRun.advanceUntil(90));

    const error = catchError(() => stepRun.step());

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('UC-SIM-004: the state at an instant counts the processing and the repair left from it', () => {
    const stepRun = startStepRun(failingLine, 'base', options);

    const segment = stepRun.advanceUntil(120);

    expect(segment.state).toEqual({
      parts: [{ partId: 1, elementId: 'm1', arrivalSec: 60, reworkCount: 0 }],
      stations: [
        {
          elementId: 'm1',
          status: 'down',
          remainingSec: 10,
          repairRemainingSec: 10,
          nextFailureSec: null,
        },
      ],
      conveyors: [
        {
          elementId: 'cv1',
          running: true,
          partRemainingSec: [],
          nextEntryInSec: 0,
        },
      ],
      sources: [{ elementId: 's1', nextArrivalSec: 120 }],
    });
  });

  it('UC-SIM-004: the state at an instant counts the processing and the belt left from it', () => {
    const stepRun = startStepRun(failingLine, 'base', options);

    const segment = stepRun.advanceUntil(143);

    expect(segment.state).toEqual({
      parts: [
        { partId: 2, elementId: 'm1', arrivalSec: 120, reworkCount: 0 },
        { partId: 1, elementId: 'cv1', arrivalSec: 60, reworkCount: 0 },
      ],
      stations: [
        {
          elementId: 'm1',
          status: 'busy',
          remainingSec: 47,
          repairRemainingSec: null,
          nextFailureSec: 230,
        },
      ],
      conveyors: [
        {
          elementId: 'cv1',
          running: true,
          partRemainingSec: [27],
          nextEntryInSec: 3,
        },
      ],
      sources: [{ elementId: 's1', nextArrivalSec: 180 }],
    });
  });
});
