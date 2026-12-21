import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Combobox } from './Combobox';

afterEach(cleanup);

// style-check keep: used four times.
const longCountry = { value: 'GS', label: 'South Georgia and the South Sandwich Islands' };

describe('Combobox', () => {
  // as const: Combobox's `size` only takes these literals.
  it.each(['sm', 'md', 'lg'] as const)(
    'ends a long value before the toggle at %s, in both directions',
    (size) => {
      render(
        <>
          <Combobox label="LTR" size={size} options={[longCountry]} defaultValue={longCountry} />
          <div dir="rtl">
            <Combobox label="RTL" size={size} options={[longCountry]} defaultValue={longCountry} />
          </div>
        </>,
      );

      expect(
        page.getByRole('combobox', { name: 'LTR' }).element().getBoundingClientRect().right -
          Number.parseFloat(
            getComputedStyle(page.getByRole('combobox', { name: 'LTR' }).element()).paddingRight,
          ),
      ).toBeLessThanOrEqual(
        page.getByRole('button', { name: 'Show options' }).first().element().getBoundingClientRect()
          .left,
      );
      expect(
        page.getByRole('combobox', { name: 'RTL' }).element().getBoundingClientRect().left +
          Number.parseFloat(
            getComputedStyle(page.getByRole('combobox', { name: 'RTL' }).element()).paddingLeft,
          ),
      ).toBeGreaterThanOrEqual(
        page.getByRole('button', { name: 'Show options' }).last().element().getBoundingClientRect()
          .right,
      );
    },
  );
});
