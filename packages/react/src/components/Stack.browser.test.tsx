import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Stack } from './Stack';

afterEach(async () => {
  cleanup();
  await page.viewport(1024, 768);
});

// Apps without Panda only get the prebuilt index.css, which had no responsive flexDirection
// classes before MAV-359, so this stayed a column at every width.
describe('Stack direction by breakpoint, from the prebuilt CSS alone', () => {
  it('is a column below md (48rem) and a row from md', async () => {
    render(
      <Stack direction={{ base: 'column', md: 'row' }} data-testid="stack">
        <span>A</span>
        <span>B</span>
      </Stack>,
    );

    await page.viewport(600, 768);
    await expect
      .poll(() => getComputedStyle(page.getByTestId('stack').element()).flexDirection)
      .toBe('column');

    await page.viewport(1024, 768);
    await expect
      .poll(() => getComputedStyle(page.getByTestId('stack').element()).flexDirection)
      .toBe('row');
  });
});
