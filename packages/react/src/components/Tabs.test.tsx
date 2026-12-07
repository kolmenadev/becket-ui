import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Tab, TabList, TabPanel, Tabs, type TabsProps } from './Tabs';

function DemoTabs() {
  return (
    <Tabs defaultValue="one">
      <TabList>
        <Tab value="one">Overview</Tab>
        <Tab value="two">Activity</Tab>
        <Tab value="three" disabled>
          Disabled
        </Tab>
      </TabList>
      <TabPanel value="one">First panel.</TabPanel>
      <TabPanel value="two">Second panel.</TabPanel>
      <TabPanel value="three">Hidden.</TabPanel>
    </Tabs>
  );
}

function AlphaBetaGamma(props: TabsProps & { children?: never }) {
  return (
    <Tabs {...props}>
      <TabList>
        <Tab value="a">Alpha</Tab>
        <Tab value="b">Beta</Tab>
        <Tab value="c">Gamma</Tab>
      </TabList>
    </Tabs>
  );
}

describe('Tabs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sets horizontal orientation', () => {
    render(<DemoTabs />);
    expect(screen.getByRole('tablist').getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('moves to first and last enabled tab with Home and End', async () => {
    const user = userEvent.setup();
    render(<DemoTabs />);
    screen.getByRole('tab', { name: 'Overview' }).focus();
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Activity' }));
    expect(screen.getByRole('tab', { name: 'Activity' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Overview' }));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Activity' }));
  });

  it('calls the latest onValueChange', async () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(<AlphaBetaGamma value="a" onValueChange={first} />);
    rerender(<AlphaBetaGamma value="a" onValueChange={latest} />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Beta' }));
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Gamma' }));
    expect(first).not.toHaveBeenCalled();
    expect(latest.mock.calls).toEqual([['b'], ['c']]);
  });

  it('controlled without defaultValue', () => {
    render(
      <>
        <Tabs value="a" onValueChange={() => {}}>
          <TabList>
            <Tab value="a">Alpha</Tab>
          </TabList>
        </Tabs>
        {/* @ts-expect-error uncontrolled Tabs still needs defaultValue, so one tab is always selected */}
        <Tabs>
          <TabList>
            <Tab value="b">Beta</Tab>
          </TabList>
        </Tabs>
      </>,
    );
    expect(screen.getByRole('tab', { name: 'Alpha' }).getAttribute('aria-selected')).toBe('true');
  });

  it('switches control mode', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<AlphaBetaGamma defaultValue="b" onValueChange={onValueChange} />);
    rerender(<AlphaBetaGamma value="b" defaultValue="b" onValueChange={onValueChange} />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Gamma' }));
    expect(screen.getByRole('tab', { name: 'Beta' }).getAttribute('aria-selected')).toBe('true');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('c');
  });

  it('follows clicks after switching from controlled to uncontrolled', async () => {
    const { rerender } = render(<AlphaBetaGamma value="a" defaultValue="a" />);
    rerender(<AlphaBetaGamma defaultValue="a" />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Gamma' }));
    expect(screen.getByRole('tab', { name: 'Gamma' }).getAttribute('aria-selected')).toBe('true');
  });

  it('keeps the tablist reachable by keyboard when value matches no tab, and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Tabs value="nope">
        <TabList>
          <Tab value="one">Overview</Tab>
          <Tab value="two">Activity</Tab>
        </TabList>
        <TabPanel value="one">First panel.</TabPanel>
        <TabPanel value="two">Second panel.</TabPanel>
      </Tabs>,
    );
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Overview' }));
    expect(screen.getAllByRole('tab').map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"nope"');
  });

  it('does not warn when a tab and the value that selects it arrive together', () => {
    // style-check keep: the spy has to exist before the renders it watches; inlined at the assertion it would see nothing.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(
      <Tabs value="a">
        <TabList>
          <Tab value="a">Alpha</Tab>
        </TabList>
      </Tabs>,
    );
    rerender(
      <Tabs value="c">
        <TabList>
          <Tab value="a">Alpha</Tab>
          <Tab value="c">Gamma</Tab>
        </TabList>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Gamma' }).getAttribute('aria-selected')).toBe('true');
    expect(warn).not.toHaveBeenCalled();
  });

  it('gives the fallback tab stop to the first tab that is not disabled', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Tabs value="nope">
        <TabList>
          <Tab value="one" disabled>
            Overview
          </Tab>
          <Tab value="two">Activity</Tab>
        </TabList>
      </Tabs>,
    );
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Activity' }));
  });

  it('points aria-controls only at a panel that is in the document', async () => {
    // style-check keep: one user-event session for both clicks; inlined, each pass of the loop starts a new one.
    const user = userEvent.setup();
    render(<DemoTabs />);
    for (const name of ['Overview', 'Activity']) {
      await user.click(screen.getByRole('tab', { name }));
      const controls = screen
        .getAllByRole('tab')
        .flatMap((tab) => tab.getAttribute('aria-controls') ?? []);
      expect(controls).toHaveLength(1);
      expect(document.getElementById(controls[0] ?? '')).toBe(screen.getByRole('tabpanel'));
      expect(screen.getByRole('tab', { name }).getAttribute('aria-controls')).toBe(controls[0]);
    }
  });

  it('has no aria-controls when value matches no tab', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<AlphaBetaGamma value="nope" />);
    for (const tab of screen.getAllByRole('tab')) expect(tab.hasAttribute('aria-controls')).toBe(false);
  });

  it('has no axe violations', async () => {
    const { container } = render(<DemoTabs />);
    await assertNoAxeViolations(container);
  });
});
