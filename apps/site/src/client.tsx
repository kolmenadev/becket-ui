import { hydrateRoot } from 'react-dom/client';

import { PromptBlock } from './PromptBlock';

for (const root of document.querySelectorAll<HTMLElement>('[data-props]')) {
  // The prefix Page.tsx rendered with: another one gives useId other ids, and hydration fails.
  hydrateRoot(root, <PromptBlock {...JSON.parse(root.dataset.props ?? '')} />, {
    identifierPrefix: `${root.id}-`,
  });
}
