import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Drawer, DrawerBody, DrawerClose, DrawerDescription, DrawerHeader, DrawerTitle } from './Drawer';

function FiltersDrawer({
  onOpenChange = () => {},
  role = 'dialog',
}: {
  onOpenChange?: (open: boolean) => void;
  role?: 'dialog' | 'alertdialog';
}) {
  return (
    <Drawer
      open
      role={role}
      onOpenChange={onOpenChange}
      title="Filters"
      footer={
        <Button variant="primary" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      }
    >
      Same a11y as Dialog.
    </Drawer>
  );
}

// The text a screen reader reads as the description: every element aria-describedby points at.
function describedText(dialog: HTMLElement) {
  return (dialog.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim();
}

describe('Drawer', () => {
  // These run first: the name warning is once per module, so a case after the warning would pass without checking.
  it.each([
    ['title', <Drawer open title="T">x</Drawer>],
    ['aria-label', <Drawer open aria-label="T">x</Drawer>],
    [
      'aria-labelledby',
      <>
        <span id="x">T</span>
        <Drawer open aria-labelledby="x">
          x
        </Drawer>
      </>,
    ],
    [
      'a DrawerTitle child',
      <Drawer titleFromChild open>
        <DrawerHeader>
          <DrawerTitle>T</DrawerTitle>
        </DrawerHeader>
        x
      </Drawer>,
    ],
  ])('does not warn about the name when named by %s', (_, element) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(element);
    expect(screen.getByRole('dialog', { name: 'T' })).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('does not warn about the name while closed', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // No name source on purpose: the warning is for consumers without TypeScript.
    // @ts-expect-error
    render(<Drawer>x</Drawer>);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('warns once in development when an open Drawer has no accessible name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // A blank aria-label names nothing, so it warns like no label at all.
    render(<Drawer open aria-label="">x</Drawer>);
    // No name source on purpose: the warning is for consumers without TypeScript.
    // @ts-expect-error
    render(<Drawer open>x</Drawer>);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('accessible name');
    warn.mockRestore();
  });

  it('renders no empty title for a boolean title from untyped code', () => {
    // style-check keep: the spy silences the name warning, so it is installed before the render and restored after.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // as: plain JavaScript can pass `false`, which the props type rejects.
    render(<Drawer open title={false as unknown as string}>x</Drawer>);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('dialog').hasAttribute('aria-labelledby')).toBe(false);
    warn.mockRestore();
  });

  it('keeps a typed value when a conditional title turns on and off', () => {
    // as: `title={showHeading && 'Edit'}` is `false` while hidden, which the props type rejects; the casts stand in for it.
    const { rerender } = render(
      <Drawer open aria-label="Edit" title={false as unknown as string}>
        <input aria-label="Name" />
      </Drawer>,
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } });
    rerender(
      <Drawer open aria-label="Edit" title="Edit">
        <input aria-label="Name" />
      </Drawer>,
    );
    // as: the heading is hidden again, so the title is `false` once more.
    rerender(
      <Drawer open aria-label="Edit" title={false as unknown as string}>
        <input aria-label="Name" />
      </Drawer>,
    );
    // as: getByRole returns HTMLElement, and this textbox is the <input> above.
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Ada');
  });

  it('requires a name source in its props type', () => {
    // Compile-time checks: these lines fail `tsc` if the props type stops requiring a name.
    expect(
      <>
        <Drawer title="T">x</Drawer>
        <Drawer aria-label="T">x</Drawer>
        <Drawer aria-labelledby="t">x</Drawer>
        <Drawer titleFromChild>
          <DrawerTitle>T</DrawerTitle>
        </Drawer>
        {/* @ts-expect-error no title, aria-label, aria-labelledby or titleFromChild */}
        <Drawer open>x</Drawer>
        {/* @ts-expect-error a title that can be undefined does not promise a name */}
        <Drawer title={undefined}>x</Drawer>
        {/* @ts-expect-error `false` renders nothing, so `cond && 'x'` does not promise a name */}
        <Drawer title={Math.random() < 0.5 && 'Edit'}>x</Drawer>
      </>,
    ).toBeTruthy();
  });

  it('sets no aria-modal: jsdom opens without showModal, where the drawer is not modal', () => {
    render(<FiltersDrawer />);
    expect(screen.getByRole('dialog', { name: 'Filters' }).hasAttribute('aria-modal')).toBe(false);
  });

  it('names the dialog from the title, and is not described by its body', () => {
    render(<FiltersDrawer />);
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    // `as string`: getElementById takes a string, and a missing attribute fails the assertion anyway.
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') as string)?.textContent).toBe('Filters');
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
  });

  it('has no description from body text alone', () => {
    render(
      <Drawer open title="T">
        Body text
      </Drawer>,
    );
    const dialog = screen.getByRole('dialog', { name: 'T' });
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(describedText(dialog)).toBe('');
  });

  it('moves an alertdialog initial focus to the footer action, not Close', async () => {
    render(<FiltersDrawer role="alertdialog" />);
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Done' }));
    });
  });

  it('starts a drawer on the first field, not the footer', async () => {
    render(
      <Drawer open title="Filters" footer={<Button>Done</Button>}>
        <input aria-label="Name" />
      </Drawer>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('starts a drawer on its autofocus attribute', async () => {
    render(
      <Drawer open title="Filters" footer={<Button>Done</Button>}>
        <input aria-label="Name" />
        {/* React's autoFocus sets no attribute, so the native one is set by hand. */}
        <input aria-label="Other" ref={(node) => node?.setAttribute('autofocus', '')} />
      </Drawer>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Other' }));
    });
  });

  it('starts on the marked element in either role', async () => {
    render(
      <Drawer open role="alertdialog" title="Sure?" footer={<Button>Done</Button>}>
        <button data-becket-initial-focus="">Details</button>
      </Drawer>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Details' }));
    });
  });

  it('does not light-dismiss an alertdialog', () => {
    const onOpenChange = vi.fn();
    render(<FiltersDrawer role="alertdialog" onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole('alertdialog', { name: 'Filters' }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('names the default close button Close', () => {
    render(
      <Drawer open aria-label="T">
        <DrawerClose />
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('names a close button from its visible text, not Close', () => {
    render(
      <Drawer titleFromChild open>
        <DrawerHeader>
          <DrawerTitle>T</DrawerTitle>
        </DrawerHeader>
        <DrawerClose>Cancel</DrawerClose>
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('names an icon-only close button from an explicit aria-label', () => {
    render(
      <Drawer open aria-label="T">
        <DrawerClose aria-label="Close">
          <CloseIcon />
        </DrawerClose>
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('lets an explicit aria-label name the close button', () => {
    render(
      <Drawer open aria-label="T">
        <DrawerClose aria-label="Dismiss">x</DrawerClose>
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('has no axe violations when open', async () => {
    const { container } = render(<FiltersDrawer />);
    await assertNoAxeViolations(container);
  });
  it('keeps a controlled Drawer open when Escape is vetoed, and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onOpenChange = vi.fn();
    render(<Drawer open onOpenChange={onOpenChange} title="Filters" />);
    const cancel = new Event('cancel', { bubbles: false, cancelable: true });
    fireEvent(screen.getByRole('dialog', { name: 'Filters' }), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog', { name: 'Filters' }).hasAttribute('open')).toBe(true);
    warn.mockRestore();
  });

  it('lets a consumer onCancel veto Escape before state changes', () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer
        open
        onOpenChange={onOpenChange}
        title="Filters"
        onCancel={(event) => event.preventDefault()}
      />,
    );
    fireEvent(
      screen.getByRole('dialog', { name: 'Filters' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes an uncontrolled Drawer on Escape', () => {
    render(<Drawer defaultOpen title="Filters" />);
    fireEvent(
      screen.getByRole('dialog', { name: 'Filters' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(false);
  });

  it('calls the consumer onClose once and skips onOpenChange when the parent closes it', async () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(
      <Drawer open onOpenChange={onOpenChange} onClose={onClose} title="Filters" />,
    );
    rerender(<Drawer open={false} onOpenChange={onOpenChange} onClose={onClose} title="Filters" />);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps a consumer aria-describedby, which the body adds nothing to', () => {
    render(
      <Drawer open title="Filters" aria-describedby="mine-desc">
        Body.
      </Drawer>,
    );
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBe('mine-desc');
  });

  it('merges a consumer aria-labelledby with the title id', () => {
    const { rerender } = render(<Drawer open title="Filters" aria-labelledby="ext" />);
    expect(screen.getByRole('dialog').getAttribute('aria-labelledby')).toBe(
      `ext ${document.querySelector('h2')?.id}`,
    );
    rerender(<Drawer open aria-labelledby="ext" />);
    expect(screen.getByRole('dialog', { hidden: true }).getAttribute('aria-labelledby')).toBe(
      'ext',
    );
  });

  it('names the composed close button from closeLabel', () => {
    render(<Drawer open title="Editar" closeLabel="Cerrar" />);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
  });

  it('lets aria-label on the close part win over closeLabel', () => {
    render(
      <Drawer open aria-label="T" closeLabel="Cerrar">
        <DrawerClose aria-label="Dismiss" />
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('reopens a controlled Drawer the browser closed when the parent kept it open', async () => {
    const onOpenChange = vi.fn();
    render(<Drawer open onOpenChange={onOpenChange} title="Filters" />);
    const dialog = screen.getByRole('dialog', { name: 'Filters' }) as HTMLDialogElement; // as: the role query types it as HTMLElement
    const showModal = vi.fn();
    dialog.showModal = showModal;
    // A native close the browser did on a non-cancelable Escape: no `cancel` ran.
    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
  });

  it('reports a close the consumer onCancel did once', async () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    render(
      <Drawer
        defaultOpen
        onOpenChange={onOpenChange}
        onClose={onClose}
        title="Filters"
        onCancel={(event) => event.currentTarget.close()}
      />,
    );
    fireEvent(
      screen.getByRole('dialog', { name: 'Filters' }),
      new Event('cancel', { cancelable: true }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('reports a non-cancelable Escape once, from the close event', async () => {
    const onOpenChange = vi.fn();
    render(<Drawer defaultOpen onOpenChange={onOpenChange} title="Filters" />);
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    fireEvent(dialog, new Event('cancel', { cancelable: false }));
    expect(onOpenChange).not.toHaveBeenCalled();
    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('names a close button whose children are null', () => {
    render(
      <Drawer open aria-label="T">
        <DrawerClose>{null}</DrawerClose>
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  describe('a consumer id on a part', () => {
    it('keeps it on DrawerTitle and names the dialog through it', () => {
      render(
        <Drawer titleFromChild open>
          <DrawerTitle id="mine">Rename</DrawerTitle>
        </Drawer>,
      );
      expect(screen.getByRole('dialog', { name: 'Rename' }).getAttribute('aria-labelledby')).toBe('mine');
    });

    it('keeps it on DrawerBody, which does not describe the dialog', () => {
      render(
        <Drawer titleFromChild open>
          <DrawerTitle>Rename</DrawerTitle>
          <DrawerBody id="mine">Links to the old name keep working.</DrawerBody>
        </Drawer>,
      );
      expect(document.getElementById('mine')?.textContent).toBe('Links to the old name keep working.');
      expect(screen.getByRole('dialog', { name: 'Rename' }).hasAttribute('aria-describedby')).toBe(false);
    });
  });

  it('runs the cleanup a DrawerBody callback ref returns, once, on unmount', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { rerender, unmount } = render(
      <Drawer titleFromChild open>
        <DrawerTitle>Terms</DrawerTitle>
        <DrawerBody ref={ref}>Clause 1</DrawerBody>
      </Drawer>,
    );
    rerender(
      <Drawer titleFromChild open>
        <DrawerTitle>Terms</DrawerTitle>
        <DrawerBody ref={ref}>Clause 2</DrawerBody>
      </Drawer>,
    );
    expect(ref.mock.calls).toEqual([[screen.getByText('Clause 2')]]);
    expect(cleanup).not.toHaveBeenCalled();

    unmount();
    expect(ref).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  describe('DrawerDescription', () => {
    it('describes the drawer instead of the body, so a form is not read as the description', async () => {
      const { container } = render(
        <Drawer open title="Edit">
          <DrawerDescription>Changes save when you close it.</DrawerDescription>
          <label>
            Name <input />
          </label>
        </Drawer>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'Edit' }))).toBe(
        'Changes save when you close it.',
      );
      await assertNoAxeViolations(container);
    });

    it('keeps a consumer id and is still the description', () => {
      render(
        <Drawer open title="Edit">
          <DrawerDescription id="mine">Short note</DrawerDescription>
          Body
        </Drawer>,
      );
      const dialog = screen.getByRole('dialog', { name: 'Edit' });
      expect(dialog.getAttribute('aria-describedby')).toBe('mine');
      expect(describedText(dialog)).toBe('Short note');
    });

    it('keeps a consumer aria-describedby next to the description id', () => {
      render(
        <>
          <span id="mine">Unsaved.</span>
          <Drawer open title="Edit" aria-describedby="mine">
            <DrawerDescription>Short note</DrawerDescription>
            Body
          </Drawer>
        </>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'Edit' }))).toBe('Unsaved. Short note');
    });

    it('describes the composed drawer with only the part, not the body after it', () => {
      render(
        <Drawer open title="T">
          <DrawerDescription>Short note</DrawerDescription>
          Body
        </Drawer>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'T' }))).toBe('Short note');
    });

    it('leaves no description, not the body, when the part goes away', () => {
      const { rerender } = render(
        <Drawer open title="Edit">
          <DrawerDescription>Short note</DrawerDescription>
          Body text
        </Drawer>,
      );
      rerender(
        <Drawer open title="Edit">
          Body text
        </Drawer>,
      );
      expect(screen.getByRole('dialog', { name: 'Edit' }).hasAttribute('aria-describedby')).toBe(false);
    });
  });
});
