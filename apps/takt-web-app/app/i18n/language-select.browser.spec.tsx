import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AppProviders } from '../app-providers.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { makeLocaleStorage } from '../tests/helpers/make-locale-storage.js';
import { LanguageSelect } from './language-select.js';

describe('LanguageSelect', () => {
  it('UC-I18-001: choosing English shows the interface in English', async () => {
    const user = userEvent.setup();
    await render(
      <AppProviders store={makeAppStore()}>
        <LanguageSelect storage={makeLocaleStorage()} />
      </AppProviders>,
    );

    await user.selectOptions(
      page.getByRole('combobox', { name: 'Idioma' }),
      'English',
    );

    await expect
      .element(page.getByRole('combobox', { name: 'Language' }))
      .toBeVisible();
  });

  it('UC-I18-001: choosing a language sets the document language', async () => {
    const user = userEvent.setup();
    await render(
      <AppProviders store={makeAppStore({ locale: 'en' })}>
        <LanguageSelect storage={makeLocaleStorage()} />
      </AppProviders>,
    );

    await user.selectOptions(
      page.getByRole('combobox', { name: 'Language' }),
      'Português',
    );

    await expect.poll(() => document.documentElement.lang).toBe('pt-BR');
  });

  it('UC-I18-001: the language select works from the keyboard', async () => {
    const user = userEvent.setup();
    await render(
      <AppProviders store={makeAppStore()}>
        <LanguageSelect storage={makeLocaleStorage()} />
      </AppProviders>,
    );
    await user.tab();

    await user.keyboard('{ArrowDown}');

    await expect
      .element(page.getByRole('combobox', { name: 'Language' }))
      .toBeVisible();
  });
});
