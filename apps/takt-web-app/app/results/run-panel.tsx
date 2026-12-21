import type { Plant } from '@takt/plant-schema';
import type { RunResult } from '@takt/sim-engine';
import { useTranslations } from 'use-intl';
import { runScenario } from '../simulation/run-scenario.js';
import type { SimulationClient } from '../simulation/simulation-client.js';
import { useAppStore, useAppStoreApi } from '../store/app-store-context.js';
import { FinalPartCountList } from './final-part-count-list.js';
import { finalPartCounts } from './final-part-counts.js';
import { IndicatorValue } from './indicator-value.js';

const SCENARIO_ID = 'base';

/**
 * Runs the base scenario of the plant and shows where the run is and, when it
 * ends, its mode and question, its throughput and average WIP, and the parts
 * in the line.
 */
export function RunPanel({ client }: { client: SimulationClient }) {
  const t = useTranslations('run');
  const store = useAppStoreApi();
  const plant = useAppStore((state) => state.plant);
  const run = useAppStore((state) => state.run);
  const running = run.status === 'running';

  return (
    <section className="flex flex-col gap-4">
      <button
        type="button"
        className="self-start rounded bg-slate-800 px-4 py-2 text-white aria-disabled:opacity-50"
        aria-disabled={running}
        aria-busy={running}
        onClick={() => {
          void runScenario(store, client, SCENARIO_ID);
        }}
      >
        {t('start')}
      </button>
      <p role="status">
        {running && t('running')}
        {run.status === 'done' && t('done')}
      </p>
      {run.status === 'failed' && <p role="alert">{t('failed')}</p>}
      {run.status === 'done' && (
        <RunResultView plant={plant} result={run.result} />
      )}
    </section>
  );
}

function RunResultView({ plant, result }: { plant: Plant; result: RunResult }) {
  const t = useTranslations('run');
  const { indicators, replicationCount } = result;
  const firstReplication = result.replications.at(0);

  return (
    <>
      <p>{t('question', { mode: result.mode })}</p>
      <dl className="flex gap-8">
        <IndicatorValue
          label={t('throughput')}
          unit={t('throughputUnit')}
          estimate={indicators.throughputPerHour}
          replicationCount={replicationCount}
        />
        <IndicatorValue
          label={t('wipAverage')}
          unit={t('wipAverageUnit')}
          estimate={indicators.wipAverage}
          replicationCount={replicationCount}
        />
      </dl>
      {firstReplication && (
        <FinalPartCountList
          counts={finalPartCounts(plant, firstReplication.finalState)}
        />
      )}
    </>
  );
}
