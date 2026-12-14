/**
 * The fingerprint of the golden run for each engine version
 * (RN-SIM-001). Entries are only ever added: a result that changes without
 * a new engine version fails the golden run test, and editing an existing
 * entry shows up in review.
 */
export const GOLDEN_RUNS: Readonly<Record<string, string>> = {
  '0.1.0': 'fe66e2251f2ace1e',
  '0.2.0': 'ae71d3bb019016fe',
  '0.3.0': '975b241e6201756b',
  '0.4.0': '2ee2c19cb598714b',
};
