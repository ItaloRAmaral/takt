/**
 * The engine version and the two indicator means of the base scenario of the
 * demo plant, taken from a run in Node. A new engine version fails the Node
 * test and asks to update this file.
 */
export const EXPECTED_DEMO_RUN = {
  engineVersion: '0.4.0',
  throughputPerHourMean: 62.27916666666667,
  wipAverageMean: 36.409301886591535,
} as const;
