import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Badge } from './Badge';
import { Tag } from './Tag';

afterEach(cleanup);

// jsdom has no layout, so the truncation is measured here.
describe('Badge long text', () => {
  it.each(['ltr', 'rtl'])('ends with an ellipsis at the inline end in %s', (dir) => {
    render(
      <div dir={dir} style={{ maxWidth: '5rem' }}>
        <Badge as="button">Notification</Badge>
      </div>,
    );

    const badge = page.getByRole('button', { name: 'Notification' }).element();
    const text = page.getByText('Notification').element();
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    if (dir === 'ltr') {
      expect(text.getBoundingClientRect().left).toBeCloseTo(
        badge.getBoundingClientRect().left +
          parseFloat(getComputedStyle(badge).borderLeftWidth) +
          parseFloat(getComputedStyle(badge).paddingLeft),
        0,
      );
    } else {
      expect(text.getBoundingClientRect().right).toBeCloseTo(
        badge.getBoundingClientRect().right -
          parseFloat(getComputedStyle(badge).borderRightWidth) -
          parseFloat(getComputedStyle(badge).paddingRight),
        0,
      );
    }
  });

  // The outline gradient doesn't clip at the root, so only the inner span keeps the text in.
  it('keeps a long outline gradient label inside its edge', () => {
    render(
      <div style={{ maxWidth: '6rem' }}>
        <Badge as="button" variant="outline" gradient>
          Very-long-label-that-truncates
        </Badge>
      </div>,
    );

    const badge = page.getByRole('button', { name: 'Very-long-label-that-truncates' }).element();
    const text = page.getByText('Very-long-label-that-truncates').element();
    expect(getComputedStyle(badge).overflow).toBe('visible');
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(
      badge.getBoundingClientRect().right - parseFloat(getComputedStyle(badge).borderRightWidth),
    );
  });
});

describe('Badge corners', () => {
  it('rounds to the md radius by default and is a pill with radius="full"', () => {
    render(
      <>
        <Badge as="button">Default</Badge>
        <Badge as="button" radius="full">
          Pill
        </Badge>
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

// innerText applies text-transform, so it reads what the user sees.
describe('Badge case', () => {
  it('shows its text in the case it is written in', () => {
    render(
      <>
        <Badge>istanbul</Badge>
        <Badge variant="outline" gradient>
          straße
        </Badge>
      </>,
    );

    expect(page.getByText('istanbul').element()).toHaveProperty('innerText', 'istanbul');
    expect(page.getByText('straße').element()).toHaveProperty('innerText', 'straße');
  });
});

describe('Badge sizes', () => {
  it('steps up from sm to lg, and matches the height of a Tag of the same size', () => {
    render(
      <>
        <Badge size="sm">Badge sm</Badge>
        <Badge size="md">Badge md</Badge>
        <Badge size="lg">Badge lg</Badge>
        <Tag size="sm">Tag sm</Tag>
        <Tag size="md">Tag md</Tag>
        <Tag size="lg">Tag lg</Tag>
      </>,
    );

    // The text sits in an inner span, so its parent is the chip.
    const heights = Object.fromEntries(
      ['Badge sm', 'Badge md', 'Badge lg', 'Tag sm', 'Tag md', 'Tag lg'].map((text) => [
        text,
        page.getByText(text).element().parentElement?.getBoundingClientRect().height ?? 0,
      ]),
    );
    expect(heights['Badge md']).toBeGreaterThan(heights['Badge sm']);
    expect(heights['Badge lg']).toBeGreaterThan(heights['Badge md']);
    expect(heights['Badge sm']).toBe(heights['Tag sm']);
    expect(heights['Badge md']).toBe(heights['Tag md']);
    expect(heights['Badge lg']).toBe(heights['Tag lg']);
  });
});
