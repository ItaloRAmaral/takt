import { findDeadlockCycle } from './deadlock.js';

describe('findDeadlockCycle', () => {
  it.each([
    {
      label: 'two elements waiting on each other',
      waitsOn: [[1], [0]],
      cycle: [0, 1],
    },
    {
      label: 'an element that only feeds a cycle',
      waitsOn: [[1], [2], [1]],
      cycle: [1, 2],
    },
    {
      label: 'a shortest queue with a way out',
      waitsOn: [[1, 2], [0], null],
      cycle: [],
    },
    { label: 'nothing stuck', waitsOn: [null, null], cycle: [] },
    {
      label: 'a chain into an element that can move',
      waitsOn: [[1], [2], null],
      cycle: [],
    },
    {
      label: 'a cycle of three',
      waitsOn: [null, [2], [3], [1]],
      cycle: [1, 2, 3],
    },
  ])('RN-SIM-017: $label gives the cycle $cycle', ({ waitsOn, cycle }) => {
    const found = findDeadlockCycle(waitsOn);

    expect(found).toEqual(cycle);
  });
});
