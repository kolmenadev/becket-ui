// TODO (MAV-271): temporary probe for the Safari failures; delete before merge.
import { composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { createElement, type CSSProperties } from 'react';
import { afterEach, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import meta, { Overflow } from './Table.stories';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

it.each([
  ['default', {}, {}],
  ['root grid', { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }, {}],
  ['root block', { display: 'block' }, {}],
  ['list flex none', {}, { flex: 'none' }],
  ['list min-height min-content', {}, { minHeight: 'min-content' }],
] satisfies [string, CSSProperties, CSSProperties][])('probe tabs %s', async (label, rootStyle, listStyle) => {
  await page.viewport(320, 568);
  render(
    <Tabs defaultValue="Overview" style={rootStyle}>
      <TabList aria-label="Project" style={listStyle}>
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
  await new Promise((resolve) => setTimeout(resolve, 300));
  console.log(
    `PROBE ${server.browser} tabs ${label}`,
    JSON.stringify({
      // The first child of the tab list is a tab button.
      tab: (list.firstElementChild as HTMLElement).offsetHeight,
      list: [list.offsetHeight, list.clientHeight, list.scrollHeight, list.scrollWidth, list.clientWidth],
      page: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
      panelTop: page.getByRole('tabpanel').element().getBoundingClientRect().top,
    }),
  );
});

it('probe table ring', async () => {
  await page.viewport(320, 568);
  render(createElement(composeStory(Overflow, meta)));
  // The locator types the element as Element; the probe reads scrollLeft.
  const region = page.getByRole('region', { name: 'Invoices' }).element() as HTMLElement;
  const rings: string[] = [];
  await userEvent.tab();
  for (let step = 0; step < 6; step += 1) {
    const style = getComputedStyle(region);
    rings.push(
      `${step * 100}ms fv=${region.matches(':focus-visible')} ${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset} ${style.outlineColor} t=${style.transitionProperty}`,
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  await userEvent.keyboard('{ArrowRight>}');
  await new Promise((resolve) => setTimeout(resolve, 100));
  await userEvent.keyboard('{/ArrowRight}');
  const timeline: number[] = [];
  for (let step = 0; step < 6; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    timeline.push(Math.round(region.scrollLeft));
  }
  console.log(`PROBE ${server.browser} table`, JSON.stringify({ rings, holdTimeline100ms: timeline }));
});
