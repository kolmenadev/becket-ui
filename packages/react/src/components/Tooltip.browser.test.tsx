import { useState } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { Tooltip } from './Tooltip';

afterEach(cleanup);

describe('Tooltip', () => {
  it('opens on keyboard focus and closes on Escape without moving focus', async () => {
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

  it('closes when Tab moves focus to the next control', async () => {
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
        <Button>Elsewhere</Button>
      </>,
    );

    await userEvent.hover(page.getByRole('button', { name: 'Hint' }));
    await expect.element(page.getByRole('tooltip')).toBeVisible();
    await userEvent.hover(page.getByRole('button', { name: 'Elsewhere' }));

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it('stays open and follows the trigger when the page scrolls', async () => {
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
    expect(page.getByRole('tooltip').element().getBoundingClientRect().bottom + 8).toBeCloseTo(
      page.getByRole('button', { name: 'Hint' }).element().getBoundingClientRect().top,
    );
    window.scrollTo(0, 0);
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
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(page.getByRole('tooltip')).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await expect.element(dialog).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(dialog).not.toBeInTheDocument();
  });
});
