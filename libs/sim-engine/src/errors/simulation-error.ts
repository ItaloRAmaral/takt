import type { SimulationLimit } from '../replication/run-options.js';

/**
 * Codes of the expected errors the engine throws.
 *
 * - `SIMULATION_LIMIT_EXCEEDED`: a run passed a safety limit.
 * - `INVALID_PLANT`: the plant or the scenario cannot run.
 * - `PLANT_DEADLOCK`: the line locked up in some replication (RN-SIM-017).
 */
export type SimulationErrorCode =
  'SIMULATION_LIMIT_EXCEEDED' | 'INVALID_PLANT' | 'PLANT_DEADLOCK';

/**
 * Why a plant cannot run, found only when the engine prepares it:
 *
 * - `EMPTY_TRUNCATION`: a truncated normal holds no probability in double
 *   precision.
 * - `STREAM_COLLISION`: two random streams of the run share a stream number.
 * - `MISSING_WARMUP`: a steady state without a warm-up (RN-SIM-007).
 * - `INVALID_WARMUP`: a warm-up that, in whole seconds, reaches the duration
 *   (RN-SIM-007).
 * - `MISSING_SAVED_STATE`: the continue mode without a saved state.
 * - `SAVED_STATE_ENGINE_CHANGED`: a state saved by another engine version.
 * - `SAVED_STATE_PLANT_CHANGED`: a state saved from another plant structure.
 * - `SAVED_STATE_SEED_CHANGED`: a scenario seed other than the saved one.
 * - `SAVED_STATE_TOO_FEW_REPLICATIONS`: more replications than were saved.
 * - `SAVED_STATE_OVER_CAPACITY`: a source queue or buffer below the parts it
 *   saved.
 * - `SAVED_STATE_CONVEYOR_CHANGED`: a conveyor holding parts with a new
 *   length, speed or capacity.
 * - `SAVED_STATE_REPAIR_REMOVED`: a station under repair whose failure the
 *   scenario removes.
 */
export type RunIssueCode =
  | 'EMPTY_TRUNCATION'
  | 'STREAM_COLLISION'
  | 'MISSING_WARMUP'
  | 'INVALID_WARMUP'
  | 'MISSING_SAVED_STATE'
  | 'SAVED_STATE_ENGINE_CHANGED'
  | 'SAVED_STATE_PLANT_CHANGED'
  | 'SAVED_STATE_SEED_CHANGED'
  | 'SAVED_STATE_TOO_FEW_REPLICATIONS'
  | 'SAVED_STATE_OVER_CAPACITY'
  | 'SAVED_STATE_CONVEYOR_CHANGED'
  | 'SAVED_STATE_REPAIR_REMOVED';

/**
 * One reason a plant cannot run, in the shape of the plant problems
 * (`{ elementId?, path, code }`), so the page shows both the same way.
 */
export interface RunIssue {
  /** The element the problem belongs to. */
  readonly elementId?: string;
  /** Keys and indices from the plant root to the field; empty for the plant. */
  readonly path: readonly (string | number)[];
  /** Why the plant cannot run. */
  readonly code: RunIssueCode;
}

/** What each error code carries for the caller, besides the code. */
export interface SimulationErrorDetails {
  /**
   * Which safety limit the call passed and in which replication, to run it
   * again; `null` for the limits checked before any replication runs: the
   * elements, the duration and the slices.
   */
  readonly SIMULATION_LIMIT_EXCEEDED: {
    readonly limit: SimulationLimit;
    readonly replication: number | null;
  };
  /** Every reason the plant cannot run. */
  readonly INVALID_PLANT: { readonly issues: readonly RunIssue[] };
  /**
   * How many of the replications locked up, and the cycle and instant of the
   * first one to lock up, the lowest replication number (RN-SIM-017).
   */
  readonly PLANT_DEADLOCK: {
    readonly deadlockedCount: number;
    readonly replicationCount: number;
    readonly first: {
      readonly replication: number;
      readonly tSec: number;
      readonly elementIds: readonly string[];
    };
  };
}

/**
 * Expected error of the engine. Callers identify it by `code`, never by the
 * message, and read `details` in the shape declared for that code.
 *
 * @example
 * throw new SimulationError('SIMULATION_LIMIT_EXCEEDED', { limit: 'eventCount', replication: 3 }, 'too many events');
 */
export class SimulationError<
  C extends SimulationErrorCode = SimulationErrorCode,
> extends Error {
  /** Always `SimulationError`, so logs and stack traces name the class. */
  override readonly name = 'SimulationError';

  /** What went wrong, as a stable code for callers and the interface. */
  readonly code: C;

  /** What the caller needs to explain the error, by code. */
  readonly details: SimulationErrorDetails[C];

  /**
   * @param code - The error code.
   * @param details - The details declared for that code.
   * @param message - Description for the log; never shown to the user.
   */
  constructor(code: C, details: SimulationErrorDetails[C], message: string) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

/**
 * Any expected error of the engine, as a union by code, so that checking
 * `code` narrows `details`.
 */
export type AnySimulationError = {
  [C in SimulationErrorCode]: SimulationError<C>;
}[SimulationErrorCode];

/**
 * Tells an expected error of the engine from anything else a call threw.
 *
 * @param error - What the call threw.
 * @returns Whether it is a `SimulationError`, typed as the union by code.
 *
 * @example
 * if (isSimulationError(error) && error.code === 'PLANT_DEADLOCK') {
 *   postMessage({ code: error.code, details: error.details });
 * }
 */
export function isSimulationError(error: unknown): error is AnySimulationError {
  return error instanceof SimulationError;
}
