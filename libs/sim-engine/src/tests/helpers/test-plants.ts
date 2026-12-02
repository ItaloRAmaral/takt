import type { Plant, PlantElement, StationElement } from '@takt/plant-schema';
import {
  makeBuffer,
  makeConveyor,
  makeFailingStation,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeQualityStation,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
} from './make-plant.js';
import { requireValidPlant } from './require-valid-plant.js';

/**
 * A fixed source every 10 s with a queue of 2, a station of 50 s and a sink,
 * over 300 s.
 */
export const plantA: Plant = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
    makeFixedStation({ cycleSec: 50 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 300 }),
);

/**
 * A source every 100 s, a station of 80 s that fails 150 s after each
 * repair and takes 30 s to repair, and a sink.
 */
export const failingPlantElements: readonly PlantElement[] = [
  makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
  makeFailingStation({ cycleSec: 80, timeToFailureSec: 150, repairSec: 30 }),
  makeSink(),
];

/**
 * A quality station that sends its defective parts to a rework station that
 * feeds them back. With the default defect rate of 1, every part is
 * defective and the two lock up at 35 s.
 *
 * @param changes - The replications, the defect rate, the duration in
 *   seconds and the seed of the scenario; by default 30, 1, 100 and 42.
 * @returns The plant.
 *
 * @example
 * const plant = reworkLoopPlant({ replicationCount: 5 });
 */
export function reworkLoopPlant(
  changes: {
    readonly replicationCount?: number;
    readonly defectRate?: number;
    readonly durationSec?: number;
    readonly seed?: number;
  } = {},
): Plant {
  const {
    replicationCount = 30,
    defectRate = 1,
    durationSec = 100,
    seed = 42,
  } = changes;

  return makeGraphPlant(
    [
      makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
      makeQualityStation({
        id: 'm1',
        cycleSec: 5,
        defectRate,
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
    makeScenario({ durationSec, replicationCount, seed }),
  );
}

/** Exponential failures, 600 s to fail and 60 s to repair on average. */
export const exponentialFailure: StationElement['params']['failure'] = {
  timeToFailure: { dist: 'exponential', meanSec: 600 },
  repairTime: { dist: 'exponential', meanSec: 60 },
};

/**
 * A plant with every element and rule: an exponential source, a station
 * with triangular cycle, defects, failures and quality routing, a rework
 * station, a conveyor, a buffer that splits 70/30 between two stations, a
 * sink and a scrap, over 8 h.
 */
export const fullPlant: Plant = requireValidPlant(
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
          failure: exponentialFailure,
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
