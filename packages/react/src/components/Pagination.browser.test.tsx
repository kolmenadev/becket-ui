import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '@becket-ui/tokens/index.css';

import { Pagination } from './Pagination';

afterEach(cleanup);

describe('Pagination hover', () => {
  it.each(['dark', 'light'])(
    'underlines the hovered current page and keeps its indicator fill (%s)',
    async (theme) => {
      render(
        <div data-theme={theme}>
          <span data-testid="indicator" style={{ color: 'var(--beckui--colors-indicator)' }} />
          <Pagination page={2} pageCount={3} href={(number) => `?page=${number}`} />
        </div>,
      );
      const current = page.getByRole('link', { name: 'Page 2' });
      await userEvent.hover(current);

      await expect
        .poll(() => getComputedStyle(current.element()).textDecorationLine)
        .toBe('underline');
      expect(getComputedStyle(current.element()).backgroundColor).toBe(
        getComputedStyle(page.getByTestId('indicator').element()).color,
      );
    },
  );
});
