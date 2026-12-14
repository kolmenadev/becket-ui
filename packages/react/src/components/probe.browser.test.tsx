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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

it.each([
  ['default', {}, {}],
  ['list overflow visible', { overflowX: 'visible', overflowY: 'visible' }, {}],
  ['list align start', { alignItems: 'flex-start' }, {}],
  ['tab min-height auto', {}, { minHeight: 'auto' }],
] satisfies [string, CSSProperties, CSSProperties][])('probe tabs %s', async (label, listStyle, tabStyle) => {
  await page.viewport(320, 568);
  render(
    <Tabs defaultValue="Overview">
      <TabList aria-label="Project" style={listStyle}>
        {['Overview', 'Activity', 'Members', 'Billing', 'Usage', 'Security', 'Integrations', 'Settings'].map(
          (name) => (
            <Tab key={name} value={name} style={tabStyle}>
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
  const samples: string[] = [];
  const sample = (when: string) => {
    // The first child of the tab list is a tab button.
    samples.push(`${when}: tab ${(list.firstElementChild as HTMLElement).offsetHeight} list ${list.offsetHeight}/${list.clientHeight}/${list.scrollHeight}`);
  };
  sample('sync');
  await new Promise((resolve) => requestAnimationFrame(resolve));
  sample('1 frame');
  await new Promise((resolve) => requestAnimationFrame(resolve));
  sample('2 frames');
  await wait(300);
  sample('300ms');
  console.log(`PROBE ${server.browser} tabs ${label}`, JSON.stringify(samples));
});

it.each(['tab + press', 'tab + hold 300ms', 'tab + settle 500ms + press', 'script focus + press', 'tab + press + press'])(
  'probe table %s',
  async (label) => {
    await page.viewport(320, 568);
    render(createElement(composeStory(Overflow, meta)));
    // The locator types the element as Element; the probe reads scrollLeft.
    const region = page.getByRole('region', { name: 'Invoices' }).element() as HTMLElement;
    const timeline: number[] = [];
    if (label.startsWith('script')) region.focus();
    else await userEvent.tab();
    if (label.includes('settle')) await wait(500);
    if (label.includes('hold')) {
      await userEvent.keyboard('{ArrowRight>}');
      await wait(300);
      await userEvent.keyboard('{/ArrowRight}');
    } else {
      await userEvent.keyboard('{ArrowRight}');
    }
    for (let step = 0; step < 8; step += 1) {
      await wait(100);
      timeline.push(Math.round(region.scrollLeft));
    }
    if (label.endsWith('press + press')) {
      await userEvent.keyboard('{ArrowRight}');
      for (let step = 0; step < 8; step += 1) {
        await wait(100);
        timeline.push(Math.round(region.scrollLeft));
      }
    }
    console.log(
      `PROBE ${server.browser} table ${label}`,
      JSON.stringify({ active: document.activeElement?.getAttribute('role'), timeline }),
    );
  },
);
