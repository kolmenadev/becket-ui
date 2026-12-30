import { useState } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';
import { ToastProvider, useToast } from './Toast';

afterEach(async () => {
  cleanup();
  // Same as Dialog.browser.test.tsx: give the page focus back for the next test's keys.
  for (let press = 0; press < 12 && !document.hasFocus(); press++) await userEvent.tab();
});

// style-check keep: useToast needs the provider above it, so it runs in a child component.
function ArchiveButton() {
  // style-check keep: a hook, so it can't be called inside the click handler.
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast.show({ id: 'archived', title: 'Item archived', action: <Button>Undo</Button> })
      }
    >
      Archive
    </Button>
  );
}

describe.each([
  ['Dialog', Dialog],
  ['Drawer', Drawer],
])('Toast from a %s', (_, Modal) => {
  it('is visible and its buttons take focus, while the modal is open and after it closes', async () => {
    render(
      <ToastProvider>
        <Modal defaultOpen title="Archive">
          <ArchiveButton />
        </Modal>
      </ToastProvider>,
    );
    await expect.element(page.getByRole('dialog', { name: 'Archive' })).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: 'Archive' }));

    await expect.element(page.getByText('Item archived')).toBeVisible();
    // An inert button can't take focus, so focus proves that neither the toast nor the live list
    // it is in is inert, and so hidden from assistive technology.
    for (const name of ['Undo', 'Dismiss']) {
      const button = page.getByRole('button', { name }).element();
      button.focus();
      expect(document.activeElement).toBe(button);
    }

    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await expect.poll(() => document.querySelector('dialog')?.open).toBe(false);

    await expect.element(page.getByText('Item archived')).toBeVisible();
    for (const name of ['Undo', 'Dismiss']) {
      const button = page.getByRole('button', { name }).element();
      button.focus();
      expect(document.activeElement).toBe(button);
    }
  });

  it('sits in the corner of the viewport, unclipped by the modal', async () => {
    render(
      <ToastProvider>
        <Modal defaultOpen title="Archive">
          <ArchiveButton />
        </Modal>
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    const box = page.getByText('Item archived').element().closest('li')?.getBoundingClientRect();
    expect(box?.right).toBeGreaterThan(window.innerWidth - 64);
    expect(box?.right).toBeLessThanOrEqual(window.innerWidth);
    expect(box?.bottom).toBeGreaterThan(window.innerHeight - 64);
    expect(box?.bottom).toBeLessThanOrEqual(window.innerHeight);
    // Clipped or covered, the point would hit the dialog or the backdrop instead.
    expect(
      page
        .getByText('Item archived')
        .element()
        .closest('li')
        ?.contains(document.elementFromPoint((box?.left ?? 0) + 8, (box?.bottom ?? 0) - 8)),
    ).toBe(true);
  });

  it('stays on the page when the open modal is removed', async () => {
    // style-check keep: the modal removes itself, so the state lives in a component of its own.
    function RemovableModal() {
      const [isShown, setIsShown] = useState(true);
      return (
        isShown && (
          <Modal defaultOpen title="Archive">
            <ArchiveButton />
            <Button onClick={() => setIsShown(false)}>Done</Button>
          </Modal>
        )
      );
    }
    render(
      <ToastProvider>
        <RemovableModal />
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: 'Done' }));
    expect(document.querySelector('dialog')).toBe(null);

    await expect.element(page.getByText('Item archived')).toBeVisible();
    const undo = page.getByRole('button', { name: 'Undo' }).element();
    undo.focus();
    expect(document.activeElement).toBe(undo);
  });

  it('keeps the same live list, and its timers, while a modal opens and closes', async () => {
    // style-check keep: the open state is shared by a button outside the modal and one inside it.
    function SavePage() {
      const [open, setOpen] = useState(false);
      // style-check keep: a hook, so it can't be called inside the click handlers.
      const toast = useToast();
      return (
        <>
          <Button onClick={() => toast.show({ title: 'Link copied', duration: 4000 })}>Copy</Button>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <Modal open={open} onOpenChange={setOpen} title="Edit">
            <Button
              onClick={() => {
                toast.show({ title: 'Saved' });
                setOpen(false);
              }}
            >
              Save
            </Button>
          </Modal>
        </>
      );
    }
    render(
      <ToastProvider>
        <SavePage />
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Copy' }));
    // style-check keep: read right after the toast is shown, before the waits below.
    const copiedAt = performance.now();
    // style-check keep: the node before the modal opens, compared with the one after.
    const list = page.getByText('Link copied').element().closest('ol');
    // Half the countdown, which leaves the other half for a click in Safari on CI (up to 760 ms).
    await new Promise((resolve) => setTimeout(resolve, 2000));

    await userEvent.click(page.getByRole('button', { name: 'Open' }));
    await expect.element(page.getByRole('dialog', { name: 'Edit' })).toBeVisible();
    expect(page.getByText('Link copied').element().closest('ol')).toBe(list);
    // A remounted list would restart the 4000 ms countdown when the modal opened, at least 2000 ms
    // after the toast showed, so the toast would stay past this deadline.
    await expect
      .poll(() => document.body.textContent?.includes('Link copied'), {
        timeout: copiedAt + 4500 - performance.now(),
      })
      .toBe(false);

    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await expect.poll(() => document.querySelector('dialog')?.open).toBe(false);
    // The toast went into this list while the modal was still open; a list mounted after the
    // modal closed would hold it from its first render, and wouldn't announce it.
    expect(page.getByText('Saved').element().closest('ol')).toBe(list);
    await expect.element(page.getByText('Saved')).toBeVisible();
  });

  it('takes the theme around the provider before, while and after a modal is open', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    onTestFinished(() => document.documentElement.removeAttribute('data-theme'));
    const { rerender } = render(<></>);
    for (const open of [false, true, false]) {
      rerender(
        <>
          <Alert role="none" data-testid="light" title="Light" />
          <div data-theme="dark">
            <Alert role="none" data-testid="dark" title="Dark" />
            <ToastProvider>
              <ArchiveButton />
              <Modal open={open} title="Edit">
                Body
              </Modal>
            </ToastProvider>
          </div>
        </>,
      );
      await expect.poll(() => document.querySelector('dialog')?.open).toBe(open);
      if (!open) await userEvent.click(page.getByRole('button', { name: 'Archive' }));
      await expect.element(page.getByText('Item archived')).toBeVisible();

      const [light, dark, toast] = [
        page.getByTestId('light').element(),
        page.getByTestId('dark').element(),
        page.getByText('Item archived').element().closest('li')?.lastElementChild,
      ].map((alert) => {
        if (!alert) throw new Error('The toast has no Alert to read colors from.');
        return [getComputedStyle(alert).backgroundColor, getComputedStyle(alert).color];
      });
      expect(dark).not.toEqual(light);
      expect(toast).toEqual(dark);
    }
  });

  it('stays in place when the provider is inside the open modal', async () => {
    render(
      <Modal defaultOpen title="Archive">
        <div data-testid="scope" data-theme="dark">
          <ToastProvider>
            <ArchiveButton />
          </ToastProvider>
        </div>
      </Modal>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    const undo = page.getByRole('button', { name: 'Undo' }).element();
    expect(page.getByTestId('scope').element().contains(undo)).toBe(true);
    undo.focus();
    expect(document.activeElement).toBe(undo);
  });

  it('follows the modal that opened last, then the one below it, whatever their order in the tree', async () => {
    const { rerender } = render(<></>);
    for (const top of ['', 'Edit', 'Confirm', 'Edit']) {
      rerender(
        <ToastProvider>
          <ArchiveButton />
          <Modal open={top === 'Confirm'} title="Confirm">
            Sure?
          </Modal>
          <Modal open={top !== ''} title="Edit">
            Body
          </Modal>
        </ToastProvider>,
      );
      if (!top) await userEvent.click(page.getByRole('button', { name: 'Archive' }));
      await expect.element(page.getByText('Item archived')).toBeVisible();

      const undo = [...document.querySelectorAll('button')].find(
        (button) => button.textContent === 'Undo',
      );
      await expect
        .poll(() => undo?.closest('dialog')?.querySelector('h2')?.textContent ?? '')
        .toBe(top);
      undo?.focus();
      expect(document.activeElement).toBe(undo);
    }
  });

  it("keeps the provider's theme in a modal under another theme", async () => {
    render(
      <div data-theme="dark">
        <Alert role="none" data-testid="dark" title="Dark" />
        <ToastProvider>
          <div data-theme="light">
            <Modal defaultOpen title="Edit">
              <ArchiveButton />
            </Modal>
          </div>
        </ToastProvider>
      </div>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    const [dark, toast] = [
      page.getByTestId('dark').element(),
      page.getByText('Item archived').element().closest('li')?.lastElementChild,
    ].map((alert) => {
      if (!alert) throw new Error('The toast has no Alert to read colors from.');
      return [getComputedStyle(alert).backgroundColor, getComputedStyle(alert).color];
    });
    expect(toast).toEqual(dark);
  });

  it('follows a theme change around the provider while a modal under another theme is open', async () => {
    render(
      <div data-testid="scope" data-theme="dark">
        <Alert role="none" data-testid="scoped" title="Scoped" />
        <ToastProvider>
          <div data-theme="light">
            <Modal defaultOpen title="Edit">
              <ArchiveButton />
            </Modal>
          </div>
        </ToastProvider>
      </div>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    page.getByTestId('scope').element().setAttribute('data-theme', 'light');

    await expect
      .poll(() =>
        [
          page.getByTestId('scoped').element(),
          page.getByText('Item archived').element().closest('li')?.lastElementChild,
        ].map((alert) => alert && getComputedStyle(alert).backgroundColor),
      )
      .toSatisfy(([scoped, toast]) => scoped === toast);
  });

  it('keeps the default dark theme in a modal under a light theme', async () => {
    render(
      <>
        <Alert role="none" data-testid="default" title="Default" />
        <ToastProvider>
          <div data-theme="light">
            <Modal defaultOpen title="Edit">
              <ArchiveButton />
            </Modal>
          </div>
        </ToastProvider>
      </>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();

    const [fallback, toast] = [
      page.getByTestId('default').element(),
      page.getByText('Item archived').element().closest('li')?.lastElementChild,
    ].map((alert) => {
      if (!alert) throw new Error('The toast has no Alert to read colors from.');
      return [getComputedStyle(alert).backgroundColor, getComputedStyle(alert).color];
    });
    expect(toast).toEqual(fallback);
  });

  it('opens a modal from inside a toast that starts on its field, keeps the region where it is, and stays modal under another modal', async () => {
    // style-check keep: useToast needs the provider above it, so it runs in a child component.
    function DetailsButton() {
      // style-check keep: a hook, so it can't be called inside the click handler.
      const toast = useToast();
      return (
        <Button
          onClick={() =>
            toast.show({
              title: 'Upload failed',
              description: (
                <Modal defaultOpen title="Details">
                  <Button>Got it</Button>
                </Modal>
              ),
            })
          }
        >
          Upload
        </Button>
      );
    }
    render(
      <ToastProvider>
        <DetailsButton />
        <dialog>Other</dialog>
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Upload' }));

    await expect.element(page.getByRole('button', { name: 'Got it' })).toHaveFocus();
    expect(page.getByText('Upload failed').element().closest('dialog')).toBe(null);

    const other = [...document.querySelectorAll('dialog')].find(
      (dialog) => dialog.textContent === 'Other',
    );
    other?.showModal();
    // The observer runs before the next task; a timeout leaves it time to have run.
    await new Promise((resolve) => setTimeout(resolve, 50));
    other?.close();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(page.getByRole('dialog', { name: 'Details' }).element().matches(':modal')).toBe(true);
  });

  it('leaves a modal that outlives the provider, and comes back with it', async () => {
    // style-check keep: the modal outside the provider mounts and unmounts it.
    function Page() {
      const [hasProvider, setHasProvider] = useState(true);
      return (
        <>
          {hasProvider && <ToastProvider />}
          <Modal defaultOpen title="Settings">
            <Button onClick={() => setHasProvider(!hasProvider)}>Toggle</Button>
          </Modal>
        </>
      );
    }
    render(<Page />);
    await expect
      .poll(() => document.querySelectorAll('dialog section[aria-label="Notifications"]').length)
      .toBe(1);

    await userEvent.click(page.getByRole('button', { name: 'Toggle' }));
    expect(document.querySelectorAll('section[aria-label="Notifications"]').length).toBe(0);

    await userEvent.click(page.getByRole('button', { name: 'Toggle' }));
    expect(document.querySelectorAll('dialog section[aria-label="Notifications"]').length).toBe(1);
  });

  it('adds no box to the page or to the modal, so a flex parent gets no extra gap', async () => {
    const { rerender } = render(<></>);
    for (const open of [false, true]) {
      rerender(
        <div data-testid="page" style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          <ToastProvider>
            <ArchiveButton />
            <Modal open={open} title="Edit">
              Body
            </Modal>
          </ToastProvider>
        </div>,
      );
      await expect.poll(() => document.querySelector('dialog')?.open).toBe(open);
      if (!open) await userEvent.click(page.getByRole('button', { name: 'Archive' }));
      await expect.element(page.getByText('Item archived')).toBeVisible();

      expect(page.getByTestId('page').element().getBoundingClientRect().height).toBe(
        // Not by role: the button is inert while the modal is open.
        [...document.querySelectorAll('button')]
          .find((button) => button.textContent === 'Archive')
          ?.getBoundingClientRect().height,
      );
      expect(
        page
          .getByText('Item archived')
          .element()
          .closest('section')
          ?.parentElement?.getClientRects(),
      ).toHaveLength(0);
    }
  });
});

describe('Toast with native modals', () => {
  it('goes back on top with a modal closed and shown again in one task', async () => {
    render(
      <ToastProvider>
        <ArchiveButton />
        <dialog>Edit</dialog>
        <dialog>Confirm</dialog>
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();
    const [edit, confirm] = document.querySelectorAll('dialog');
    const toast = page.getByText('Item archived').element();

    edit.showModal();
    confirm.showModal();
    await expect.poll(() => confirm.contains(toast)).toBe(true);

    edit.close();
    edit.showModal();
    await expect.poll(() => edit.contains(toast)).toBe(true);
  });

  it('stays on top when a modal below has its open attribute set again', async () => {
    render(
      <ToastProvider>
        <ArchiveButton />
        <dialog>Edit</dialog>
        <dialog>Confirm</dialog>
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Archive' }));
    await expect.element(page.getByText('Item archived')).toBeVisible();
    const [edit, confirm] = document.querySelectorAll('dialog');
    const toast = page.getByText('Item archived').element();
    edit.showModal();
    confirm.showModal();
    await expect.poll(() => confirm.contains(toast)).toBe(true);

    edit.setAttribute('open', '');
    // The observer runs before the next task; a timeout leaves it time to have run.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(confirm.contains(toast)).toBe(true);
  });

  it('dismisses on time after the modal holding the focused toast is removed outside React', async () => {
    // style-check keep: useToast needs the provider above it, so it runs in a child component.
    function CopyButton() {
      // style-check keep: a hook, so it can't be called inside the click handler.
      const toast = useToast();
      return (
        <Button onClick={() => toast.show({ title: 'Link copied', duration: 300 })}>Copy</Button>
      );
    }
    render(
      <ToastProvider>
        <CopyButton />
        <div>
          <dialog>Edit</dialog>
        </div>
      </ToastProvider>,
    );
    await userEvent.click(page.getByRole('button', { name: 'Copy' }));
    const dialog = document.querySelector('dialog');
    dialog?.showModal();
    const dismiss = page.getByRole('button', { name: 'Dismiss' }).element();
    await expect.poll(() => dialog?.contains(dismiss)).toBe(true);
    dismiss.focus();

    dialog?.remove();

    await expect.element(page.getByText('Link copied')).not.toBeInTheDocument();
  });
});
