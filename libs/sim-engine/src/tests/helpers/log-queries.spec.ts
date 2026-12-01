import { catchError } from './catch-error.js';
import type { LogEvent } from '../../replication/replication-result.js';
import {
  countUnaccountedParts,
  eventTimesSec,
  exitShare,
  exitTimesSec,
  selectDefectFlags,
  selectLogEvents,
  selectPartIds,
  selectConveyorEvents,
  selectStationEvents,
} from './log-queries.js';

const log: LogEvent[] = [
  { tSec: 10, type: 'arrive', sourceId: 'src1', partId: 1 },
  { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
  { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
  { tSec: 20, type: 'arrive', sourceId: 'src1', partId: 2 },
  { tSec: 20, type: 'lose', sourceId: 'src1', partId: 2 },
  { tSec: 30, type: 'finish', stationId: 'm1', partId: 1, defective: false },
  { tSec: 30, type: 'move', partId: 1, fromId: 'm1', toId: 'b1' },
  { tSec: 30, type: 'move', partId: 1, fromId: 'b1', toId: 'snk1' },
  { tSec: 40, type: 'arrive', sourceId: 'src1', partId: 3 },
  { tSec: 40, type: 'move', partId: 3, fromId: 'src1', toId: 'm1' },
  { tSec: 45, type: 'fail', stationId: 'm1' },
  { tSec: 46, type: 'fail', stationId: 'm2' },
  { tSec: 47, type: 'finish', stationId: 'm2', partId: 4, defective: true },
  { tSec: 48, type: 'repair', stationId: 'm1' },
  { tSec: 49, type: 'conveyorStop', conveyorId: 'cv1' },
  { tSec: 50, type: 'move', partId: 3, fromId: 'm1', toId: 'snk2' },
  { tSec: 50, type: 'conveyorStart', conveyorId: 'cv1' },
  { tSec: 52, type: 'finish', stationId: 'm2', partId: 5, defective: false },
  { tSec: 55, type: 'conveyorStop', conveyorId: 'cv2' },
];

describe('log queries', () => {
  it('exitTimesSec gives the times of the moves into the sinks, in order', () => {
    const times = exitTimesSec(log, ['snk1', 'snk2']);

    expect(times).toEqual([30, 50]);
  });

  it('exitShare gives the share of the exits that went to one exit', () => {
    const share = exitShare(log, 'snk2', ['snk1', 'snk2']);

    expect(share).toBe(0.5);
  });

  it('exitTimesSec leaves out the moves into other elements', () => {
    const times = exitTimesSec(log, ['b1']);

    expect(times).toEqual([30]);
  });

  it('selectLogEvents keeps the events of one type, in order', () => {
    const events = selectLogEvents(log, 'start');

    expect(events).toEqual([
      { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
    ]);
  });

  it('selectPartIds gives the parts of the events of one type, in order', () => {
    const partIds = selectPartIds(log, 'arrive');

    expect(partIds).toEqual([1, 2, 3]);
  });

  it('selectStationEvents keeps the events of one station, in order', () => {
    const events = selectStationEvents(log, 'm1');

    expect(events).toEqual([
      { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
      {
        tSec: 30,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 45, type: 'fail', stationId: 'm1' },
      { tSec: 48, type: 'repair', stationId: 'm1' },
    ]);
  });

  it('eventTimesSec gives the times of one type of event of one station, in order', () => {
    const times = eventTimesSec(log, 'fail', 'm1');

    expect(times).toEqual([45]);
  });

  it('selectDefectFlags gives whether the first finishes of a station were defective', () => {
    const flags = selectDefectFlags(log, 'm2', 2);

    expect(flags).toEqual([true, false]);
  });

  it('selectDefectFlags keeps only the first finishes asked for', () => {
    const flags = selectDefectFlags(log, 'm2', 1);

    expect(flags).toEqual([true]);
  });

  it('selectDefectFlags throws when the station finished fewer parts than asked', () => {
    const error = catchError(() => selectDefectFlags(log, 'm2', 3));

    expect(error).toBeInstanceOf(Error);
  });

  it('selectConveyorEvents keeps the stops and starts of one conveyor, in order', () => {
    const events = selectConveyorEvents(log, 'cv1');

    expect(events).toEqual([
      { tSec: 49, type: 'conveyorStop', conveyorId: 'cv1' },
      { tSec: 50, type: 'conveyorStart', conveyorId: 'cv1' },
    ]);
  });

  it('countUnaccountedParts is 0 when arrivals equal lost, exits and parts inside', () => {
    const count = countUnaccountedParts(log, ['snk1', 'snk2'], 0);

    expect(count).toBe(0);
  });

  it('countUnaccountedParts counts the arrivals that are neither lost, out nor inside', () => {
    const count = countUnaccountedParts(log, ['snk1'], 0);

    expect(count).toBe(1);
  });

  it('a query of a replication that ran without a log throws', () => {
    const error = catchError(() => exitTimesSec(null, ['snk1']));

    expect(error).toBeInstanceOf(Error);
  });
});
