import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Menu, MenuItem } from './Menu';

// Opening, closing, focus and placement need the Popover API, which jsdom lacks: they're in
// Menu.browser.test.tsx.
describe('Menu', () => {
  it('renders a button that opens its menu popover', () => {
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    // hidden: jsdom's UA stylesheet hides a closed popover.
    const menu = screen.getByRole('menu', { hidden: true });

    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('popovertarget')).toBe(menu.id);
    expect(menu.getAttribute('popover')).toBe('auto');
    expect(menu.getAttribute('aria-labelledby')).toBe(trigger.id);
  });

  // Testing Library names no hidden element, so this follows aria-labelledby; the browser test
  // finds the open popup by its name.
  it('names each menu from its own trigger label', () => {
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

    expect(
      screen
        .getAllByRole('menu', { hidden: true })
        .map((menu) => [
          document.getElementById(menu.getAttribute('aria-labelledby') ?? '')?.textContent,
          menu.textContent,
        ]),
    ).toEqual([
      ['Actions', 'Edit'],
      ['More', 'Share'],
    ]);
  });

  it('puts the ref and triggerProps on the trigger, and className and other props on the root', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Menu
        ref={ref}
        label="Actions"
        className="toolbar-menu"
        data-testid="root"
        triggerProps={{ className: 'toolbar-trigger', 'aria-describedby': 'hint' }}
      >
        <MenuItem>Edit</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });

    expect(ref.current).toBe(trigger);
    expect(trigger.classList.contains('toolbar-trigger')).toBe(true);
    expect(trigger.getAttribute('aria-describedby')).toBe('hint');
    expect(screen.getByTestId('root').classList.contains('toolbar-menu')).toBe(true);
    expect(screen.getByTestId('root').contains(trigger)).toBe(true);
  });

  it('calls a consumer onKeyDown and onBlur on the root', () => {
    const onKeyDown = vi.fn();
    const onBlur = vi.fn();
    render(
      <Menu label="Actions" onKeyDown={onKeyDown} onBlur={onBlur}>
        <MenuItem>Edit</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.blur(trigger);

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('marks a disabled item with aria-disabled, keeps it focusable and ignores its clicks', async () => {
    const onClick = vi.fn();
    render(
      <Menu label="Actions">
        <MenuItem disabled onClick={onClick}>
          Delete
        </MenuItem>
      </Menu>,
    );
    const item = screen.getByRole('menuitem', { name: 'Delete', hidden: true });

    await userEvent.click(item);

    expect(item.getAttribute('aria-disabled')).toBe('true');
    expect(item.hasAttribute('disabled')).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  // React 19.0 ids look like `:r0:`; a prefix with colons stands in for them here.
  it('names its anchor with a valid CSS dashed ident, whatever characters the id has', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
      </Menu>,
      { identifierPrefix: ':app.1:' },
    );
    const trigger = container.querySelector('button');
    const menu = container.querySelector<HTMLElement>('[role="menu"]');

    expect(trigger?.style.getPropertyValue('anchor-name')).toMatch(/^--[\w-]+$/);
    expect(menu?.style.getPropertyValue('position-anchor')).toBe(
      trigger?.style.getPropertyValue('anchor-name'),
    );
    expect(trigger?.getAttribute('popovertarget')).toBe(menu?.id);
    expect(menu?.getAttribute('aria-labelledby')).toBe(trigger?.id);
  });

  // Runtime tier enhanced: with no JS the trigger opens the popover natively, so nothing in the
  // server HTML may say it's collapsed, and the items have to be reachable with Tab.
  it('renders no aria-expanded and focusable items in the server HTML', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>,
    );

    expect(container.querySelector('button')?.hasAttribute('aria-expanded')).toBe(false);
    expect(
      [...container.querySelectorAll('[role="menuitem"]')].map((item) =>
        item.getAttribute('tabindex'),
      ),
    ).toEqual([null, null]);
  });

  it('takes items out of Tab order after a client render', () => {
    render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem tabIndex={0}>Duplicate</MenuItem>
      </Menu>,
    );

    expect(
      screen.getByRole('menuitem', { name: 'Edit', hidden: true }).getAttribute('tabindex'),
    ).toBe('-1');
    expect(
      screen.getByRole('menuitem', { name: 'Duplicate', hidden: true }).getAttribute('tabindex'),
    ).toBe('0');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
        <MenuItem disabled>Delete</MenuItem>
      </Menu>,
    );
    await assertNoAxeViolations(container);
  });
});
