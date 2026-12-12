import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export function checkCards({ components, state }) {
  return [
    ...components
      .filter((name) => !state.cards.includes(name) && !(state.skipped ?? []).some((entry) => entry.name === name))
      .map(
        (name) =>
          `${name} has no Claude Design card: re-sync (docs/ADDING-COMPONENTS.md, step 9) or list it under \`skipped\` in .design-sync/sync-state.json with a reason`,
      ),
    ...(state.skipped ?? [])
      .filter((entry) => !entry.reason?.trim())
      .map((entry) => `${entry.name} is under \`skipped\` in .design-sync/sync-state.json with no reason`),
  ];
}

// The tests import checkCards; only a direct run reads the repo and exits. `node -e` and stdin have no
// argv[1], and pathToFileURL(undefined) would throw on import.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const unreadable = (message) => {
    console.error(`check-cards: ${message}`);
    process.exit(2);
  };
  const root = resolve(parseArgs({ options: { root: { type: 'string' } } }).values.root ?? join(import.meta.dirname, '..', '..', '..'));

  let state;
  try {
    state = JSON.parse(await readFile(join(root, '.design-sync', 'sync-state.json'), 'utf8'));
  } catch (error) {
    unreadable(`can't read .design-sync/sync-state.json: ${error.message}`);
  }
  if (!state?.version || !state.sha || !Array.isArray(state.cards) || (state.skipped !== undefined && !Array.isArray(state.skipped)))
    unreadable('.design-sync/sync-state.json needs version, sha and a cards list (skipped, if present, is a list)');
  // A missing reason is a coverage failure that checkCards reports; any other bad shape would crash it.
  for (const entry of state.skipped ?? [])
    if (typeof entry?.name !== 'string' || (entry.reason !== undefined && typeof entry.reason !== 'string'))
      unreadable(`.design-sync/sync-state.json has a skipped entry without a string name and reason: ${JSON.stringify(entry)}`);

  let entries;
  try {
    entries = await readdir(join(root, 'packages', 'react', 'src', 'components'), { withFileTypes: true });
  } catch (error) {
    unreadable(`can't list packages/react/src/components: ${error.message}`);
  }

  const failures = checkCards({
    // Glyphs.tsx exports the built-in icons (CheckIcon, CloseIcon…), not a component with its own card.
    // becket.mdc also allows `ComponentName/ComponentName.tsx` for a component with assets.
    components: entries.flatMap((entry) => {
      if (entry.isDirectory()) return existsSync(join(entry.parentPath, entry.name, `${entry.name}.tsx`)) ? [entry.name] : [];
      return entry.name.endsWith('.tsx') && !/\.(test|stories)\.tsx$/.test(entry.name) && entry.name !== 'Glyphs.tsx'
        ? [entry.name.slice(0, -'.tsx'.length)]
        : [];
    }),
    state,
  });
  for (const failure of failures) console.error(failure);
  process.exit(failures.length > 0 ? 1 : 0);
}
