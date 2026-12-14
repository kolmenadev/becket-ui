import { act, cleanup, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { Menu, MenuItem, type MenuProps } from './Menu';

afterEach(cleanup);

function Actions(props: Partial<MenuProps>) {
  return (
    <Menu label="Actions" {...props}>
      <MenuItem>Edit</MenuItem>
      <MenuItem>Duplicate</MenuItem>
      <MenuItem>Archive</MenuItem>
    </Menu>
  );
}

// The popover, closed or open. Through the trigger, because Testing Library names no hidden element,
// and a closed popover is display: none.
function menuNamed(name: string) {
  const menu = document.getElementById(
    page.getByRole('button', { name }).element().getAttribute('popovertarget') ?? '',
  );
  if (!menu) throw new Error(`The ${name} trigger names no popover`);
  return menu;
}

// A real press at a viewport point. WebdriverIO offsets a click from the center of the element it's
// given, and a locator can't reach into a closed shadow root, so the press goes through `origin`.
async function pressAt(origin: Element, point: { x: number; y: number }) {
  const box = origin.getBoundingClientRect();
  await userEvent.click(page.elementLocator(origin), {
    x: Math.round(point.x - box.left - box.width / 2),
    y: Math.round(point.y - box.top - box.height / 2),
  });
}

// focus(), not Tab: Safari's automation session skips buttons on Tab, and the trigger is one (MAV-266).
async function openWith(keys: string, name = 'Actions') {
  page.getByRole('button', { name }).element().focus();
  await userEvent.keyboard(keys);
  await expect.poll(() => menuNamed(name).matches(':popover-open')).toBe(true);
}

describe('Menu', () => {
  it('returns focus to the trigger after Enter activates an item', async () => {
    render(<Actions />);

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();
    expect(menuNamed('Actions').matches(':popover-open')).toBe(false);
  });

  it('keeps focus when an item moves it outside the menu', async () => {
    render(
      <>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
          <MenuItem
            onClick={() => {
              screen.getByRole('button', { name: 'Outside' }).focus();
            }}
          >
            Duplicate
          </MenuItem>
        </Menu>
        <button type="button">Outside</button>
      </>,
    );

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect.element(page.getByRole('button', { name: 'Outside' })).toHaveFocus();
    expect(menuNamed('Actions').matches(':popover-open')).toBe(false);
  });

  it('returns focus to the trigger when focus falls to the body', async () => {
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem onClick={(event) => event.currentTarget.blur()}>Duplicate</MenuItem>
      </Menu>,
    );

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();
  });

  it('stays open on the item when the click is cancelled', async () => {
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Duplicate
        </MenuItem>
      </Menu>,
    );

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(menuNamed('Actions').matches(':popover-open')).toBe(true);
    expect(page.getByRole('menuitem', { name: 'Duplicate' }).element()).toHaveFocus();
  });

  // APG Menu Button, keyboard interaction (https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/):
  // Enter, Space and Down Arrow open the menu and focus its first item. Up Arrow has its own test.
  it.each([
    ['{Enter}', 'Edit'],
    [' ', 'Edit'],
    ['{ArrowDown}', 'Edit'],
    ['{ArrowUp}', 'Archive'],
  ])('opens on %j from the trigger and focuses %s', async (key, item) => {
    render(<Actions />);

    await openWith(key);
    // Give a second move two frames to land before reading focus, so a right answer on the way
    // can't pass for the final one.
    await expect.element(page.getByRole('menuitem', { name: item })).toHaveFocus();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(page.getByRole('menuitem', { name: item }).element()).toHaveFocus();
  });

  // APG Menu Button and Menu, keyboard interaction, in an open menu: Down and Up Arrow move and wrap,
  // Home and End move to the first and last item, Escape closes the menu and returns focus to the
  // button, Tab closes it and moves to the next element in the tab sequence. Shift+Tab closes it
  // and leaves focus on the button (RFC Interactive primitives, Menu keyboard model).
  it.for<[string, string, boolean]>([
    ['{ArrowDown}{ArrowDown}', 'Archive', true],
    ['{ArrowDown}{ArrowDown}{ArrowDown}', 'Edit', true],
    ['{ArrowUp}', 'Archive', true],
    ['{End}', 'Archive', true],
    ['{End}{Home}', 'Edit', true],
    ['{Escape}', 'Actions', false],
    ['{Tab}', 'After', false],
    ['{Shift>}{Tab}{/Shift}', 'Actions', false],
  ])('moves focus for %s in the open menu to %s', async ([keys, target, isOpen], { skip }) => {
    // Safari's automation session skips buttons on Tab (its Tab-to-highlight setting is not honored there), so a test that Tabs to a button can't reach it (MAV-266).
    skip(keys === '{Tab}' && server.browser === 'safari');
    render(
      <>
        <Button>Before</Button>
        <Actions />
        <Button>After</Button>
      </>,
    );
    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    await userEvent.keyboard(keys);

    await expect.element(page.getByText(target, { exact: true })).toHaveFocus();
    expect(menuNamed('Actions').matches(':popover-open')).toBe(isOpen);
  });

  it('focuses a disabled item with the arrows and does nothing when it is activated', async () => {
    const onClick = vi.fn();
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem disabled onClick={onClick}>
          Duplicate
        </MenuItem>
      </Menu>,
    );
    const disabled = page.getByRole('menuitem', { name: 'Duplicate' });

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(disabled).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(disabled);

    expect(onClick).not.toHaveBeenCalled();
    expect(menuNamed('Actions').matches(':popover-open')).toBe(true);
    expect(disabled.element()).toHaveFocus();
    expect(disabled.element().getAttribute('aria-disabled')).toBe('true');
    expect(disabled.element().hasAttribute('disabled')).toBe(false);
  });

  it('closes on a press outside, leaves focus where the press put it, and stays open on a press inside', async () => {
    render(
      <>
        <p>Outside</p>
        <Actions />
      </>,
    );
    // A press, not a key: the old outside-press listener once ignored the first press after one on
    // the trigger.
    await userEvent.click(page.getByRole('button', { name: 'Actions' }));
    const menu = menuNamed('Actions');
    await expect.poll(() => menu.matches(':popover-open')).toBe(true);

    // On the menu's padding, so no item is activated.
    await pressAt(menu, {
      x: menu.getBoundingClientRect().left + 3,
      y: menu.getBoundingClientRect().top + 3,
    });
    expect(menu.matches(':popover-open')).toBe(true);

    await userEvent.click(page.getByText('Outside'));
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    expect(document.activeElement).not.toBe(
      page.getByRole('button', { name: 'Actions' }).element(),
    );
  });

  it('closes on a press on its trigger while open', async () => {
    const onOpenChange = vi.fn();
    render(<Actions onOpenChange={onOpenChange} />);
    await userEvent.click(page.getByRole('button', { name: 'Actions' }));
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(true);

    await userEvent.click(page.getByRole('button', { name: 'Actions' }));

    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  // jsdom has no light dismiss, so these moved here from Menu.test.tsx (MAV-196 comment 10943).
  it.each(['open', 'closed'] as const)(
    'stays open on a press inside and closes on a press outside, in a %s shadow root',
    async (mode) => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const mount = host.attachShadow({ mode }).appendChild(document.createElement('div'));
      const outside = document.body.appendChild(document.createElement('p'));
      onTestFinished(() => outside.remove());
      outside.textContent = 'Outside';
      render(<Actions />, { container: mount });
      const trigger = mount.querySelector('button');
      const menu = mount.querySelector<HTMLElement>('[role="menu"]');
      if (!trigger || !menu) throw new Error('The menu did not render');

      // Through the host: a locator can't reach into a closed shadow root.
      await pressAt(host, {
        x: trigger.getBoundingClientRect().left + 3,
        y: trigger.getBoundingClientRect().top + 3,
      });
      await expect.poll(() => menu.matches(':popover-open')).toBe(true);
      // On the menu's padding, so no item is activated.
      await pressAt(host, {
        x: menu.getBoundingClientRect().left + 3,
        y: menu.getBoundingClientRect().top + 3,
      });
      expect(menu.matches(':popover-open')).toBe(true);
      // aria-expanded follows the queued toggle event, so it can lag :popover-open.
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');

      await userEvent.click(outside);
      await expect.poll(() => menu.matches(':popover-open')).toBe(false);
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false');
    },
  );

  it('closes the first menu when a second one opens', async () => {
    render(
      <>
        <Actions label="First" />
        <Actions label="Second" />
      </>,
    );
    await userEvent.click(page.getByRole('button', { name: 'First' }));
    await expect.poll(() => menuNamed('First').matches(':popover-open')).toBe(true);

    await userEvent.click(page.getByRole('button', { name: 'Second' }));

    await expect.poll(() => menuNamed('Second').matches(':popover-open')).toBe(true);
    expect(menuNamed('First').matches(':popover-open')).toBe(false);
    // The first menu's toggle event is queued, so aria-expanded can lag :popover-open.
    await expect
      .element(page.getByRole('button', { name: 'First' }))
      .toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when focus moves to another control, and keeps focus there', async () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Actions />
      </>,
    );
    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    screen.getByRole('button', { name: 'Elsewhere' }).focus();

    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    expect(page.getByRole('button', { name: 'Elsewhere' }).element()).toHaveFocus();
  });

  it('closes on Escape inside a modal Dialog, which stays open, with focus on the trigger', async () => {
    render(
      <Dialog open title="Project">
        <Actions />
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    await expect.poll(() => dialog.matches(':modal')).toBe(true);
    // The Dialog places its initial focus two frames after it opens; a menu opened sooner loses focus to it.
    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();

    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');

    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  // Auto popovers close every open one that isn't their ancestor. MAV-98's Popover and ToggleTip
  // aren't on main yet, so a plain auto popover stands in for them.
  it('stays inside an open auto popover that holds it, and closes one that does not', async () => {
    render(
      <>
        <div popover="auto" data-testid="outer">
          <Actions />
        </div>
        <div popover="auto" data-testid="unrelated">
          Unrelated
        </div>
      </>,
    );
    const outer = screen.getByTestId('outer');
    const unrelated = screen.getByTestId('unrelated');
    outer.showPopover();

    await openWith('{Enter}');
    expect(outer.matches(':popover-open')).toBe(true);

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    expect(outer.matches(':popover-open')).toBe(true);
    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();

    outer.hidePopover();
    unrelated.showPopover();
    render(<Actions label="Standalone" />);
    await openWith('{Enter}', 'Standalone');
    expect(unrelated.matches(':popover-open')).toBe(false);
  });

  it('draws over an ancestor that clips its overflow', async () => {
    render(
      <div style={{ overflow: 'hidden', height: 40 }}>
        <Actions />
      </div>,
    );
    await openWith('{Enter}');
    const { left, top, width, height } = page
      .getByRole('menuitem', { name: 'Archive' })
      .element()
      .getBoundingClientRect();

    expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(
      page.getByRole('menuitem', { name: 'Archive' }).element(),
    );
  });

  it.each(['{Escape}', '{Enter}'])('calls onOpenChange(false) once on %s', async (key) => {
    const onOpenChange = vi.fn();
    render(<Actions onOpenChange={onOpenChange} />);
    await openWith('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    await userEvent.keyboard(key);

    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    await expect.element(page.getByRole('button', { name: 'Actions' })).toHaveFocus();
    // Two frames, so a late second call would have landed.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('opens and closes from a controlled open, and reports each change', async () => {
    const onOpenChange = vi.fn();
    // style-check keep: a component, because the controlled state takes a hook.
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open actions
          </button>
          <Actions
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
          />
          <output>{open ? 'open' : 'closed'}</output>
        </>
      );
    }
    render(<Controlled />);

    await userEvent.click(page.getByRole('button', { name: 'Open actions' }));
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(true);
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    await expect.element(page.getByRole('status')).toHaveTextContent('closed');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('opens again when open stays true and nothing handles onOpenChange', async () => {
    render(
      <>
        <p>Outside</p>
        <Actions open />
      </>,
    );
    const menu = menuNamed('Actions');
    // aria-expanded follows the toggle event, so the opening one has fired before the listener below.
    await expect
      .element(page.getByRole('button', { name: 'Actions' }))
      .toHaveAttribute('aria-expanded', 'true');
    // style-check keep: the listener is added before the presses below, to record every toggle.
    const states: string[] = [];
    menu.addEventListener('toggle', (event) => states.push(event.newState));

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => states).toEqual(['closed', 'open']);
    await userEvent.click(page.getByText('Outside'));
    await expect.poll(() => states).toEqual(['closed', 'open', 'closed', 'open']);
    expect(menu.matches(':popover-open')).toBe(true);
  });

  it('closes again when open stays false and nothing handles onOpenChange', async () => {
    render(<Actions open={false} />);
    const menu = menuNamed('Actions');
    // style-check keep: the listener is added before the press below, to record every toggle.
    const states: string[] = [];
    menu.addEventListener('toggle', (event) => states.push(event.newState));

    await userEvent.click(page.getByRole('button', { name: 'Actions' }));

    await expect.poll(() => states).toEqual(['open', 'closed']);
    expect(menu.matches(':popover-open')).toBe(false);
  });

  it('opens on mount with defaultOpen and closes for good on Escape', async () => {
    render(<Actions defaultOpen />);
    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(true);
    await expect.element(page.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => menuNamed('Actions').matches(':popover-open')).toBe(false);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(menuNamed('Actions').matches(':popover-open')).toBe(false);
  });

  // MAV-210: the open popup is named from its trigger, each menu from its own.
  it('finds the open popup by its name, and names each menu from its own trigger', async () => {
    render(
      <>
        <Actions />
        <Actions label="More" />
      </>,
    );
    await openWith('{Enter}');

    await expect.element(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
    expect(page.getByRole('menu', { name: 'More' }).elements()).toEqual([]);
    expect(menuNamed('More').getAttribute('aria-labelledby')).toBe(
      page.getByRole('button', { name: 'More' }).element().id,
    );
  });

  it('never says collapsed while open', async () => {
    render(<Actions />);
    const trigger = page.getByRole('button', { name: 'Actions' });
    // style-check keep: the observer is created before the clicks below, to record every value.
    const values: (string | null)[] = [];
    const observer = new MutationObserver(() =>
      values.push(trigger.element().getAttribute('aria-expanded')),
    );
    observer.observe(trigger.element(), { attributeFilter: ['aria-expanded'] });
    onTestFinished(() => observer.disconnect());

    await openWith('{Enter}');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');

    expect(values).toEqual(['true', 'false']);
  });

  // Runtime tier enhanced: server HTML with no React on the page opens and its items are reachable.
  it.skipIf(server.browser === 'safari')(
    'opens with Enter and reaches an item with Tab from static HTML with no hydration',
    async () => {
      // No React root: nothing on the page can hydrate it.
      const container = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => container.remove());
      container.innerHTML = renderToStaticMarkup(<Actions />);
      const trigger = container.querySelector('button');
      const menu = container.querySelector<HTMLElement>('[role="menu"]');
      if (!trigger || !menu) throw new Error('The menu did not render');

      expect(trigger.hasAttribute('aria-expanded')).toBe(false);
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      expect(menu.matches(':popover-open')).toBe(true);
      await userEvent.keyboard('{Tab}');

      expect(document.activeElement).toBe(container.querySelector('[role="menuitem"]'));
    },
  );

  it('takes the items out of Tab order and sets aria-expanded once hydrated', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(<Actions />);
    const items = [...container.querySelectorAll('[role="menuitem"]')];
    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([null, null, null]);
    expect(container.querySelector('button')?.hasAttribute('aria-expanded')).toBe(false);

    // style-check keep: the cleanup unmounts this root; inlined, it would hydrate a second one.
    const root = await act(() => hydrateRoot(container, <Actions />));
    onTestFinished(() => root.unmount());

    await expect
      .poll(() => items.map((item) => item.getAttribute('tabindex')))
      .toEqual(['-1', '-1', '-1']);
    expect(container.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  });
});

// CSS anchor positioning where the engine has it; JS placement where it doesn't. Chrome and Firefox
// stand in for an engine without it when the test turns the support check and the anchor off.
describe.each([
  ['anchor positioning', false],
  ['JS placement', true],
])('Menu placement with %s', (_, isFallback) => {
  function emulateFallback() {
    if (!isFallback) return;
    vi.spyOn(CSS, 'supports').mockReturnValue(false);
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    const style = document.head.appendChild(document.createElement('style'));
    onTestFinished(() => style.remove());
    // The JS placement's inline insets already win over the recipe's anchor() ones.
    style.textContent =
      '[popover] { position-anchor: none !important; position-try-fallbacks: none !important; }';
  }

  it('is under the trigger and start-aligned before the first frame', () => {
    emulateFallback();
    render(<Actions />);
    const trigger = page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect();
    const menu = menuNamed('Actions');

    menu.showPopover();

    const box = menu.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(menu).marginBlockStart);
    expect(gap).toBeGreaterThan(0);
    expect(box.top).toBeCloseTo(trigger.bottom + gap, 0);
    expect(box.left).toBeCloseTo(trigger.left, 0);
  });

  it('lines up with the trigger on the right under dir="rtl"', async () => {
    emulateFallback();
    render(
      <div dir="rtl" style={{ display: 'flex', justifyContent: 'center' }}>
        <Actions />
      </div>,
    );

    await openWith('{Enter}');

    expect(menuNamed('Actions').getBoundingClientRect().right).toBeCloseTo(
      page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect().right,
      0,
    );
  });

  it('opens above the trigger when there is no room under it', async () => {
    emulateFallback();
    render(
      <div style={{ position: 'fixed', insetBlockEnd: 0, insetInlineStart: 0 }}>
        <Actions />
      </div>,
    );

    // TEMP MAV-196 diagnostics for Safari, removed before merge.
    const diag: string[] = [];
    const probe = menuNamed('Actions');
    const snap = (label: string) => {
      const r = probe.getBoundingClientRect();
      const t = page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect();
      diag.push(
        `${label} t=${Math.round(performance.now())} open=${probe.matches(':popover-open')} style="${probe.getAttribute('style')}" menu=${r.top},${r.bottom},${r.height} trigger=${t.top},${t.bottom} cs.top=${getComputedStyle(probe).top} cs.pos=${getComputedStyle(probe).position} mt=${getComputedStyle(probe).marginBlockStart}`,
      );
    };
    new MutationObserver(() => snap('mutation')).observe(probe, { attributeFilter: ['style'] });
    probe.addEventListener('beforetoggle', () => snap('beforetoggle'));
    probe.addEventListener('toggle', () => snap('toggle'));
    diag.push(
      `inner=${window.innerWidth}x${window.innerHeight} client=${document.documentElement.clientHeight} vv=${window.visualViewport?.height} supports=${CSS.supports('anchor-name: --a')} ua=${navigator.userAgent}`,
    );

    await openWith('{Enter}');
    snap('opened');
    // The JS placement measures the open menu a frame after it shows.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    snap('raf1');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    snap('raf2');
    await new Promise((resolve) => setTimeout(resolve, 200));
    snap('200ms');
    console.error(`MAV196DIAG ${server.browser}\n${diag.join('\n')}`);

    const menu = menuNamed('Actions');
    // flip-block moves the recipe's start margin to the end; the JS placement keeps it at the start.
    expect(menu.getBoundingClientRect().bottom, diag.join('\n')).toBeCloseTo(
      page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect().top -
        Math.max(
          parseFloat(getComputedStyle(menu).marginBlockStart),
          parseFloat(getComputedStyle(menu).marginBlockEnd),
        ),
      0,
    );
  });

  it('follows the trigger when the page scrolls', async () => {
    emulateFallback();
    render(
      <div style={{ paddingBlock: '100px 2000px' }}>
        <Actions />
      </div>,
    );
    await openWith('{Enter}');

    window.scrollBy(0, 60);
    onTestFinished(() => window.scrollTo(0, 0));

    const menu = menuNamed('Actions');
    await expect
      .poll(() => menu.getBoundingClientRect().top)
      .toBeCloseTo(
        page.getByRole('button', { name: 'Actions' }).element().getBoundingClientRect().bottom +
          parseFloat(getComputedStyle(menu).marginBlockStart),
        0,
      );
    expect(menu.matches(':popover-open')).toBe(true);
  });
});
