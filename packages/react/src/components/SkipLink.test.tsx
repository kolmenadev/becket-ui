import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
  it('warns once per link when focus does not move into the target, and not when it does', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <SkipLink href="#main" />
        <SkipLink href="#ok" onClick={() => document.getElementById('ok')?.focus()}>
          Skip ok
        </SkipLink>
        <main id="main">Content</main>
        <div id="ok" tabIndex={-1}>
          Target
        </div>
      </>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Skip ok' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(warn).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }));
    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('tabIndex={-1}'));
    warn.mockRestore();
  });
});
