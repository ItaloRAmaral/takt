import { expect, test } from '@playwright/test';

test.use({ locale: 'en-GB' });

test('UC-I18-001: opens in the browser language', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Run' })).toBeVisible();
});

test('UC-I18-001: switches the language without reloading', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Run' }).click();
  await page.getByText('Simulation finished.').waitFor({ timeout: 20_000 });

  await page
    .getByRole('combobox', { name: 'Language' })
    .selectOption('Português');

  await expect(
    page.getByText(
      'Modo turno: desempenho deste turno, incluindo o enchimento da linha.',
    ),
  ).toBeVisible();
});

test('UC-I18-001: opens in the chosen language on the next visit', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('combobox', { name: 'Language' })
    .selectOption('Português');

  await page.reload();

  await expect(page.getByRole('combobox', { name: 'Idioma' })).toBeVisible();
});
