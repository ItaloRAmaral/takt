import { boxPosition } from './box-position.js';

describe('boxPosition', () => {
  it('places a one-cell element at the center of its cell', () => {
    const element = { pos: [2, 4], size: [1, 1] } as const;

    const position = boxPosition(element);

    expect(position).toEqual([2.5, 0.5, 4.5]);
  });

  it('places a larger element at the center of its cells', () => {
    const element = { pos: [3, 1], size: [4, 2] } as const;

    const position = boxPosition(element);

    expect(position).toEqual([5, 0.5, 2]);
  });
});
