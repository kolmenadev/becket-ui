import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Badge } from './Badge';

describe('Badge', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fills status visuals with their status token and canvas-colored ink', async () => {
    const { container } = render(
      <>
        <Badge variant="success">Active</Badge>
        <Badge variant="warning">Pending</Badge>
        <Badge variant="danger">Failed</Badge>
        <Badge variant="info">Draft</Badge>
      </>,
    );
    for (const [text, status] of Object.entries({
      Active: 'success',
      Pending: 'warning',
      Failed: 'danger',
      Draft: 'info',
    })) {
      const chip = screen.getByText(text);
      expect(chip.style.getPropertyValue('--beckui-label-bg')).toBe(`var(--beckui--colors-${status})`);
      expect(chip.style.getPropertyValue('--beckui-label-color')).toBe(
        'var(--beckui--colors-background)',
      );
    }
    await assertNoAxeViolations(container);
  });

  it('never uses a brand color for a status, not even with gradient', () => {
    render(
      <Badge variant="danger" gradient>
        Failed
      </Badge>,
    );
    const style = screen.getByText('Failed').getAttribute('style') ?? '';
    expect(style).toContain('--beckui--colors-danger');
    expect(style).not.toMatch(/primary|secondary|tertiary|gradients/);
  });

  it('borders the neutral default in the control border color, unless customColors.border is set', () => {
    render(
      <>
        <Badge>Draft</Badge>
        <Badge customColors={{ border: 'var(--beckui--colors-text)' }}>Custom</Badge>
      </>,
    );
    expect(screen.getByText('Draft').style.getPropertyValue('--beckui-label-border')).toBe(
      'var(--beckui--colors-border-control)',
    );
    expect(screen.getByText('Custom').style.getPropertyValue('--beckui-label-border')).toBe(
      'var(--beckui--colors-text)',
    );
  });

  it('lets customColors override a status visual', () => {
    render(
      <Badge variant="success" customColors={{ color: 'var(--beckui--colors-text)' }}>
        Active
      </Badge>,
    );
    expect(screen.getByText('Active').style.getPropertyValue('--beckui-label-color')).toBe(
      'var(--beckui--colors-text)',
    );
  });

  it('renders `withGradient` like `gradient` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Badge variant="primary" withGradient>Old</Badge>
        <Badge variant="primary" withGradient>Again</Badge>
        <Badge variant="primary" gradient>New</Badge>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('renders `visual` like `variant` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Badge visual="success">Old</Badge>
        <Badge visual="success">Again</Badge>
        <Badge variant="success">New</Badge>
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
        <Badge borderRadius="sm">Old</Badge>
        <Badge borderRadius="sm">Again</Badge>
        <Badge radius="sm">New</Badge>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });
});
