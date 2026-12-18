import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AppProviders } from '../app-providers.js';
import { DEMO_RUN_RESULT } from '../tests/helpers/demo-run-result.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { RunPanel } from './run-panel.js';

describe('RunPanel', () => {
  it.each([
    {
      mode: 'shift',
      question:
        'Modo turno: desempenho deste turno, incluindo o enchimento da linha.',
    },
    {
      mode: 'steadyState',
      question: 'Modo regime estável: a capacidade de longo prazo da linha.',
    },
    {
      mode: 'continue',
      question: 'Modo continuar: um turno que já começa com peças.',
    },
  ] as const)(
    'RN-SIM-012: the result shows its mode and the question it answers ($mode)',
    async ({ mode, question }) => {
      const store = makeAppStore();
      store.getState().runFinished({ ...DEMO_RUN_RESULT, mode });
      const client = { run: vi.fn() };

      await render(
        <AppProviders store={store}>
          <RunPanel client={client} />
        </AppProviders>,
      );

      await expect.element(page.getByText(question)).toBeVisible();
    },
  );

  it('UC-SIM-005: the result shows the throughput, the average WIP and the parts in the line', async () => {
    const store = makeAppStore();
    store.getState().runFinished(DEMO_RUN_RESULT);
    const client = { run: vi.fn() };

    await render(
      <AppProviders store={store}>
        <RunPanel client={client} />
      </AppProviders>,
    );

    await expect
      .element(page.getByText('Vazão', { exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByText('WIP médio', { exact: true }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole('heading', {
          name: 'Peças na linha no fim da primeira replicação',
        }),
      )
      .toBeVisible();
  });

  it('UC-SIM-005: running marks the run button as unavailable', async () => {
    const user = userEvent.setup();
    const client = { run: vi.fn(() => new Promise<never>(() => undefined)) };
    await render(
      <AppProviders store={makeAppStore()}>
        <RunPanel client={client} />
      </AppProviders>,
    );

    await user.click(page.getByRole('button', { name: 'Rodar' }));

    await expect
      .element(page.getByRole('button', { name: 'Rodar' }))
      .toHaveAttribute('aria-disabled', 'true');
  });

  it('UC-SIM-005: pressing the run button while running starts no second run', async () => {
    const user = userEvent.setup();
    const client = { run: vi.fn(() => new Promise<never>(() => undefined)) };
    await render(
      <AppProviders store={makeAppStore()}>
        <RunPanel client={client} />
      </AppProviders>,
    );
    await user.tab();
    await user.keyboard('{Enter}');

    await user.keyboard('{Enter}');

    expect(client.run).toHaveBeenCalledTimes(1);
  });

  it('UC-SIM-005: the run button keeps the focus while running', async () => {
    const user = userEvent.setup();
    const client = { run: vi.fn(() => new Promise<never>(() => undefined)) };
    await render(
      <AppProviders store={makeAppStore()}>
        <RunPanel client={client} />
      </AppProviders>,
    );
    await user.tab();

    await user.keyboard('{Enter}');

    await expect
      .element(page.getByRole('button', { name: 'Rodar' }))
      .toHaveFocus();
  });

  it('UC-SIM-005: a finished run says so', async () => {
    const user = userEvent.setup();
    const client = { run: vi.fn().mockResolvedValue(DEMO_RUN_RESULT) };
    await render(
      <AppProviders store={makeAppStore()}>
        <RunPanel client={client} />
      </AppProviders>,
    );

    await user.click(page.getByRole('button', { name: 'Rodar' }));

    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('Simulação concluída.');
  });

  it('UC-SIM-005: a failed run shows the generic message', async () => {
    const user = userEvent.setup();
    const client = { run: vi.fn().mockRejectedValue(new Error('failure')) };
    await render(
      <AppProviders store={makeAppStore()}>
        <RunPanel client={client} />
      </AppProviders>,
    );

    await user.click(page.getByRole('button', { name: 'Rodar' }));

    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent(
        'A simulação parou por um erro inesperado. Tente de novo.',
      );
  });

  it('UC-SIM-005: after a failed run the run button is available again', async () => {
    const store = makeAppStore();
    store.getState().runFailed();
    const client = { run: vi.fn() };

    await render(
      <AppProviders store={store}>
        <RunPanel client={client} />
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('button', { name: 'Rodar' }))
      .toHaveAttribute('aria-disabled', 'false');
  });

  it('UC-SIM-005: the run button works from the keyboard', async () => {
    const user = userEvent.setup();
    const store = makeAppStore();
    const client = { run: vi.fn().mockResolvedValue(DEMO_RUN_RESULT) };
    await render(
      <AppProviders store={store}>
        <RunPanel client={client} />
      </AppProviders>,
    );
    await user.tab();

    await user.keyboard('{Enter}');

    expect(client.run).toHaveBeenCalledExactlyOnceWith(
      store.getState().plant,
      'base',
    );
  });
});
