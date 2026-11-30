import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { CloseIcon, SearchIcon } from './Glyphs';
import { Icon } from './Icon';

describe('Icon', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is decorative without a label', async () => {
    const { container } = render(
      <button type="button">
        <CloseIcon /> Close
      </button>,
    );
    const icon = container.querySelector('.beckui--icon');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await assertNoAxeViolations(container);
  });

  it('becomes a named image with a label', async () => {
    const { container } = render(<SearchIcon aria-label="Search" />);
    const icon = screen.getByRole('img', { name: 'Search' });
    expect(icon.hasAttribute('aria-hidden')).toBe(false);
    await assertNoAxeViolations(container);
  });

  it('applies the size variant and keeps consumer classes last', () => {
    render(
      <Icon size="xl" className="extra" aria-label="Custom">
        <svg viewBox="0 0 24 24" />
      </Icon>,
    );
    const icon = screen.getByRole('img', { name: 'Custom' });
    expect(icon.className).toMatch(/beckui--icon--size_xl/);
    expect(icon.className.endsWith('extra')).toBe(true);
  });

  it('renders glyph SVGs that are never focusable or announced', () => {
    const { container } = render(<SearchIcon />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');
  });

  it('renders `label` like `aria-label` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <SearchIcon label="Old" />
        <SearchIcon label="Again" />
        <SearchIcon aria-label="New" />
      </>,
    );
    const old = screen.getByRole('img', { name: 'Old' });
    expect(old.className).toBe(screen.getByRole('img', { name: 'New' }).className);
    expect(old.hasAttribute('aria-hidden')).toBe(false);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('lets a consumer aria-label win over the deprecated label', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<SearchIcon label="Old name" aria-label="Search" />);
    expect(screen.getByRole('img', { name: 'Search' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Old name' })).toBeNull();
  });
});
