import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Card } from './Card';
import { Dialog } from './Dialog';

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

describe('neutral Button ring', () => {
  it.each(['dark', 'light'])(
    'draws a 2px inset ring in borderControl on cards and in a dialog, at the primary Button size (%s)',
    async (theme) => {
      // Each neutral sits beside a primary: an open Dialog moves subpixel text widths for every Button in it.
      render(
        <div data-theme={theme}>
          <span data-testid="probe" style={{ color: 'var(--beckui--colors-border-control)' }} />
          <Card variant="subtle">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Card>
          <Card variant="elevated">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Card>
          <Dialog open onOpenChange={() => {}} title="Rename">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Dialog>
        </div>,
      );

      const buttons = page.getByRole('button', { name: 'Save' }).elements();

      expect(buttons).toHaveLength(6);
      for (const index of [0, 2, 4]) {
        expect(getComputedStyle(buttons[index]).boxShadow).toBe(
          // The probe resolves the token to the color getComputedStyle writes into box-shadow.
          `${getComputedStyle(page.getByTestId('probe').element()).color} 0px 0px 0px 2px inset`,
        );
        expect(buttons[index].getBoundingClientRect().width).toBe(buttons[index + 1].getBoundingClientRect().width);
        expect(buttons[index].getBoundingClientRect().height).toBe(buttons[index + 1].getBoundingClientRect().height);
      }
    },
  );

  it('keeps the inset ring under the focus outline that every variant shows', () => {
    render(
      <>
        <span data-testid="probe" style={{ color: 'var(--beckui--colors-border-control)' }} />
        <Button variant="neutral" data-focus-visible>
          Neutral
        </Button>
        <Button variant="primary" data-focus-visible>
          Primary
        </Button>
      </>,
    );

    const neutral = getComputedStyle(page.getByRole('button', { name: 'Neutral' }).element());
    const primary = getComputedStyle(page.getByRole('button', { name: 'Primary' }).element());
    expect(neutral.boxShadow).toBe(`${getComputedStyle(page.getByTestId('probe').element()).color} 0px 0px 0px 2px inset`);
    expect([neutral.outlineStyle, neutral.outlineWidth, neutral.outlineOffset, neutral.outlineColor]).toEqual([
      primary.outlineStyle,
      '2px',
      '2px',
      primary.outlineColor,
    ]);
  });
});
