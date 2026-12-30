import { composeStories } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '@becket-ui/tokens/index.css';

import { Card } from './Card';
import { Step, Steps } from './Steps';
import * as stories from './Steps.stories';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

describe('Steps', () => {
  // as const: `orientation` only takes these two names.
  it.each(['horizontal', 'vertical'] as const)(
    'draws the line after a completed step in its marker color in light (%s)',
    (orientation) => {
      render(
        <div data-theme="light">
          <Steps aria-label="Sign-up progress" orientation={orientation}>
            <Step status="complete" title="Account" />
            <Step status="current" title="Profile" />
          </Steps>
        </div>,
      );

      const step = page.getByRole('listitem').first().element();
      expect(
        getComputedStyle(step, '::after')[orientation === 'horizontal' ? 'borderTopColor' : 'borderLeftColor'],
      ).toBe(getComputedStyle(step.children[0]).backgroundColor);
    },
  );

  it('draws the current marker with a thicker ring and bold text, without changing its size', async () => {
    render(
      <Steps aria-label="Sign-up progress">
        <Step status="complete" title="Account" />
        <Step status="current" title="Profile" />
        <Step status="upcoming" title="Done" />
      </Steps>,
    );

    const [complete, current, upcoming] = page
      .getByRole('listitem')
      .elements()
      .map((step) => ({
        marker: getComputedStyle(step.children[0]),
        box: step.children[0].getBoundingClientRect(),
        title: getComputedStyle(step.children[1].children[0]),
      }));

    // Windows contrast themes and grayscale drop color; the widths and weight stay.
    expect(complete.marker.borderTopWidth).toBe('2px');
    expect(current.marker.borderTopWidth).toBe('3px');
    expect(upcoming.marker.borderTopWidth).toBe('2px');
    expect(Number(current.marker.fontWeight)).toBeGreaterThan(Number(upcoming.marker.fontWeight));
    expect(Number(current.title.fontWeight)).toBeGreaterThan(Number(upcoming.title.fontWeight));
    expect([current.box.width, current.box.height]).toEqual([
      upcoming.box.width,
      upcoming.box.height,
    ]);
  });

  it.each([
    { width: 1024, layout: 'side by side', isStacked: false, isFullWidth: false },
    { width: 320, layout: 'stacked', isStacked: true, isFullWidth: false },
    { width: 1024, layout: 'side by side', isStacked: false, isFullWidth: true },
    { width: 320, layout: 'stacked', isStacked: true, isFullWidth: true },
  ])(
    'keeps its steps whole inside a Card, fullWidth $isFullWidth, $layout at $width px',
    async ({ width, isStacked, isFullWidth }) => {
      await page.viewport(width, 768);
      render(
        <Card fullWidth={isFullWidth}>{createElement(composeStories(stories).Horizontal)}</Card>,
      );

      const list = page.getByRole('list').element();
      expect(list.clientWidth).toBeGreaterThan(0);
      expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
      expect(new Set([...list.children].map((step) => step.getBoundingClientRect().top)).size).toBe(
        isStacked ? list.children.length : 1,
      );
    },
  );

  it.each([
    { parent: 'a grid column', style: { display: 'grid', gridTemplateColumns: '1fr' } },
    { parent: 'an auto grid column', style: { display: 'grid', gridTemplateColumns: 'auto' } },
    { parent: 'a flex row', style: { display: 'flex' } },
    { parent: 'an inline flex row', style: { display: 'inline-flex' } },
    { parent: 'a parent sized to its content', style: { width: 'fit-content' } },
  ])(
    'stacks at 320px in $parent, next to a sibling and inside a wrapper, without scrolling the page',
    async ({ style }) => {
      await page.viewport(320, 568);
      render(
        <>
          <div style={style}>
            {createElement(composeStories(stories).Horizontal)}
            <span>Side</span>
          </div>
          <div style={style}>
            <div style={{ flex: 1 }}>{createElement(composeStories(stories).Horizontal)}</div>
            <span>Side</span>
          </div>
        </>,
      );

      const lists = page.getByRole('list').elements();
      expect(lists).toHaveLength(2);
      for (const list of lists) {
        expect(list.clientWidth).toBeGreaterThan(0);
        expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
        expect(
          new Set([...list.children].map((step) => step.getBoundingClientRect().top)).size,
        ).toBe(list.children.length);
      }
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
        document.documentElement.clientWidth,
      );
    },
  );

  // WCAG 1.4.10: at 320px the horizontal steps stack instead of scrolling sideways.
  // as const: each name indexes the composed stories, which takes the literal story keys.
  it.each(['Horizontal', 'WithDescriptions', 'AllComplete', 'Sizes'] as const)(
    'stacks %s in a 320px container instead of scrolling sideways',
    async (name) => {
      await page.viewport(320, 568);
      render(createElement(composeStories(stories)[name]));

      const lists = page.getByRole('list').elements();
      expect(lists.length).toBeGreaterThan(0);
      for (const list of lists) {
        expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
        // Stacked, not only squeezed: each step starts below the one before it.
        const tops = [...list.children].map((step) => step.getBoundingClientRect().top);
        expect(tops).toEqual(tops.toSorted((a, b) => a - b));
        expect(new Set(tops).size).toBe(tops.length);
        // The line to the next step stands upright instead of collapsing.
        for (const step of [...list.children].slice(0, -1)) {
          expect(parseFloat(getComputedStyle(step, '::after').height)).toBeGreaterThan(0);
        }
      }
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
        document.documentElement.clientWidth,
      );
    },
  );
});
