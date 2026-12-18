import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AppProviders } from '../app-providers.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { FinalPartCountList } from './final-part-count-list.js';

describe('FinalPartCountList', () => {
  it('shows "nenhuma peça" for an element without parts', async () => {
    const counts = [{ elementId: 'm2', partCount: 0 }];

    await render(
      <AppProviders store={makeAppStore()}>
        <FinalPartCountList counts={counts} />
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('listitem'))
      .toHaveTextContent('m2: nenhuma peça');
  });

  it('shows how many parts an element holds', async () => {
    const counts = [{ elementId: 'b1', partCount: 3 }];

    await render(
      <AppProviders store={makeAppStore()}>
        <FinalPartCountList counts={counts} />
      </AppProviders>,
    );

    await expect
      .element(page.getByRole('listitem'))
      .toHaveTextContent('b1: 3 peças');
  });
});
