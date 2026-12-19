import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Avatar } from './Avatar';

afterEach(cleanup);

// The jsdom tests can't see recipe CSS, so the glyph that replaces the initials at `sm` (8px text, WCAG 1.4.4) is checked here.
describe('Avatar initials by size', () => {
  it.each([
    ['no photo', undefined],
    ['a photo that fails to load', '/missing-avatar.png'],
  ])('shows a centered person glyph at sm with %s, and keeps the accessible name', async (_, src) => {
    render(<Avatar name="Ada Lovelace" size="sm" src={src} />);

    const root = page.getByRole('img', { name: 'Ada Lovelace' }).element();
    await expect.poll(() => root.querySelector('svg')).not.toBeNull();
    const glyph = root.querySelector('svg') ?? root;
    expect(getComputedStyle(glyph).display).not.toBe('none');
    // currentColor is the root's textOnNeutral, which the tokens hold to 4.5:1 on fillNeutral.
    expect(glyph.getAttribute('fill')).toBe('currentColor');
    expect(getComputedStyle(glyph).color).toBe(getComputedStyle(root).color);
    expect(
      glyph.getBoundingClientRect().left + glyph.getBoundingClientRect().width / 2,
    ).toBeCloseTo(root.getBoundingClientRect().left + root.getBoundingClientRect().width / 2, 0);
    expect(
      glyph.getBoundingClientRect().top + glyph.getBoundingClientRect().height / 2,
    ).toBeCloseTo(root.getBoundingClientRect().top + root.getBoundingClientRect().height / 2, 0);
    expect(getComputedStyle(root.querySelector('span') ?? root).display).toBe('none');
  });

  it('shows the initials at md', () => {
    render(<Avatar name="Ada Lovelace" size="md" />);

    const root = page.getByRole('img', { name: 'Ada Lovelace' }).element();
    expect(root.querySelector('span')?.textContent).toBe('AL');
    expect(getComputedStyle(root.querySelector('span') ?? root).display).not.toBe('none');
    expect(getComputedStyle(root.querySelector('svg') ?? root).display).toBe('none');
  });
});
