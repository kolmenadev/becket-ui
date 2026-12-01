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
      </div>,
    );
    expect(
      getComputedStyle(page.getByLabelText('LTR island in RTL page').element()).backgroundPositionX,
    ).toMatch(/100%|right/);
    expect(getComputedStyle(page.getByLabelText('Own dir').element()).backgroundPositionX).toMatch(
      /100%|right/,
    );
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
});
