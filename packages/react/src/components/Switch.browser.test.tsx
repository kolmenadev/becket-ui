import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Switch } from './Switch';

afterEach(cleanup);

describe('Switch', () => {
  // Safari's automation session skips buttons on Tab (its Tab-to-highlight setting is not honored there), so a test that Tabs to a button can't reach it (MAV-266).
  it.skipIf(server.browser === 'safari').each([' ', '{Enter}'])('calls onCheckedChange once for %j', async (key) => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Notifications" onCheckedChange={onCheckedChange} />);

    await userEvent.keyboard('{Tab}');
    await userEvent.keyboard(key);

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    await expect
      .element(page.getByRole('switch', { name: 'Notifications' }))
      .toHaveAttribute('aria-checked', 'true');
  });

  it('slides the thumb to the left of the track when checked under dir="rtl"', async () => {
    const { container } = render(
      <div dir="rtl">
        <Switch label="Notifications" defaultChecked />
      </div>,
    );
    const track = container.querySelector('[aria-hidden="true"]');
    const thumb = track?.firstElementChild;
    if (!track || !thumb) throw new Error('The switch track and thumb did not render');
    const { left, width } = track.getBoundingClientRect();

    expect(thumb.getBoundingClientRect().left).toBeLessThan(left + width / 2);

    await userEvent.click(page.getByRole('switch', { name: 'Notifications' }));

    // The thumb eases across for 0.15s, so poll until it lands.
    await expect
      .poll(() => thumb.getBoundingClientRect().left)
      .toBeGreaterThan(left + width / 2 - thumb.getBoundingClientRect().width / 2);
  });

  it('slides the thumb left when dir="auto" resolves to RTL from the label', async () => {
    const { container } = render(
      <div dir="auto">
        <Switch label="الإشعارات" defaultChecked />
      </div>,
    );
    const track = container.querySelector('[aria-hidden="true"]');
    // style-check keep: the null check narrows thumb for TypeScript, which an inline optional chain can't.
    const thumb = track?.firstElementChild;
    if (!track || !thumb) throw new Error('The switch track and thumb did not render');
    const { left, width } = track.getBoundingClientRect();

    expect(thumb.getBoundingClientRect().left).toBeLessThan(left + width / 2);
  });
});
