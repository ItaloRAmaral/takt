import { expect, test } from '@playwright/test';
import { EXPECTED_DEMO_RUN } from './expected-demo-run.js';

test.use({ locale: 'pt-BR' });

test('RN-SIM-001: the production build runs the demo plant to the same indicators as Node', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Rodar' }).click();

  await expect(page.getByText('Simulação concluída.')).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    page.locator('dl > div').filter({ hasText: 'Vazão' }).locator('data'),
  ).toHaveAttribute('value', String(EXPECTED_DEMO_RUN.throughputPerHourMean));
  await expect(
    page.locator('dl > div').filter({ hasText: 'WIP médio' }).locator('data'),
  ).toHaveAttribute('value', String(EXPECTED_DEMO_RUN.wipAverageMean));
});
