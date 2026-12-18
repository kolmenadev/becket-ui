import { composeStories } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '@becket-ui/tokens/index.css';

import * as stories from './Breadcrumb.stories';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

describe('Breadcrumb at 320px', () => {
  // as const: `separator` only takes these literals.
  it.each(['chevron', 'slash'] as const)(
    'wraps a long %s trail between items, so no line starts with a separator',
    async (separator) => {
      await page.viewport(320, 568);
      render(createElement(composeStories(stories).LongTrail, { separator }));

      const items = page.getByRole('listitem').elements();
      // The story only proves something if the trail really wraps.
      expect(new Set(items.map((item) => item.getBoundingClientRect().top)).size).toBeGreaterThan(
        1,
      );
      for (const [index, item] of items.entries()) {
        // Every item but the last ends with the separator, drawn inside it after its link, and an
        // item is one line: its box is as tall as its link, so the separator sits on the link's
        // line, never at the start of the next one. Its empty alternative text (`/ ""`) keeps it
        // out of the accessibility tree.
        expect(getComputedStyle(item, '::before').content).toBe('none');
        expect(getComputedStyle(item, '::after').content).toMatch(
          index === items.length - 1 ? /^none$/ : /\/ ""$/,
        );
        expect(item.getBoundingClientRect().height).toBe(
          item.firstElementChild?.getBoundingClientRect().height,
        );
      }
    },
  );
});
