import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

describe('Tabs', () => {
  it('moves focus and selection the way APG Tabs with automatic activation does', async () => {
    render(
      <>
        <Button>Before</Button>
        <Tabs defaultValue="activity">
          <TabList aria-label="Project">
            <Tab value="overview">Overview</Tab>
            <Tab value="activity">Activity</Tab>
            <Tab value="settings">Settings</Tab>
          </TabList>
          <TabPanel value="overview">Overview panel.</TabPanel>
          <TabPanel value="activity">Activity panel.</TabPanel>
          <TabPanel value="settings">Settings panel.</TabPanel>
        </Tabs>
      </>,
    );
    page.getByRole('button', { name: 'Before' }).element().focus();

    // APG Tabs, keyboard interaction (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): Tab enters
    // the tab list on the selected tab (landing on Activity proves Overview isn't a tab stop) and
    // leaves it for the panel. With automatic activation, the arrows, Home and End move focus and
    // select the tab they land on.
    await userEvent.tab();
    await expect.element(page.getByRole('tab', { name: 'Activity' })).toHaveFocus();

    for (const { key, tab } of [
      { key: '{ArrowRight}', tab: 'Settings' },
      { key: '{ArrowLeft}', tab: 'Activity' },
      { key: '{Home}', tab: 'Overview' },
      { key: '{End}', tab: 'Settings' },
    ]) {
      await userEvent.keyboard(key);
      await expect.element(page.getByRole('tab', { name: tab })).toHaveFocus();
      await expect
        .element(page.getByRole('tab', { name: tab }))
        .toHaveAttribute('aria-selected', 'true');
      await expect.element(page.getByRole('tabpanel', { name: tab })).toBeVisible();
    }

    await userEvent.tab();
    await expect.element(page.getByRole('tabpanel', { name: 'Settings' })).toHaveFocus();
  });

  it('swaps the arrows under dir="rtl"', async () => {
    render(
      <div dir="rtl">
        <Tabs defaultValue="first">
          <TabList aria-label="Project">
            <Tab value="first">First</Tab>
            <Tab value="second">Second</Tab>
          </TabList>
          <TabPanel value="first">First panel.</TabPanel>
          <TabPanel value="second">Second panel.</TabPanel>
        </Tabs>
      </div>,
    );
    page.getByRole('tab', { name: 'First' }).element().focus();

    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(page.getByRole('tab', { name: 'Second' })).toHaveFocus();
    await expect
      .element(page.getByRole('tab', { name: 'Second' }))
      .toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('tab', { name: 'First' })).toHaveFocus();
    await expect
      .element(page.getByRole('tab', { name: 'First' }))
      .toHaveAttribute('aria-selected', 'true');
  });
});

describe('Tabs at 320px', () => {
  it('scrolls a long tab list instead of the page, and End brings the last tab into view', async () => {
    await page.viewport(320, 568);
    render(
      <Tabs defaultValue="Overview">
        <TabList aria-label="Project">
          {[
            'Overview',
            'Activity',
            'Members',
            'Billing',
            'Usage',
            'Security',
            'Integrations',
            'Settings',
          ].map((name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ))}
        </TabList>
        <TabPanel value="Overview">Overview panel.</TabPanel>
      </Tabs>,
    );
    const list = page.getByRole('tablist', { name: 'Project' }).element();

    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
    expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    // overflow-x: auto would make the block axis scroll too; the list keeps that hidden.
    expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight);

    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await expect.element(page.getByRole('tab', { name: 'Settings' })).toHaveFocus();
    // scrollWidth rounds down to a whole pixel, so a tab list whose text is a fractional width ends
    // its scroll range up to 1px short: the last tab can stick out by a sub-pixel and still be in
    // view. Polling the overflow, not a boolean, also shows how far out it is when it fails.
    await expect
      .poll(() => {
        const tab = page.getByRole('tab', { name: 'Settings' }).element().getBoundingClientRect();
        const bounds = list.getBoundingClientRect();
        return Math.max(bounds.left - tab.left, tab.right - bounds.right);
      })
      .toBeLessThan(1);
  });
});
