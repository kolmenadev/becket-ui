import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Switch } from './Switch';

describe('Switch', () => {
  it('gets its accessible name from label', () => {
    render(<Switch label="Notifications" />);
    expect(screen.getByRole('switch', { name: 'Notifications' })).toBeTruthy();
  });

  it('renders a native checkbox with the switch role inside the label root', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Switch ref={ref} label="Notifications" className="custom" />);
    const control = screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' });

    expect(ref.current).toBe(control);
    expect(control).toBeInstanceOf(HTMLInputElement);
    expect(control.getAttribute('type')).toBe('checkbox');
    expect(control.hasAttribute('aria-checked')).toBe(false);
    expect(control.closest('label')?.classList.contains('custom')).toBe(true);
    expect(control.classList.contains('custom')).toBe(false);
  });

  it('puts style on the label root with className, so the input keeps the track box', () => {
    render(
      <Switch label="Notifications" className="custom" style={{ marginInlineStart: '8px' }} />,
    );
    const control = screen.getByRole('switch', { name: 'Notifications' });

    expect(control.closest('label')?.style.marginInlineStart).toBe('8px');
    expect(control.getAttribute('style')).toBeNull();
  });

  it('keeps the label root and className without a label', () => {
    render(<Switch aria-label="Alerts" className="custom" />);
    expect(screen.getByRole('switch', { name: 'Alerts' }).closest('label.custom')).not.toBeNull();
  });

  it('submits "on" with its form when checked', () => {
    render(
      <form aria-label="Settings">
        <Switch name="alerts" aria-label="Alerts" defaultChecked />
      </form>,
    );
    expect(
      new FormData(screen.getByRole<HTMLFormElement>('form', { name: 'Settings' })).get('alerts'),
    ).toBe('on');
  });

  it('submits its value when checked and nothing when off', async () => {
    render(
      <form aria-label="Settings">
        <Switch name="digest" value="weekly" aria-label="Digest" />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form', { name: 'Settings' });

    expect(new FormData(form).get('digest')).toBeNull();
    await userEvent.click(screen.getByRole('switch', { name: 'Digest' }));
    expect(new FormData(form).get('digest')).toBe('weekly');
  });

  it('toggles on Space', async () => {
    render(<Switch label="Notifications" />);
    const control = screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' });

    control.focus();
    await userEvent.keyboard(' ');
    expect(control.checked).toBe(true);
    await userEvent.keyboard(' ');
    expect(control.checked).toBe(false);
  });

  it('does not toggle on Enter', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Notifications" onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' });

    control.focus();
    await userEvent.keyboard('{Enter}');
    expect(control.checked).toBe(false);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('calls onChange and then onCheckedChange once per toggle', async () => {
    const calls: string[] = [];
    render(
      <Switch
        label="Notifications"
        onChange={(event) => calls.push(`change ${event.currentTarget.checked}`)}
        onCheckedChange={(checked) => calls.push(`checked ${checked}`)}
      />,
    );

    await userEvent.click(screen.getByRole('switch', { name: 'Notifications' }));
    expect(calls).toEqual(['change true', 'checked true']);
  });

  it('shows checked when controlled, and stays put until the parent accepts the change', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Switch label="Notifications" checked={false} onCheckedChange={onCheckedChange} />,
    );
    const control = screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' });

    await userEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(control.checked).toBe(false);

    rerender(<Switch label="Notifications" checked onCheckedChange={onCheckedChange} />);
    expect(control.checked).toBe(true);
  });

  it('does not toggle when disabled', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Notifications" disabled onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' });

    await userEvent.click(control);
    await userEvent.click(screen.getByText('Notifications'));
    expect(control.checked).toBe(false);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('toggles when its label text is clicked', async () => {
    render(<Switch label="Notifications" />);

    await userEvent.click(screen.getByText('Notifications'));
    expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Notifications' }).checked).toBe(
      true,
    );
  });

  it('has no axe violations with a visible label', async () => {
    const { container } = render(<Switch label="Notifications" />);
    await assertNoAxeViolations(container);
  });

  it('has no axe violations with aria-label and no label', async () => {
    const { container } = render(<Switch aria-label="Notifications" defaultChecked />);
    await assertNoAxeViolations(container);
  });
});
