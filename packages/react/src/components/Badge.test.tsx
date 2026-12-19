import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Badge } from './Badge';

describe('Badge', () => {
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
      const chip = screen.getByText(text).parentElement;
      expect(chip?.style.getPropertyValue('--beckui-label-bg')).toBe(
        `var(--beckui--colors-${status})`,
      );
      expect(chip?.style.getPropertyValue('--beckui-label-color')).toBe(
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
    const style = screen.getByText('Failed').parentElement?.getAttribute('style') ?? '';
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
    expect(
      screen.getByText('Draft').parentElement?.style.getPropertyValue('--beckui-label-border'),
    ).toBe('var(--beckui--colors-border-control)');
    expect(
      screen.getByText('Custom').parentElement?.style.getPropertyValue('--beckui-label-border'),
    ).toBe('var(--beckui--colors-text)');
  });

  it('renders dangerouslySetInnerHTML as its text', () => {
    render(<Badge data-testid="chip" dangerouslySetInnerHTML={{ __html: 'Beta <em>2</em>' }} />);
    expect(screen.getByTestId('chip').textContent).toBe('Beta 2');
    expect(screen.getByText('2').tagName).toBe('EM');
  });

  it('renders as an element that takes no children', () => {
    render(<Badge as="input" aria-label="Plan" />);
    expect(screen.getByRole('textbox', { name: 'Plan' }).className).toContain('badge');
  });

  it('lets customColors override a status visual', () => {
    render(
      <Badge variant="success" customColors={{ color: 'var(--beckui--colors-text)' }}>
        Active
      </Badge>,
    );
    expect(
      screen.getByText('Active').parentElement?.style.getPropertyValue('--beckui-label-color'),
    ).toBe('var(--beckui--colors-text)');
  });
});
