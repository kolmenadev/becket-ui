import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Drawer, DrawerClose, DrawerHeader, DrawerTitle } from './Drawer';

function FiltersDrawer({
  onOpenChange = () => {},
  role = 'dialog' as 'dialog' | 'alertdialog',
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

describe('Drawer', () => {
  it('names the dialog from the title and describes it from the body', () => {
    render(<FiltersDrawer />);
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    const labelledBy = dialog.getAttribute('aria-labelledby');
    const describedBy = dialog.getAttribute('aria-describedby');
    expect(document.getElementById(labelledBy as string)?.textContent).toBe('Filters');
    expect(document.getElementById(describedBy as string)?.textContent).toContain('Same a11y as Dialog');
  });

  it('moves initial focus to the footer action, not Close', async () => {
    render(<FiltersDrawer />);
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Done' }));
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
      <Drawer open>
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
});
