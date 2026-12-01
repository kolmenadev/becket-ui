import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  breakpointNames,
  BREAKPOINTS,
  normalizeGapValue,
  normalizeResponsiveValue,
  resolveBreakpointAlias,
  SEMANTIC_TO_BREAKPOINT,
  SPACING_SCALE,
  spacingSteps,
} from './responsive';

describe('responsive breakpoints', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the deprecated UPPER_SNAKE names as the same references', () => {
    expect(BREAKPOINTS).toBe(breakpointNames);
    expect(SPACING_SCALE).toBe(spacingSteps);
  });

  it('still resolves a device word and warns once per word', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(resolveBreakpointAlias('tablet')).toBe('md');
    expect(resolveBreakpointAlias('tablet')).toBe('md');
    expect(normalizeResponsiveValue({ tablet: 2 })).toEqual({ md: 2 });
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      '[Becket UI] Breakpoint `tablet` is deprecated; use `md`. Removed in 1.0.',
    );
  });

  it('maps semantic aliases to Chakra token breakpoints', () => {
    expect(SEMANTIC_TO_BREAKPOINT.mobile).toBe('base');
    expect(SEMANTIC_TO_BREAKPOINT.tablet).toBe('md');
    expect(SEMANTIC_TO_BREAKPOINT.desktop).toBe('lg');
    expect(SEMANTIC_TO_BREAKPOINT.largeDesktop).toBe('xl');
    expect(resolveBreakpointAlias('desktop')).toBe('lg');
    expect(resolveBreakpointAlias('md')).toBe('md');
  });

  it('expands semantic keys in responsive objects', () => {
    expect(normalizeResponsiveValue({ mobile: 1, desktop: 4 })).toEqual({
      base: 1,
      lg: 4,
    });
  });

  it('does not overwrite explicit token keys with semantic aliases', () => {
    expect(normalizeResponsiveValue({ base: 2, mobile: 1, lg: 3, desktop: 9 })).toEqual({
      base: 2,
      lg: 3,
    });
  });

  it('normalizes gap numbers inside semantic maps', () => {
    expect(normalizeGapValue({ mobile: 3, desktop: 'md' })).toEqual({
      base: '3',
      lg: 'md',
    });
  });
});
