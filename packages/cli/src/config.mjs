import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { presets } from './presets.mjs';
import { rules } from './rules/index.mjs';

// Without a config the check runs `coding-style`, the one preset that needs no paths, so any
// project can run it as is. `appCode`, `components` and `publicAPI` are globs; `rules` maps a rule
// id to off, must, prefer or review.
export function loadConfig(repo) {
  const path = join(repo, 'becket.config.json');
  const config = {
    preset: 'coding-style',
    appCode: [],
    components: [],
    publicAPI: [],
    rules: {},
    ...(existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}),
  };
  // A typo here would silently check less, so it fails loudly instead.
  if (!Object.hasOwn(presets, config.preset))
    throw new Error(
      `becket.config.json: unknown preset "${config.preset}"; use ${Object.keys(presets).join(', ')}`,
    );
  for (const [id, level] of Object.entries(config.rules)) {
    if (!rules.some((rule) => rule.id === id))
      throw new Error(`becket.config.json: unknown rule "${id}"`);
    if (!['off', 'must', 'prefer', 'review'].includes(level))
      throw new Error(
        `becket.config.json: rule "${id}" is "${level}"; use off, must, prefer or review`,
      );
  }
  return config;
}
