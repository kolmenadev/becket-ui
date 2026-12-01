import { createElement } from 'react';
import { hide } from '@becket-ui/tokens/recipes';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders `asContents` like `contents` and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(createElement(Hide, { below: 'lg', asContents: false }, 'Old'));
    render(createElement(Hide, { below: 'lg', asContents: false }, 'Again'));
    render(createElement(Hide, { below: 'lg', contents: false }, 'New'));
    expect(screen.getByText('Old').className).toBe(screen.getByText('New').className);
    expect(screen.getByText('New').className).toContain('asContents_false');
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });

  it('resolves a device word and warns once that it is deprecated', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(createElement(Hide, { below: 'desktop' }, 'Device word'));
    render(createElement(Hide, { below: 'desktop' }, 'Again'));
    render(createElement(Hide, { below: 'lg' }, 'Token'));
    expect(screen.getByText('Device word').className).toBe(screen.getByText('Token').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('use `lg`. Removed in 1.0.'));
  });
});
