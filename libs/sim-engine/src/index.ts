export {
  SimulationError,
  isSimulationError,
} from './errors/simulation-error.js';
export type {
  AnySimulationError,
  RunIssue,
  RunIssueCode,
  SimulationErrorCode,
  SimulationErrorDetails,
} from './errors/simulation-error.js';
export { run } from './modes/run.js';
export type {
  OeeEstimates,
  RunIndicators,
  RunReplication,
  RunResult,
  RunSeriesSlice,
  RunWarning,
  SourceEstimates,
  StationEstimates,
} from './modes/run-result.js';
export { startStepRun } from './modes/step-run.js';
export type { StepRun, StepRunOptions, StepSegment } from './modes/step-run.js';
export { suggestWarmup } from './modes/suggest-warmup.js';
export { SHIFT_WIP_DEFICIT_WARNING_RATIO } from './modes/transient-warning.js';
export type { WarmupSuggestion } from './modes/warmup-suggestion.js';
export type {
  FinalConveyor,
  FinalSource,
  FinalState,
  FinalStation,
  LogEvent,
  PartInLine,
  ReplicationIndicators,
  SourceIndicators,
  StationIndicators,
  StationStatus,
} from './replication/replication-result.js';
export type {
  SavedElement,
  SavedEvent,
  SavedPart,
  SavedReplication,
  SavedState,
  SavedStream,
  SavedStructure,
  SavedTimeWeightedValue,
} from './replication/saved-state.js';
export { DEFAULT_SIMULATION_LIMITS } from './replication/run-options.js';
export type {
  RunOptions,
  SimulationLimit,
  SimulationLimits,
} from './replication/run-options.js';
export type { BottleneckSummary } from './stats/bottleneck-summary.js';
export type { Estimate } from './stats/estimate.js';
export type { MeanSeriesSlice } from './stats/mean-series.js';
export type { StationOee } from './stats/oee.js';
export type { SeriesSlice } from './stats/series.js';
export type { IndicatorCut, WarmupCuts } from './stats/warmup-cuts.js';
export { ENGINE_VERSION } from './version.js';
