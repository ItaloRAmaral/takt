import type { MeanSeriesSlice } from '../stats/mean-series.js';
import type { WarmupCuts } from '../stats/warmup-cuts.js';

/**
 * The warm-up suggested for a steady-state scenario from its pilot
 * replications (UC-SIM-003, RN-SIM-009), with what reproduces it
 * (RN-SIM-001).
 */
export interface WarmupSuggestion {
  /** The engine version that produced the suggestion. */
  readonly engineVersion: string;
  /** The random number generator. */
  readonly rng: 'MRG32k3a';
  /** The scenario the suggestion is for. */
  readonly scenarioId: string;
  /** The scenario's seed. */
  readonly seed: number;
  /** The replication numbers of the pilots. */
  readonly pilotReplications: readonly number[];
  /** How many times the pilots ran, from 1 to 10. */
  readonly attemptCount: number;
  /** How long the pilots of the last attempt ran, in seconds. */
  readonly pilotDurationSec: number;
  /**
   * The largest valid cut, in minutes; `null` when the last attempt still
   * had an invalid cut.
   */
  readonly warmupMin: number | null;
  /** The cut of each indicator in the last attempt. */
  readonly cuts: WarmupCuts;
  /** The mean series of the pilots of the last attempt. */
  readonly series: readonly MeanSeriesSlice[];
}
