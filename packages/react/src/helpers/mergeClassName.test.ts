import { describe, expect, it } from 'vitest';

import { mergeClassName } from './mergeClassName';

describe('mergeClassName', () => {
  it('joins the classes that are set, in order', () => {
    expect(mergeClassName('a', undefined, '', 'b')).toBe('a b');
  });

  it('gives an empty string when none is set', () => {
    expect(mergeClassName(undefined, '')).toBe('');
  });
});
