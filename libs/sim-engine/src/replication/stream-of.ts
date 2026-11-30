import type { CompiledElement } from '../model/compiled-plant.js';
import type { RandomStream } from '../rng/mrg32k3a.js';

/**
 * Reads the random stream of an element from a map of streams.
 *
 * @param streams - The streams, by element index.
 * @param element - The element.
 * @returns Its stream.
 * @throws {Error} Without a code, a defect of the engine: an element whose
 *   stream was not created.
 *
 * @example
 * const stream = streamOf(run.defectStreams, station);
 */
export function streamOf(
  streams: ReadonlyMap<number, RandomStream>,
  element: CompiledElement,
): RandomStream {
  const stream = streams.get(element.index);

  if (stream === undefined) {
    throw new Error(`The element ${element.id} has no stream here.`);
  }

  return stream;
}
