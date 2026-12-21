import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import type { FinalState } from '@takt/sim-engine';
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { finalPartCounts } from './final-part-counts.js';

const DEMO_PLANT = loadDemoPlant(demoLine);
const EMPTY_LINE: FinalState = {
  parts: [],
  stations: [],
  conveyors: [],
  sources: [],
};
const LINE_WITH_PARTS: FinalState = {
  ...EMPTY_LINE,
  parts: [
    { partId: 4, elementId: 'm1', arrivalSec: 300, reworkCount: 0 },
    { partId: 2, elementId: 'b1', arrivalSec: 100, reworkCount: 0 },
    { partId: 3, elementId: 'b1', arrivalSec: 200, reworkCount: 1 },
  ],
};

describe('finalPartCounts', () => {
  it('counts the parts each element holds at the end', () => {
    const counts = finalPartCounts(DEMO_PLANT, LINE_WITH_PARTS);

    expect(counts).toContainEqual({ elementId: 'm1', partCount: 1 });
    expect(counts).toContainEqual({ elementId: 'b1', partCount: 2 });
  });

  it('lists an element without parts with zero', () => {
    const counts = finalPartCounts(DEMO_PLANT, LINE_WITH_PARTS);

    expect(counts).toContainEqual({ elementId: 'm2', partCount: 0 });
  });

  it('leaves out the sink and the scrap, in plant order', () => {
    const counts = finalPartCounts(DEMO_PLANT, EMPTY_LINE);

    expect(counts).toEqual([
      { elementId: 'src1', partCount: 0 },
      { elementId: 'm1', partCount: 0 },
      { elementId: 'b1', partCount: 0 },
      { elementId: 'm2', partCount: 0 },
      { elementId: 'b2', partCount: 0 },
      { elementId: 'm3', partCount: 0 },
      { elementId: 'b3', partCount: 0 },
      { elementId: 'm4', partCount: 0 },
      { elementId: 'b4', partCount: 0 },
      { elementId: 'm5', partCount: 0 },
    ]);
  });
});
