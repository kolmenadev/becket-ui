import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Link } from './Link';
import { Pagination } from './Pagination';
import { Switch } from './Switch';
import { TextField } from './TextField';

declare module 'vitest/browser' {
  // style-check keep: module augmentation; TypeScript merges it into Vitest's type for `commands`.
  interface BrowserCommands {
    emulateForcedColors: (value: 'active' | '') => Promise<void>;
  }
}

afterEach(cleanup);

// Only Chrome can emulate forced colors over WebDriver.
describe.runIf(server.browser === 'chrome')('forced-colors: active', () => {
  it('shows a ring on keyboard focus and no outline at rest', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    render(
      <>
        <Button>Save</Button>
        <TextField label="Name" />
        <Link href="#docs">Docs</Link>
        <Checkbox label="Agree" />
        <Switch label="Alerts" />
      </>,
    );
    // style-check keep: read at rest and again after each Tab.
    const rings = [
      page.getByRole('button', { name: 'Save' }).element(),
      page.getByRole('textbox', { name: 'Name' }).element(),
      page.getByRole('link', { name: 'Docs' }).element(),
      // as: the input is clipped to 1px and always renders the drawn box after it, which carries the ring.
      page.getByRole('checkbox', { name: 'Agree' }).element().nextElementSibling as Element,
      page.getByRole('switch', { name: 'Alerts' }).element(),
    ];

    expect(rings.map((ring) => getComputedStyle(ring).outlineWidth)).toEqual(Array(5).fill('0px'));
    for (const ring of rings) {
      await userEvent.tab();
      // Button and TextField animate the width, so wait for it to settle.
      await expect.poll(() => getComputedStyle(ring).outlineWidth).toBe('2px');
      expect(getComputedStyle(ring).outlineStyle).toBe('solid');
      expect(getComputedStyle(ring).outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    }
  });

  it('moves the current page link outline on keyboard focus', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(<Pagination page={1} pageCount={3} href={(number) => `#page-${number}`} />);
    // style-check keep: read at rest and again after Tab.
    const current = page.getByRole('link', { name: 'Page 1' }).element();
    // The current page is marked with an inset Highlight outline at rest, so focus has to change it.
    expect(getComputedStyle(current).outlineWidth).toBe('2px');
    expect(getComputedStyle(current).outlineOffset).toBe('-2px');

    await userEvent.tab();
    expect(document.activeElement).toBe(current);
    expect(getComputedStyle(current).outlineWidth).toBe('2px');
    expect(getComputedStyle(current).outlineOffset).toBe('2px');
    expect(getComputedStyle(current).outlineStyle).toBe('solid');
    expect(getComputedStyle(current).outlineColor).not.toBe('rgba(0, 0, 0, 0)');
  });
});
