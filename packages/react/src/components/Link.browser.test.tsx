import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Link } from './Link';

afterEach(cleanup);

// A muted link differs from body text by color alone, so in running text the underline is the second cue (WCAG 1.4.1).
describe('Link muted underline', () => {
  it('keeps the underline inside a paragraph', () => {
    render(
      <p>
        Read the{' '}
        <Link variant="muted" href="#">
          guide
        </Link>
        .
      </p>,
    );

    expect(getComputedStyle(page.getByRole('link', { name: 'guide' }).element()).textDecorationLine).toBe('underline');
  });

  it.each([
    ['nav', <nav key="nav"><Link variant="muted" href="#">guide</Link></nav>],
    ['a list', <ul key="list"><li><Link variant="muted" href="#">guide</Link></li></ul>],
  ])('drops the underline inside %s', (_, tree) => {
    render(tree);

    expect(getComputedStyle(page.getByRole('link', { name: 'guide' }).element()).textDecorationLine).toBe('none');
  });
});
