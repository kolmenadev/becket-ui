import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Tag } from './Tag';

afterEach(cleanup);

// jsdom has no layout, so the truncation is measured here.
describe('Tag long text', () => {
  it.each(['ltr', 'rtl'])('ends with an ellipsis at the inline end in %s', (dir) => {
    render(
      <div dir={dir} style={{ maxWidth: '6rem' }}>
        <Tag as="button">Very-long-label-that-truncates</Tag>
      </div>,
    );

    const tag = page.getByRole('button', { name: 'Very-long-label-that-truncates' }).element();
    const text = page.getByText('Very-long-label-that-truncates').element();
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    if (dir === 'ltr') {
      expect(text.getBoundingClientRect().left).toBeCloseTo(
        tag.getBoundingClientRect().left +
          parseFloat(getComputedStyle(tag).borderLeftWidth) +
          parseFloat(getComputedStyle(tag).paddingLeft),
        0,
      );
    } else {
      expect(text.getBoundingClientRect().right).toBeCloseTo(
        tag.getBoundingClientRect().right -
          parseFloat(getComputedStyle(tag).borderRightWidth) -
          parseFloat(getComputedStyle(tag).paddingRight),
        0,
      );
    }
  });

  // The outline gradient doesn't clip at the root, so only the inner span keeps the text in.
  it('keeps a long outline gradient label inside its edge', () => {
    render(
      <div style={{ maxWidth: '6rem' }}>
        <Tag as="button" variant="outline" gradient>
          Very-long-label-that-truncates
        </Tag>
      </div>,
    );

    const tag = page.getByRole('button', { name: 'Very-long-label-that-truncates' }).element();
    const text = page.getByText('Very-long-label-that-truncates').element();
    expect(getComputedStyle(tag).overflow).toBe('visible');
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(
      tag.getBoundingClientRect().right - parseFloat(getComputedStyle(tag).borderRightWidth),
    );
  });
});

it('lets the pointer reach a link inside the outline gradient edge', () => {
  render(
    <Tag variant="outline" gradient>
      <a href="#item">Item</a>
    </Tag>,
  );

  const link = page.getByRole('link', { name: 'Item' }).element();
  const { left, top, width, height } = link.getBoundingClientRect();
  expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(link);
});

describe('Tag corners', () => {
  it('rounds to the md radius by default and is a pill with radius="full"', () => {
    render(
      <>
        <Tag as="button">Default</Tag>
        <Tag as="button" radius="full">
          Pill
        </Tag>
        <span data-testid="md token" style={{ borderRadius: 'var(--beckui--radii-md)' }} />
      </>,
    );

    expect(
      getComputedStyle(page.getByRole('button', { name: 'Default' }).element()).borderRadius,
    ).toBe(getComputedStyle(page.getByTestId('md token').element()).borderRadius);
    expect(
      getComputedStyle(page.getByRole('button', { name: 'Pill' }).element()).borderRadius,
    ).toBe('9999px');
  });
});
