import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Card, CardDescription, CardHeader, CardTitle } from './Card';

afterEach(cleanup);

function computed(text: string) {
  return getComputedStyle(page.getByText(text, { exact: true }).element());
}

// The parts read the size from custom properties on the nearest Card root (no React context), and
// jsdom can't resolve them, so the cascade is checked here.
describe('Card size reaches its parts through CSS', () => {
  it('styles the parts of a nested Card by its own size, not the outer one', () => {
    render(
      <>
        <Card size="sm">
          <CardHeader data-testid="outer header">
            <CardTitle>Outer</CardTitle>
          </CardHeader>
          <CardDescription>Outer note</CardDescription>
          <Card size="lg">
            <CardHeader data-testid="inner header">
              <CardTitle>Inner</CardTitle>
            </CardHeader>
            <CardDescription>Inner note</CardDescription>
          </Card>
        </Card>
        <Card size="sm">
          <CardTitle>Lone sm</CardTitle>
          <CardDescription>Lone sm note</CardDescription>
        </Card>
        <Card size="lg">
          <CardTitle>Lone lg</CardTitle>
          <CardDescription>Lone lg note</CardDescription>
        </Card>
      </>,
    );

    expect(computed('Outer').fontSize).toBe(computed('Lone sm').fontSize);
    expect(computed('Inner').fontSize).toBe(computed('Lone lg').fontSize);
    expect(computed('Inner').fontSize).not.toBe(computed('Outer').fontSize);
    expect(computed('Outer note').fontSize).toBe(computed('Lone sm note').fontSize);
    expect(computed('Inner note').fontSize).toBe(computed('Lone lg note').fontSize);
    expect(getComputedStyle(page.getByTestId('inner header').element()).columnGap).not.toBe(
      getComputedStyle(page.getByTestId('outer header').element()).columnGap,
    );
  });

  it('gives a part outside any Card the md size', () => {
    render(
      <>
        <CardTitle>Loose</CardTitle>
        <Card>
          <CardTitle>Default</CardTitle>
        </Card>
      </>,
    );

    expect(computed('Loose').fontSize).toBe(computed('Default').fontSize);
  });
});
