import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Card, CardBody, CardTitle } from './Card';

describe('Card', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders `visual` like `variant`, slots included, and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Card visual="elevated" data-testid="old">
          <CardTitle>Old</CardTitle>
        </Card>
        <Card visual="elevated">Again</Card>
        <Card variant="elevated" data-testid="new">
          <CardTitle>New</CardTitle>
        </Card>
      </>,
    );
    expect(screen.getByTestId('old').className).toBe(screen.getByTestId('new').className);
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <Card variant="outline">
        <CardTitle>Plan</CardTitle>
        <CardBody>Ten seats.</CardBody>
      </Card>,
    );
    await assertNoAxeViolations(container);
  });
});
