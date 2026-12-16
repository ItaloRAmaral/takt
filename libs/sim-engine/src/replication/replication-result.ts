import type { StationOee } from '../stats/oee.js';
import type { SeriesSlice } from '../stats/series.js';
import type { SavedReplication } from './saved-state.js';

/**
 * One step of a replication, in the order it happened, for the 3D scene to
 * replay. Parts are numbered from 1 in arrival order, lost ones included.
 *
 * - `arrive`: a part arrives at a source.
 * - `lose`: the source queue was full, so the arrived part is lost.
 * - `move`: a part moves from one element to the next.
 * - `start`: a station starts processing a part.
 * - `finish`: a station finishes a part, defective or not, which waits there
 *   until it moves.
 * - `fail`: a station fails; nothing enters or leaves it until the repair.
 * - `repair`: the repair of a station ends.
 * - `conveyorStop`: a conveyor's belt stops, because its first part is at the
 *   end and cannot leave.
 * - `conveyorStart`: the belt moves again, because that part left.
 *
 * A belt that stops and starts again at the same instant logs neither.
 */
export type LogEvent =
  | {
      readonly tSec: number;
      readonly type: 'arrive' | 'lose';
      readonly sourceId: string;
      readonly partId: number;
    }
  | {
      readonly tSec: number;
      readonly type: 'move';
      readonly partId: number;
      readonly fromId: string;
      readonly toId: string;
    }
  | {
      readonly tSec: number;
      readonly type: 'start';
      readonly stationId: string;
      readonly partId: number;
    }
  | {
      readonly tSec: number;
      readonly type: 'finish';
      readonly stationId: string;
      readonly partId: number;
      /** Whether the part came out defective (RN-SIM-006). */
      readonly defective: boolean;
    }
  | {
      readonly tSec: number;
      readonly type: 'fail' | 'repair';
      readonly stationId: string;
    }
  | {
      readonly tSec: number;
      readonly type: 'conveyorStop' | 'conveyorStart';
      readonly conveyorId: string;
    };

/**
 * What a station is doing: processing a part, holding a finished part that
 * cannot move on, waiting for a part (RN-SIM-014), or under repair
 * (RN-SIM-015).
 */
export type StationStatus = 'busy' | 'blocked' | 'starved' | 'down';

/** A part in the line at the instant described. */
export interface PartInLine {
  /** The part number. */
  readonly partId: number;
  /** The element that holds it. */
  readonly elementId: string;
  /** When it arrived at its source, in seconds. */
  readonly arrivalSec: number;
  /** How many times it was sent to rework (RN-SIM-006). */
  readonly reworkCount: number;
}

/** A station at the instant described. */
export interface FinalStation {
  /** The station id. */
  readonly elementId: string;
  /** What it is doing. */
  readonly status: StationStatus;
  /**
   * How long the part in process still needs, in seconds, also when the
   * station is under repair; `null` when it holds no part in process.
   */
  readonly remainingSec: number | null;
  /** How long the repair still takes, in seconds; `null` unless down. */
  readonly repairRemainingSec: number | null;
  /**
   * When the next failure happens, in seconds, at or after the instant; `null`
   * for a station without failures or under repair.
   */
  readonly nextFailureSec: number | null;
}

/** A conveyor at the instant described (RN-SIM-016). */
export interface FinalConveyor {
  /** The conveyor id. */
  readonly elementId: string;
  /** Whether the belt is moving. */
  readonly running: boolean;
  /**
   * The seconds of belt movement each part still needs to reach the end,
   * from the front to the back; 0 for a part at the end.
   */
  readonly partRemainingSec: readonly number[];
  /** The seconds of belt movement until a part may enter; 0 when one may now. */
  readonly nextEntryInSec: number;
}

/** A source at the instant described. */
export interface FinalSource {
  /** The source id. */
  readonly elementId: string;
  /** When its next part arrives, in seconds, at or after the instant. */
  readonly nextArrivalSec: number;
}

/**
 * The line at an instant, in the order of the plant document and, within an
 * element, in queue order: at the end of a replication, its final state; in
 * a step run, the state where a segment stops.
 */
export interface FinalState {
  /** The parts in the line. */
  readonly parts: readonly PartInLine[];
  /** Every station. */
  readonly stations: readonly FinalStation[];
  /** Every conveyor. */
  readonly conveyors: readonly FinalConveyor[];
  /** Every source. */
  readonly sources: readonly FinalSource[];
}

/** The time a station spent in each state, as ratios of the window. */
export interface StationIndicators {
  /** The station id. */
  readonly elementId: string;
  /** Processing a part: the station's utilization. */
  readonly busyRatio: number;
  /** Holding a finished part that could not move on. */
  readonly blockedRatio: number;
  /** Waiting for a part. */
  readonly starvedRatio: number;
  /** Under repair, whatever it held (RN-SIM-015). */
  readonly downRatio: number;
  /**
   * Processing or under repair, from the summed seconds in one division: the
   * fraction that picks the bottleneck (RN-SIM-020).
   */
  readonly activeRatio: number;
  /** The parts it finished, defective ones and rework passes included. */
  readonly finishCount: number;
  /** The finished parts that came out defective. */
  readonly defectCount: number;
  /** The OEE and its factors (RN-SIM-020). */
  readonly oee: StationOee;
}

/** The arrivals of one source. */
export interface SourceIndicators {
  /** The source id. */
  readonly elementId: string;
  /** Every arrival, lost ones included. */
  readonly arrivalCount: number;
  /** The arrivals lost because the source queue was full (RN-SIM-013). */
  readonly lostArrivalCount: number;
}

/**
 * The indicators of one replication over its window: [0, T) in a shift,
 * [cut, T) after the warm-up in the steady state, with the counters counting
 * only events in it (RN-SIM-008).
 */
export interface ReplicationIndicators {
  /** Parts that left at the sinks, per hour of the window. */
  readonly throughputPerHour: number;
  /**
   * The time-weighted average of the parts in the line: source queues,
   * buffers, stations, blocked ones included, and conveyors (RN-SIM-013).
   */
  readonly wipAverage: number;
  /**
   * The average time from arrival to exit of the parts that left, in
   * seconds; `null` when none left. Parts still inside are not counted,
   * and a part that arrived before the cut counts its whole time.
   */
  readonly leadTimeAverageSec: number | null;
  /** Every arrival, lost ones included. */
  readonly arrivalCount: number;
  /** The arrivals lost at full source queues. */
  readonly lostArrivalCount: number;
  /** The parts that left at the sinks. */
  readonly exitCount: number;
  /** The parts that left at the scraps. */
  readonly scrapCount: number;
  /** The parts sent to rework (RN-SIM-006). */
  readonly reworkCount: number;
  /** Every station, in document order. */
  readonly stations: readonly StationIndicators[];
  /**
   * The station with the highest active fraction, processing or under
   * repair; `null` without stations (RN-SIM-020).
   */
  readonly bottleneckId: string | null;
  /** The line's OEE: the bottleneck's; `null` without stations. */
  readonly oee: StationOee | null;
  /** Every source, in document order. */
  readonly sources: readonly SourceIndicators[];
}

/** What a replication that ran to its end gives. */
export interface CompletedReplication {
  /** The replication ran to the end. */
  readonly outcome: 'completed';
  /** The replication number, which picks the substream of every stream. */
  readonly replication: number;
  /** The indicators over the window. */
  readonly indicators: ReplicationIndicators;
  /** The indicators per slice of 60 s. */
  readonly series: readonly SeriesSlice[];
  /** The line at the end of the replication. */
  readonly finalState: FinalState;
  /** Every step, when the run asked for the log; `null` otherwise. */
  readonly log: readonly LogEvent[] | null;
  /** The replication at its end, from which a continuation resumes (RN-SIM-007). */
  readonly saved: SavedReplication;
  /** The events it processed plus the parts it moved, as the event limit counts. */
  readonly stepCount: number;
}

/** Where and when the line deadlocked (RN-SIM-017). */
export interface Deadlock {
  /** The instant the cycle formed, in seconds. */
  readonly tSec: number;
  /** The elements of the cycle, in the order of the plant document. */
  readonly elementIds: readonly string[];
}

/**
 * What a replication whose parts came to wait on each other in a cycle
 * gives: it stopped at that instant, with no indicators (RN-SIM-017).
 */
export interface DeadlockedReplication {
  /** The replication stopped at a deadlock. */
  readonly outcome: 'deadlocked';
  /** The replication number, which picks the substream of every stream. */
  readonly replication: number;
  /** The cycle and its instant. */
  readonly deadlock: Deadlock;
  /** Every step up to the deadlock, when asked; `null` otherwise. */
  readonly log: readonly LogEvent[] | null;
}

/** What one replication gives: it completed or it deadlocked. */
export type ReplicationResult = CompletedReplication | DeadlockedReplication;
