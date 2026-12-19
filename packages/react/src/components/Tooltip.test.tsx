import { Component, createRef, forwardRef, StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Box } from './Box';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Code } from './Code';
import { Icon } from './Icon';
import { Kbd } from './Kbd';
import { Link } from './Link';
import { Mark } from './Mark';
import { Radio } from './Radio';
import { Select } from './Select';
import { SkipLink } from './SkipLink';
import { Switch } from './Switch';
import { Tag } from './Tag';
import { TextField } from './TextField';
import { Textarea } from './Textarea';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not add an extra tab stop around Button', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Tooltip content="Short glossary hint." delayMs={0}>
          <Button>Hover me</Button>
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    const trigger = screen.getByRole('button', { name: 'Hover me' });
    expect(trigger.parentElement?.getAttribute('tabindex')).not.toBe('0');

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }));
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('has no axe violations when wrapping a named Button', async () => {
    const { container } = render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hover me</Button>
      </Tooltip>,
    );
    await assertNoAxeViolations(container);
  });

  it('sets aria-describedby on the Button while open and closes on Escape', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Short glossary hint." delayMs={0}>
        <Button>Hover me</Button>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Hover me' });
    await user.hover(trigger);
    expect(trigger.getAttribute('aria-describedby')).toBe((await screen.findByRole('tooltip')).id);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('wraps plain text so it is keyboard reachable', async () => {
    render(
      <Tooltip content="Hint" delayMs={0}>
        glossary
      </Tooltip>,
    );

    const trigger = screen.getByText('glossary');
    expect(trigger.tagName).toBe('SPAN');
    expect(trigger.getAttribute('tabindex')).toBe('0');

    trigger.focus();
    await userEvent.setup().hover(trigger);
    expect(await screen.findByRole('tooltip')).toBeTruthy();
  });

  it.each([
    {
      name: 'Button',
      trigger: <Button>Save</Button>,
      find: () => screen.getByRole('button', { name: 'Save' }),
    },
    {
      name: 'Button as span',
      trigger: <Button as="span">Save</Button>,
      find: () => screen.getByText('Save'),
    },
    {
      name: 'Link',
      trigger: <Link href="/docs">Docs</Link>,
      find: () => screen.getByRole('link', { name: 'Docs' }),
    },
    { name: 'Link without href', trigger: <Link>Docs</Link>, find: () => screen.getByText('Docs') },
    {
      name: 'SkipLink',
      trigger: <SkipLink />,
      find: () => screen.getByRole('link', { name: 'Skip to content' }),
    },
    {
      name: 'Switch',
      trigger: <Switch aria-label="Wi-Fi" />,
      find: () => screen.getByRole('switch', { name: 'Wi-Fi' }),
    },
    {
      name: 'Checkbox',
      trigger: <Checkbox label="Remember me" />,
      find: () => screen.getByRole('checkbox', { name: 'Remember me' }),
    },
    {
      name: 'Radio',
      trigger: <Radio name="plan" value="pro" label="Pro" />,
      find: () => screen.getByRole('radio', { name: 'Pro' }),
    },
    {
      name: 'Select',
      trigger: (
        <Select label="Size">
          <option>Small</option>
        </Select>
      ),
      find: () => screen.getByRole('combobox', { name: 'Size' }),
    },
    {
      name: 'TextField',
      trigger: <TextField label="Email" />,
      find: () => screen.getByRole('textbox', { name: 'Email' }),
    },
    {
      name: 'Textarea',
      trigger: <Textarea label="Notes" />,
      find: () => screen.getByRole('textbox', { name: 'Notes' }),
    },
    {
      name: 'Icon',
      trigger: (
        <Icon aria-label="Info">
          <svg />
        </Icon>
      ),
      find: () => screen.getByRole('img', { name: 'Info' }),
    },
    {
      name: 'Avatar',
      trigger: <Avatar name="Ada Lovelace" />,
      find: () => screen.getByRole('img', { name: 'Ada Lovelace' }),
    },
    { name: 'Tag', trigger: <Tag>New</Tag>, find: () => screen.getByText('New').parentElement },
    {
      name: 'Tag as button',
      trigger: <Tag as="button">New</Tag>,
      find: () => screen.getByRole('button', { name: 'New' }),
    },
    { name: 'Badge', trigger: <Badge>3</Badge>, find: () => screen.getByText('3').parentElement },
    { name: 'Kbd', trigger: <Kbd>Ctrl</Kbd>, find: () => screen.getByText('Ctrl') },
    { name: 'Code', trigger: <Code>pnpm build</Code>, find: () => screen.getByText('pnpm build') },
    { name: 'Mark', trigger: <Mark>Beta</Mark>, find: () => screen.getByText('Beta') },
    {
      name: 'a with href',
      trigger: <a href="/docs">Docs</a>,
      find: () => screen.getByRole('link', { name: 'Docs' }),
    },
    { name: 'a without href', trigger: <a>Docs</a>, find: () => screen.getByText('Docs') },
    { name: 'span', trigger: <span>glossary</span>, find: () => screen.getByText('glossary') },
  ])('makes $name the only tab stop and describes it', async ({ trigger, find }) => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="Hint" delayMs={0}>
          {trigger}
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(find());
    expect(find()?.getAttribute('aria-describedby')).toBe((await screen.findByRole('tooltip')).id);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('keeps a tabIndex the trigger sets', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="Hint" delayMs={0}>
          <Tag tabIndex={0}>Focusable</Tag>
        </Tooltip>
        <Tooltip content="Hint" delayMs={0}>
          <Tag tabIndex={-1}>Skipped</Tag>
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Focusable').parentElement);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('adds no tab stop while it has nothing to show', async () => {
    render(
      <>
        <Tooltip content="Hint" disabled>
          <Icon aria-label="Info">
            <svg />
          </Icon>
        </Tooltip>
        <Tooltip content="">
          <Tag>New</Tag>
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it("keeps a control's own description next to the hint", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Hint" delayMs={0}>
        <Checkbox label="Remember me" description="For 30 days" />
      </Tooltip>,
    );

    const checkbox = screen.getByRole('checkbox');
    await user.tab();
    // The hint comes first: Checkbox puts a passed aria-describedby before its own description.
    expect(checkbox.getAttribute('aria-describedby')).toBe(
      `${(await screen.findByRole('tooltip')).id} ${screen.getByText('For 30 days').id}`,
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(checkbox.getAttribute('aria-describedby')).toBe(
      `${screen.getByText('Hint').id} ${screen.getByText('For 30 days').id}`,
    );
  });

  it('describes the trigger before the delay has passed', async () => {
    render(
      <Tooltip content="Short glossary hint.">
        <Button>Save</Button>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Save' });
    trigger.focus();

    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(
      document.getElementById(trigger.getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('Short glossary hint.');
  });

  it('does not describe a trigger that has nothing to show', () => {
    render(
      <Tooltip content="Hint" disabled>
        <Button>Save</Button>
      </Tooltip>,
    );

    expect(screen.getByRole('button', { name: 'Save' }).hasAttribute('aria-describedby')).toBe(
      false,
    );
  });

  it('leaves a trigger with a control inside as one tab stop', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="Hint" delayMs={0}>
          <Box>
            <Button>Save</Button>
          </Box>
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby')).toBe(
      (await screen.findByRole('tooltip')).id,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it.each([
    {
      name: 'a hidden button',
      trigger: (
        <span>
          Info<button style={{ display: 'none' }}>Hidden</button>
        </span>
      ),
    },
    {
      name: 'a button out of the tab order',
      trigger: (
        <span>
          Info<button tabIndex={-1}>Skipped</button>
        </span>
      ),
    },
  ])('makes a trigger with $name inside a tab stop', async ({ trigger }) => {
    render(
      <Tooltip content="Hint" delayMs={0}>
        {trigger}
      </Tooltip>,
    );

    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByText('Info'));
  });

  it('keeps the caller description when it changes while open', async () => {
    const { rerender } = render(
      <Tooltip content="Hint" delayMs={0}>
        <button type="button" aria-describedby="first">
          Save
        </button>
      </Tooltip>,
    );

    await userEvent.setup().tab();
    await screen.findByRole('tooltip');
    rerender(
      <Tooltip content="Hint" delayMs={0}>
        <button type="button" aria-describedby="second">
          Save
        </button>
      </Tooltip>,
    );
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby')).toBe(
      `second ${screen.getByRole('tooltip').id}`,
    );
  });

  it('enhances a trigger directly after it replaces one that was wrapped', async () => {
    // style-check keep: a component has to be declared before it can be rendered.
    function DropsRef() {
      return <span>Ref dropped</span>;
    }
    const user = userEvent.setup();
    const { rerender } = render(
      <Tooltip content="Hint" delayMs={0}>
        <DropsRef />
      </Tooltip>,
    );
    rerender(
      <>
        <Tooltip content="Hint" delayMs={0}>
          <Button>Save</Button>
        </Tooltip>
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('wraps a class component trigger', async () => {
    // style-check keep: a component has to be declared before it can be rendered.
    class Legacy extends Component {
      render() {
        return <span>Legacy</span>;
      }
    }
    render(
      <Tooltip content="Hint" delayMs={0}>
        <Legacy />
      </Tooltip>,
    );

    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByText('Legacy').parentElement);
  });

  it('wraps a trigger that drops the props it is given', async () => {
    // style-check keep: a component has to be declared before it can be rendered.
    function DropsRef() {
      return <span>Ref dropped</span>;
    }
    // style-check keep: a component has to be declared before it can be rendered.
    const DropsProps = forwardRef<HTMLSpanElement>((_, ref) => (
      <span ref={ref}>Props dropped</span>
    ));
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="Hint" delayMs={0}>
          <DropsRef />
        </Tooltip>
        <Tooltip content="Hint" delayMs={0}>
          <DropsProps />
        </Tooltip>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Ref dropped').parentElement);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Props dropped').parentElement);
    expect(document.activeElement?.getAttribute('aria-describedby')).toBe(
      (await screen.findByRole('tooltip')).id,
    );
  });

  it('points its ref at the trigger itself', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Tooltip ref={ref} content="Hint">
        <Tag>New</Tag>
      </Tooltip>,
    );
    expect(ref.current).toBe(screen.getByText('New').parentElement);
  });

  // The warning fires once per session, so no other test in this file renders a hidden trigger.
  it('warns once about a trigger hidden from assistive tech', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <StrictMode>
        <Tooltip content="Hint">
          <Icon>
            <svg />
          </Icon>
        </Tooltip>
        <Tooltip content="Hint">
          <Icon>
            <svg />
          </Icon>
        </Tooltip>
      </StrictMode>,
    );
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('accessible name'));
  });

  // A fresh module resets the once-per-session flag the test above sets.
  it('warns about an Icon with an empty label', async () => {
    vi.resetModules();
    const fresh = await import('./Tooltip');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <fresh.Tooltip content="Hint">
        <Icon aria-label="">
          <svg />
        </Icon>
      </fresh.Tooltip>,
    );
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('accessible name'));
  });

  it('renders a hidden trigger on a page with no process global', async () => {
    vi.resetModules();
    const fresh = await import('./Tooltip');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Unbundled ESM in a browser has no process; bundlers replace process.env.NODE_ENV instead.
    vi.stubGlobal('process', undefined);
    try {
      expect(() =>
        render(
          <fresh.Tooltip content="Hint">
            <Icon>
              <svg />
            </Icon>
          </fresh.Tooltip>,
        ),
      ).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('hydrates server markup, closed tip included, without a mismatch', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(
      <Tooltip content="Short glossary hint.">
        <Button>Save</Button>
      </Tooltip>,
    );

    await act(async () => {
      hydrateRoot(
        container,
        <Tooltip content="Short glossary hint.">
          <Button>Save</Button>
        </Tooltip>,
      );
    });

    expect(console.error).not.toHaveBeenCalled();
    expect(
      document.getElementById(
        screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby') ?? '',
      )?.textContent,
    ).toBe('Short glossary hint.');
    container.remove();
  });

  it.each([
    { name: 'a Button', trigger: <Button>Save</Button> },
    { name: 'plain text', trigger: 'glossary' },
  ])('names the closed tip from $name in the server HTML, before hydration', ({ trigger }) => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(
      <Tooltip content="Short glossary hint.">{trigger}</Tooltip>,
    );

    // style-check keep: the tip is checked for its id, its popover state and its text.
    const tip = container.querySelector('[role="tooltip"]');
    expect(container.querySelector('[aria-describedby]')?.getAttribute('aria-describedby')).toBe(
      tip?.id,
    );
    expect(tip?.getAttribute('popover')).toBe('manual');
    expect(tip?.textContent).toBe('Short glossary hint.');
  });

  it('keeps a trigger inside a paragraph valid HTML that hydrates without a mismatch', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(
      <p>
        Read the{' '}
        <Tooltip content="Short glossary hint.">
          <Code>glossary</Code>
        </Tooltip>{' '}
        first.
      </p>,
    );

    // A block element would make the parser close the paragraph early and move the tip, and the
    // text after it, out of the paragraph.
    expect(container.querySelector('p > [role="tooltip"]')).not.toBeNull();
    expect(container.querySelector('p')?.textContent).toBe(
      'Read the glossaryShort glossary hint. first.',
    );
    await act(async () => {
      hydrateRoot(
        container,
        <p>
          Read the{' '}
          <Tooltip content="Short glossary hint.">
            <Code>glossary</Code>
          </Tooltip>{' '}
          first.
        </p>,
      );
    });
    expect(console.error).not.toHaveBeenCalled();
    container.remove();
  });

  it('puts className and id on the tip, and the id in the trigger description', async () => {
    render(
      <Tooltip content="Hint" delayMs={0} className="glossary-tip" id="glossary-hint">
        <Button>Save</Button>
      </Tooltip>,
    );

    await userEvent.setup().tab();
    expect((await screen.findByRole('tooltip')).id).toBe('glossary-hint');
    expect(screen.getByRole('tooltip').classList).toContain('glossary-tip');
    expect(screen.getByRole('tooltip').classList).toContain('beckui--tooltip');
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby')).toBe(
      'glossary-hint',
    );
  });

  it('starts open with defaultOpen and reports when Escape closes it', async () => {
    const handleOpenChange = vi.fn();
    render(
      <Tooltip content="Hint" defaultOpen onOpenChange={handleOpenChange}>
        <Button>Save</Button>
      </Tooltip>,
    );

    expect(screen.getByRole('tooltip').textContent).toBe('Hint');
    await userEvent.setup().keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(handleOpenChange.mock.calls).toEqual([[false]]);
  });

  it('starts open with defaultOpen around a trigger that drops its ref', () => {
    // style-check keep: a component has to be declared before it can be rendered.
    function DropsRef() {
      return <span>Ref dropped</span>;
    }
    render(
      <Tooltip content="Hint" defaultOpen>
        <DropsRef />
      </Tooltip>,
    );

    expect(screen.getByRole('tooltip').textContent).toBe('Hint');
  });

  it('stays closed when enabled again after a blur while it was disabled', async () => {
    const user = userEvent.setup();
    // style-check keep: rendered three times, enabled, disabled and enabled again.
    function Form({ disabled }: { disabled: boolean }) {
      return (
        <>
          <Tooltip content="Hint" delayMs={0} disabled={disabled}>
            <Button>Save</Button>
          </Tooltip>
          <Button>After</Button>
        </>
      );
    }
    const { rerender } = render(<Form disabled={false} />);
    await user.tab();
    expect((await screen.findByRole('tooltip')).textContent).toBe('Hint');

    rerender(<Form disabled />);
    await user.tab();
    rerender(<Form disabled={false} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('follows open and asks to change it through onOpenChange', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();
    const { rerender } = render(
      <Tooltip content="Hint" delayMs={0} open={false} onOpenChange={handleOpenChange}>
        <Button>Save</Button>
      </Tooltip>,
    );

    await user.hover(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(handleOpenChange.mock.calls).toEqual([[true]]));
    expect(screen.queryByRole('tooltip')).toBeNull();

    rerender(
      <Tooltip content="Hint" delayMs={0} open onOpenChange={handleOpenChange}>
        <Button>Save</Button>
      </Tooltip>,
    );
    expect(screen.getByRole('tooltip').textContent).toBe('Hint');
    await user.keyboard('{Escape}');
    expect(handleOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByRole('tooltip').textContent).toBe('Hint');
  });
});
