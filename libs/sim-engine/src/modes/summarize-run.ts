import { itemAt } from '../collections/item-at.js';
import type {
  CompletedReplication,
  SourceIndicators,
  StationIndicators,
} from '../replication/replication-result.js';
import { summarizeBottleneck } from '../stats/bottleneck-summary.js';
import { estimateMean, type Estimate } from '../stats/estimate.js';
import type { SeriesSlice } from '../stats/series.js';
import type {
  RunIndicators,
  RunSeriesSlice,
  SourceEstimates,
  StationEstimates,
} from './run-result.js';

/**
 * Summarizes the replications of a run: each indicator becomes a mean with
 * its 95% interval over the replications in which it has a value
 * (RN-SIM-003), the bottleneck is chosen across replications (RN-SIM-020),
 * and each slice of the series becomes a mean too. Every replication comes
 * from the same compiled plant, so stations, sources and slices line up.
 *
 * @param replications - The completed replications, in order; at least one.
 * @returns The indicators and the mean series.
 * @throws {Error} A defect, without `code`, when there is no replication.
 *
 * @example
 * const { indicators, series } = summarizeRun(replications);
 */
export function summarizeRun(replications: readonly CompletedReplication[]): {
  readonly indicators: RunIndicators;
  readonly series: readonly RunSeriesSlice[];
} {
  const first = itemAt(replications, 0);
  const indicators = replications.map((replication) => replication.indicators);
  const stationRecords = first.indicators.stations.map(
    ({ elementId }, position) => ({
      elementId,
      records: indicators.map(({ stations }) => itemAt(stations, position)),
    }),
  );
  const stations = stationRecords.map(({ elementId, records }) =>
    estimateStation(elementId, records),
  );
  const bottleneck = summarizeBottleneck(
    stationRecords.map(({ elementId, records }) => ({
      elementId,
      activeRatios: records.map(({ activeRatio }) => activeRatio),
    })),
    indicators.map(({ bottleneckId }) => bottleneckId),
  );

  return {
    indicators: {
      throughputPerHour: estimateOf(indicators, (i) => i.throughputPerHour),
      wipAverage: estimateOf(indicators, (i) => i.wipAverage),
      leadTimeAverageSec: estimateOf(indicators, (i) => i.leadTimeAverageSec),
      arrivalCount: estimateOf(indicators, (i) => i.arrivalCount),
      lostArrivalCount: estimateOf(indicators, (i) => i.lostArrivalCount),
      exitCount: estimateOf(indicators, (i) => i.exitCount),
      scrapCount: estimateOf(indicators, (i) => i.scrapCount),
      reworkCount: estimateOf(indicators, (i) => i.reworkCount),
      stations,
      bottleneck,
      oee:
        stations.find(({ elementId }) => elementId === bottleneck.elementId)
          ?.oee ?? null,
      sources: first.indicators.sources.map(({ elementId }, position) =>
        estimateSource(
          elementId,
          indicators.map(({ sources }) => itemAt(sources, position)),
        ),
      ),
    },
    series: first.series.map(({ startSec, endSec }, position) =>
      estimateSlice(
        startSec,
        endSec,
        replications.map(({ series }) => itemAt(series, position)),
      ),
    ),
  };
}

function estimateOf<T>(
  records: readonly T[],
  pick: (record: T) => number | null,
): Estimate {
  return estimateMean(records.map(pick));
}

function estimateStation(
  elementId: string,
  stations: readonly StationIndicators[],
): StationEstimates {
  return {
    elementId,
    busyRatio: estimateOf(stations, (s) => s.busyRatio),
    blockedRatio: estimateOf(stations, (s) => s.blockedRatio),
    starvedRatio: estimateOf(stations, (s) => s.starvedRatio),
    downRatio: estimateOf(stations, (s) => s.downRatio),
    activeRatio: estimateOf(stations, (s) => s.activeRatio),
    finishCount: estimateOf(stations, (s) => s.finishCount),
    defectCount: estimateOf(stations, (s) => s.defectCount),
    oee: {
      availability: estimateOf(stations, (s) => s.oee.availability),
      performance: estimateOf(stations, (s) => s.oee.performance),
      quality: estimateOf(stations, (s) => s.oee.quality),
      oee: estimateOf(stations, (s) => s.oee.oee),
    },
  };
}

function estimateSource(
  elementId: string,
  sources: readonly SourceIndicators[],
): SourceEstimates {
  return {
    elementId,
    arrivalCount: estimateOf(sources, (s) => s.arrivalCount),
    lostArrivalCount: estimateOf(sources, (s) => s.lostArrivalCount),
  };
}

function estimateSlice(
  startSec: number,
  endSec: number,
  slices: readonly SeriesSlice[],
): RunSeriesSlice {
  return {
    startSec,
    endSec,
    exitCount: estimateOf(slices, (s) => s.exitCount),
    wipAverage: estimateOf(slices, (s) => s.wipAverage),
    leadTimeAverageSec: estimateOf(slices, (s) => s.leadTimeAverageSec),
  };
}
