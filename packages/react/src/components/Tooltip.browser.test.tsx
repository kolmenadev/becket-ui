import { useState, type ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';
import { Tooltip } from './Tooltip';

// Safari's automation session skips buttons on Tab (its Tab-to-highlight setting is not honored there), so a test that Tabs to a button can't reach it (MAV-266).
const isSafari = server.browser === 'safari';

afterEach(() => {
  cleanup();
  window.scrollTo(0, 0);
});

describe('Tooltip', () => {
  it.skipIf(isSafari)('opens on keyboard focus and closes on Escape without moving focus', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Hint' }))
      .toHaveAccessibleDescription('Short glossary hint.');

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
  });

  it.skipIf(isSafari)('closes when Tab moves focus to the next control', async () => {
    render(
      <>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
        <Button>After</Button>
      </>,
    );
    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    await userEvent.keyboard('{Tab}');

    await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it('makes plain text a tab stop that opens the tooltip', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        glossary
      </Tooltip>,
    );

    await userEvent.keyboard('{Tab}');

    await expect.element(page.getByText('glossary')).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();
  });

  it('stays open while the pointer moves from the trigger onto the tip', async () => {
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hint</Button>
      </Tooltip>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('tooltip'));
    await new Promise((resolve) => setTimeout(resolve, 500));

    await expect.element(page.getByRole('tooltip')).toBeVisible();
  });

  it('closes after the pointer leaves both the trigger and the tip', async () => {
    render(
      <>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
        <div style={{ marginBlockStart: '200px' }}>
          <Button>Elsewhere</Button>
        </div>
      </>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('button', { name: 'Elsewhere' }));

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it.skipIf(isSafari)('stays open and follows the trigger when the page scrolls', async () => {
    render(
      <div style={{ height: '3000px', paddingTop: '200px' }}>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
      </div>,
    );

    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    window.scrollTo(0, 5);
    await new Promise((resolve) => setTimeout(resolve, 100));

    await expect.element(page.getByRole('tooltip')).toBeVisible();
    expect(
      Math.abs(
        page.getByRole('tooltip').element().getBoundingClientRect().bottom +
          8 -
          page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect().top,
      ),
    ).toBeLessThan(3);
  });

  it.skipIf(isSafari)('stays open after the pointer leaves the tip while the trigger keeps focus', async () => {
    render(
      <>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>
        <div style={{ marginBlockStart: '200px' }}>
          <Button>Elsewhere</Button>
        </div>
      </>,
    );

    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('tooltip'));
    await userEvent.hover(page.getByRole('button', { name: 'Elsewhere' }));
    await new Promise((resolve) => setTimeout(resolve, 400));

    await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();
  });

  it('closes before the Dialog around it on Escape', async () => {
    // style-check keep: a component has to be declared before it can be rendered.
    function Host() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen} title="Confirm">
          <Tooltip content="Short glossary hint." delayMs={0}>
            <Button>Hint</Button>
          </Tooltip>
        </Dialog>
      );
    }
    render(<Host />);
    const dialog = page.getByRole('dialog');
    await expect.element(dialog).toBeVisible();
    // The dialog moves focus to its first control once it opens; the tooltip opens on that focus.
    await expect.element(page.getByRole('button', { name: 'Hint' })).toHaveFocus();
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await expect.element(dialog).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(dialog).not.toBeInTheDocument();
  });

  it.each([
    { name: 'a Dialog', host: (tip: ReactNode) => <Dialog open title="Confirm">{tip}</Dialog> },
    { name: 'a Drawer', host: (tip: ReactNode) => <Drawer open title="Filters">{tip}</Drawer> },
    {
      // A consumer's enter animation or slide-in makes the dialog a containing block for fixed children.
      name: 'a Dialog a consumer transforms',
      host: (tip: ReactNode) => (
        <Dialog open title="Confirm" style={{ transform: 'translate(40px, 30px)' }}>
          {tip}
        </Dialog>
      ),
    },
  ])('places the tip next to its trigger inside $name', async ({ host }) => {
    render(
      host(
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hint</Button>
        </Tooltip>,
      ),
    );
    await expect.element(page.getByRole('dialog')).toBeVisible();

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    const tip = page.getByRole('tooltip').element().getBoundingClientRect();
    const trigger = page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect();
    expect(Math.abs(tip.bottom + 8 - trigger.top)).toBeLessThan(3);
    expect(Math.abs(tip.left + tip.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(3);
  });
});
