import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Stack } from './Stack';
import { Table, TableContainer, Tbody, Td, Th, Thead, Tr } from './Table';
import meta, { Overflow } from './Table.stories';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

describe('Table', () => {
  it.each(['dark', 'light'])(
    'mutes the column headers and draws the rule under them in borderControl (%s)',
    (theme) => {
      render(
        <div data-theme={theme}>
          <Table>
            <Thead>
              <Tr>
                <Th scope="colgroup">Group</Th>
              </Tr>
              <Tr>
                <Th>Name</Th>
              </Tr>
            </Thead>
            <Tbody>
              <Tr>
                <Th scope="row">Alpha</Th>
              </Tr>
              <Tr>
                <Td>Beta</Td>
              </Tr>
            </Tbody>
          </Table>
          <span style={{ color: 'var(--beckui--colors-muted)' }}>muted</span>
          <span style={{ color: 'var(--beckui--colors-text)' }}>text</span>
          <span style={{ color: 'var(--beckui--colors-border)' }}>border</span>
          <span style={{ color: 'var(--beckui--colors-border-control)' }}>borderControl</span>
        </div>,
      );
      const colorOf = (text: string) =>
        getComputedStyle(page.getByText(text, { exact: true }).element()).color;

      expect(colorOf('Name')).toBe(colorOf('muted'));
      expect(colorOf('Alpha')).toBe(colorOf('text'));
      // In the collapsed table each row's bottom border is the rule that paints.
      expect(
        page
          .getByRole('row')
          .elements()
          .map((row) => getComputedStyle(row).borderBottomColor),
      ).toEqual(['border', 'borderControl', 'border', 'border'].map(colorOf));
    },
  );

  it('keeps the text color on the row headers of a table nested in a column header', () => {
    render(
      <>
        <Table>
          <Thead>
            <Tr>
              <Th>
                <Table>
                  <Tbody>
                    <Tr>
                      <Th scope="row">Nested</Th>
                    </Tr>
                  </Tbody>
                </Table>
              </Th>
            </Tr>
          </Thead>
        </Table>
        <span style={{ color: 'var(--beckui--colors-text)' }}>text</span>
      </>,
    );

    expect(getComputedStyle(page.getByText('Nested').element()).color).toBe(
      getComputedStyle(page.getByText('text', { exact: true }).element()).color,
    );
  });

  it.each(['ltr', 'rtl'])(
    'lines up a numeric column and its header on the trailing edge (%s)',
    (dir) => {
      render(
        <div dir={dir}>
          <Table>
            <Thead>
              <Tr>
                <Th>Invoice</Th>
                <Th align="end">Amount</Th>
              </Tr>
            </Thead>
            <Tbody>
              <Tr>
                <Td>1042</Td>
                <Td align="end">4,200.00</Td>
              </Tr>
            </Tbody>
          </Table>
        </div>,
      );
      const [amount, header, invoice] = [
        page.getByRole('cell', { name: '4,200.00' }),
        page.getByRole('columnheader', { name: 'Amount' }),
        page.getByRole('cell', { name: '1042' }),
      ].map((locator) => {
        const cell = locator.element();
        const text = document.createRange();
        text.selectNodeContents(cell);
        return {
          textAlign: getComputedStyle(cell).textAlign,
          // Gap between the painted text and each side of its cell, rounded past subpixel layout.
          left: Math.round(text.getBoundingClientRect().left - cell.getBoundingClientRect().left),
          right: Math.round(
            cell.getBoundingClientRect().right - text.getBoundingClientRect().right,
          ),
        };
      });

      expect(amount.textAlign).toBe('end');
      expect(invoice.textAlign).toBe('start');
      // Only the cell's 12px padding is left on the trailing side: the right in LTR, the left in RTL.
      expect(dir === 'rtl' ? amount.left : amount.right).toBe(12);
      expect(dir === 'rtl' ? amount.right : amount.left).toBeGreaterThan(12);
      expect(dir === 'rtl' ? header.left : header.right).toBe(12);
    },
  );

  it('starts an unaligned cell, lets a row align its cells, and lets a cell override the row', () => {
    render(
      <Table>
        <Tbody>
          <Tr>
            <Td>Plain</Td>
          </Tr>
          <Tr style={{ textAlign: 'end' }}>
            <Td>Inherited</Td>
            <Td align="start">Overridden</Td>
          </Tr>
        </Tbody>
      </Table>,
    );
    expect(
      ['Plain', 'Inherited', 'Overridden'].map(
        (name) => getComputedStyle(page.getByRole('cell', { name }).element()).textAlign,
      ),
    ).toEqual(['start', 'end', 'start']);
  });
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
