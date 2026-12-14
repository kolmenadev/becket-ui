import { composeStories } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Switch } from './Switch';
import * as stories from './Switch.stories';

afterEach(cleanup);

describe('Switch', () => {
  it('toggles on Space and calls onCheckedChange once', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Notifications" onCheckedChange={onCheckedChange} />);
    const control = page.getByRole('switch', { name: 'Notifications' });

    // focus(), not Tab: Safari's automation session skips checkboxes on Tab (MAV-266).
    control.element().focus();
    await userEvent.keyboard(' ');

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    await expect.element(control).toBeChecked();
  });

  it('does not toggle on Enter', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Notifications" onCheckedChange={onCheckedChange} />);
    const control = page.getByRole('switch', { name: 'Notifications' });

    control.element().focus();
    await userEvent.keyboard('{Enter}');

    expect(onCheckedChange).not.toHaveBeenCalled();
    await expect.element(control).not.toBeChecked();
  });

  // Chrome and Firefox submit the form from a focused checkbox on Enter (MAV-196, browser check).
  it('submits its form on Enter without toggling, and toggles on Space without submitting', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget).get('alerts'));
        }}
      >
        <Switch name="alerts" label="Alerts" />
        <button type="submit">Save</button>
      </form>,
    );
    const control = page.getByRole('switch', { name: 'Alerts' });

    control.element().focus();
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(null);
    await expect.element(control).not.toBeChecked();

    await userEvent.keyboard(' ');
    await expect.element(control).toBeChecked();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  // The input is transparent over the track, so assistive tech, touch exploration and the pointer
  // all find the control where it's drawn (RFC Interactive primitives, Decision record).
  // as const: size and dir have to stay the literal types Switch and the div accept.
  it.each([
    ['sm', 'ltr', 'Alerts'],
    ['md', 'ltr', 'Alerts'],
    ['lg', 'ltr', 'Alerts'],
    ['md', 'ltr', undefined],
    ['md', 'rtl', 'Alerts'],
  ] as const)('covers exactly the track at size %s, %s, label %s', (size, dir, label) => {
    render(
      <div dir={dir}>
        <Switch size={size} label={label} aria-label={label ? undefined : 'Alerts'} />
      </div>,
    );
    const control = page.getByRole('switch', { name: 'Alerts' }).element();

    expect(control.getBoundingClientRect().toJSON()).toEqual(
      control.nextElementSibling?.getBoundingClientRect().toJSON(),
    );
  });

  it('slides the thumb to the left of the track when checked under dir="rtl"', async () => {
    render(
      <div dir="rtl">
        <Switch label="Notifications" defaultChecked />
      </div>,
    );
    const control = page.getByRole('switch', { name: 'Notifications' });
    const track = control.element().nextElementSibling;
    // style-check keep: the null check narrows thumb for TypeScript, which an inline optional chain can't.
    const thumb = track?.firstElementChild;
    if (!track || !thumb) throw new Error('The switch track and thumb did not render');
    const { left, width } = track.getBoundingClientRect();

    expect(thumb.getBoundingClientRect().left).toBeLessThan(left + width / 2);

    await userEvent.click(control);

    // The thumb eases across for 0.15s, so poll until it lands.
    await expect
      .poll(() => thumb.getBoundingClientRect().left)
      .toBeGreaterThan(left + width / 2 - thumb.getBoundingClientRect().width / 2);
  });

  it('slides the thumb left when dir="auto" resolves to RTL from the label', () => {
    render(
      <div dir="auto">
        <Switch label="الإشعارات" defaultChecked />
      </div>,
    );
    const track = page.getByRole('switch', { name: 'الإشعارات' }).element().nextElementSibling;
    // style-check keep: the null check narrows thumb for TypeScript, which an inline optional chain can't.
    const thumb = track?.firstElementChild;
    if (!track || !thumb) throw new Error('The switch track and thumb did not render');
    const { left, width } = track.getBoundingClientRect();

    expect(thumb.getBoundingClientRect().left).toBeLessThan(left + width / 2);
  });

  // Runtime tier none: server HTML with no React on the page still toggles and submits (MAV-85).
  it.each(Object.entries(composeStories(stories)))(
    'toggles the %s story as static HTML with no hydration',
    async (_, Story) => {
      // No React root: nothing on the page can hydrate it.
      const container = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => container.remove());
      container.innerHTML = renderToStaticMarkup(<Story />);
      const controls = Array.from(
        container.querySelectorAll<HTMLInputElement>('input[role="switch"]'),
      );
      // style-check keep: read before the clicks below change it.
      const before = controls.map((control) => control.checked);

      for (const control of controls) await userEvent.click(control);

      expect(controls.length).toBeGreaterThan(0);
      expect(controls.map((control) => control.checked)).toEqual(
        controls.map((control, index) => (control.disabled ? before[index] : !before[index])),
      );
    },
  );

  it('submits from static HTML with no hydration', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    container.innerHTML = renderToStaticMarkup(
      <form>
        <Switch name="alerts" label="Alerts" />
      </form>,
    );
    const form = container.querySelector('form');
    if (!form) throw new Error('The form did not render');

    expect(new FormData(form).get('alerts')).toBeNull();
    await userEvent.click(page.getByRole('switch', { name: 'Alerts' }));
    expect(new FormData(form).get('alerts')).toBe('on');
  });
});
