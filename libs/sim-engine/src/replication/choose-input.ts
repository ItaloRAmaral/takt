import { itemAt } from '../collections/item-at.js';

/**
 * Chooses where an element pulls its next part from: among its inputs whose
 * available part goes to it, the one whose part has waited longest, and on
 * a tie the first in connection order (RN-SIM-014, RN-SIM-018).
 *
 * @param inputIndices - The input elements, in connection order.
 * @param availableSinceSec - For every element, since when its next part is
 *   available, in seconds; `Infinity` when it has none.
 * @param acceptsFrom - Whether the available part of an input goes to the
 *   pulling element; asked only for inputs with a part.
 * @returns The index of the chosen element, or −1 when no input has a part
 *   for it.
 *
 * @example
 * const from = chooseInput(station.inputIndices, availableSinceSec, acceptsFrom);
 */
export function chooseInput(
  inputIndices: readonly number[],
  availableSinceSec: readonly number[],
  acceptsFrom: (fromIndex: number) => boolean,
): number {
  let chosen = -1;
  let oldestSec = Infinity;

  for (const index of inputIndices) {
    const sinceSec = itemAt(availableSinceSec, index);

    if (sinceSec < oldestSec && acceptsFrom(index)) {
      chosen = index;
      oldestSec = sinceSec;
    }
  }

  return chosen;
}
