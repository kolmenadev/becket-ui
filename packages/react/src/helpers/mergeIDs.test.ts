import { describe, expect, it } from 'vitest';

import { mergeIDs } from './mergeIDs';

describe('mergeIDs', () => {
  it('joins the ids with a space', () => {
    expect(mergeIDs('ext', 'title')).toBe('ext title');
  });

  it('skips undefined and empty entries', () => {
    expect(mergeIDs(undefined, 'ext', '', undefined)).toBe('ext');
  });

  it('returns undefined when no id remains', () => {
    expect(mergeIDs(undefined, '')).toBeUndefined();
  });
});
