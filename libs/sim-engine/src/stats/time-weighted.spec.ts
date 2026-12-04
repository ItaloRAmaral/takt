import {
  changeTimeWeightedValue,
  createTimeWeightedValue,
  timeWeightedArea,
} from './time-weighted.js';

describe('time-weighted value', () => {
  it('the area of a value that never changes is that value times the window', () => {
    const value = createTimeWeightedValue(1);

    const area = timeWeightedArea(value, 100);

    expect(area).toBe(100);
  });

  it('a value that held for 0 s adds no area', () => {
    const value = createTimeWeightedValue(0);
    changeTimeWeightedValue(value, 10, 5);
    changeTimeWeightedValue(value, 10, 1);

    const area = timeWeightedArea(value, 20);

    expect(area).toBe(10);
  });

  it('the area sums each value times how long it held, up to the end', () => {
    const value = createTimeWeightedValue(0);
    changeTimeWeightedValue(value, 10, 2);
    changeTimeWeightedValue(value, 30, 1);

    const area = timeWeightedArea(value, 50);

    expect(area).toBe(60);
  });

  it('keeps the current value', () => {
    const value = createTimeWeightedValue(0);
    changeTimeWeightedValue(value, 10, 3);

    const current = value.value;

    expect(current).toBe(3);
  });
});
