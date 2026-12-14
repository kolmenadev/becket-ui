// TODO (MAV-271): temporary probe for the Safari failures; delete before merge.
import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import meta, { Overflow } from './Table.stories';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

it('probe tabs', async () => {
  await page.viewport(320, 568);
  render(
    <Tabs defaultValue="Overview">
      <TabList aria-label="Project">
        {['Overview', 'Activity', 'Members', 'Billing', 'Usage', 'Security', 'Integrations', 'Settings'].map(
          (name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ),
        )}
      </TabList>
      <TabPanel value="Overview">Overview panel.</TabPanel>
    </Tabs>,
  );
  // The locator types the element as Element; the probe reads HTMLElement metrics.
  const list = page.getByRole('tablist', { name: 'Project' }).element() as HTMLElement;
  // The first child of the tab list is a tab button.
  const tab = list.firstElementChild as HTMLElement;
  const listStyle = getComputedStyle(list);
  const tabStyle = getComputedStyle(tab);
  console.log(
    `PROBE ${server.browser} tabs`,
    JSON.stringify({
      ua: navigator.userAgent,
      list: {
        offsetHeight: list.offsetHeight,
        clientHeight: list.clientHeight,
        scrollHeight: list.scrollHeight,
        offsetWidth: list.offsetWidth,
        clientWidth: list.clientWidth,
        scrollWidth: list.scrollWidth,
        rect: list.getBoundingClientRect().toJSON(),
        overflowX: listStyle.overflowX,
        overflowY: listStyle.overflowY,
        borderBottom: listStyle.borderBottomWidth,
        alignItems: listStyle.alignItems,
      },
      tab: {
        offsetHeight: tab.offsetHeight,
        rect: tab.getBoundingClientRect().toJSON(),
        height: tabStyle.height,
        minHeight: tabStyle.minHeight,
        lineHeight: tabStyle.lineHeight,
        fontSize: tabStyle.fontSize,
        fontFamily: tabStyle.fontFamily,
        padding: tabStyle.padding,
        borderBottom: tabStyle.borderBottomWidth,
        boxSizing: tabStyle.boxSizing,
        flexShrink: tabStyle.flexShrink,
        display: tabStyle.display,
      },
      tabs: [...list.children].map((child) => {
        const rect = child.getBoundingClientRect();
        return [Math.round(rect.top * 100) / 100, Math.round(rect.bottom * 100) / 100, Math.round(rect.width * 100) / 100];
      }),
    }),
  );
  const scroller = document.createElement('div');
  scroller.style.cssText = 'overflow: scroll; width: 100px; height: 100px;';
  document.body.append(scroller);
  const flexScroller = document.createElement('div');
  flexScroller.style.cssText = 'display: flex; overflow-x: auto; overflow-y: hidden; width: 100px;';
  flexScroller.innerHTML = '<div style="flex: none; width: 300px; height: 30px"></div>';
  document.body.append(flexScroller);
  const blockScroller = document.createElement('div');
  blockScroller.style.cssText = 'overflow-x: auto; overflow-y: hidden; width: 100px;';
  blockScroller.innerHTML = '<div style="width: 300px; height: 30px"></div>';
  document.body.append(blockScroller);
  console.log(
    `PROBE ${server.browser} scrollbars`,
    JSON.stringify({
      classic: [scroller.offsetWidth - scroller.clientWidth, scroller.offsetHeight - scroller.clientHeight],
      flex: [flexScroller.offsetHeight, flexScroller.clientHeight, flexScroller.scrollHeight],
      block: [blockScroller.offsetHeight, blockScroller.clientHeight, blockScroller.scrollHeight],
    }),
  );
  scroller.remove();
  flexScroller.remove();
  blockScroller.remove();
  await userEvent.tab();
  await userEvent.keyboard('{End}');
  await wait(800);
  console.log(
    `PROBE ${server.browser} tabs after End`,
    JSON.stringify({
      active: document.activeElement?.textContent,
      scrollLeft: list.scrollLeft,
      max: list.scrollWidth - list.clientWidth,
      last: page.getByRole('tab', { name: 'Settings' }).element().getBoundingClientRect().toJSON(),
      list: list.getBoundingClientRect().toJSON(),
    }),
  );
});

it('probe table', async () => {
  await page.viewport(320, 568);
  render(createElement(composeStory(Overflow, meta)));
  // The locator types the element as Element; the probe reads scrollLeft and scrollBy.
  const region = page.getByRole('region', { name: 'Invoices' }).element() as HTMLElement;
  const keys: string[] = [];
  document.addEventListener('keydown', (event) => {
    keys.push(`${event.key}@${event.target instanceof Element ? event.target.tagName : '?'}${event.defaultPrevented ? '!' : ''}`);
  });
  const state = (label: string) =>
    console.log(
      `PROBE ${server.browser} table ${label}`,
      JSON.stringify({
        active: `${document.activeElement?.tagName}.${document.activeElement?.getAttribute('role')}`,
        scrollLeft: region.scrollLeft,
        scrollWidth: region.scrollWidth,
        clientWidth: region.clientWidth,
        pageX: window.scrollX,
        pageY: window.scrollY,
        keys,
      }),
    );
  state('start');
  await userEvent.tab();
  state('after tab');
  await userEvent.keyboard('{ArrowRight}');
  await wait(800);
  state('after ArrowRight');
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
  await wait(800);
  state('after 3 more ArrowRight');
  await userEvent.keyboard('{PageDown}');
  await wait(300);
  state('after PageDown');
  region.scrollLeft = 0;
  await userEvent.click(page.getByRole('columnheader').first());
  await userEvent.keyboard('{ArrowRight}');
  await wait(800);
  state('after click + ArrowRight');
  region.scrollBy(40, 0);
  await wait(300);
  state('after scrollBy(40)');
});
