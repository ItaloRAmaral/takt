import { Canvas } from '@react-three/fiber';
import type { Plant } from '@takt/plant-schema';
import { PlantBoxes } from './plant-boxes.js';

/**
 * Draws the plant from a fixed camera above and in front of its grid, looking
 * at its center.
 */
export function PlantScene({ plant }: { plant: Plant }) {
  const { cols, rows } = plant.grid;
  const center = [cols / 2, 0, rows / 2] as const;

  return (
    <Canvas
      camera={{ position: [cols / 2, cols * 0.6, rows * 1.5], fov: 50 }}
      onCreated={({ camera }) => {
        camera.lookAt(...center);
      }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[cols, cols, rows]} intensity={1.2} />
      <PlantBoxes plant={plant} />
    </Canvas>
  );
}
