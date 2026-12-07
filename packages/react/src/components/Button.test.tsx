import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentPropsWithoutRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Button } from './Button';

describe('Button', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults to type="button"', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('type')).toBe('button');
  });

  it('keeps an explicit type="submit"', () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('type')).toBe('submit');
  });

  it('does not set type when as is not button', () => {
    render(
      <Button as="a" href="#save">
        Save
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Save' }).hasAttribute('type')).toBe(false);
  });

  it('renders a link with anchor props when as="a"', () => {
    render(
      <Button
        as="a"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        variant="primary"
      >
        Get started
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Get started' });
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.className).toMatch(/beckui--button/);
  });

  it('types props by the rendered element', () => {
    // Compile-time checks: these lines fail `tsc` if the polymorphic types regress.
    expect(
      <>
        <Button as="a" href="/docs" download>
          Docs
        </Button>
        {/* @ts-expect-error href is not a button prop */}
        <Button href="/docs">Docs</Button>
        {/* @ts-expect-error disabled is not an anchor prop */}
        <Button as="a" href="/docs" disabled>
          Docs
        </Button>
      </>
    ).toBeTruthy();
  });

  it('does not submit a wrapping form', async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event.nativeEvent);
        }}
      >
        <Button>Confirm</Button>
      </form>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('has no axe violations on a named button', async () => {
    const { container } = render(<Button>Save</Button>);
    await assertNoAxeViolations(container);
  });

  it('renders `visual` like `variant` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Button visual="primary">Old</Button>
        <Button visual="primary">Again</Button>
        <Button variant="primary">New</Button>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('renders `borderRadius` like `radius` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Button borderRadius="full">Old</Button>
        <Button borderRadius="full">Again</Button>
        <Button radius="full">New</Button>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('warns once when rendered as an element that is not keyboard-operable', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(<Button as="div">Go</Button>);
    rerender(<Button as="div">Go again</Button>);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('not keyboard-operable'));
  });

  it('warns for an anchor whose href is undefined', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Button as="a" href={undefined}>
        Docs
      </Button>,
    );
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it('does not warn for an anchor with an href or a component', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Button as="a" href="/x">
          Docs
        </Button>
        <Button as={(props: ComponentPropsWithoutRef<'span'>) => <span {...props} />}>Custom</Button>
      </>,
    );
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('renders `withGradient` like `gradient` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Button variant="primary" withGradient>Old</Button>
        <Button variant="primary" withGradient>Again</Button>
        <Button variant="primary" gradient>New</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Old' }).className).toBe(
      screen.getByRole('button', { name: 'New' }).className,
    );
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });
});
