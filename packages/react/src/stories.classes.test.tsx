/// <reference types="vite/client" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeStories, type composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

// Panda doesn't read stories (MAV-396): a story's css() call would add CSS to every app's
// index.css, so stories style their demo boxes with `style` and token variables. A class a story
// renders that index.css doesn't ship would leave that story unstyled in Storybook, so it fails here.
const storyFiles = import.meta.glob<Parameters<typeof composeStories>[0]>(
  './components/*.stories.tsx',
  { eager: true },
);

// style-check keep: read once, then searched for every story's classes.
const shipped = new Set(
  [
    ...readFileSync(join(__dirname, '..', '..', 'tokens', 'index.css'), 'utf8').matchAll(
      /\.((?:\\.|[\w-])+)/g,
    ),
  ].map(([, name]) => name.replace(/\\3(\d) ?/g, '$1').replace(/\\(.)/g, '$1')),
);

describe('every class a story renders ships in index.css', () => {
  it.each(Object.keys(storyFiles))('%s', (path) => {
    const missing = new Set<string>();
    for (const Story of Object.values<ReturnType<typeof composeStory>>(
      composeStories(storyFiles[path]),
    )) {
      // baseElement, not container: Dialog, Drawer, Menu and Tooltip portal into document.body.
      const { baseElement } = render(<Story />);
      for (const element of baseElement.querySelectorAll('[class]')) {
        // Utility classes only (`beckui--h_13`, `md:beckui--gap_3`). A recipe variant class with no
        // rule of its own (`beckui--button--fullWidth_false`, `beckui--alert__title--status_info`)
        // is normal: Panda adds the class whether or not the variant styles that part. Only the
        // name before the value tells them apart (up to the first `_` that isn't part of a slot's
        // `__`): a utility's value can hold `--`, as in `beckui--w_var(--beckui--sizes-55)`.
        for (const name of element.classList) {
          const property = /beckui--((?:[^_]|__)+?)_(?!_)/.exec(name)?.[1];
          if (property && !/--|__/.test(property) && !shipped.has(name)) missing.add(name);
        }
      }
      cleanup();
    }
    expect([...missing]).toEqual([]);
  });
});
