/**
 * The steps of every timed replication of the limits measurement, the same in
 * every environment. The demo plant's 8 h was measured in Node on 15/12/2026
 * before the measurement existed; the others come from its Node runs of the
 * same day.
 */
export const expectedSteps: Readonly<Record<string, number>> = {
  demo: 8454,
  wide: 314_733,
  chain: 250_168,
  fixedLong: 75_196,
  truncatedNormalLong: 74_772,
};
