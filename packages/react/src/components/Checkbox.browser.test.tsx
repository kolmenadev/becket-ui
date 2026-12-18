import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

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
});
