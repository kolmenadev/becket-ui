import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Card, CardBody, CardTitle } from './Card';

describe('Card', () => {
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
