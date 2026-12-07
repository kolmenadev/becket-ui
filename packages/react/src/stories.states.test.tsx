/// <reference types="vite/client" />
import { composeStories, type composeStory } from '@storybook/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Static states (MAV-152): a story with `parameters.state` renders hover or focus by setting the
// attribute Becket's CSS pairs with the pseudo-class (`:is(:hover, [data-hover])`), so the markup and
// pixel tiers capture it without a pointer or a keyboard. The attribute has to match a selector of the
// component's recipe, or the capture shows an unstyled control and nothing fails. This is that check.
// style-check keep: read once and tested by every state story; inlined, the 170 KB file would be read again for each.
const css = readFileSync(join(__dirname, '..', '..', 'tokens', 'index.css'), 'utf8');
describe('state stories', () => {
  for (const [path, storyFile] of Object.entries(
    import.meta.glob<Parameters<typeof composeStories>[0]>('./components/*.stories.tsx', {
      eager: true,
    }),
  )) {
    for (const [name, Story] of Object.entries<ReturnType<typeof composeStory>>(
      composeStories(storyFile),
    )) {
      const attribute: unknown = Story.parameters.state;
      if (typeof attribute !== 'string') continue;
      // `./components/TextField.stories.tsx` styles `.beckui--textField`, and a slot recipe's `.beckui--tabs__tab` starts the same way.
      const recipe = path
        .replace('./components/', '')
        .replace('.stories.tsx', '')
        .replace(/^./, (first) => first.toLowerCase());
      it(`${recipe} ${name}: [${attribute}] is styled by the ${recipe} recipe`, () => {
        expect(css).toMatch(new RegExp(`\\.beckui--${recipe}[^{}]*\\[${attribute}\\][^{}]*\\{`));
      });
    }
  }
});
