import { itemAt } from '../collections/item-at.js';
import { SHORTEST_QUEUE } from './routing.js';
import type { CompiledElement } from '../model/compiled-plant.js';
import { hasRoom } from './move-parts.js';
import { statusOf, type Run } from './run-state.js';

/**
 * Finds the elements whose parts wait on each other in a cycle that no event
 * can break (RN-SIM-017). Each stuck element lists where its available part
 * may go; an element that can still free a place on its own is `null`.
 * Stuck elements that may send their part to one that can still move are
 * set free, until nothing changes; of what is left, the elements on a cycle
 * are the deadlock, and the ones that only wait on it are not.
 *
 * @param waitsOn - For each element, the destinations of its available part
 *   when it is stuck, or `null`.
 * @returns The elements of the cycle, in increasing order; empty when there
 *   is none.
 *
 * @example
 * findDeadlockCycle([[1], [0]]); // [0, 1]
 */
export function findDeadlockCycle(
  waitsOn: readonly (readonly number[] | null)[],
): number[] {
  const stuck = waitsOn.map((targets) => targets !== null);
  const targetsOf = waitsOn.map((targets) => targets ?? []);
  let changed = true;

  while (changed) {
    changed = false;

    targetsOf.forEach((targets, index) => {
      if (
        itemAt(stuck, index) &&
        targets.some((target) => !itemAt(stuck, target))
      ) {
        stuck[index] = false;
        changed = true;
      }
    });
  }

  return stuck.flatMap((isStuck, index) =>
    isStuck && reachesItself(targetsOf, index) ? [index] : [],
  );
}

/**
 * Counts the elements of a replication that are stuck now: a station that
 * holds a finished part and is not under repair, a full buffer, or a
 * stopped conveyor without room. A cycle needs at least two, so fewer means
 * no deadlock, without building anything.
 *
 * @param run - The replication, at the end of an instant.
 * @returns How many elements are stuck.
 *
 * @example
 * if (countStuck(run) >= 2) findDeadlockCycle(describeWaits(run));
 */
export function countStuck(run: Run): number {
  let stuckCount = 0;

  for (const element of run.plant.elements) {
    if (isStuck(run, element)) {
      stuckCount += 1;
    }
  }

  return stuckCount;
}

/**
 * Lists, for each element of a replication, where its available part may go
 * when the element is stuck, for {@link findDeadlockCycle}: a station that
 * holds a finished part and is not under repair, a full buffer, or a
 * stopped conveyor without room waits on the destination of its part (every shortest-queue destination for a
 * shortest-queue rule); any other element can still free a place, so it is
 * `null`.
 *
 * @param run - The replication, at the end of an instant.
 * @returns The destinations of each stuck element, or `null`.
 *
 * @example
 * const cycle = findDeadlockCycle(describeWaits(run));
 */
export function describeWaits(run: Run): (readonly number[] | null)[] {
  return run.plant.elements.map((element) => {
    if (!isStuck(run, element)) {
      return null;
    }

    const head = itemAt(itemAt(run.partsByElement, element.index), 0);

    return destinationsOf(run, element.index, head);
  });
}

function isStuck(run: Run, element: CompiledElement): boolean {
  const heldCount = itemAt(run.partsByElement, element.index).length;

  switch (element.kind) {
    case 'station':
      return statusOf(run, element) === 'blocked';

    case 'buffer':
      return heldCount === element.capacity;

    case 'conveyor':
      return (
        itemAt(run.availableSinceSec, element.index) !== Infinity &&
        !hasRoom(run, element)
      );

    case 'source':
    case 'sink':
    case 'scrap':
      return false;
  }
}

function destinationsOf(
  run: Run,
  index: number,
  partId: number,
): readonly number[] {
  const destination = itemAt(run.destinationByPart, partId - 1);

  return destination === SHORTEST_QUEUE
    ? itemAt(run.shortestQueueTargetsByElement, index)
    : [destination];
}

function reachesItself(
  targetsOf: readonly (readonly number[])[],
  start: number,
): boolean {
  const seen = new Set<number>();
  const pending = [...itemAt(targetsOf, start)];

  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (next === start) {
      return true;
    }

    if (!seen.has(next)) {
      seen.add(next);
      pending.push(...itemAt(targetsOf, next));
    }
  }

  return false;
}
