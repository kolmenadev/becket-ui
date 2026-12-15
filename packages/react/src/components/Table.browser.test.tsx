import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Stack } from './Stack';
import { Table, TableContainer, Th, Thead, Tr } from './Table';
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
    // Safari applies the :focus-visible ring a beat after focus moves (0px right after Tab, 2px by 100ms).
    await expect.poll(() => getComputedStyle(region).outlineWidth).toBe('2px');
    // Held for 100ms, as a person presses a key. WebDriver releases a key the instant it presses it,
    // and Safari drops a press that short when it comes right after focus moves: it scrolled 0px,
    // where a 100ms hold scrolled 125px.
    await userEvent.keyboard('{ArrowRight>}');
    await new Promise((resolve) => setTimeout(resolve, 100));
    await userEvent.keyboard('{/ArrowRight}');
    // Keyboard scrolling can animate, so wait for it.
    await expect.poll(() => region.scrollLeft).toBeGreaterThan(0);
  });

  it('keeps to its parent width in a column that aligns items to the start', async () => {
    await page.viewport(320, 568);
    // A start-aligned column sizes a child to its content, so without a cap the table's width
    // would set the container's, and the page would scroll instead.
    render(
      <Stack align="start">
        <TableContainer aria-label="Invoices">
          <Table>
            <Thead>
              <Tr>
                <Th>Invoice</Th>
                <Th>Customer</Th>
                <Th>Issued</Th>
                <Th>Due</Th>
                <Th>Status</Th>
                <Th>Amount</Th>
              </Tr>
            </Thead>
          </Table>
        </TableContainer>
      </Stack>,
    );
    const region = page.getByRole('region', { name: 'Invoices' }).element();

    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
    expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
  });
});
