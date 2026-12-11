import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import meta, { Overflow } from './Table.stories';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

describe('TableContainer', () => {
  it('scrolls a wide table at 320px instead of the page, and the keyboard scrolls it', async () => {
    await page.viewport(320, 568);
    render(createElement(composeStory(Overflow, meta)));
    const region = page.getByRole('region', { name: 'Invoices' }).element();

    // WCAG 1.4.10: the table may scroll in two dimensions, the page around it may not.
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
    expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);

    await userEvent.tab();
    await expect.element(page.getByRole('region', { name: 'Invoices' })).toHaveFocus();
    expect(getComputedStyle(region).boxShadow).not.toBe('none');
    await userEvent.keyboard('{ArrowRight}');
    // Keyboard scrolling can animate, so wait for it.
    await expect.poll(() => region.scrollLeft).toBeGreaterThan(0);
  });
});
