import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Link } from './Link';

describe('Link', () => {
  it('has no axe violations', async () => {
    const { container } = render(<Link href="/docs">Docs</Link>);
    await assertNoAxeViolations(container);
  });
});
