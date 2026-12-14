import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Heading } from './Heading';

describe('Heading', () => {
  it('clips the gradient to the text only from xl up; smaller headings stay solid', () => {
    render(
      <>
        <Heading size="xl" gradient>Large</Heading>
        <Heading size="md" gradient>Small</Heading>
      </>,
    );
    expect(screen.getByText('Large').className).toContain('compound__gradient_true');
    expect(screen.getByText('Small').className).not.toContain('compound__gradient_true');
  });
});
