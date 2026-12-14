import type { PlantElement } from '@takt/plant-schema';
import type { EventKind } from '../events/event-queue.js';
import type { RandomStream } from '../rng/mrg32k3a.js';

/**
 * The structure of the plant a state was saved from: the id and type of
 * each element and the ends of each connection, in document order
 * (RN-SIM-007).
 */
export interface SavedStructure {
  /** The elements, in document order. */
  readonly elements: readonly {
    readonly id: string;
    readonly type: PlantElement['type'];
  }[];
  /** The connections, in document order. */
  readonly connections: readonly {
    readonly from: string;
    readonly to: string;
  }[];
}

/** The position of a random stream, under its key (`m1:cycle`). */
export interface SavedStream {
  /** The stream key, `<id>:<purpose>`. */
  readonly key: string;
  /** The generator state, from which the next draw comes. */
  readonly state: Readonly<RandomStream>;
}

/** A pending event: its kind, its element and its time. */
export interface SavedEvent {
  /** The kind of event. */
  readonly kind: EventKind;
  /** The position of its element in the plant document. */
  readonly elementIndex: number;
  /** When it happens, in seconds, at or after the end of the saved run. */
  readonly tSec: number;
}

/** A value that changes over time, with the area under it so far. */
export interface SavedTimeWeightedValue {
  /** The current value. */
  readonly value: number;
  /** When the current value started, in seconds. */
  readonly sinceSec: number;
  /** The area under the value up to `sinceSec`, in value × seconds. */
  readonly area: number;
}

/** A part in the line at the end of the saved run. */
export interface SavedPart {
  /** The part number, from 1. */
  readonly partId: number;
  /** When it arrived, in seconds. */
  readonly arrivalSec: number;
  /** When it entered the element that holds it, in seconds. */
  readonly entrySec: number;
  /** The belt reading when it entered its conveyor, in seconds; 0 elsewhere. */
  readonly entryBeltSec: number;
  /**
   * Where it goes from its element once ready: an element index, −1 for the
   * shortest queue or −2 before it decides.
   */
  readonly destination: number;
  /** How many times it was sent to rework (RN-SIM-006). */
  readonly reworkCount: number;
}

/** One element at the end of the saved run, in document order. */
export interface SavedElement {
  /** The parts it holds, in queue order. */
  readonly partIds: readonly number[];
  /** Since when its next part is ready to move, in seconds; `null` when none. */
  readonly availableSinceSec: number | null;
  /** The part whose destination it decided last; 0 for none. */
  readonly decidedPartId: number;
  /** Whether it is under repair (RN-SIM-015). */
  readonly down: boolean;
  /** The processing it still owed its part when it failed, in seconds. */
  readonly pausedRemainingSec: number;
  /** Whether its belt moves. */
  readonly beltRunning: boolean;
  /** The seconds its belt moved up to `beltSinceSec`. */
  readonly beltSec: number;
  /** Since when its belt has moved without stopping, in seconds. */
  readonly beltSinceSec: number;
  /** Whether a part may enter as far as spacing goes. */
  readonly entryOpen: boolean;
  /** The belt reading when a part last entered, in seconds. */
  readonly lastEntryBeltSec: number;
  /** The seconds of belt movement from entry to end; `null` for other elements. */
  readonly transitSec: number | null;
  /** The seconds of belt movement between entries; `null` for other elements. */
  readonly spacingSec: number | null;
  /** Its arrivals; only sources count. */
  readonly arrivalCount: number;
  /** Its lost arrivals; only sources count. */
  readonly lostCount: number;
  /** The parts it finished; only stations count. */
  readonly finishCount: number;
  /** The defective parts it finished; only stations count. */
  readonly defectCount: number;
  /** How long it has been in each state; only stations change theirs. */
  readonly statusClock: {
    readonly busy: SavedTimeWeightedValue;
    readonly blocked: SavedTimeWeightedValue;
    readonly starved: SavedTimeWeightedValue;
    readonly down: SavedTimeWeightedValue;
  };
}

/** One replication at its end, from which a continuation resumes. */
export interface SavedReplication {
  /** The position of each random stream, by key. */
  readonly streams: readonly SavedStream[];
  /** The pending events, in scheduling order. */
  readonly events: readonly SavedEvent[];
  /** Every element, in document order. */
  readonly elements: readonly SavedElement[];
  /** The parts in the line, by number. */
  readonly parts: readonly SavedPart[];
  /** The number the next part gets. */
  readonly nextPartId: number;
  /** The parts in the line over time. */
  readonly wip: SavedTimeWeightedValue;
  /** The parts that left at the sinks. */
  readonly exitCount: number;
  /** The sum of their lead times, in seconds. */
  readonly leadTimeSumSec: number;
  /** The parts that left at the scraps. */
  readonly scrapCount: number;
  /** The parts sent to rework. */
  readonly reworkCount: number;
}

/**
 * The state at the end of a run, from which the continue mode resumes each
 * replication (RN-SIM-007). Plain JSON: it crosses `postMessage` and may be
 * stored.
 */
export interface SavedState {
  /** The engine version that saved it. */
  readonly engineVersion: string;
  /** The seed of the run that saved it. */
  readonly seed: number;
  /** When the saved run ended, in seconds: where a continuation starts. */
  readonly endSec: number;
  /** The structure of the plant it was saved from. */
  readonly structure: SavedStructure;
  /** Every replication, in order. */
  readonly replications: readonly SavedReplication[];
}
