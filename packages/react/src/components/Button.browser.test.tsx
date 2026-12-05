import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';

afterEach(cleanup);

describe('Button width', () => {
  it('sizes to its label instead of the 12.5rem field width', () => {
    render(<Button>Save</Button>);

    const { width } = page.getByRole('button', { name: 'Save' }).element().getBoundingClientRect();

    // 12.5rem is the `field` size the Button used to take.
    expect(width).toBeLessThan(12.5 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  });

  it('fills its container with fullWidth', () => {
    render(
      <div style={{ width: '480px' }}>
        <Button fullWidth>Save</Button>
      </div>,
    );

    const { width } = page.getByRole('button', { name: 'Save' }).element().getBoundingClientRect();

    expect(width).toBe(480);
  });

  it('keeps the 24px minimum target on a one-character button', () => {
    render(<Button aria-label="Close">×</Button>);

    const { width, height } = page.getByRole('button', { name: 'Close' }).element().getBoundingClientRect();

    expect(width).toBeGreaterThanOrEqual(24);
    expect(height).toBeGreaterThanOrEqual(24);
  });
});
