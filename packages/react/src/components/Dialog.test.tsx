import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Dialog, DialogBody, DialogClose, DialogDescription, DialogHeader, DialogTitle } from './Dialog';

function ConfirmDialog({
  open = true,
  role = 'dialog',
  onOpenChange = () => {},
  ariaLabel,
}: {
  open?: boolean;
  role?: 'dialog' | 'alertdialog';
  onOpenChange?: (open: boolean) => void;
  ariaLabel?: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      role={role}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : { title: 'Confirm' })}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onOpenChange(false)}>
            Confirm
          </Button>
        </>
      }
    >
      Native dialog body.
    </Dialog>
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

describe('Dialog', () => {
  // These run first: the name warning is once per module, so a case after the warning would pass without checking.
  it.each([
    ['title', <Dialog open title="T">x</Dialog>],
    ['aria-label', <Dialog open aria-label="T">x</Dialog>],
    [
      'aria-labelledby',
      <>
        <span id="x">T</span>
        <Dialog open aria-labelledby="x">
          x
        </Dialog>
      </>,
    ],
    [
      'a DialogTitle child',
      <Dialog titleFromChild open>
        <DialogHeader>
          <DialogTitle>T</DialogTitle>
        </DialogHeader>
        x
      </Dialog>,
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
    render(<Dialog>x</Dialog>);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('warns once in development when an open Dialog has no accessible name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // A blank aria-label names nothing, so it warns like no label at all.
    render(<Dialog open aria-label="">x</Dialog>);
    // No name source on purpose: the warning is for consumers without TypeScript.
    // @ts-expect-error
    render(<Dialog open>x</Dialog>);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('accessible name');
    warn.mockRestore();
  });

  it('renders no empty title for a boolean title from untyped code', () => {
    // style-check keep: the spy silences the name warning, so it is installed before the render and restored after.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // as: plain JavaScript can pass `false`, which the props type rejects.
    render(<Dialog open title={false as unknown as string}>x</Dialog>);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('dialog').hasAttribute('aria-labelledby')).toBe(false);
    warn.mockRestore();
  });

  it('keeps a typed value when a conditional title turns on and off', () => {
    // as: `title={showHeading && 'Edit'}` is `false` while hidden, which the props type rejects; the casts stand in for it.
    const { rerender } = render(
      <Dialog open aria-label="Edit" title={false as unknown as string}>
        <input aria-label="Name" />
      </Dialog>,
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } });
    rerender(
      <Dialog open aria-label="Edit" title="Edit">
        <input aria-label="Name" />
      </Dialog>,
    );
    // as: the heading is hidden again, so the title is `false` once more.
    rerender(
      <Dialog open aria-label="Edit" title={false as unknown as string}>
        <input aria-label="Name" />
      </Dialog>,
    );
    // as: getByRole returns HTMLElement, and this textbox is the <input> above.
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Ada');
  });

  it('requires a name source in its props type', () => {
    // Compile-time checks: these lines fail `tsc` if the props type stops requiring a name.
    expect(
      <>
        <Dialog title="T">x</Dialog>
        <Dialog aria-label="T">x</Dialog>
        <Dialog aria-labelledby="t">x</Dialog>
        <Dialog titleFromChild>
          <DialogTitle>T</DialogTitle>
        </Dialog>
        {/* @ts-expect-error no title, aria-label, aria-labelledby or titleFromChild */}
        <Dialog open>x</Dialog>
        {/* @ts-expect-error a title that can be undefined does not promise a name */}
        <Dialog title={undefined}>x</Dialog>
        {/* @ts-expect-error `false` renders nothing, so `cond && 'x'` does not promise a name */}
        <Dialog title={Math.random() < 0.5 && 'Edit'}>x</Dialog>
      </>,
    ).toBeTruthy();
  });

  it('points labelledby at the rendered title, and is not described by its body', () => {
    render(<ConfirmDialog />);
    const dialog = screen.getByRole('dialog', { name: 'Confirm' });
    // `as string`: getElementById takes a string, and a missing attribute fails the assertion anyway.
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') as string)?.textContent).toBe('Confirm');
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
  });

  it('has no description from body text alone', () => {
    render(
      <Dialog open title="T">
        Body text
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'T' });
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(describedText(dialog)).toBe('');
  });

  it('sets no aria-modal: jsdom opens without showModal, where the dialog is not modal', () => {
    render(<ConfirmDialog />);
    expect(screen.getByRole('dialog', { name: 'Confirm' }).hasAttribute('aria-modal')).toBe(false);
  });

  it('keeps a consumer aria-labelledby and aria-describedby next to its own ids', () => {
    render(
      <Dialog open title="Confirm" aria-labelledby="mine" aria-describedby="mine-desc">
        Native dialog body.
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-labelledby')?.split(' ')).toContain('mine');
    expect(dialog.getAttribute('aria-labelledby')?.split(' ')).toHaveLength(2);
    // The body adds no id of its own, so the consumer's is the only one.
    expect(dialog.getAttribute('aria-describedby')).toBe('mine-desc');
  });

  it('omits labelledby when there is no title node', () => {
    render(<ConfirmDialog ariaLabel="Unnamed confirm" />);
    expect(screen.getByRole('dialog', { name: 'Unnamed confirm' }).getAttribute('aria-labelledby')).toBeNull();
  });

  it('moves an alertdialog initial focus to Cancel, not Close', async () => {
    render(<ConfirmDialog role="alertdialog" />);
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    });
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'Close' }));
  });

  it('tabs from the first footer action to Confirm', async () => {
    render(<ConfirmDialog role="alertdialog" />);
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    });
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Confirm' }));
  });

  it('starts a dialog on the first field, not the footer', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <input aria-label="Name" />
        <input aria-label="Other" />
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('skips a hidden or inert control when choosing the first field', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <input aria-label="Hidden" hidden />
        <div inert>
          <input aria-label="Inert" />
        </div>
        <input aria-label="Name" />
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('starts on a field inside a live region that is off', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <div aria-live="off">
          <input aria-label="Name" />
        </div>
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('skips controls inside a disabled fieldset', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <fieldset disabled>
          <input aria-label="Locked" />
        </fieldset>
        <input aria-label="Name" />
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('skips a disabled control with a tabindex and any negative tabindex', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <button disabled tabIndex={0}>
          Off
        </button>
        <div tabIndex={-2}>Not tabbable</div>
        <button tabIndex={-1}>Skipped on purpose</button>
        <input aria-label="Name" />
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    });
  });

  it('starts a dialog on its autofocus attribute', async () => {
    render(
      <Dialog open title="Rename" footer={<Button>Save</Button>}>
        <input aria-label="Name" />
        {/* React's autoFocus sets no attribute, so the native one is set by hand. */}
        <input aria-label="Other" ref={(node) => node?.setAttribute('autofocus', '')} />
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Other' }));
    });
  });

  it('starts on the marked element in either role', async () => {
    render(
      <Dialog open role="alertdialog" title="Sure?" footer={<Button>Cancel</Button>}>
        <button data-becket-initial-focus="">Details</button>
      </Dialog>,
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Details' }));
    });
  });

  it('does not light-dismiss an alertdialog', () => {
    const onAlert = vi.fn();
    render(<ConfirmDialog role="alertdialog" onOpenChange={onAlert} />);
    fireEvent.click(screen.getByRole('alertdialog', { name: 'Confirm' }));
    expect(onAlert).not.toHaveBeenCalled();
  });

  it('names the default close button Close', () => {
    render(
      <Dialog open aria-label="T">
        <DialogClose />
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('names a close button from its visible text, not Close', () => {
    render(
      <Dialog titleFromChild open>
        <DialogHeader>
          <DialogTitle>T</DialogTitle>
        </DialogHeader>
        <DialogClose>Cancel</DialogClose>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('names an icon-only close button from an explicit aria-label', () => {
    render(
      <Dialog open aria-label="T">
        <DialogClose aria-label="Close">
          <CloseIcon />
        </DialogClose>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('lets an explicit aria-label name the close button', () => {
    render(
      <Dialog open aria-label="T">
        <DialogClose aria-label="Dismiss">x</DialogClose>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('closes on Escape via the native dialog close event', () => {
    const onOpenChange = vi.fn();
    render(<ConfirmDialog onOpenChange={onOpenChange} />);
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Confirm' }), { key: 'Escape' });
    fireEvent(
      screen.getByRole('dialog', { name: 'Confirm' }),
      new Event('close', { bubbles: true }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps a controlled Dialog open when Escape is vetoed, and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onOpenChange = vi.fn();
    render(<Dialog open onOpenChange={onOpenChange} title="Edit" />);
    const cancel = new Event('cancel', { bubbles: false, cancelable: true });
    fireEvent(screen.getByRole('dialog', { name: 'Edit' }), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog', { name: 'Edit' }).hasAttribute('open')).toBe(true);
    warn.mockRestore();
  });

  it('lets a consumer onCancel veto Escape before state changes', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        title="Edit"
        onCancel={(event) => event.preventDefault()}
      />,
    );
    fireEvent(
      screen.getByRole('dialog', { name: 'Edit' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes an uncontrolled Dialog on Escape', () => {
    render(<Dialog defaultOpen title="Edit" />);
    fireEvent(
      screen.getByRole('dialog', { name: 'Edit' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(false);
  });

  it('calls the consumer onClose once and skips onOpenChange when the parent closes it', async () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(
      <Dialog open onOpenChange={onOpenChange} onClose={onClose} title="Edit" />,
    );
    rerender(<Dialog open={false} onOpenChange={onOpenChange} onClose={onClose} title="Edit" />);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('merges a consumer aria-labelledby with the title id', () => {
    const { rerender } = render(<Dialog open title="Edit" aria-labelledby="ext" />);
    expect(screen.getByRole('dialog').getAttribute('aria-labelledby')).toBe(
      `ext ${document.querySelector('h2')?.id}`,
    );
    rerender(<Dialog open aria-labelledby="ext" />);
    expect(screen.getByRole('dialog', { hidden: true }).getAttribute('aria-labelledby')).toBe(
      'ext',
    );
  });

  it('names the composed close button from closeLabel', () => {
    render(<Dialog open title="Editar" closeLabel="Cerrar" />);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
  });

  it('lets aria-label on the close part win over closeLabel', () => {
    render(
      <Dialog open aria-label="T" closeLabel="Cerrar">
        <DialogClose aria-label="Dismiss" />
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('has no axe violations when open', async () => {
    const { container } = render(<ConfirmDialog />);
    await assertNoAxeViolations(container);
  });

  it('reopens a controlled Dialog the browser closed when the parent kept it open', async () => {
    const onOpenChange = vi.fn();
    render(<Dialog open onOpenChange={onOpenChange} title="Edit" />);
    const dialog = screen.getByRole('dialog', { name: 'Edit' }) as HTMLDialogElement; // as: the role query types it as HTMLElement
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
      <Dialog
        defaultOpen
        onOpenChange={onOpenChange}
        onClose={onClose}
        title="Edit"
        onCancel={(event) => event.currentTarget.close()}
      />,
    );
    fireEvent(
      screen.getByRole('dialog', { name: 'Edit' }),
      new Event('cancel', { cancelable: true }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('reports a non-cancelable Escape once, from the close event', async () => {
    const onOpenChange = vi.fn();
    render(<Dialog defaultOpen onOpenChange={onOpenChange} title="Edit" />);
    const dialog = screen.getByRole('dialog', { name: 'Edit' });
    fireEvent(dialog, new Event('cancel', { cancelable: false }));
    expect(onOpenChange).not.toHaveBeenCalled();
    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('names a close button whose children are null', () => {
    render(
      <Dialog open aria-label="T">
        <DialogClose>{null}</DialogClose>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  describe('a consumer id on a part', () => {
    it('keeps it on DialogTitle and names the dialog through it', () => {
      render(
        <Dialog titleFromChild open>
          <DialogTitle id="mine">Rename</DialogTitle>
        </Dialog>,
      );
      expect(screen.getByRole('dialog', { name: 'Rename' }).getAttribute('aria-labelledby')).toBe('mine');
    });

    it('keeps it on DialogBody, which does not describe the dialog', () => {
      render(
        <Dialog titleFromChild open>
          <DialogTitle>Rename</DialogTitle>
          <DialogBody id="mine">Links to the old name keep working.</DialogBody>
        </Dialog>,
      );
      expect(document.getElementById('mine')?.textContent).toBe('Links to the old name keep working.');
      expect(screen.getByRole('dialog', { name: 'Rename' }).hasAttribute('aria-describedby')).toBe(false);
    });
  });

  describe('DialogDescription', () => {
    it('describes the dialog instead of the body, so a form is not read as the description', async () => {
      const { container } = render(
        <Dialog open title="Edit">
          <DialogDescription>Changes save when you close it.</DialogDescription>
          <label>
            Name <input />
          </label>
        </Dialog>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'Edit' }))).toBe(
        'Changes save when you close it.',
      );
      await assertNoAxeViolations(container);
    });

    it('keeps a consumer id and is still the description', () => {
      render(
        <Dialog open title="Edit">
          <DialogDescription id="mine">Short note</DialogDescription>
          Body
        </Dialog>,
      );
      const dialog = screen.getByRole('dialog', { name: 'Edit' });
      expect(dialog.getAttribute('aria-describedby')).toBe('mine');
      expect(describedText(dialog)).toBe('Short note');
    });

    it('keeps a consumer aria-describedby next to the description id', () => {
      render(
        <>
          <span id="mine">Unsaved.</span>
          <Dialog open title="Edit" aria-describedby="mine">
            <DialogDescription>Short note</DialogDescription>
            Body
          </Dialog>
        </>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'Edit' }))).toBe('Unsaved. Short note');
    });

    it('describes the composed dialog with only the part, not the body after it', () => {
      render(
        <Dialog open title="T">
          <DialogDescription>Short note</DialogDescription>
          Body
        </Dialog>,
      );
      expect(describedText(screen.getByRole('dialog', { name: 'T' }))).toBe('Short note');
    });

    it('leaves no description, not the body, when the part goes away', () => {
      const { rerender } = render(
        <Dialog open title="Edit">
          <DialogDescription>Short note</DialogDescription>
          Body text
        </Dialog>,
      );
      rerender(
        <Dialog open title="Edit">
          Body text
        </Dialog>,
      );
      expect(screen.getByRole('dialog', { name: 'Edit' }).hasAttribute('aria-describedby')).toBe(false);
    });
  });
});
