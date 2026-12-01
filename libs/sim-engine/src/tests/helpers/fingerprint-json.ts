import { fnv1a64 } from '../../rng/stream-index.js';

/**
 * Fingerprints a JSON value: the 64-bit FNV-1a hash of its JSON with the
 * keys sorted at every level, so the order in which keys were written does
 * not change it.
 *
 * @param value - A JSON value whose strings are ASCII.
 * @returns The hash as 16 hexadecimal digits.
 * @throws {RangeError} When a string has a character outside ASCII.
 *
 * @example
 * fingerprintJson({ b: 1, a: 2 }) === fingerprintJson({ a: 2, b: 1 }); // true
 */
export function fingerprintJson(value: unknown): string {
  return fnv1a64(JSON.stringify(value, sortKeys))
    .toString(16)
    .padStart(16, '0');
}

function sortKeys(key: string, value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1)),
  );
}
