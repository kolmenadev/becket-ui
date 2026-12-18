import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import '@becket-ui/tokens/index.css';

import { TextField } from './TextField';
import { Radio, RadioGroup } from './Radio';

afterEach(cleanup);

describe('Radio', () => {
  // as const: RadioGroup's size takes only these literals.
  it.each(['sm', 'md'] as const)(
    'spaces a wrapped %s label apart and centres the circle on its first line',
    (size) => {
      render(
        <div style={{ width: '12rem' }}>
          <RadioGroup size={size} legend="Updates">
            <Radio
              value="all"
              label="Email me product updates, security notices and the monthly digest"
            />
          </RadioGroup>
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

      // as: the input is clipped to 1px and always renders the drawn circle after it.
      const circle = (
        screen.getByRole('radio').nextElementSibling as Element
      ).getBoundingClientRect();
      expect(
        Math.abs(circle.top + circle.height / 2 - (lines[0].top + lines[0].height / 2)),
      ).toBeLessThanOrEqual(1);
    },
  );

  // as const: TextField and RadioGroup both take these literals.
  it.each(['sm', 'md'] as const)(
    'styles the %s legend like the Field label above it, with the same gap below',
    (size) => {
      render(
        <>
          <TextField size={size} label="Name" />
          <RadioGroup size={size} legend="Plan">
            <Radio value="free" label="Free" />
          </RadioGroup>
        </>,
      );
      const label = getComputedStyle(screen.getByText('Name'));
      expect(getComputedStyle(screen.getByText('Plan'))).toMatchObject({
        fontSize: label.fontSize,
        fontWeight: label.fontWeight,
        lineHeight: label.lineHeight,
        color: label.color,
        // Field spaces its label from the control with a flex gap; a legend sits outside the
        // fieldset's flex box, so it carries the same length as a margin.
        marginBottom: getComputedStyle(
          // as: TextField renders its input directly in the Field root.
          screen.getByRole('textbox', { name: 'Name' }).parentElement as Element,
        ).rowGap,
      });
    },
  );
});
