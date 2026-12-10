/**
 * The arithmetic mean of a list of numbers. When every value equals the
 * first, the mean is that value, since Σx/k of equal copies does not always
 * give the value back (three copies of 0.1 would give 0.10000000000000002).
 *
 * @param values - The numbers, at least one.
 * @returns Σx/k, or the value itself when all are equal.
 * @throws {Error} Without a code, a defect of the engine: an empty list.
 *
 * @example
 * meanOf([1, 2, 6]); // 3
 */
export function meanOf(values: readonly number[]): number {
  const first = values[0];

  if (first === undefined) {
    throw new Error('An empty list has no mean.');
  }

  if (values.every((value) => value === first)) {
    return first;
  }

  let sum = 0;

  for (const value of values) {
    sum += value;
  }

  return sum / values.length;
}
