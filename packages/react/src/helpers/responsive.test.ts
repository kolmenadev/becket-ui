import { describe, expect, it } from 'vitest';

import { breakpointNames, normalizeGapValue } from './responsive';

describe('responsive helpers', () => {
  it('lists the token breakpoints smallest first', () => {
    expect(breakpointNames).toEqual(['base', 'sm', 'md', 'lg', 'xl', '2xl']);
  });

  it('turns gap numbers into token keys through breakpoint objects and arrays', () => {
    expect(normalizeGapValue(3)).toBe('3');
    expect(normalizeGapValue({ base: 3, lg: 'md' })).toEqual({ base: '3', lg: 'md' });
    expect(normalizeGapValue([2, 5])).toEqual(['2', '5']);
  });
});
