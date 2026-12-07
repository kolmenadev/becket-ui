import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Heading } from './Heading';

describe('Heading', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders `withGradient` like `gradient` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Heading withGradient>Old</Heading>
        <Heading withGradient>Again</Heading>
        <Heading gradient>New</Heading>
      </>,
    );
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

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
