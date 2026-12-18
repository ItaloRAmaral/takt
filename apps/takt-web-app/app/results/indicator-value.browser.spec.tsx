import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AppProviders } from '../app-providers.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { IndicatorValue } from './indicator-value.js';

describe('IndicatorValue', () => {
  it('RN-SIM-003: shows the mean and the 95% interval', async () => {
    const estimate = { mean: 102.43, halfWidth: 1.5, count: 30 };

    await render(
      <AppProviders store={makeAppStore()}>
        <dl>
          <IndicatorValue
            label="Vazão"
            unit="peças/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('definition'))
      .toHaveTextContent('102,4 peças/h (IC 95%: 100,9 a 103,9)');
  });

  it('RN-SIM-003: shows only the mean without a half width', async () => {
    const estimate = { mean: 102.43, halfWidth: null, count: 1 };

    await render(
      <AppProviders store={makeAppStore()}>
        <dl>
          <IndicatorValue
            label="Vazão"
            unit="peças/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('definition'))
      .toHaveTextContent('102,4 peças/h (1 de 30 replicações)');
  });

  it('RN-SIM-003: says how many replications have a value', async () => {
    const estimate = { mean: 102.43, halfWidth: 1.5, count: 28 };

    await render(
      <AppProviders store={makeAppStore()}>
        <dl>
          <IndicatorValue
            label="Vazão"
            unit="peças/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('definition'))
      .toHaveTextContent(
        '102,4 peças/h (IC 95%: 100,9 a 103,9; 28 de 30 replicações)',
      );
  });

  it('RN-SIM-003: shows no value when no replication has one', async () => {
    const estimate = { mean: null, halfWidth: null, count: 0 };

    await render(
      <AppProviders store={makeAppStore()}>
        <dl>
          <IndicatorValue
            label="Vazão"
            unit="peças/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('definition'))
      .toHaveTextContent('sem valor (0 de 30 replicações)');
  });

  it('UC-I18-001: formats the number in the interface language', async () => {
    const estimate = { mean: 102.43, halfWidth: 1.5, count: 30 };

    await render(
      <AppProviders store={makeAppStore({ locale: 'en' })}>
        <dl>
          <IndicatorValue
            label="Throughput"
            unit="parts/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('definition'))
      .toHaveTextContent('102.4 parts/h (95% CI: 100.9 to 103.9)');
  });

  it('RN-SIM-001: exposes the exact mean as machine-readable data', async () => {
    const estimate = { mean: 102.43, halfWidth: 1.5, count: 30 };

    await render(
      <AppProviders store={makeAppStore()}>
        <dl>
          <IndicatorValue
            label="Vazão"
            unit="peças/h"
            estimate={estimate}
            replicationCount={30}
          />
        </dl>
      </AppProviders>,
    );

    await expect
      .element(page.getByText('102,4', { exact: true }))
      .toHaveAttribute('value', '102.43');
  });
});
