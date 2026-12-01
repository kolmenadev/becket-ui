import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Link } from './Link';

describe('Link', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders `visual` like `variant` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Link visual="muted" href="/old">
          Old
        </Link>
        <Link visual="muted" href="/again">
          Again
        </Link>
        <Link variant="muted" href="/new">
          New
        </Link>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Old' }).className).toBe(
      screen.getByRole('link', { name: 'New' }).className,
    );
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('has no axe violations', async () => {
    const { container } = render(<Link href="/docs">Docs</Link>);
    await assertNoAxeViolations(container);
  });
});
