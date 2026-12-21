import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { create } from '@react-three/test-renderer';
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { PlantBoxes } from './plant-boxes.js';

const DEMO_PLANT = loadDemoPlant(demoLine);

describe('PlantBoxes', () => {
  it('draws one box per element', async () => {
    const renderer = await create(<PlantBoxes plant={DEMO_PLANT} />);

    const graph = renderer.toGraph();

    expect(graph).toMatchObject([
      { type: 'Mesh', name: 'src1' },
      { type: 'Mesh', name: 'm1' },
      { type: 'Mesh', name: 'b1' },
      { type: 'Mesh', name: 'm2' },
      { type: 'Mesh', name: 'b2' },
      { type: 'Mesh', name: 'm3' },
      { type: 'Mesh', name: 'b3' },
      { type: 'Mesh', name: 'm4' },
      { type: 'Mesh', name: 'b4' },
      { type: 'Mesh', name: 'm5' },
      { type: 'Mesh', name: 'snk1' },
      { type: 'Mesh', name: 'scr1' },
    ]);
  });

  it('places each box on its grid cell', async () => {
    const renderer = await create(<PlantBoxes plant={DEMO_PLANT} />);

    const box = renderer.scene.findByProps({ name: 'm1' }).instance;

    expect(box.position).toMatchObject({ x: 2.5, y: 0.5, z: 4.5 });
  });
});
