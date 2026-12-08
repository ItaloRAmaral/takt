import { fullPlant } from '../tests/helpers/test-plants.js';
import { describeStructure } from './describe-structure.js';

describe('describeStructure', () => {
  it('RN-SIM-007: the structure of a plant is its elements and its connections in document order', () => {
    const structure = describeStructure(fullPlant);

    expect(structure).toStrictEqual({
      elements: [
        { id: 'src1', type: 'production.source' },
        { id: 'm1', type: 'production.station' },
        { id: 'rw1', type: 'production.station' },
        { id: 'cv1', type: 'production.conveyor' },
        { id: 'd1', type: 'production.buffer' },
        { id: 'm2', type: 'production.station' },
        { id: 'm3', type: 'production.station' },
        { id: 'snk1', type: 'production.sink' },
        { id: 'scr1', type: 'production.scrap' },
      ],
      connections: [
        { from: 'src1', to: 'm1' },
        { from: 'm1', to: 'cv1' },
        { from: 'm1', to: 'rw1' },
        { from: 'm1', to: 'scr1' },
        { from: 'rw1', to: 'cv1' },
        { from: 'cv1', to: 'd1' },
        { from: 'd1', to: 'm2' },
        { from: 'd1', to: 'm3' },
        { from: 'm2', to: 'snk1' },
        { from: 'm3', to: 'snk1' },
      ],
    });
  });
});
