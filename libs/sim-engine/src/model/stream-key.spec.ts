import { streamKeyOf } from './stream-key.js';

describe('streamKeyOf', () => {
  it.each([
    { purpose: 'interarrival', key: 'm1:interarrival' },
    { purpose: 'cycle', key: 'm1:cycle' },
    { purpose: 'defect', key: 'm1:defect' },
    { purpose: 'failure', key: 'm1:failure' },
    { purpose: 'repair', key: 'm1:repair' },
    { purpose: 'routing', key: 'm1:routing' },
  ] as const)(
    'RN-SIM-010: the $purpose stream of m1 has the key $key',
    ({ purpose, key }) => {
      const streamKey = streamKeyOf('m1', purpose);

      expect(streamKey).toBe(key);
    },
  );
});
