import { useEffect, useState, type ComponentProps } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import { assertNoAxeViolations } from '@becket-ui/a11y';
import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Drawer, DrawerBody, DrawerDescription, DrawerHeader, DrawerTitle } from './Drawer';
import { VStack } from './Stack';

afterEach(async () => {
  cleanup();
  // Tab past the last control of a modal <dialog> can hand focus to the browser's own UI, and
  // Firefox keeps it there even after a click. Tab until the page has it back, so the next test's
  // keys reach the page.
  for (let press = 0; press < 12 && !document.hasFocus(); press++) await userEvent.tab();
});

function FiltersDrawer({
  role,
  onBehindFocus,
  isVetoing = false,
  onClose,
}: Pick<ComponentProps<typeof Drawer>, 'role' | 'onClose'> & {
  onBehindFocus?: () => void;
  isVetoing?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Button onFocus={onBehindFocus}>Behind</Button>
      <Drawer
        open={open}
        // A vetoing parent only ever opens it, so Escape has nowhere to go.
        onOpenChange={isVetoing ? (next) => next && setOpen(true) : setOpen}
        role={role}
        onClose={onClose}
        title="Filters"
        footer={
          <>
            <Button>Cancel</Button>
            <Button>Apply</Button>
          </>
        }
      >
        Drawer body.
      </Drawer>
    </>
  );
}

describe('Drawer', () => {
  it('focuses the first footer action when it opens as alertdialog', async () => {
    render(<FiltersDrawer role="alertdialog" />);

    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('is modal through showModal and sets no aria-modal of its own', async () => {
    render(<FiltersDrawer />);

    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    const dialog = page.getByRole('dialog', { name: 'Filters' });
    await expect.element(dialog).toBeVisible();
    expect(dialog.element().matches(':modal')).toBe(true);
    expect(dialog.element().hasAttribute('aria-modal')).toBe(false);
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    render(<FiltersDrawer />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);

    await userEvent.keyboard('{Escape}');

    expect(document.querySelector('dialog')?.open).toBe(false);
    await expect.element(page.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('stays open on Escape while the parent keeps it open', async () => {
    const onClose = vi.fn();
    render(<FiltersDrawer isVetoing onClose={onClose} />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByText('Drawer body.')).toBeVisible();
    await expect.poll(() => document.querySelector('dialog')?.open).toBe(true);
    // A close the browser queues for a later task would land within two frames.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('never focuses the page behind while Tab and Shift+Tab walk the drawer', async () => {
    const onBehindFocus = vi.fn();
    render(<FiltersDrawer onBehindFocus={onBehindFocus} />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);
    // The dialog sets its own initial focus two frames after it opens; wait for that, then start
    // every walk from the same control without asserting a plain dialog's first stop.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    page.getByRole('button', { name: 'Cancel' }).element().focus();

    // Shift+Tab first: the first press that leaves the page hands Firefox's keys to its own UI, so
    // the page behind has to be one step back from Close to be reached at all.
    for (let press = 0; press < 12; press++) await userEvent.tab({ shift: true });
    for (let press = 0; press < 12; press++) await userEvent.tab();

    expect(onBehindFocus).not.toHaveBeenCalled();
  });

  it('rings the panel in focusRing when focus starts on it, and drops the ring when focus moves on', async () => {
    render(
      <>
        <FiltersDrawer />
        <span data-testid="ring" style={{ color: 'var(--beckui--colors-focus-ring)' }} />
      </>,
    );
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    const drawer = page.getByRole('dialog', { name: 'Filters' });
    // No field sits outside the footer, so the panel itself takes focus.
    await expect.element(drawer).toHaveFocus();
    expect(drawer.element().matches(':focus-visible')).toBe(true);
    // Polled, here and below: Safari restyles for :focus-visible a beat after focus moves.
    await expect
      .poll(() => {
        const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(
          drawer.element(),
        );
        return { outlineStyle, outlineWidth, outlineOffset, outlineColor };
      })
      .toEqual({
        outlineStyle: 'solid',
        outlineWidth: '2px',
        outlineOffset: '-4px',
        outlineColor: getComputedStyle(page.getByTestId('ring').element()).color,
      });

    page.getByRole('button', { name: 'Cancel' }).element().focus();
    await expect.poll(() => getComputedStyle(drawer.element()).outlineWidth).toBe('0px');
  });

  // Firefox has no `pretty` yet: it drops the value and wraps as usual.
  it.runIf(server.browser === 'chrome')('wraps the body text with text-wrap: pretty', async () => {
    render(<FiltersDrawer />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    await expect.element(page.getByText('Drawer body.')).toBeVisible();
    expect(getComputedStyle(page.getByText('Drawer body.').element()).textWrap).toMatch(/pretty/);
  });

  describe('light dismiss', () => {
    // A synthetic click: WebdriverIO can't click at coordinates the dialog's own box doesn't cover,
    // and the backdrop click the browser dispatches is this same event on the dialog.
    function clickAt({
      dialog,
      x,
      y,
      detail = 1,
    }: {
      dialog: HTMLElement;
      x: number;
      y: number;
      detail?: number;
    }) {
      dialog.dispatchEvent(
        new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail }),
      );
    }

    async function openDrawer() {
      page.getByRole('button', { name: 'Open' }).element().focus();
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
        .toBe(true);
      return document.querySelector('dialog')!; // the poll above proves it exists
    }

    it('stays open when the click lands in its own padding', async () => {
      render(<FiltersDrawer />);
      const dialog = await openDrawer();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left + 4, y: box.top + 4 });

      expect(dialog.open).toBe(true);
    });

    it('closes when the click lands outside the box, where the backdrop is', async () => {
      render(<FiltersDrawer />);
      const dialog = await openDrawer();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8 });

      await expect.poll(() => dialog.open).toBe(false);
    });

    it('stays open for a keyboard-generated click', async () => {
      render(<FiltersDrawer />);
      const dialog = await openDrawer();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8, detail: 0 });
      page.getByRole('button', { name: 'Cancel' }).element().focus();
      await userEvent.keyboard('{Enter}');

      expect(dialog.open).toBe(true);
    });

    it('stays open on a backdrop click when it is an alertdialog', async () => {
      render(<FiltersDrawer role="alertdialog" />);
      const dialog = await openDrawer();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8 });

      expect(dialog.open).toBe(true);
    });
  });

  // Native showModal() doesn't wrap focus the way APG Dialog (Modal) does (MAV-269). Tab from the
  // last control either leaves the page for the browser's own UI, where <body> is the active
  // element, and the next Tab comes back to the drawer, or wraps inside the drawer. Headless Chrome
  // wraps once a click in an earlier test file has given the page browser-level focus (MAV-434).
  // Both keep focus off the inert page behind, so either passes. Safari's automation session skips
  // buttons on Tab, and this drawer holds only buttons, so Safari stays a manual pass.
  it.skipIf(server.browser === 'safari')(
    'moves Tab past the last control to the browser or back into the drawer, never behind it',
    async () => {
      render(<FiltersDrawer />);
      page.getByRole('button', { name: 'Open' }).element().focus();
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
        .toBe(true);
      // The dialog sets its own initial focus two frames after it opens; wait for that, then start
      // every walk from the same control without asserting a plain dialog's first stop.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      page.getByRole('button', { name: 'Cancel' }).element().focus();

      const stops: string[] = [];
      for (let press = 1; press <= 12; press++) {
        await userEvent.tab();
        stops.push(
          page.getByRole('dialog', { name: 'Filters' }).element().contains(document.activeElement)
            ? 'drawer'
            : document.activeElement === document.body
              ? 'browser'
              : 'page',
        );
      }

      expect(stops).not.toContain('page');
      expect(stops.slice(0, 3)).toEqual([
        'drawer',
        expect.stringMatching(/^(browser|drawer)$/),
        'drawer',
      ]);
    },
  );

  // Skipped in Safari for the reason above.
  it.skipIf(server.browser === 'safari')(
    'moves Shift+Tab past Close to the browser or back into the drawer, never behind it',
    async () => {
      render(<FiltersDrawer />);
      page.getByRole('button', { name: 'Open' }).element().focus();
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
        .toBe(true);
      // The dialog sets its own initial focus two frames after it opens; wait for that, then start
      // every walk from the same control without asserting a plain dialog's first stop.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      page.getByRole('button', { name: 'Cancel' }).element().focus();

      const stops: string[] = [];
      for (let press = 1; press <= 12; press++) {
        await userEvent.tab({ shift: true });
        stops.push(
          page.getByRole('dialog', { name: 'Filters' }).element().contains(document.activeElement)
            ? 'drawer'
            : document.activeElement === document.body
              ? 'browser'
              : 'page',
        );
      }

      expect(stops).not.toContain('page');
      expect(stops.slice(0, 3)).toEqual([
        'drawer',
        expect.stringMatching(/^(browser|drawer)$/),
        'drawer',
      ]);
    },
  );

  it('keeps the footer in view and scrolls the body, not the panel, under content taller than the viewport', async () => {
    render(
      <Drawer defaultOpen title="Ships from" footer={<Button>Apply</Button>}>
        <VStack gap="sm">
          {Array.from({ length: 40 }, (_, index) => `Country ${index + 1}`).map((country) => (
            <Checkbox key={country} label={country} />
          ))}
        </VStack>
      </Drawer>,
    );
    await expect.element(page.getByRole('checkbox', { name: 'Country 1' })).toHaveFocus();
    expect(
      page.getByRole('button', { name: 'Apply' }).element().getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(window.innerHeight);
    expect(
      page.getByRole('checkbox', { name: 'Country 40' }).element().getBoundingClientRect().top,
    ).toBeGreaterThan(window.innerHeight);

    // Each option is a tab stop, so a keyboard user reaches the end of the list by moving focus.
    page.getByRole('checkbox', { name: 'Country 40' }).element().focus();

    // Polled: WebKit scrolls to a focused element on a timer, after focus() returns.
    await expect
      .poll(
        () =>
          page.getByRole('checkbox', { name: 'Country 40' }).element().getBoundingClientRect()
            .bottom,
      )
      .toBeLessThanOrEqual(window.innerHeight);
    expect(
      page.getByRole('button', { name: 'Apply' }).element().getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(window.innerHeight);
    // The body scrolled the option into view; the panel around it didn't move.
    expect(page.getByRole('dialog', { name: 'Ships from' }).element().scrollTop).toBe(0);
  });

  it('makes a long text-only body a named tab stop that scrolls from the keyboard', async () => {
    render(
      <Drawer defaultOpen title="Terms" footer={<Button>Accept</Button>}>
        {Array.from({ length: 60 }, (_, index) => `Clause ${index + 1}`).map((clause) => (
          <p key={clause}>{clause}</p>
        ))}
      </Drawer>,
    );
    const body = page.getByRole('region', { name: 'Terms' });
    await expect.element(body).toHaveAttribute('tabindex', '0');
    await assertNoAxeViolations(page.getByRole('dialog', { name: 'Terms' }).element(), {
      environment: 'browser',
    });

    body.element().focus();
    await userEvent.keyboard('{PageDown}');

    await expect.poll(() => body.element().scrollTop).toBeGreaterThan(0);
    expect(getComputedStyle(body.element()).outlineWidth).toBe('2px');
  });

  it('adds no tab stop to a body that fits or that holds a field', async () => {
    render(
      <>
        <Drawer defaultOpen title="Short">
          Drawer body.
        </Drawer>
        <Drawer defaultOpen title="Long form">
          <div style={{ height: '200vh' }}>
            <Checkbox label="Agree" />
          </div>
        </Drawer>
      </>,
    );
    await expect.element(page.getByRole('checkbox', { name: 'Agree' })).toHaveFocus();
    // The observer reports in the frame after layout; two frames leave it time to have run.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    expect(document.querySelectorAll('[role="region"], [tabindex="0"]')).toHaveLength(0);
  });

  it.each([
    [
      'hidden',
      <div hidden>
        <Button>More</Button>
      </div>,
    ],
    [
      'inert',
      <div inert>
        <Button>More</Button>
      </div>,
    ],
    ['visibility: hidden', <Button style={{ visibility: 'hidden' }}>More</Button>],
    ['out of the tab order', <Button tabIndex={-1}>More</Button>],
  ])('makes a long body a tab stop when its only control is %s', async (_, control) => {
    render(
      <Drawer defaultOpen title="Terms">
        <p style={{ height: '200vh' }}>Clause 1</p>
        {control}
      </Drawer>,
    );
    await expect
      .element(page.getByRole('region', { name: 'Terms' }))
      .toHaveAttribute('tabindex', '0');
  });

  it('follows content a child adds and changes by itself after the drawer opened', async () => {
    // style-check keep: the test needs a child with its own state, which the JSX below can't hold.
    function Terms() {
      const [step, setStep] = useState(0);
      // style-check keep: steps from a window event, since a button in the body would be its tab stop.
      useEffect(() => {
        // style-check keep: removeEventListener needs the same function that was added.
        const advance = () => setStep((previous) => previous + 1);
        window.addEventListener('test-advance', advance);
        return () => window.removeEventListener('test-advance', advance);
      }, []);
      return (
        <>
          <p>Terms of sale</p>
          {step > 0 && <p style={{ height: '200vh' }}>Clause 1</p>}
          {step > 1 && <Checkbox label="Agree" />}
        </>
      );
    }
    render(
      <Drawer defaultOpen title="Terms">
        <Terms />
      </Drawer>,
    );
    await expect.element(page.getByText('Terms of sale')).toBeVisible();
    act(() => window.dispatchEvent(new Event('test-advance')));
    await expect
      .element(page.getByRole('region', { name: 'Terms' }))
      .toHaveAttribute('tabindex', '0');

    act(() => window.dispatchEvent(new Event('test-advance')));
    await expect.element(page.getByRole('checkbox', { name: 'Agree' })).toBeInTheDocument();
    await expect.element(page.getByRole('region', { name: 'Terms' })).not.toBeInTheDocument();
  });

  it('makes a long body a tab stop when an attribute of its own hides its only control', async () => {
    render(
      <Drawer defaultOpen title="Terms">
        <style>{'button[data-hidden="true"] { visibility: hidden; }'}</style>
        <p style={{ height: '200vh' }}>Clause 1</p>
        <Button>More</Button>
      </Drawer>,
    );
    await expect.element(page.getByRole('button', { name: 'More' })).toHaveFocus();
    // The observer reports in the frame after layout; two frames leave it time to have run.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(document.querySelector('[role="region"]')).toBeNull();

    page.getByRole('button', { name: 'More' }).element().setAttribute('data-hidden', 'true');

    await expect
      .element(page.getByRole('region', { name: 'Terms' }))
      .toHaveAttribute('tabindex', '0');
  });

  it('makes a long body a tab stop when an attribute on its drawer hides its only control', async () => {
    render(
      <Drawer defaultOpen title="Terms">
        <style>{'dialog[data-compact="true"] button { visibility: hidden; }'}</style>
        <p style={{ height: '200vh' }}>Clause 1</p>
        <Button>More</Button>
      </Drawer>,
    );
    await expect.element(page.getByRole('button', { name: 'More' })).toHaveFocus();
    // The observer reports in the frame after layout; two frames leave it time to have run.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(document.querySelector('[role="region"]')).toBeNull();

    page.getByRole('dialog').element().setAttribute('data-compact', 'true');

    await expect
      .element(page.getByRole('region', { name: 'Terms' }))
      .toHaveAttribute('tabindex', '0');
  });

  it('measures again when an image loads inside a child of fixed height', async () => {
    onTestFinished(() => page.viewport(1024, 768));
    render(
      <Drawer titleFromChild defaultOpen>
        <DrawerHeader>
          <DrawerTitle>Route</DrawerTitle>
        </DrawerHeader>
        {/* A scrollbar that takes room resizes the body when it overflows; the overlay ones of macOS and phones don't. */}
        <DrawerBody style={{ scrollbarWidth: 'none' }}>
          <div style={{ height: '2rem' }}>
            {/* A narrower viewport picks the tall source: a load with no DOM change and no element resized. */}
            <picture>
              <source
                media="(max-width: 900px)"
                srcSet={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="3000"/>')}`}
              />
              <img
                alt="Map"
                src={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')}`}
              />
            </picture>
          </div>
        </DrawerBody>
      </Drawer>,
    );
    await expect.element(page.getByRole('img', { name: 'Map' })).toBeVisible();
    // The observer reports in the frame after layout; two frames leave it time to have run.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(document.querySelector('[role="region"]')).toBeNull();

    await page.viewport(800, 768);

    await expect
      .element(page.getByRole('region', { name: 'Route' }))
      .toHaveAttribute('tabindex', '0');
  });

  it('sits the footer at the end of the panel under short content', async () => {
    render(
      <Drawer defaultOpen title="Filters" footer={<Button>Done</Button>}>
        Drawer body.
      </Drawer>,
    );

    // The panel fills the viewport's height, so the footer sits within its md padding of the
    // viewport's bottom, not right under the text.
    // style-check keep: read once, and tested against both bounds.
    const distance =
      window.innerHeight -
      page.getByRole('button', { name: 'Done' }).element().getBoundingClientRect().bottom;
    // A footer pushed below the viewport would leave a negative distance.
    expect(distance).toBeGreaterThanOrEqual(0);
    expect(distance).toBeLessThan(24);
  });

  it('sits a start drawer on the right edge under dir="rtl"', async () => {
    render(
      <div dir="rtl">
        <Drawer defaultOpen placement="start" title="Filters">
          Drawer body.
        </Drawer>
      </div>,
    );

    const box = document.querySelector('dialog')?.getBoundingClientRect();
    expect(box && Math.round(box.right)).toBe(document.documentElement.clientWidth);
  });

  it('is described by a DrawerDescription, never by the body', async () => {
    render(
      <>
        <Drawer defaultOpen title="Body only">
          Body text
        </Drawer>
        <Drawer defaultOpen title="With note">
          <DrawerDescription>Short note</DrawerDescription>
          Body
        </Drawer>
      </>,
    );

    await expect
      .element(page.getByRole('dialog', { name: 'Body only' }))
      .toHaveAccessibleDescription('');
    await expect
      .element(page.getByRole('dialog', { name: 'With note' }))
      .toHaveAccessibleDescription('Short note');
  });
});
