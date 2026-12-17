import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { UnexpectedErrorPage } from './unexpected-error-page.js';

describe('UnexpectedErrorPage', () => {
  it('UC-SIM-005: an unexpected error shows a message in both languages, with no message key', async () => {
    await render(<UnexpectedErrorPage />);

    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toHaveTextContent('Algo deu errado. Something went wrong.');
  });
});
