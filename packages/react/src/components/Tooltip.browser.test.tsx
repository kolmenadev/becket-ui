import { useState, type ReactNode } from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';
import { Menu, MenuItem } from './Menu';
import { Tooltip } from './Tooltip';
import * as stories from './Tooltip.stories';

// Safari's automation session skips buttons on Tab (its Tab-to-highlight setting is not honored there), so a test that Tabs to a button can't reach it (MAV-266).
const isSafari = server.browser === 'safari';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.scrollTo(0, 0);
});

describe('Tooltip', () => {
  it.skipIf(isSafari)(
    'opens on keyboard focus and closes on Escape without moving focus',
    async () => {
      render(
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>,
      );

      await userEvent.keyboard('{Tab}');
      await expect.element(page.getByRole('tooltip')).toBeVisible();
      await expect
        .element(page.getByRole('button', { name: 'Hint' }))
        .toHaveAccessibleDescription('Short glossary hint.');

      await userEvent.keyboard('{Escape}');

      await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
      await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
    },
  );

  it.skipIf(isSafari)('closes when Tab moves focus to the next control', async () => {
    render(
      <>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
        <Button>After</Button>
      </>,
    );
    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    await userEvent.keyboard('{Tab}');

    await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it('makes plain text a tab stop that opens the tooltip', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        glossary
      </Tooltip>,
    );

    await userEvent.keyboard('{Tab}');

    await expect.element(page.getByText('glossary')).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();
  });

  // TODO (MAV-448): temporary proof for the PR, removed before merge. The "not yet" check fails when
  // the tooltip opens at once, so this test is expected to fail.
  it.fails('catches a tooltip that opens with no delay', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip'), { timeout: 2000 }).not.toBeInTheDocument();
  });

  // TODO (MAV-448): `repeats: 19` is temporary, for the 20-runs-in-a-row acceptance line, and is
  // removed before merge.
  it('opens after the delay, not before', { timeout: 30_000, repeats: 19 }, async () => {
    // The timer starts when the pointer enters, partway through `hover`, which itself took up to
    // 1.3s locally (MAV-448). A delay far longer than any hover keeps "not yet" before the delay.
    render(
      <Tooltip content="Short glossary hint." delayMs={5000}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();

    await expect.element(page.getByRole('tooltip'), { timeout: 15_000 }).toBeVisible();
  });

  it('stays open while the pointer moves from the trigger onto the tip', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('tooltip'));
    await new Promise((resolve) => setTimeout(resolve, 500));

    await expect.element(page.getByRole('tooltip')).toBeVisible();
  });

  it('closes after the pointer leaves both the trigger and the tip', async () => {
    render(
      <>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
        <div style={{ marginBlockStart: '200px' }}>
          <Button>Elsewhere</Button>
        </div>
      </>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('button', { name: 'Elsewhere' }));

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it.skipIf(isSafari)(
    'stays open after the pointer leaves the tip while the trigger keeps focus',
    async () => {
      render(
        <>
          <Tooltip content="Short glossary hint." delayMs={0}>
            <Button>Hint</Button>
          </Tooltip>
          <div style={{ marginBlockStart: '200px' }}>
            <Button>Elsewhere</Button>
          </div>
        </>,
      );

      await userEvent.keyboard('{Tab}');
      await expect.element(page.getByRole('tooltip')).toBeVisible();
      await userEvent.hover(page.getByRole('tooltip'));
      await userEvent.hover(page.getByRole('button', { name: 'Elsewhere' }));
      await new Promise((resolve) => setTimeout(resolve, 400));

      await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
      await expect.element(page.getByRole('tooltip')).toBeVisible();
    },
  );

  it.each([
    {
      name: 'Dialog',
      Host: function DialogHost({ children }: { children: ReactNode }) {
        const [open, setOpen] = useState(true);
        return (
          <Dialog open={open} onOpenChange={setOpen} title="Confirm">
            {children}
          </Dialog>
        );
      },
    },
    {
      name: 'Drawer',
      Host: function DrawerHost({ children }: { children: ReactNode }) {
        const [open, setOpen] = useState(true);
        return (
          <Drawer open={open} onOpenChange={setOpen} title="Filters">
            {children}
          </Drawer>
        );
      },
    },
  ])('closes before the $name around it on Escape', async ({ Host }) => {
    render(
      <Host>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
      </Host>,
    );
    const dialog = page.getByRole('dialog');
    await expect.element(dialog).toBeVisible();
    // The dialog moves focus to its first control once it opens; the tooltip opens on that focus.
    await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await expect.element(dialog).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('resets the text styles it would inherit from around its trigger', async () => {
    render(
      <div
        style={{
          fontFamily: 'monospace',
          fontWeight: 800,
          fontStyle: 'italic',
          textTransform: 'uppercase',
          letterSpacing: '4px',
          whiteSpace: 'pre',
          textAlign: 'center',
        }}
      >
        <Tooltip content="Short glossary hint." defaultOpen>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );
    // A tip class under <body>, away from the styles above, resolves what the recipe sets.
    // style-check keep: compared with each text property of the tip below.
    const plain = document.createElement('span');
    plain.className = 'beckui--tooltip';
    document.body.append(plain);
    onTestFinished(() => plain.remove());

    await expect.element(page.getByRole('tooltip')).toBeVisible();
    for (const property of [
      'font-family',
      'font-weight',
      'font-style',
      'text-transform',
      'letter-spacing',
      'white-space',
      'text-align',
    ]) {
      expect(
        getComputedStyle(page.getByRole('tooltip').element()).getPropertyValue(property),
        property,
      ).toBe(getComputedStyle(plain).getPropertyValue(property));
    }
    expect(getComputedStyle(page.getByRole('tooltip').element()).textTransform).toBe('none');
    expect(getComputedStyle(page.getByRole('tooltip').element()).fontWeight).not.toBe('800');
  });

  it("paints the open tip in the theme of its trigger's region", async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    onTestFinished(() => document.documentElement.removeAttribute('data-theme'));
    const { ThemeScope } = composeStories(stories);
    render(<ThemeScope />);
    // The expected fill comes from an element right under <body> in the light theme, so it is what
    // that theme resolves to, not what the story sets.
    // style-check keep: compared with the tip's fill in light, then in dark.
    const probe = document.createElement('div');
    probe.setAttribute('data-theme', 'light');
    probe.style.background = 'var(--beckui--colors-surface-subtle)';
    document.body.append(probe);
    onTestFinished(() => probe.remove());

    await expect.element(page.getByRole('tooltip')).toBeVisible();
    expect(getComputedStyle(page.getByRole('tooltip').element()).backgroundColor).toBe(
      getComputedStyle(probe).backgroundColor,
    );
    probe.setAttribute('data-theme', 'dark');
    expect(getComputedStyle(page.getByRole('tooltip').element()).backgroundColor).not.toBe(
      getComputedStyle(probe).backgroundColor,
    );
  });
});

// Each case runs twice: with CSS anchor positioning, where the browser has it, and with the JS
// placement that engines without it get, which a browser that has it runs only when told it hasn't.
describe.each([
  { name: 'anchor positioning', isStubbed: false },
  { name: 'JS placement', isStubbed: true },
])('Tooltip placement with $name', ({ isStubbed }) => {
  beforeEach(() => {
    if (!isStubbed) return;
    // style-check keep: bound before the spy replaces it, so every other condition gets a real answer.
    const supports = CSS.supports.bind(CSS);
    vi.spyOn(CSS, 'supports').mockImplementation((condition: string) =>
      condition.includes('anchor-name') ? false : supports(condition),
    );
  });

  it('opens as a popover in the top layer, right after its trigger', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    expect(page.getByRole('tooltip').element().matches(':popover-open')).toBe(true);
    expect(page.getByRole('button', { name: 'Hint' }).element().nextElementSibling).toBe(
      page.getByRole('tooltip').element(),
    );
    expect(page.getByRole('tooltip').element().hasAttribute('data-anchored')).toBe(
      CSS.supports('anchor-name: --a'),
    );
  });

  it.each([
    {
      // as const: `placement` takes these literals, not any string.
      placement: 'top' as const,
      gap: (tip: DOMRect, trigger: DOMRect) => trigger.top - tip.bottom,
      offCenter: (tip: DOMRect, trigger: DOMRect) =>
        tip.left + tip.width / 2 - (trigger.left + trigger.width / 2),
    },
    {
      // as const: `placement` takes these literals, not any string.
      placement: 'bottom' as const,
      gap: (tip: DOMRect, trigger: DOMRect) => tip.top - trigger.bottom,
      offCenter: (tip: DOMRect, trigger: DOMRect) =>
        tip.left + tip.width / 2 - (trigger.left + trigger.width / 2),
    },
    {
      // as const: `placement` takes these literals, not any string.
      placement: 'left' as const,
      gap: (tip: DOMRect, trigger: DOMRect) => trigger.left - tip.right,
      offCenter: (tip: DOMRect, trigger: DOMRect) =>
        tip.top + tip.height / 2 - (trigger.top + trigger.height / 2),
    },
    {
      // as const: `placement` takes these literals, not any string.
      placement: 'right' as const,
      gap: (tip: DOMRect, trigger: DOMRect) => tip.left - trigger.right,
      offCenter: (tip: DOMRect, trigger: DOMRect) =>
        tip.top + tip.height / 2 - (trigger.top + trigger.height / 2),
    },
  ])(
    'puts the tip 8px off the $placement of its trigger',
    async ({ placement, gap, offCenter }) => {
      render(
        <div style={{ padding: '200px' }}>
          <Tooltip content="Short glossary hint." delayMs={0} placement={placement}>
            <Button>Hint</Button>
          </Tooltip>
        </div>,
      );

      await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
      await expect.element(page.getByRole('tooltip')).toBeVisible();

      const tip = page.getByRole('tooltip').element().getBoundingClientRect();
      const trigger = page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect();
      expect(Math.abs(gap(tip, trigger) - 8)).toBeLessThan(3);
      expect(Math.abs(offCenter(tip, trigger))).toBeLessThan(3);
    },
  );

  it('removes the open tip and keeps the trigger when the tip is disabled', async () => {
    const { rerender } = render(
      <Tooltip content="Short glossary hint." open>
        <Button>Hint</Button>
      </Tooltip>,
    );
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    rerender(
      <Tooltip content="Short glossary hint." open disabled>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Hint' })).toBeVisible();
  });

  it.skipIf(isSafari)('stays open and follows the trigger when the page scrolls', async () => {
    render(
      <div style={{ height: '3000px', paddingTop: '200px' }}>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );

    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    window.scrollTo(0, 5);
    await new Promise((resolve) => setTimeout(resolve, 100));

    await expect.element(page.getByRole('tooltip')).toBeVisible();
    expect(
      Math.abs(
        page.getByRole('tooltip').element().getBoundingClientRect().bottom +
          8 -
          page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect().top,
      ),
    ).toBeLessThan(3);
  });

  it.each([
    {
      name: 'a Dialog',
      host: (tip: ReactNode) => (
        <Dialog open title="Confirm">
          {tip}
        </Dialog>
      ),
    },
    {
      name: 'a Drawer',
      host: (tip: ReactNode) => (
        <Drawer open title="Filters">
          {tip}
        </Drawer>
      ),
    },
    {
      // A consumer's enter animation or slide-in makes the dialog a containing block for fixed children.
      name: 'a Dialog a consumer transforms',
      host: (tip: ReactNode) => (
        <Dialog open title="Confirm" style={{ transform: 'translate(40px, 30px)' }}>
          {tip}
        </Dialog>
      ),
    },
  ])('places the tip next to its trigger inside $name', async ({ host }) => {
    render(
      host(
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>,
      ),
    );
    await expect.element(page.getByRole('dialog')).toBeVisible();

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    const tip = page.getByRole('tooltip').element().getBoundingClientRect();
    const trigger = page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect();
    expect(Math.abs(tip.bottom + 8 - trigger.top)).toBeLessThan(3);
    expect(Math.abs(tip.left + tip.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(3);
  });
});

// A transform around the trigger switches the tip between anchor positioning and the JS placement,
// so each case needs a browser that has anchor positioning.
describe.skipIf(!CSS.supports('anchor-name: --a'))('Tooltip switching placement', () => {
  it.each([
    { name: 'disabled', props: { disabled: true } },
    { name: 'left with no content', props: { content: null } },
  ])("keeps a Menu's popup under its trigger when the open tip is $name", async ({ props }) => {
    const { rerender } = render(
      <div style={{ display: 'flex', justifyContent: 'center', paddingBlockStart: '200px' }}>
        <Tooltip content="More actions" open>
          <Menu label="Actions">
            <MenuItem>Edit</MenuItem>
          </Menu>
        </Tooltip>
      </div>,
    );
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    rerender(
      <div style={{ display: 'flex', justifyContent: 'center', paddingBlockStart: '200px' }}>
        <Tooltip content="More actions" open {...props}>
          <Menu label="Actions">
            <MenuItem>Edit</MenuItem>
          </Menu>
        </Tooltip>
      </div>,
    );
    page.getByRole('button', { name: 'Actions' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menu')).toBeVisible();

    const menu = page.getByRole('menu').element();
    expect(menu.getBoundingClientRect().top).toBeCloseTo(
      page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect().bottom +
        parseFloat(getComputedStyle(menu).marginBlockStart),
      0,
    );
  });

  it.each([
    { name: 'placed in JS and then anchored', transforms: ['translate(0)', 'none'] },
    { name: 'anchored and then placed in JS', transforms: ['none', 'translate(0)'] },
  ])('puts the tip 8px off its trigger when $name', async ({ transforms: [first, second] }) => {
    const { rerender } = render(
      <div style={{ padding: '200px', transform: first }}>
        <Tooltip content="Short glossary hint." open>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    rerender(
      <div style={{ padding: '200px', transform: first }}>
        <Tooltip content="Short glossary hint." open={false}>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();

    rerender(
      <div style={{ padding: '200px', transform: second }}>
        <Tooltip content="Short glossary hint." open>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    const tip = page.getByRole('tooltip').element().getBoundingClientRect();
    const trigger = page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect();
    expect(Math.abs(tip.bottom + 8 - trigger.top)).toBeLessThan(3);
    expect(Math.abs(tip.left + tip.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(3);
  });

  it("keeps a Menu's popup under its trigger after the tip on that trigger opens and closes", async () => {
    render(
      <div style={{ display: 'flex', justifyContent: 'center', paddingBlockStart: '200px' }}>
        <Tooltip content="More actions" delayMs={0}>
          <Menu label="Actions">
            <MenuItem>Edit</MenuItem>
            <MenuItem>Archive</MenuItem>
          </Menu>
        </Tooltip>
      </div>,
    );
    // focus(), not Tab: Safari's automation session skips buttons on Tab (MAV-266).
    page.getByRole('button', { name: 'Actions' }).element().focus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    // The menu takes focus from the trigger, which closes the tip.
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menu')).toBeVisible();
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();

    const menu = page.getByRole('menu').element();
    const trigger = page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect();
    expect(menu.getBoundingClientRect().top).toBeCloseTo(
      trigger.bottom + parseFloat(getComputedStyle(menu).marginBlockStart),
      0,
    );
    expect(menu.getBoundingClientRect().left).toBeCloseTo(trigger.left, 0);
  });
});
