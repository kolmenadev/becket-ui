import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Select } from './Select';

afterEach(cleanup);

describe('Select', () => {
  it('moves the chevron to the left edge under dir="rtl"', () => {
    render(
      <>
        <Select label="Fruit in LTR">
          <option>Apple</option>
        </Select>
        <div dir="rtl">
          <Select label="Fruit in RTL">
            <option>Apple</option>
          </Select>
        </div>
      </>,
    );

    const ltr = getComputedStyle(page.getByLabelText('Fruit in LTR').element());
    const rtl = getComputedStyle(page.getByLabelText('Fruit in RTL').element());
    // Browsers resolve `right <length> center` to a percentage-plus-length pair, and a bare length
    // to the left edge, so compare the first (horizontal) term.
    expect(ltr.backgroundPositionX).toMatch(/100%|right/);
    expect(rtl.backgroundPositionX).not.toMatch(/100%/);
    expect(rtl.paddingLeft).toBe(ltr.paddingRight);
    expect(rtl.paddingRight).toBe(ltr.paddingLeft);
  });

  it('follows the resolved direction of each select, not the nearest dir="rtl" ancestor', () => {
    render(
      <div dir="rtl">
        <div dir="ltr">
          <Select label="LTR island in RTL page">
            <option>Apple</option>
          </Select>
        </div>
        <Select label="Own dir" dir="ltr">
          <option>Apple</option>
        </Select>
        <div dir="auto">
          <Select label="Auto region">
            <option>Apple</option>
          </Select>
        </div>
      </div>,
    );
    expect(
      getComputedStyle(page.getByLabelText('LTR island in RTL page').element()).backgroundPositionX,
    ).toMatch(/100%|right/);
    expect(getComputedStyle(page.getByLabelText('Own dir').element()).backgroundPositionX).toMatch(
      /100%|right/,
    );
    expect(
      getComputedStyle(page.getByLabelText('Auto region').element()).backgroundPositionX,
    ).toMatch(/100%|right/);
  });

  it('moves the chevron left when the select itself carries dir="rtl"', () => {
    render(
      <Select label="Own RTL" dir="rtl">
        <option>Apple</option>
      </Select>,
    );
    expect(
      getComputedStyle(page.getByLabelText('Own RTL').element()).backgroundPositionX,
    ).not.toMatch(/100%/);
  });

  it('moves the chevron left in a nested, an auto and a <bdi> RTL region', () => {
    render(
      <>
        <div dir="rtl">
          <div dir="ltr">
            <div dir="rtl">
              <Select label="Nested">
                <option>Apple</option>
              </Select>
            </div>
          </div>
        </div>
        <div dir="auto">
          <Select label="فاكهة">
            <option>تفاح</option>
          </Select>
        </div>
        <bdi>
          <Select label="لون">
            <option>أحمر</option>
          </Select>
        </bdi>
      </>,
    );
    expect(
      ['Nested', 'فاكهة', 'لون'].map((label) =>
        getComputedStyle(page.getByLabelText(label).element()).backgroundPositionX.includes('100%'),
      ),
    ).toEqual([false, false, false]);
  });

  // as const: Select's `size` only takes these literals.
  it.each(['sm', 'md', 'lg'] as const)(
    'keeps a long value clear of the arrow at %s, on the inline end in both directions',
    (size) => {
      render(
        <>
          <Select label="LTR" size={size}>
            <option>A long fruit name that runs past the arrow</option>
          </Select>
          <div dir="rtl">
            <Select label="RTL" size={size}>
              <option>A long fruit name that runs past the arrow</option>
            </Select>
          </div>
        </>,
      );

      // style-check keep: read four times.
      const ltr = getComputedStyle(page.getByLabelText('LTR').element());
      // The arrow is drawn 12px from the end ({spacing.3}) and 10px wide (5/8 of the md font size), so
      // the end padding is the field padding plus those 22px.
      expect(Number.parseFloat(ltr.paddingRight)).toBe(Number.parseFloat(ltr.paddingLeft) + 22);
      expect(getComputedStyle(page.getByLabelText('RTL').element()).paddingLeft).toBe(
        ltr.paddingRight,
      );
      expect(getComputedStyle(page.getByLabelText('RTL').element()).paddingRight).toBe(
        ltr.paddingLeft,
      );
    },
  );
});
