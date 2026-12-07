import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Avatar } from './Avatar';

afterEach(cleanup);

// The jsdom tests can't see recipe CSS, so the hidden initials at `sm` (8px glyphs, WCAG 1.4.4) are checked here.
describe('Avatar initials by size', () => {
  it('hides the initials at sm and keeps the accessible name', () => {
    render(<Avatar name="Ada Lovelace" size="sm" />);

    const root = page.getByRole('img', { name: 'Ada Lovelace' }).element();
    expect(getComputedStyle(root.querySelector('[aria-hidden="true"]') ?? root).display).toBe('none');
  });

  it('shows the initials at md', () => {
    render(<Avatar name="Ada Lovelace" size="md" />);

    const initials = page.getByRole('img', { name: 'Ada Lovelace' }).element().querySelector('[aria-hidden="true"]');
    expect(initials?.textContent).toBe('AL');
    expect(initials && getComputedStyle(initials).display).not.toBe('none');
  });
});
