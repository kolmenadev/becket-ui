import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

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
    <Button onClick={() => toast.show({ title: 'Item archived', action: <Button>Undo</Button> })}>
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
    for (const name of ['Undo', 'Dismiss notification']) {
      const button = page.getByRole('button', { name }).element();
      button.focus();
      expect(document.activeElement).toBe(button);
    }

    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await expect.poll(() => document.querySelector('dialog')?.open).toBe(false);

    await expect.element(page.getByText('Item archived')).toBeVisible();
    for (const name of ['Undo', 'Dismiss notification']) {
      const button = page.getByRole('button', { name }).element();
      button.focus();
      expect(document.activeElement).toBe(button);
    }
  });
});
