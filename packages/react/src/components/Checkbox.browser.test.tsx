import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Checkbox } from './Checkbox';

afterEach(cleanup);

describe('Checkbox', () => {
  // as const: Checkbox's size takes only these literals.
  it.each(['sm', 'md'] as const)(
    'spaces a wrapped %s label apart and centres the box on its first line',
    (size) => {
      render(
        <div style={{ width: '12rem' }}>
          <Checkbox
            size={size}
            label="Email me product updates, security notices and the monthly digest"
          />
        </div>,
      );
      const label = screen.getByText(
        'Email me product updates, security notices and the monthly digest',
      );
      expect(parseFloat(getComputedStyle(label).lineHeight)).toBeGreaterThan(
        parseFloat(getComputedStyle(label).fontSize),
      );

      const range = document.createRange();
      range.selectNodeContents(label);
      // One rect per line of text.
      const lines = [...range.getClientRects()];
      expect(lines.length).toBeGreaterThanOrEqual(3);
      for (const [index, line] of lines.slice(1).entries()) {
        expect(line.top).toBeGreaterThanOrEqual(lines[index].bottom - 0.5);
      }

      // as: the input is clipped to 1px and always renders the drawn box after it.
      const box = (
        screen.getByRole('checkbox').nextElementSibling as Element
      ).getBoundingClientRect();
      expect(
        Math.abs(box.top + box.height / 2 - (lines[0].top + lines[0].height / 2)),
      ).toBeLessThanOrEqual(1);
    },
  );

  it('draws a danger edge on the box when invalid, in dark and light', () => {
    onTestFinished(() => document.documentElement.removeAttribute('data-theme'));
    render(
      <>
        <Checkbox label="Accept terms" invalid />
        {/* Resolves the danger token of the active theme. */}
        <span data-testid="danger" style={{ color: 'var(--beckui--colors-danger)' }} />
      </>,
    );
    for (const theme of ['dark', 'light']) {
      document.documentElement.setAttribute('data-theme', theme);
      expect(
        // as: the input is clipped to 1px and always renders the drawn box after it.
        getComputedStyle(screen.getByRole('checkbox').nextElementSibling as Element).borderTopColor,
      ).toBe(getComputedStyle(screen.getByTestId('danger')).color);
    }
  });

  it('keeps the normal edge on a required box that is not marked invalid', () => {
    render(
      <>
        <Checkbox label="Accept terms" required />
        <span data-testid="border" style={{ color: 'var(--beckui--colors-border-control)' }} />
      </>,
    );
    expect(
      // as: the input is clipped to 1px and always renders the drawn box after it.
      getComputedStyle(screen.getByRole('checkbox').nextElementSibling as Element).borderTopColor,
    ).toBe(getComputedStyle(screen.getByTestId('border')).color);
  });

  it('shows a dash on the checked fill, and reads as mixed, when the app sets indeterminate', async () => {
    onTestFinished(() => document.documentElement.removeAttribute('data-theme'));
    render(
      <>
        <Checkbox
          label="Select all"
          ref={(input) => {
            if (input) input.indeterminate = true;
          }}
        />
        {/* Resolves the fill and mark tokens of the active theme. */}
        <span
          data-testid="tokens"
          style={{
            color: 'var(--beckui--colors-text-on-indicator)',
            backgroundColor: 'var(--beckui--colors-indicator)',
          }}
        />
      </>,
    );
    await expect.element(page.getByRole('checkbox', { name: 'Select all' })).toBePartiallyChecked();

    // as: the input is clipped to 1px and always renders the drawn box after it.
    const box = screen.getByRole('checkbox').nextElementSibling as Element;
    expect(getComputedStyle(box, '::after').maskImage).toContain('M4 8h8');
    for (const theme of ['dark', 'light']) {
      document.documentElement.setAttribute('data-theme', theme);
      expect(getComputedStyle(box).backgroundColor).toBe(
        getComputedStyle(screen.getByTestId('tokens')).backgroundColor,
      );
      expect(getComputedStyle(box, '::after').backgroundColor).toBe(
        getComputedStyle(screen.getByTestId('tokens')).color,
      );
    }
  });
});
