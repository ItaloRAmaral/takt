import type { Variability } from '../distributions/variability.js';
import type { SavedState } from '../replication/saved-state.js';
import type { StreamStart } from '../rng/mrg32k3a.js';

/**
 * Where the parts of an element go, as element indices:
 *
 * - `single`: the only output;
 * - `byQuality`: a good part to `goodIndex`; a defective part to
 *   `reworkIndex` while it has reworks left (−1 without a rework exit), then
 *   to `scrapIndex`;
 * - `byPercentage`: each part draws `toIndices[i]` for the first `i` with
 *   100·u below `cumulativePct[i]`, from the element's routing stream;
 * - `shortestQueue`: to the destination with room that holds fewest parts,
 *   ties by the order of `toIndices`, which is connection order.
 */
export type CompiledRouting =
  | {
      /** One output, with no rule. */
      readonly rule: 'single';
      /** The element the parts go to. */
      readonly toIndex: number;
    }
  | {
      /** By the defect drawn at the end of processing. */
      readonly rule: 'byQuality';
      /** Where good parts go. */
      readonly goodIndex: number;
      /** Where defective parts go while they have reworks left; −1 for none. */
      readonly reworkIndex: number;
      /** Where defective parts go when they have no rework left. */
      readonly scrapIndex: number;
    }
  | {
      /** By a draw per part. */
      readonly rule: 'byPercentage';
      /** The destinations, in the order of the rule's shares. */
      readonly toIndices: readonly number[];
      /** The running sum of the shares, in percent, ending at 100. */
      readonly cumulativePct: readonly number[];
      /** Where the routing stream of this element starts. */
      readonly streamStart: StreamStart;
    }
  | {
      /** To the destination that holds fewest parts. */
      readonly rule: 'shortestQueue';
      /** The destinations, in connection order. */
      readonly toIndices: readonly number[];
    };

/** The failures of a station: times and where their streams start. */
export interface CompiledFailure {
  /** The time from the end of a repair (or from the start of the run) to the next failure, in seconds. */
  readonly timeToFailure: Variability;
  /** The repair time, in seconds. */
  readonly repairTime: Variability;
  /** Where the time-to-failure stream starts. */
  readonly failureStreamStart: StreamStart;
  /** Where the repair stream starts. */
  readonly repairStreamStart: StreamStart;
}

/**
 * One element as the engine runs it. `index` is its position in the plant
 * document, which every list of the run follows; inputs are element indices
 * in the order of the plant's connections.
 */
export type CompiledElement =
  | {
      /** A source of parts. */
      readonly kind: 'source';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** The time between arrivals, in seconds. */
      readonly interarrival: Variability;
      /** How many arrived parts may wait in the source, from 0. */
      readonly queueCapacity: number;
      /** Where the arrival stream of this source starts. */
      readonly streamStart: StreamStart;
      /** Where the parts go. */
      readonly routing: CompiledRouting;
    }
  | {
      /** A station that processes one part at a time. */
      readonly kind: 'station';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** The processing time, in seconds. */
      readonly cycle: Variability;
      /** Where the cycle stream of this station starts. */
      readonly streamStart: StreamStart;
      /** The ideal cycle time, the OEE performance reference, in seconds. */
      readonly idealCycleSec: number;
      /** The chance that a processed part is defective, 0 to 1. */
      readonly defectRate: number;
      /** Where the defect stream of this station starts. */
      readonly defectStreamStart: StreamStart;
      /** The failures, or `null` for a station that never fails. */
      readonly failure: CompiledFailure | null;
      /** The elements the station pulls from, in connection order. */
      readonly inputIndices: readonly number[];
      /** Where the finished parts go. */
      readonly routing: CompiledRouting;
    }
  | {
      /** A buffer that holds parts in arrival order. */
      readonly kind: 'buffer';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** How many parts it holds, from 1. */
      readonly capacity: number;
      /** The elements the buffer pulls from, in connection order. */
      readonly inputIndices: readonly number[];
      /** Where the parts go. */
      readonly routing: CompiledRouting;
    }
  | {
      /** A non-accumulating conveyor (RN-SIM-016). */
      readonly kind: 'conveyor';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** The seconds of belt movement from the entry to the end. */
      readonly transitSec: number;
      /** The seconds of belt movement between two entries. */
      readonly spacingSec: number;
      /** How many parts the belt holds, from 1. */
      readonly capacity: number;
      /** The elements the conveyor pulls from, in connection order. */
      readonly inputIndices: readonly number[];
      /** Where the parts go. */
      readonly routing: CompiledRouting;
    }
  | {
      /** A sink, where good parts leave the plant. */
      readonly kind: 'sink';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** The elements the sink pulls from, in connection order. */
      readonly inputIndices: readonly number[];
    }
  | {
      /** A scrap, where scrapped parts leave the plant. */
      readonly kind: 'scrap';
      /** The element id. */
      readonly id: string;
      /** The position in the plant document. */
      readonly index: number;
      /** The elements the scrap pulls from, in connection order. */
      readonly inputIndices: readonly number[];
    };

/**
 * A plant ready to run one scenario: the scenario's overrides applied, times
 * in seconds, the element graph built and the random streams assigned.
 */
export interface CompiledPlant {
  /**
   * When a replication starts on the absolute clock, in whole seconds: 0 when
   * it starts empty, the end of the saved run in the continue mode.
   */
  readonly startSec: number;
  /** When a replication ends on the absolute clock, in whole seconds: `startSec + durationSec`. */
  readonly endSec: number;
  /** How long a replication runs, in whole seconds. */
  readonly durationSec: number;
  /**
   * How long after `startSec` the warm-up ends and the indicators start, in
   * whole seconds: 0 in the shift mode, below `durationSec` in the steady
   * state (RN-SIM-008).
   */
  readonly warmupSec: number;
  /** The elements, in the order of the plant document. */
  readonly elements: readonly CompiledElement[];
  /** How many reworks each part may have (RN-SIM-006). */
  readonly reworkLimit: number;
  /**
   * The state each replication resumes in the continue mode, checked against
   * the plant (RN-SIM-007); `null` in the other modes.
   */
  readonly savedState: SavedState | null;
}
