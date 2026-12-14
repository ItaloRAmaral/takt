import type { Scenario } from '@takt/plant-schema';
import type {
  FinalState,
  LogEvent,
  ReplicationIndicators,
} from '../replication/replication-result.js';
import type { SavedState } from '../replication/saved-state.js';
import type { BottleneckSummary } from '../stats/bottleneck-summary.js';
import type { Estimate } from '../stats/estimate.js';
import type { SeriesSlice } from '../stats/series.js';

/** A station's OEE and its factors across replications (RN-SIM-003, 020). */
export interface OeeEstimates {
  /** The share of the window not under repair. */
  readonly availability: Estimate;
  /** Over the replications in which the station had time available. */
  readonly performance: Estimate;
  /** Over the replications in which the station finished a part. */
  readonly quality: Estimate;
  /** The mean of the replications' OEE, not the product of the factor means. */
  readonly oee: Estimate;
}

/** One station's indicators across replications. */
export interface StationEstimates {
  /** The station id. */
  readonly elementId: string;
  /** Processing a part: the station's utilization. */
  readonly busyRatio: Estimate;
  /** Holding a finished part that could not move on. */
  readonly blockedRatio: Estimate;
  /** Waiting for a part. */
  readonly starvedRatio: Estimate;
  /** Under repair. */
  readonly downRatio: Estimate;
  /** Processing or under repair, the fraction that picks the bottleneck. */
  readonly activeRatio: Estimate;
  /** The parts it finished. */
  readonly finishCount: Estimate;
  /** The finished parts that came out defective. */
  readonly defectCount: Estimate;
  /** The OEE and its factors. */
  readonly oee: OeeEstimates;
}

/** One source's arrivals across replications. */
export interface SourceEstimates {
  /** The source id. */
  readonly elementId: string;
  /** Every arrival, lost ones included. */
  readonly arrivalCount: Estimate;
  /** The arrivals lost because the source queue was full. */
  readonly lostArrivalCount: Estimate;
}

/** The indicators of a run, each a mean with its 95% interval (RN-SIM-003). */
export interface RunIndicators {
  /** Parts that left at the sinks, per hour of the window. */
  readonly throughputPerHour: Estimate;
  /** The time-weighted average of the parts in the line. */
  readonly wipAverage: Estimate;
  /** Over the replications in which some part left, in seconds. */
  readonly leadTimeAverageSec: Estimate;
  /** Every arrival, lost ones included. */
  readonly arrivalCount: Estimate;
  /** The arrivals lost at full source queues. */
  readonly lostArrivalCount: Estimate;
  /** The parts that left at the sinks. */
  readonly exitCount: Estimate;
  /** The parts that left at the scraps. */
  readonly scrapCount: Estimate;
  /** The parts sent to rework. */
  readonly reworkCount: Estimate;
  /** Every station, in document order. */
  readonly stations: readonly StationEstimates[];
  /** The bottleneck across replications and how sure it is (RN-SIM-020). */
  readonly bottleneck: BottleneckSummary;
  /** The line's OEE: the bottleneck's; `null` without stations. */
  readonly oee: OeeEstimates | null;
  /** Every source, in document order. */
  readonly sources: readonly SourceEstimates[];
}

/** One slice of the mean series across replications. */
export interface RunSeriesSlice {
  /** When the slice starts, in seconds. */
  readonly startSec: number;
  /** When the slice ends, in seconds. */
  readonly endSec: number;
  /** How many parts left the line in the slice. */
  readonly exitCount: Estimate;
  /** The time-weighted average of the parts in the line during the slice. */
  readonly wipAverage: Estimate;
  /** Over the replications in which some part left in the slice, in seconds. */
  readonly leadTimeAverageSec: Estimate;
}

/**
 * A warning that goes with a result without stopping it, as a code the
 * interface translates. `LONG_TRANSIENT`: in a shift, the WIP of the whole
 * shift falls more than 10% below that of its second half, beyond the noise
 * of the replications, so its WIP and lead time mostly measure the line
 * filling up (RN-SIM-011).
 */
export interface RunWarning {
  /** The warning code. */
  readonly code: 'LONG_TRANSIENT';
  /**
   * The mean WIP of the shift over its whole 1-minute slices, over the
   * replications.
   */
  readonly wipAverage: number;
  /**
   * The mean WIP of the second half of the shift over its whole 1-minute
   * slices, over the replications.
   */
  readonly secondHalfWipAverage: number;
}

/** What one replication of a run gives. */
export interface RunReplication {
  /** The replication number. */
  readonly replication: number;
  /** Its indicators over the window after the warm-up (RN-SIM-008). */
  readonly indicators: ReplicationIndicators;
  /** Its indicators per slice of 60 s. */
  readonly series: readonly SeriesSlice[];
  /** The line at its end. */
  readonly finalState: FinalState;
}

/**
 * The result of a run: estimates across replications, each replication,
 * the log of the first one, and what is needed to reproduce it (RN-SIM-001,
 * RN-SIM-012).
 */
export interface RunResult {
  /** The engine version that produced the result. */
  readonly engineVersion: string;
  /** The random number generator. */
  readonly rng: 'MRG32k3a';
  /** The scenario that ran. */
  readonly scenarioId: string;
  /** The mode it ran in. */
  readonly mode: Scenario['mode'];
  /** The scenario's seed. */
  readonly seed: number;
  /** How many replications ran. */
  readonly replicationCount: number;
  /**
   * When each replication started on the absolute clock, in seconds: 0 when
   * it started empty (RN-SIM-007).
   */
  readonly startSec: number;
  /** How long each replication ran, in seconds. */
  readonly durationSec: number;
  /**
   * The end of the warm-up, in whole seconds, from which the indicators
   * count; 0 in a shift (RN-SIM-008).
   */
  readonly warmupSec: number;
  /** The indicators across replications. */
  readonly indicators: RunIndicators;
  /** The mean series across replications. */
  readonly series: readonly RunSeriesSlice[];
  /** Every replication, in order. */
  readonly replications: readonly RunReplication[];
  /** Every step of replication 0, when asked; `null` otherwise. */
  readonly log: readonly LogEvent[] | null;
  /** The warnings of the result. */
  readonly warnings: readonly RunWarning[];
  /** The state of each replication at its end, which the continue mode resumes (RN-SIM-007). */
  readonly savedState: SavedState;
}
