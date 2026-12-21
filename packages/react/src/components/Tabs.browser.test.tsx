import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import meta, { WithoutJSDetails, WithoutJSLinks } from './Tabs.stories';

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

describe('Tabs hover', () => {
  it.each(['dark', 'light'])(
    "underlines a hovered tab in borderControl, and keeps the selected tab's indicator under the pointer (%s)",
    async (theme) => {
      render(
        <div data-theme={theme}>
          <span data-testid="control" style={{ color: 'var(--beckui--colors-border-control)' }} />
          <span data-testid="indicator" style={{ color: 'var(--beckui--colors-indicator)' }} />
          <Tabs defaultValue="Overview">
            <TabList>
              <Tab value="Activity">Activity</Tab>
              <Tab value="Overview">Overview</Tab>
            </TabList>
            <TabPanel value="Activity">Second panel.</TabPanel>
            <TabPanel value="Overview">First panel.</TabPanel>
          </Tabs>
        </div>,
      );
      expect(getComputedStyle(page.getByTestId('control').element()).color).not.toBe(
        getComputedStyle(page.getByTestId('indicator').element()).color,
      );

      // The probes resolve each token to the color getComputedStyle writes for the underline.
      for (const [name, probe] of [
        ['Activity', 'control'],
        ['Overview', 'indicator'],
      ]) {
        await userEvent.hover(page.getByRole('tab', { name }));
        await expect
          .poll(() => getComputedStyle(page.getByRole('tab', { name }).element()).borderBottomColor)
          .toBe(getComputedStyle(page.getByTestId(probe).element()).color);
      }
    },
  );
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

// The non-JS alternatives on the docs page, as server HTML with no React root to hydrate them (MAV-87).
describe('Tabs without JS', () => {
  it('reaches every section of the Without JS Links story from its links, as static HTML', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    // The links set the test page's hash; later tests start without it.
    onTestFinished(() => history.replaceState(null, '', location.pathname + location.search));
    container.innerHTML = renderToStaticMarkup(createElement(composeStory(WithoutJSLinks, meta)));

    for (const name of ['Overview', 'Activity', 'Settings']) {
      await userEvent.click(page.getByRole('link', { name }));
      expect(document.querySelector(':target h3')?.textContent).toBe(name);
    }
  });

  it('opens one section at a time in the Without JS Details story, as static HTML', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    container.innerHTML = renderToStaticMarkup(createElement(composeStory(WithoutJSDetails, meta)));
    // style-check keep: read before the first click and after every one below.
    const sections = Array.from(container.querySelectorAll('details'));

    expect(sections.map((section) => section.open)).toEqual([true, false, false]);
    // Overview last: it starts open, so a click on it first would only close it.
    for (const name of ['Activity', 'Settings', 'Overview']) {
      await userEvent.click(page.getByText(name, { exact: true }));
      expect(sections.map((section) => section.open)).toEqual(
        sections.map((section) => section.querySelector('summary')?.textContent === name),
      );
    }
  });
});
