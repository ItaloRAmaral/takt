import { chooseInput } from './choose-input.js';

describe('chooseInput', () => {
  it.each([
    { inputIndices: [0, 1], availableSinceSec: [20, 10], chosen: 1 },
    { inputIndices: [0, 1], availableSinceSec: [10, 10], chosen: 0 },
    { inputIndices: [1, 0], availableSinceSec: [10, 10], chosen: 1 },
    {
      inputIndices: [0, 1],
      availableSinceSec: [Infinity, Infinity],
      chosen: -1,
    },
  ])(
    'RN-SIM-014: a station chooses the input whose part has waited longest: inputs $inputIndices available since $availableSinceSec give $chosen',
    ({ inputIndices, availableSinceSec, chosen }) => {
      const result = chooseInput(
        inputIndices,
        availableSinceSec,
        () => false,
        () => true,
      );

      expect(result).toBe(chosen);
    },
  );

  it('RN-SIM-019: an input whose part does not go to the element is skipped', () => {
    const result = chooseInput(
      [0, 1],
      [10, 20],
      () => false,
      (index) => index === 1,
    );

    expect(result).toBe(1);
  });

  it.each([
    { reworked: [1], chosen: 1 },
    { reworked: [0, 1], chosen: 0 },
    { reworked: [], chosen: 0 },
  ])(
    'RN-SIM-018: on a tie, a reworked part among inputs $reworked comes first, then connection order: $chosen',
    ({ reworked, chosen }) => {
      const result = chooseInput(
        [0, 1],
        [10, 10],
        (index) => reworked.includes(index),
        () => true,
      );

      expect(result).toBe(chosen);
    },
  );

  it('RN-SIM-018: a reworked part does not pass a part that has waited longer', () => {
    const result = chooseInput(
      [0, 1],
      [5, 10],
      (index) => index === 1,
      () => true,
    );

    expect(result).toBe(0);
  });
});
