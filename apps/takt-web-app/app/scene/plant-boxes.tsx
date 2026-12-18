import type { Plant } from '@takt/plant-schema';
import { BOX_HEIGHT, boxPosition } from './box-position.js';

/** The share of its cells a box covers, so neighbouring boxes do not touch. */
const BOX_FOOTPRINT_RATIO = 0.9;

/** Draws one box per element of the plant, named after the element id. */
export function PlantBoxes({ plant }: { plant: Plant }) {
  return plant.elements.map((element) => (
    <mesh key={element.id} name={element.id} position={boxPosition(element)}>
      <boxGeometry
        args={[
          element.size[0] * BOX_FOOTPRINT_RATIO,
          BOX_HEIGHT,
          element.size[1] * BOX_FOOTPRINT_RATIO,
        ]}
      />
      <meshStandardMaterial color="#94a3b8" />
    </mesh>
  ));
}
