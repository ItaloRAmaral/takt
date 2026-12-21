/** How tall each box is, in grid cells. */
export const BOX_HEIGHT = 1;

/**
 * Places an element's box at the center of the cells it occupies, one grid
 * cell per scene unit, with columns along x and rows along z. Ignores the
 * rotation: every element is drawn unrotated.
 *
 * @param element - Where the element is and how many cells it spans.
 * @returns The box center as `[x, y, z]`.
 */
export function boxPosition(element: {
  readonly pos: readonly [number, number];
  readonly size: readonly [number, number];
}): readonly [number, number, number] {
  const [column, row] = element.pos;
  const [columnCount, rowCount] = element.size;

  return [column + columnCount / 2, BOX_HEIGHT / 2, row + rowCount / 2];
}
