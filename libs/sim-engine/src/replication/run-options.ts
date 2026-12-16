import { PLANT_LIMITS } from '@takt/plant-schema/limits';
import type { SavedState } from './saved-state.js';

/**
 * The safety limits of a call. Passing one stops it with
 * `SIMULATION_LIMIT_EXCEEDED`; a value equal to the limit is accepted.
 */
export interface SimulationLimits {
  /** The most elements a plant may have. */
  readonly elementCount: number;
  /** The longest simulated time of one replication, in seconds. */
  readonly durationSec: number;
  /**
   * The most events processed plus parts moved in one call, shared evenly
   * among its replications: each gets the floor of the limit over their
   * number.
   */
  readonly eventCount: number;
  /**
   * The most slices of 60 s in one call: replications times the slices of
   * each, a shorter last slice counting whole.
   */
  readonly sliceCount: number;
}

/**
 * The limits a call uses when it is given none, measured in Node and in
 * Chromium, Firefox and WebKit: at most about 30 s in the slowest of them
 * and about 100 MB of JSON for each of the series, the log and the parts
 * held. Elements and duration are the plant schema's limits.
 */
export const DEFAULT_SIMULATION_LIMITS: SimulationLimits = Object.freeze({
  elementCount: PLANT_LIMITS.elementCount,
  durationSec: PLANT_LIMITS.durationH * 3600,
  eventCount: 420_000,
  sliceCount: 290_000,
});

/** The name of one safety limit, as `SIMULATION_LIMIT_EXCEEDED` reports it. */
export type SimulationLimit = keyof SimulationLimits;

/** How to run, apart from the scenario the plant holds. */
export interface RunOptions {
  /** The safety limits; {@link DEFAULT_SIMULATION_LIMITS} when absent. */
  readonly limits?: SimulationLimits;
  /** Whether the run records its event log. */
  readonly recordLog: boolean;
  /**
   * The state the continue mode resumes, from an earlier run of the same
   * plant (RN-SIM-007); the other modes ignore it.
   */
  readonly savedState?: SavedState;
}

/** Run options whose safety limits are settled, as the internal steps take them. */
export type ResolvedRunOptions = RunOptions & {
  readonly limits: SimulationLimits;
};

/**
 * The share of the event limit that each replication of a call gets: the
 * floor of the limit over the replications.
 *
 * @param limits - The safety limits of the call.
 * @param replicationCount - The replications of the call, at least one.
 * @returns The most events plus moves of one replication.
 *
 * @example
 * eventShareOf(DEFAULT_SIMULATION_LIMITS, 30); // 14_000
 */
export function eventShareOf(
  limits: SimulationLimits,
  replicationCount: number,
): number {
  return Math.floor(limits.eventCount / replicationCount);
}
