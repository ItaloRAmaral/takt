import { itemAt } from '../collections/item-at.js';
import { compilePlant } from '../model/compile-plant.js';
import type { Plant } from '@takt/plant-schema';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import type { CompletedReplication } from '../replication/replication-result.js';
import type { Estimate } from '../stats/estimate.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeQualityStation,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { failingPlantElements, plantA } from '../tests/helpers/test-plants.js';
import { summarizeRun } from './summarize-run.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

function replicate(plant: Plant): CompletedReplication[] {
  const compiled = compilePlant(plant, 'base', options);

  return [0, 1, 2, 3, 4].map((replication) =>
    requireCompleted(simulateReplication(compiled, replication, options)),
  );
}

function exact(mean: number | null): Estimate {
  return { mean, halfWidth: 0, count: 5 };
}

const rareExitElements = [
  makeSource({
    params: {
      interarrival: { dist: 'exponential', meanSec: 150 },
      queueCapacity: 20,
    },
  }),
];

describe('summarizeRun', () => {
  it('RN-SIM-003: a run of deterministic replications has half-widths of 0', () => {
    const replications = replicate(
      makeLinePlant(failingPlantElements, makeScenario({ durationSec: 400 })),
    );
    const indicators = itemAt(replications, 0).indicators;
    const station = itemAt(indicators.stations, 0);
    const source = itemAt(indicators.sources, 0);

    const summary = summarizeRun(replications);

    expect(summary.indicators).toEqual({
      throughputPerHour: exact(indicators.throughputPerHour),
      wipAverage: exact(indicators.wipAverage),
      leadTimeAverageSec: exact(indicators.leadTimeAverageSec),
      arrivalCount: exact(indicators.arrivalCount),
      lostArrivalCount: exact(indicators.lostArrivalCount),
      exitCount: exact(indicators.exitCount),
      scrapCount: exact(indicators.scrapCount),
      reworkCount: exact(indicators.reworkCount),
      stations: [
        {
          elementId: 'm1',
          busyRatio: exact(station.busyRatio),
          blockedRatio: exact(station.blockedRatio),
          starvedRatio: exact(station.starvedRatio),
          downRatio: exact(station.downRatio),
          activeRatio: exact(station.activeRatio),
          finishCount: exact(station.finishCount),
          defectCount: exact(station.defectCount),
          oee: {
            availability: exact(station.oee.availability),
            performance: exact(station.oee.performance),
            quality: exact(station.oee.quality),
            oee: exact(station.oee.oee),
          },
        },
      ],
      bottleneck: {
        elementId: 'm1',
        runnerUpId: null,
        distinguishable: true,
        leaderCounts: [{ elementId: 'm1', replicationCount: 5 }],
      },
      oee: {
        availability: exact(station.oee.availability),
        performance: exact(station.oee.performance),
        quality: exact(station.oee.quality),
        oee: exact(station.oee.oee),
      },
      sources: [
        {
          elementId: 'src1',
          arrivalCount: exact(source.arrivalCount),
          lostArrivalCount: exact(source.lostArrivalCount),
        },
      ],
    });
  });

  it('RN-SIM-003: lead time counts only the replications with exits', () => {
    const replications = replicate(
      makeLinePlant(
        [...rareExitElements, makeFixedStation({ cycleSec: 1 }), makeSink()],
        makeScenario({ durationSec: 60 }),
      ),
    );

    const summary = summarizeRun(replications);

    expect(summary.indicators.leadTimeAverageSec).toEqual({
      mean: 1,
      halfWidth: 0,
      count: 4,
    });
  });

  it('RN-SIM-020: the station OEE is the mean of the replication OEEs', () => {
    const replications = replicate(
      makeGraphPlant(
        [
          ...rareExitElements,
          makeQualityStation({
            id: 'm1',
            cycleSec: 1,
            defectRate: 0.5,
            good: 'snk1',
            rework: null,
            scrap: 'scr1',
          }),
          makeSink(),
          makeScrap(),
        ],
        [
          ['src1', 'm1'],
          ['m1', 'snk1'],
          ['m1', 'scr1'],
        ],
        makeScenario({ durationSec: 600 }),
      ),
    );

    const summary = summarizeRun(replications);

    expect(itemAt(summary.indicators.stations, 0).oee.oee).toEqual({
      mean: 0.006,
      halfWidth: 0.003462835445611893,
      count: 5,
    });
  });

  it('RN-SIM-020: the line OEE is the OEE of the bottleneck across replications', () => {
    const replications = replicate(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 10, queueCapacity: 100 }),
          makeFixedStation({ id: 'm1', cycleSec: 10 }),
          makeFixedStation({ id: 'm2', cycleSec: 30 }),
          makeSink(),
        ],
        makeScenario({ durationSec: 300 }),
      ),
    );

    const summary = summarizeRun(replications);

    expect([
      summary.indicators.bottleneck.elementId,
      summary.indicators.oee,
    ]).toEqual(['m2', itemAt(summary.indicators.stations, 1).oee]);
  });

  it('RN-SIM-003: the mean series has one estimate per slice', () => {
    const replications = replicate(plantA);
    const slice = itemAt(itemAt(replications, 0).series, 1);

    const summary = summarizeRun(replications);

    expect([summary.series.length, summary.series[1]]).toEqual([
      5,
      {
        startSec: 60,
        endSec: 120,
        exitCount: { mean: slice.exitCount, halfWidth: 0, count: 5 },
        wipAverage: { mean: slice.wipAverage, halfWidth: 0, count: 5 },
        leadTimeAverageSec: {
          mean: slice.leadTimeAverageSec,
          halfWidth: 0,
          count: 5,
        },
      },
    ]);
  });
});
