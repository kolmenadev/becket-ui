import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Consumer obligations the component can't check itself; they stay on its docs page (MAV-226).
describe('component docs name the consumer accessibility obligations', () => {
  it.each([
    ['Flex', 'DOM order'],
    ['Card', 'heading level'],
    ['Heading', 'heading level'],
    ['Hide', 'display: contents'],
    ['Field', 'error summary'],
  ])('%s', (component, phrase) => {
    const source = readFileSync(join(__dirname, 'components', `${component}.stories.tsx`), 'utf8');
    expect(source).toContain('### Accessibility');
    expect(source).toContain(phrase);
  });
});
