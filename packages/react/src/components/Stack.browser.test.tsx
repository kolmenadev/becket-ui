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

// Panda's preset declared spacing 4 and 6 until MAV-123; Becket declares them now, until MAV-194.
describe('Stack off-scale gaps, from the prebuilt CSS alone', () => {
  it('reads gap="4" as 16px and gap="6" as 24px', () => {
    render(
      <>
        <Stack gap="4" data-testid="gap-4">
          <span>A</span>
        </Stack>
        <Stack gap="6" data-testid="gap-6">
          <span>A</span>
        </Stack>
      </>,
    );

    expect(getComputedStyle(page.getByTestId('gap-4').element()).rowGap).toBe('16px');
    expect(getComputedStyle(page.getByTestId('gap-6').element()).rowGap).toBe('24px');
  });
});
