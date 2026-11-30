/// <reference types="vite/client" />
import { composeStories } from '@storybook/react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@becket-ui/tokens/index.css';

import * as stories from './ThemeScope.stories';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

const { DarkRegionInLightPage, LightRegionInDarkPage } = composeStories(stories);

describe('Theme scope', () => {
  it.each([
    {
      name: 'a dark region in a light page',
      Story: DarkRegionInLightPage,
      page: 'light',
      region: 'dark',
    },
    {
      name: 'a light region in a dark page',
      Story: LightRegionInDarkPage,
      page: 'dark',
      region: 'light',
    },
  ])("$name reads the other theme's colors", ({ Story, page, region }) => {
    document.documentElement.setAttribute('data-theme', page);
    const { getByTestId } = render(<Story />);

    // The expected values come from an element directly under <body> that carries the region's theme,
    // so they're what that theme resolves to on a page, not what the story happens to set.
    const probe = document.createElement('div');
    probe.setAttribute('data-theme', region);
    document.body.append(probe);

    for (const name of ['background', 'text', 'surface']) {
      const variable = `--beckui--colors-${name}`;
      const inRegion = getComputedStyle(getByTestId('region')).getPropertyValue(variable);
      expect(inRegion, variable).not.toBe('');
      expect(inRegion, variable).toBe(getComputedStyle(probe).getPropertyValue(variable));
      expect(inRegion, variable).not.toBe(
        getComputedStyle(document.documentElement).getPropertyValue(variable),
      );
    }
    probe.remove();
  });
});
