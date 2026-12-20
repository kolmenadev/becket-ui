import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { TextField } from './TextField';

afterEach(cleanup);

describe('Field error text', () => {
  // as const: TextField's `size` only takes these literals.
  it.each([
    ['sm', 'xs'],
    ['md', 'sm'],
    ['lg', 'sm'],
  ] as const)('is set at the type scale step on a %s field: %s', (size, step) => {
    render(
      <>
        <TextField label="Email" size={size} invalid errorText="Enter an email address" />
        {/* Resolves the type scale step to the size getComputedStyle reports. */}
        <span data-testid="step" style={{ fontSize: `var(--beckui--font-sizes-${step})` }} />
      </>,
    );

    expect(getComputedStyle(page.getByText('Enter an email address').element()).fontSize).toBe(
      getComputedStyle(page.getByTestId('step').element()).fontSize,
    );
  });
});
