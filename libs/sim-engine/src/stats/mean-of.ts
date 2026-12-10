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

/** A value and how much it counts in a weighted mean. */
export interface WeightedValue {
  /** The value. */
  readonly value: number;
  /** Its weight, above 0. */
  readonly weight: number;
}

/**
 * The weighted mean Σ(value × weight) / Σ weight. When every value equals
 * the first, the mean is that value, as in {@link meanOf}.
 *
 * @param values - The values with their weights, at least one.
 * @returns The weighted mean, or the value itself when all are equal.
 * @throws {Error} Without a code, a defect of the engine: an empty list.
 *
 * @example
 * weightedMeanOf([{ value: 10, weight: 1 }, { value: 50, weight: 3 }]); // 40
 */
export function weightedMeanOf(values: readonly WeightedValue[]): number {
  const first = values[0];

  if (first === undefined) {
    throw new Error('An empty list has no weighted mean.');
  }

  if (values.every(({ value }) => value === first.value)) {
    return first.value;
  }

  let weightedSum = 0;
  let weightSum = 0;

  for (const { value, weight } of values) {
    weightedSum += value * weight;
    weightSum += weight;
  }

  return weightedSum / weightSum;
}
