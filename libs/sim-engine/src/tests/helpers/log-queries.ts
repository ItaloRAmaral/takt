import type { LogEvent } from '../../replication/replication-result.js';

/**
 * The times parts left the line: the moves into one of the given sinks, in
 * log order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param sinkIds - The ids of the sinks.
 * @returns The exit times, in seconds.
 *
 * @example
 * const times = exitTimesSec(result.log, ['snk1']);
 */
export function exitTimesSec(
  log: readonly LogEvent[] | null,
  sinkIds: readonly string[],
): number[] {
  return requireLog(log)
    .filter((event) => event.type === 'move' && sinkIds.includes(event.toId))
    .map(({ tSec }) => tSec);
}

/**
 * The share of the parts that left through some exits that left through one
 * of them.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param exitId - The exit whose share is wanted.
 * @param exitIds - Every exit counted.
 * @returns The share, from 0 to 1.
 *
 * @example
 * const share = exitShare(result.log, 'snkA', ['snkA', 'snkB']);
 */
export function exitShare(
  log: readonly LogEvent[] | null,
  exitId: string,
  exitIds: readonly string[],
): number {
  return exitTimesSec(log, [exitId]).length / exitTimesSec(log, exitIds).length;
}

/**
 * The events of one type, in log order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param type - The event type to keep.
 * @returns The events of that type.
 *
 * @example
 * const starts = selectLogEvents(result.log, 'start');
 */
export function selectLogEvents<Type extends LogEvent['type']>(
  log: readonly LogEvent[] | null,
  type: Type,
): Extract<LogEvent, { type: Type }>[] {
  return requireLog(log).filter(
    (event): event is Extract<LogEvent, { type: Type }> => event.type === type,
  );
}

/**
 * The events of one station, in log order: its starts, finishes, failures
 * and repairs.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param stationId - The station id.
 * @returns The events of that station.
 *
 * @example
 * const events = selectStationEvents(result.log, 'm1');
 */
export function selectStationEvents(
  log: readonly LogEvent[] | null,
  stationId: string,
): LogEvent[] {
  return requireLog(log).filter(
    (event) => 'stationId' in event && event.stationId === stationId,
  );
}

/**
 * The stops and starts of one conveyor's belt, in log order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param conveyorId - The conveyor id.
 * @returns The events of that conveyor.
 *
 * @example
 * const events = selectConveyorEvents(result.log, 'cv1');
 */
export function selectConveyorEvents(
  log: readonly LogEvent[] | null,
  conveyorId: string,
): LogEvent[] {
  return requireLog(log).filter(
    (event) => 'conveyorId' in event && event.conveyorId === conveyorId,
  );
}

/**
 * The times of one type of event of one station, in log order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param type - The event type to keep.
 * @param stationId - The station id.
 * @returns The times, in seconds.
 *
 * @example
 * const failSec = eventTimesSec(result.log, 'fail', 'm1');
 */
export function eventTimesSec(
  log: readonly LogEvent[] | null,
  type: Extract<LogEvent, { stationId: string }>['type'],
  stationId: string,
): number[] {
  return selectLogEvents(log, type)
    .filter((event) => event.stationId === stationId)
    .map(({ tSec }) => tSec);
}

/**
 * Whether each of the first finishes of a station came out defective, in log
 * order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param stationId - The station id.
 * @param count - How many finishes to read.
 * @returns One flag per finish, `count` of them.
 * @throws {Error} When the station finished fewer than `count` parts, so a
 *   comparison never passes on two short lists.
 *
 * @example
 * const flags = selectDefectFlags(result.log, 'm1', 10);
 */
export function selectDefectFlags(
  log: readonly LogEvent[] | null,
  stationId: string,
  count: number,
): boolean[] {
  const flags = selectLogEvents(log, 'finish')
    .filter((event) => event.stationId === stationId)
    .map(({ defective }) => defective);

  if (flags.length < count) {
    throw new Error(
      `The station ${stationId} finished ${String(flags.length)} parts, fewer than ${String(count)}.`,
    );
  }

  return flags.slice(0, count);
}

/**
 * The part numbers of the events of one type, in log order.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param type - The event type to keep.
 * @returns The part numbers.
 *
 * @example
 * const lost = selectPartIds(result.log, 'lose');
 */
export function selectPartIds(
  log: readonly LogEvent[] | null,
  type: Extract<LogEvent, { partId: number }>['type'],
): number[] {
  return selectLogEvents(log, type).map(({ partId }) => partId);
}

/**
 * How many arrived parts are neither lost, out of the line nor still
 * inside: 0 when every part is accounted for.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param sinkIds - The ids of the sinks.
 * @param insideCount - How many parts the final state lists.
 * @returns Arrivals minus lost parts, exits and parts inside.
 *
 * @example
 * const count = countUnaccountedParts(log, ['snk1'], result.finalState.parts.length);
 */
export function countUnaccountedParts(
  log: readonly LogEvent[] | null,
  sinkIds: readonly string[],
  insideCount: number,
): number {
  return (
    selectLogEvents(log, 'arrive').length -
    selectLogEvents(log, 'lose').length -
    exitTimesSec(log, sinkIds).length -
    insideCount
  );
}

function requireLog(log: readonly LogEvent[] | null): readonly LogEvent[] {
  if (log === null) {
    throw new Error('The replication ran without a log; pass recordLog: true.');
  }

  return log;
}
