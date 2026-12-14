/** What a random stream of an element draws (RN-SIM-010). */
export type StreamPurpose =
  'interarrival' | 'cycle' | 'defect' | 'failure' | 'repair' | 'routing';

/**
 * The key of an element's random stream for one purpose, from which its
 * stream number is hashed with the seed and under which a saved state keeps
 * its position.
 *
 * @param elementId - The element id.
 * @param purpose - What the stream draws.
 * @returns The key, `<id>:<purpose>`.
 *
 * @example
 * streamKeyOf('m1', 'cycle'); // 'm1:cycle'
 */
export function streamKeyOf(elementId: string, purpose: StreamPurpose): string {
  return `${elementId}:${purpose}`;
}
