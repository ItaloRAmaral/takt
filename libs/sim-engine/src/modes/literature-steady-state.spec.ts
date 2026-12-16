import type { Plant } from '@takt/plant-schema';
import { compilePlant } from '../model/compile-plant.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import type { Estimate } from '../stats/estimate.js';
import {
  makeBuffer,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeScenario,
  makeSink,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { meanOverReplications } from '../tests/helpers/mean-over-replications.js';
import { makeMm1Plant } from '../tests/helpers/mm1-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { run } from './run.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

function requireMean(estimate: Estimate): number {
  if (estimate.mean === null) {
    throw new Error('The estimate has no mean.');
  }

  return estimate.mean;
}

function makeAvailabilityPlant(): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 55, queueCapacity: 1000 }),
        makeStation({
          params: {
            cycle: { dist: 'fixed', valueSec: 60 },
            idealCycleSec: 60,
            defectRate: 0,
            failure: {
              timeToFailure: { dist: 'exponential', meanSec: 14_400 },
              repairTime: { dist: 'exponential', meanSec: 900 },
            },
          },
        }),
        makeSink(),
      ],
      makeScenario({
        mode: 'steadyState',
        durationSec: 1_506_000,
        warmupMin: 100,
        replicationCount: 10,
      }),
    ),
  );
}

function makeSerialLine(): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 10 }),
        makeFixedStation({ id: 'm1', cycleSec: 40 }),
        makeFixedStation({ id: 'm2', cycleSec: 60 }),
        makeFixedStation({ id: 'm3', cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({
        mode: 'steadyState',
        durationSec: 4200,
        warmupMin: 10,
        replicationCount: 5,
      }),
    ),
  );
}

function makeParallelLine(): Plant {
  return requireValidPlant(
    makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 20, queueCapacity: 10 }),
        makeBuffer({
          params: { capacity: 5 },
          routing: { rule: 'shortestQueue' },
        }),
        makeFixedStation({ id: 'm1', cycleSec: 90 }),
        makeFixedStation({ id: 'm2', cycleSec: 90 }),
        makeFixedStation({ id: 'm3', cycleSec: 90 }),
        makeSink(),
      ],
      [
        ['src1', 'b1'],
        ['b1', 'm1'],
        ['b1', 'm2'],
        ['b1', 'm3'],
        ['m1', 'snk1'],
        ['m2', 'snk1'],
        ['m3', 'snk1'],
      ],
      makeScenario({
        mode: 'steadyState',
        durationSec: 4200,
        warmupMin: 10,
        replicationCount: 5,
      }),
    ),
  );
}

describe(
  'steady-state mode against the literature',
  { timeout: 30_000 },
  () => {
    it('UC-SIM-002: M/M/1 with ρ = 0.8 holds 4 parts, keeps each 5 time units and is busy 80% of the time', () => {
      const result = run(makeMm1Plant(), 'base', options);

      const { wipAverage, leadTimeAverageSec, stations } = result.indicators;
      expect(wipAverage.mean).toBeGreaterThan(3.4);
      expect(wipAverage.mean).toBeLessThan(4.6);
      expect(leadTimeAverageSec.mean).toBeGreaterThan(255);
      expect(leadTimeAverageSec.mean).toBeLessThan(345);
      expect(stations[0]?.busyRatio.mean).toBeGreaterThan(0.78);
      expect(stations[0]?.busyRatio.mean).toBeLessThan(0.82);
    });

    it("UC-SIM-002: M/M/1 with ρ = 0.8 keeps Little's law between the means within 1%", () => {
      const result = run(makeMm1Plant(), 'base', options);

      const wip = requireMean(result.indicators.wipAverage);
      const throughputPerSec =
        requireMean(result.indicators.throughputPerHour) / 3600;
      const leadTimeSec = requireMean(result.indicators.leadTimeAverageSec);
      expect(
        Math.abs(wip - throughputPerSec * leadTimeSec) / wip,
      ).toBeLessThanOrEqual(0.01);
    });

    it('UC-SIM-002: M/M/1/K with ρ = 0.8 and K = 5 loses 1024/11529 of the arrivals', () => {
      const compiled = compilePlant(makeMm1Plant({}, 4), 'base', options);

      const lostShare = meanOverReplications(
        compiled,
        10,
        options,
        (result) =>
          result.indicators.lostArrivalCount / result.indicators.arrivalCount,
      );

      expect(lostShare).toBeGreaterThan(0.0804);
      expect(lostShare).toBeLessThan(0.0972);
    });

    it('UC-SIM-002: a station that never starves is available 240/255 of the time and makes 60 × 240/255 parts per hour', () => {
      const result = run(makeAvailabilityPlant(), 'base', options);

      const station = result.indicators.stations[0];
      expect(station?.starvedRatio.mean).toBe(0);
      expect(station?.oee.availability.mean).toBeGreaterThan(240 / 255 - 0.01);
      expect(station?.oee.availability.mean).toBeLessThan(240 / 255 + 0.01);
      expect(result.indicators.throughputPerHour.mean).toBeGreaterThan(
        (60 * 240) / 255 - 0.6,
      );
      expect(result.indicators.throughputPerHour.mean).toBeLessThan(
        (60 * 240) / 255 + 0.6,
      );
    });

    it('UC-SIM-002: a serial line with fixed times makes one part per longest cycle and its stations work cycle over longest cycle', () => {
      const result = run(makeSerialLine(), 'base', options);

      expect(result.indicators).toMatchObject({
        throughputPerHour: { mean: 60, halfWidth: 0 },
        bottleneck: { elementId: 'm2' },
        stations: [
          { elementId: 'm1', busyRatio: { mean: 40 / 60 } },
          { elementId: 'm2', busyRatio: { mean: 1 } },
          { elementId: 'm3', busyRatio: { mean: 50 / 60 } },
        ],
      });
    });

    it('UC-SIM-002: three parallel stations with fixed times make three parts per cycle', () => {
      const result = run(makeParallelLine(), 'base', options);

      expect(result.indicators.throughputPerHour).toMatchObject({
        mean: 120,
        halfWidth: 0,
      });
    });
  },
);
