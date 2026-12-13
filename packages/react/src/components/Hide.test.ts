import { createElement } from 'react';
import { hide } from '@becket-ui/tokens/recipes';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Hide } from './Hide';

// Panda compiles each breakpoint/asContents pair into one compound class; its display rules
// (none below the breakpoint, contents from it up, or the reverse) live in index.css.
describe('hide recipe', () => {
  it('hides below lg until the desktop breakpoint', () => {
    expect(hide({ below: 'lg', asContents: true })).toContain(
      'beckui--hide--compound__asContents_true__below_lg',
    );
  });

  it('hides from lg up and shows below desktop', () => {
    expect(hide({ from: 'lg', asContents: true })).toContain(
      'beckui--hide--compound__asContents_true__from_lg',
    );
  });
});

// The file is .ts, so the elements are written with createElement.
describe('Hide', () => {
  it('renders `contents={false}` as a real block box', () => {
    render(createElement(Hide, { below: 'lg', contents: false }, 'Box'));
    expect(screen.getByText('Box').className).toContain('asContents_false');
  });
});
