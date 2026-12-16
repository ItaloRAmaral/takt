import type { Plant, PlantElement, Scenario } from '@takt/plant-schema';
import { compilePlant } from '../model/compile-plant.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  makeFailingStation,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeQualityStation,
  makeScenario,
  makeScrap,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import type { ReplicationIndicators } from './replication-result.js';
import type { ResolvedRunOptions } from './run-options.js';
import { simulateReplication } from './simulate-replication.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

function makeSteadyScenario(warmupMin: number): Scenario {
  return makeScenario({ mode: 'steadyState', durationSec: 600, warmupMin });
}

function makeFixedLine(warmupMin: number): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeSteadyScenario(warmupMin),
    ),
  );
}

function makeIdleLine(station: PlantElement, warmupMin: number): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10_000, queueCapacity: 10 }),
        station,
        makeSink(),
      ],
      makeSteadyScenario(warmupMin),
    ),
  );
}

function indicatorsOf(plant: Plant): ReplicationIndicators {
  return requireCompleted(
    simulateReplication(compilePlant(plant, 'base', options), 0, options),
  ).indicators;
}

describe('the window after the warm-up', () => {
  it('RN-SIM-008: after the warm-up, the indicators count only the window', () => {
    const plant = makeFixedLine(2.5);

    const indicators = indicatorsOf(plant);

    expect(indicators).toMatchObject({
      exitCount: 8,
      throughputPerHour: 64,
      arrivalCount: 7,
      wipAverage: 370 / 450,
      stations: [
        {
          busyRatio: 370 / 450,
          starvedRatio: 80 / 450,
          blockedRatio: 0,
          finishCount: 8,
          oee: { oee: 400 / 450 },
        },
      ],
    });
  });

  it('RN-SIM-008: a part that crosses the cut counts with its whole lead time', () => {
    const plant = makeFixedLine(2.5);

    const indicators = indicatorsOf(plant);

    expect(indicators.leadTimeAverageSec).toBe(50);
  });

  it('RN-SIM-008: an event at the cut counts in the window', () => {
    const plant = makeFixedLine(2);

    const indicators = indicatorsOf(plant);

    expect(indicators.arrivalCount).toBe(8);
  });

  it('RN-SIM-008: a station down at the cut counts only its time after it', () => {
    const plant = makeIdleLine(
      makeFailingStation({
        cycleSec: 50,
        timeToFailureSec: 100,
        repairSec: 100,
      }),
      2.5,
    );

    const indicators = indicatorsOf(plant);

    expect(indicators.stations).toMatchObject([
      {
        downRatio: 250 / 450,
        starvedRatio: 200 / 450,
        oee: { availability: 200 / 450 },
      },
    ]);
  });

  it('RN-SIM-008: with no event after the cut, the window keeps the state', () => {
    const plant = makeIdleLine(makeFixedStation({ cycleSec: 50 }), 5);

    const indicators = indicatorsOf(plant);

    expect(indicators).toMatchObject({
      wipAverage: 0,
      exitCount: 0,
      stations: [{ starvedRatio: 1 }],
    });
  });

  it('RN-SIM-008: a station blocked at the cut and arrivals lost on both sides count only in the window', () => {
    const plant = requireValidPlant(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 60, queueCapacity: 0 }),
          makeFixedStation({ id: 'm1', cycleSec: 50 }),
          makeFixedStation({ id: 'm2', cycleSec: 100 }),
          makeSink(),
        ],
        makeSteadyScenario(5),
      ),
    );

    const indicators = indicatorsOf(plant);

    expect(indicators).toMatchObject({
      arrivalCount: 5,
      lostArrivalCount: 2,
      exitCount: 3,
      sources: [{ arrivalCount: 5, lostArrivalCount: 2 }],
      stations: [
        {
          elementId: 'm1',
          blockedRatio: 60 / 300,
          busyRatio: 150 / 300,
          starvedRatio: 90 / 300,
        },
        { elementId: 'm2', busyRatio: 1 },
      ],
    });
  });

  it('RN-SIM-008: defects, reworks and scraps count only in the window, also for a part that arrived before the cut', () => {
    const plant = requireValidPlant(
      makeGraphPlant(
        [
          makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
          makeQualityStation({
            id: 'm1',
            cycleSec: 10,
            defectRate: 1,
            good: 'snk1',
            rework: 'rw1',
            scrap: 'scr1',
          }),
          makeFixedStation({ id: 'rw1', cycleSec: 20 }),
          makeSink(),
          makeScrap(),
        ],
        [
          ['src1', 'm1'],
          ['m1', 'snk1'],
          ['m1', 'rw1'],
          ['m1', 'scr1'],
          ['rw1', 'm1'],
        ],
        makeSteadyScenario(4),
      ),
    );

    const indicators = indicatorsOf(plant);

    expect(indicators).toMatchObject({
      scrapCount: 4,
      reworkCount: 7,
      stations: [
        { elementId: 'm1', finishCount: 11, defectCount: 11 },
        { elementId: 'rw1', finishCount: 7 },
      ],
    });
  });

  it('RN-SIM-008: every source and station counts its own window', () => {
    const plant = requireValidPlant(
      makeGraphPlant(
        [
          makeFixedSource({ id: 'src1', intervalSec: 60, queueCapacity: 10 }),
          makeFixedSource({ id: 'src2', intervalSec: 90, queueCapacity: 10 }),
          makeFixedStation({ id: 'm1', cycleSec: 50 }),
          makeFixedStation({ id: 'm2', cycleSec: 40 }),
          makeSink({ id: 'snk1' }),
          makeSink({ id: 'snk2' }),
        ],
        [
          ['src1', 'm1'],
          ['m1', 'snk1'],
          ['src2', 'm2'],
          ['m2', 'snk2'],
        ],
        makeSteadyScenario(2.5),
      ),
    );

    const indicators = indicatorsOf(plant);

    expect(indicators).toMatchObject({
      sources: [
        { elementId: 'src1', arrivalCount: 7 },
        { elementId: 'src2', arrivalCount: 5 },
      ],
      stations: [
        { elementId: 'm1', busyRatio: 370 / 450 },
        { elementId: 'm2', busyRatio: 200 / 450 },
      ],
    });
  });

  it('RN-SIM-008: the event limit counts the events of the warm-up', () => {
    const limitedOptions: ResolvedRunOptions = {
      limits: { ...testLimits, eventCount: 25 },
      recordLog: false,
    };

    const error = catchError(() =>
      simulateReplication(
        compilePlant(makeFixedLine(5), 'base', limitedOptions),
        0,
        limitedOptions,
      ),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount' },
    });
  });
});
