import { PLANT_LIMITS } from '@takt/plant-schema/limits';

describe('limits path', () => {
  it('exports PLANT_LIMITS', () => {
    const elementCount = PLANT_LIMITS.elementCount;

    expect(elementCount).toBe(500);
  });
});
