import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Tag } from './Tag';

describe('Tag', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fills status visuals with their status token and canvas-colored ink', async () => {
    const { container } = render(
      <>
        <Tag variant="success">Active</Tag>
        <Tag variant="warning">Pending</Tag>
        <Tag variant="danger">Failed</Tag>
        <Tag variant="info">Draft</Tag>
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
      <Tag variant="danger" gradient>
        Failed
      </Tag>,
    );
    const style = screen.getByText('Failed').getAttribute('style') ?? '';
    expect(style).toContain('--beckui--colors-danger');
    expect(style).not.toMatch(/primary|secondary|tertiary|gradients/);
  });

  it('borders the neutral default in the control border color, unless customColors.border is set', () => {
    render(
      <>
        <Tag>Draft</Tag>
        <Tag customColors={{ border: 'var(--beckui--colors-text)' }}>Custom</Tag>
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
      <Tag variant="success" customColors={{ color: 'var(--beckui--colors-text)' }}>
        Active
      </Tag>,
    );
    expect(screen.getByText('Active').style.getPropertyValue('--beckui-label-color')).toBe(
      'var(--beckui--colors-text)',
    );
  });

  it('renders `withGradient` like `gradient` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Tag variant="primary" withGradient>Old</Tag>
        <Tag variant="primary" withGradient>Again</Tag>
        <Tag variant="primary" gradient>New</Tag>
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
        <Tag visual="success">Old</Tag>
        <Tag visual="success">Again</Tag>
        <Tag variant="success">New</Tag>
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
        <Tag borderRadius="sm">Old</Tag>
        <Tag borderRadius="sm">Again</Tag>
        <Tag radius="sm">New</Tag>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });
});
