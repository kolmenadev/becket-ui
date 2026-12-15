/// <reference types="vite/client" />
// toSorted is ES2023; the package targets ES2022 for what it ships. Tests run on Node 22, which has it.
/// <reference lib="es2023.array" />
import { composeStories, type composeStory } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// Markup tier (MAV-151): render every story in jsdom and snapshot its HTML, so a change in what a
// component outputs (classes, attributes, structure) shows up as a text diff. jsdom applies no CSS,
// so this never stands in for a screenshot. Known gaps: Tooltip measures zeros, and an open
// popover (a tip, a menu) carries `data-jsdom-popover-open` from the setup file's Popover stand-in;
// Dialog falls back to the `open` attribute (no showModal). Their markup is still a faithful record
// of output.
const storyFiles = import.meta.glob<Parameters<typeof composeStories>[0]>(
  './components/*.stories.tsx',
  { eager: true },
);

describe('story markup', () => {
  it.each(Object.keys(storyFiles))('%s', async (path) => {
    // Stories show the current API, so a deprecated name in one fails here (MAV-191). Other
    // warnings, such as Hide's misuse warning, still print.
    const warn = vi.spyOn(console, 'warn');
    const sections = [];
    for (const Story of Object.values<ReturnType<typeof composeStory>>(
      composeStories(storyFiles[path]),
    )) {
      // baseElement, not container: Dialog, Drawer and Menu portal into document.body.
      const { baseElement } = render(<Story />);
      // React's useId values count up across every render in the process, so the same story gets
      // different ids depending on which stories ran before it. Number them per story instead.
      const ids: string[] = [];
      sections.push(
        `${baseElement.innerHTML
          .replace(/«r[0-9a-z]+»|_r_[0-9a-z]+_|:r[0-9a-z]+:/g, (id) => {
            if (!ids.includes(id)) ids.push(id);
            return `id-${ids.indexOf(id) + 1}`;
          })
          // Class order inside the attribute doesn't affect the cascade, and Panda versions emit
          // variant classes in different orders; sort them so only real changes show up.
          .replace(
            / class="([^"]*)"/g,
            (_, classes: string) => ` class="${classes.split(' ').toSorted().join(' ')}"`,
          )
          .replace(/></g, '>\n<')}\n`,
      );
      cleanup();
    }
    try {
      expect(
        warn.mock.calls.filter(([message]) => String(message).includes('deprecated')),
      ).toEqual([]);
    } finally {
      // Restored even when the assertion throws, so later tests get the real console.warn.
      warn.mockRestore();
    }
    await expect(sections.join('\n')).toMatchFileSnapshot(
      `./__markup__/${path.replace('./components/', '').replace('.stories.tsx', '.html')}`,
    );
  });
});
