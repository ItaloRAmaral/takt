import type { StepRun, StepSegment } from '../../modes/step-run.js';

/**
 * Advances a step run to each instant, in the order given.
 *
 * @param stepRun - The step run; its clock moves.
 * @param untilSecs - The instants, in seconds, in increasing order.
 * @returns The segment of each call.
 *
 * @example
 * const segments = advanceToEach(stepRun, [600, 1200, 3600]);
 */
export function advanceToEach(
  stepRun: StepRun,
  untilSecs: readonly number[],
): StepSegment[] {
  return untilSecs.map((untilSec) => stepRun.advanceUntil(untilSec));
}

/**
 * Steps a step run until its replication completes or deadlocks.
 *
 * @param stepRun - The step run; its clock moves to the end.
 * @returns The segment of each step, the last one not `'running'`.
 *
 * @example
 * const segments = stepToEnd(stepRun);
 */
export function stepToEnd(stepRun: StepRun): StepSegment[] {
  const segments = [stepRun.step()];

  while (segments.at(-1)?.outcome === 'running') {
    segments.push(stepRun.step());
  }

  return segments;
}
