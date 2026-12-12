import { useState, type ComponentProps } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Button } from './Button';
import { Dialog, DialogDescription } from './Dialog';

afterEach(async () => {
  cleanup();
  // Tab past the last control of a modal <dialog> hands focus to the browser's own UI, and Firefox
  // keeps it there even after a click. Tab until the page has it back, so the next test's keys
  // reach the page.
  for (let press = 0; press < 12 && !document.hasFocus(); press++) await userEvent.tab();
});

function ConfirmDialog({
  role,
  onBehindFocus,
  isVetoing = false,
  onClose,
}: Pick<ComponentProps<typeof Dialog>, 'role' | 'onClose'> & {
  onBehindFocus?: () => void;
  isVetoing?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Button onFocus={onBehindFocus}>Behind</Button>
      <Dialog
        open={open}
        // A vetoing parent only ever opens it, so Escape has nowhere to go.
        onOpenChange={isVetoing ? (next) => next && setOpen(true) : setOpen}
        role={role}
        onClose={onClose}
        title="Confirm"
        footer={
          <>
            <Button>Cancel</Button>
            <Button>Confirm</Button>
          </>
        }
      >
        Native dialog body.
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('focuses the first footer action when it opens as alertdialog', async () => {
    render(<ConfirmDialog role="alertdialog" />);

    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('is modal through showModal and sets no aria-modal of its own', async () => {
    render(<ConfirmDialog />);

    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');

    const dialog = page.getByRole('dialog', { name: 'Confirm' });
    await expect.element(dialog).toBeVisible();
    expect(dialog.element().matches(':modal')).toBe(true);
    expect(dialog.element().hasAttribute('aria-modal')).toBe(false);
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    render(<ConfirmDialog />);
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
    render(<ConfirmDialog isVetoing onClose={onClose} />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByText('Native dialog body.')).toBeVisible();
    await expect.poll(() => document.querySelector('dialog')?.open).toBe(true);
    // A close the browser queues for a later task would land within two frames.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('never focuses the page behind while Tab and Shift+Tab walk the dialog', async () => {
    const onBehindFocus = vi.fn();
    render(<ConfirmDialog onBehindFocus={onBehindFocus} />);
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

    async function openDialog() {
      page.getByRole('button', { name: 'Open' }).element().focus();
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
        .toBe(true);
      return document.querySelector('dialog')!; // the poll above proves it exists
    }

    it('stays open when the click lands in its own padding', async () => {
      render(<ConfirmDialog />);
      const dialog = await openDialog();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left + 4, y: box.top + 4 });

      expect(dialog.open).toBe(true);
    });

    it('closes when the click lands outside the box, where the backdrop is', async () => {
      render(<ConfirmDialog />);
      const dialog = await openDialog();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8 });

      await expect.poll(() => dialog.open).toBe(false);
    });

    it('stays open for a keyboard-generated click', async () => {
      render(<ConfirmDialog />);
      const dialog = await openDialog();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8, detail: 0 });
      page.getByRole('button', { name: 'Cancel' }).element().focus();
      await userEvent.keyboard('{Enter}');

      expect(dialog.open).toBe(true);
    });

    it('stays open on a backdrop click when it is an alertdialog', async () => {
      render(<ConfirmDialog role="alertdialog" />);
      const dialog = await openDialog();
      const box = dialog.getBoundingClientRect();

      clickAt({ dialog, x: box.left - 8, y: box.top - 8 });

      expect(dialog.open).toBe(true);
    });
  });

  // Fails on main in Chrome and Firefox: a modal <dialog> doesn't wrap focus. Tab from the last
  // footer action leaves the page for the browser's own UI, where APG Dialog (Modal) wraps to the
  // first control. Reported from MAV-209; drop `.fails` once Dialog keeps Tab inside.
  it.fails('keeps focus inside for 12 Tab presses', async () => {
    render(<ConfirmDialog />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);
    // The dialog sets its own initial focus two frames after it opens; wait for that, then start
    // every walk from the same control without asserting a plain dialog's first stop.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    page.getByRole('button', { name: 'Cancel' }).element().focus();

    for (let press = 1; press <= 12; press++) {
      await userEvent.tab();
      expect(
        page.getByRole('dialog', { name: 'Confirm' }).element().contains(document.activeElement),
        `focus is in the dialog after Tab ${press}`,
      ).toBe(true);
    }
  });

  // Fails on main in Chrome and Firefox: a modal <dialog> doesn't wrap focus. Shift+Tab from Close
  // leaves the page for the browser's own UI, where APG Dialog (Modal) wraps to the last control.
  // Reported from MAV-209; drop `.fails` once Dialog keeps Shift+Tab inside.
  it.fails('keeps focus inside for 12 Shift+Tab presses', async () => {
    render(<ConfirmDialog />);
    page.getByRole('button', { name: 'Open' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('dialog')?.contains(document.activeElement))
      .toBe(true);
    // The dialog sets its own initial focus two frames after it opens; wait for that, then start
    // every walk from the same control without asserting a plain dialog's first stop.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    page.getByRole('button', { name: 'Cancel' }).element().focus();

    for (let press = 1; press <= 12; press++) {
      await userEvent.tab({ shift: true });
      expect(
        page.getByRole('dialog', { name: 'Confirm' }).element().contains(document.activeElement),
        `focus is in the dialog after Shift+Tab ${press}`,
      ).toBe(true);
    }
  });

  it('is described by a DialogDescription, never by the body', async () => {
    render(
      <>
        <Dialog defaultOpen title="Body only">
          Body text
        </Dialog>
        <Dialog defaultOpen title="With note">
          <DialogDescription>Short note</DialogDescription>
          Body
        </Dialog>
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
