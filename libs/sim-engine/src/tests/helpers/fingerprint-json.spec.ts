import { fingerprintJson } from './fingerprint-json.js';

describe('fingerprintJson', () => {
  it.each([
    {
      label: 'keys in order',
      value: { a: { c: 'x', d: [1, { e: 3, f: 2 }] }, b: 1 },
      fingerprint: '9c42b21fdca84fd1',
    },
    {
      label: 'keys in another order at every level',
      value: { b: 1, a: { d: [1, { f: 2, e: 3 }], c: 'x' } },
      fingerprint: '9c42b21fdca84fd1',
    },
    {
      label: 'one number changed',
      value: { a: { c: 'x', d: [1, { e: 3, f: 2.5 }] }, b: 1 },
      fingerprint: 'e3e03acb6e31258c',
    },
  ])(
    'hashes the JSON with sorted keys with 64-bit FNV-1a: $label',
    ({ value, fingerprint }) => {
      const result = fingerprintJson(value);

      expect(result).toBe(fingerprint);
    },
  );
});
