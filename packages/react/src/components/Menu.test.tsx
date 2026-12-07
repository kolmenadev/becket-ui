import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Menu, MenuItem } from './Menu';

describe('Menu', () => {
  it('exposes expanded and haspopup on the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByText('Actions');
    expect(trigger.tagName).toBe('SUMMARY');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('names each menu from its own trigger label', async () => {
    render(
      <>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
        </Menu>
        <Menu label="More">
          <MenuItem>Share</MenuItem>
        </Menu>
      </>,
    );
    await userEvent.click(screen.getByText('Actions'));
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
    // hidden: the first menu closes when the second opens, and jsdom doesn't hide a closed details.
    expect(screen.getByRole('menu', { name: 'More', hidden: true })).toBeTruthy();
  });

  it('keeps open items out of Tab order', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
        <button type="button">After</button>
      </>,
    );

    await user.click(screen.getByText('Actions'));
    expect(screen.getByRole('menuitem', { name: 'Edit' }).getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('menuitem', { name: 'Duplicate' }).getAttribute('tabindex')).toBe('-1');

    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Edit' }));
    });
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('moves between items with arrows', async () => {
    const user = userEvent.setup();
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>,
    );
    await user.click(screen.getByText('Actions'));
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Edit' }));
    });
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Duplicate' }));
  });

  it('closes on a press outside and stays open on a press inside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <p>Outside</p>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
        </Menu>
      </>,
    );
    const trigger = screen.getByText('Actions');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    await user.pointer({ keys: '[MouseLeft>]', target: screen.getByRole('menu') });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    await user.click(screen.getByText('Outside'));
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
  });

  it('does not close on a press inside a menu rendered in a shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const mount = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
    const { unmount } = render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
      </Menu>,
      { container: mount },
    );
    const trigger = within(mount).getByText('Actions');
    await userEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));

    await userEvent.pointer({ keys: '[MouseLeft>]', target: within(mount).getByRole('menu') });

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    unmount();
    host.remove();
  });

  it('does not close on a press inside a menu rendered in a closed shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const mount = host.attachShadow({ mode: 'closed' }).appendChild(document.createElement('div'));
    const { unmount } = render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
      </Menu>,
      { container: mount },
    );
    const trigger = within(mount).getByText('Actions');
    await userEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));

    await userEvent.pointer({ keys: '[MouseLeft>]', target: within(mount).getByRole('menu') });

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    unmount();
    host.remove();
  });

  it('closes on the first outside press after the menu was opened by a press on its trigger', async () => {
    render(
      <>
        <p>Outside</p>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
        </Menu>
      </>,
    );
    await userEvent.click(screen.getByText('Actions'));
    await userEvent.click(screen.getByText('Outside'));

    await waitFor(() => expect(screen.getByText('Actions').getAttribute('aria-expanded')).toBe('false'));
  });

  it('calls a consumer onPointerDownCapture', async () => {
    const onPointerDownCapture = vi.fn();
    render(
      <Menu label="Actions" onPointerDownCapture={onPointerDownCapture}>
        <MenuItem>Edit</MenuItem>
      </Menu>,
    );
    await userEvent.click(screen.getByText('Actions'));
    expect(onPointerDownCapture).toHaveBeenCalled();
  });

  it('keeps a second menu open when the first one closed before its open-focus frame', async () => {
    render(
      <>
        <Menu label="First">
          <MenuItem>One</MenuItem>
        </Menu>
        <Menu label="Second">
          <MenuItem>Two</MenuItem>
        </Menu>
      </>,
    );
    await userEvent.click(screen.getByText('First'));
    await userEvent.click(screen.getByText('Second'));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    await waitFor(() => expect(screen.getByText('Second').getAttribute('aria-expanded')).toBe('true'));
    expect(screen.getByText('First').getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when focus moves to another control, and keeps focus there', async () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
        </Menu>
      </>,
    );
    const trigger = screen.getByText('Actions');
    await userEvent.click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('menuitem')));

    screen.getByRole('button', { name: 'Elsewhere' }).focus();

    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Elsewhere' }));
  });

  it('closes the first menu when a second one opens', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Menu label="First">
          <MenuItem>One</MenuItem>
        </Menu>
        <Menu label="Second">
          <MenuItem>Two</MenuItem>
        </Menu>
      </>,
    );
    await user.click(screen.getByText('First'));
    await user.click(screen.getByText('Second'));

    await waitFor(() => expect(screen.getByText('First').getAttribute('aria-expanded')).toBe('false'));
    await waitFor(() => expect(screen.getByText('Second').getAttribute('aria-expanded')).toBe('true'));
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>,
    );
    await assertNoAxeViolations(container);
  });
});
