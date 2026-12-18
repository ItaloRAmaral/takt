import { expect, test } from '@playwright/test';

test('the CI browser has WebGL2', async ({ page }) => {
  await page.goto('/');

  const hasWebGl2 = await page
    .locator('canvas')
    .evaluate(
      (canvas: HTMLCanvasElement) => canvas.getContext('webgl2') !== null,
    );

  expect(hasWebGl2).toBe(true);
});
