import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { presets } from './presets.mjs';
import { rules } from './rules/index.mjs';

// Without a config the check runs `coding-style`, the one preset that needs no paths, so any
// project can run it as is. `appCode`, `components` and `publicAPI` are globs; `rules` maps a rule
// id to off, must, prefer or review.
export function loadConfig(repo, revision) {
  const path = join(repo, 'becket.config.json');
  // --staged checks the index and --base the commits, so the policy comes from the same place as
  // the code (`:` or `HEAD:`); a failed `git show` means that revision has no config.
  const stored =
    revision !== undefined &&
    spawnSync('git', ['-C', repo, 'show', `${revision}becket.config.json`], { encoding: 'utf8' });
  const config = {
    preset: 'coding-style',
    appCode: [],
    components: [],
    publicAPI: [],
    rules: {},
    ...(stored
      ? stored.status === 0
        ? JSON.parse(stored.stdout)
        : {}
      : existsSync(path)
        ? JSON.parse(readFileSync(path, 'utf8'))
        : {}),
  };
  // A typo here would silently check less, so it fails loudly instead.
  if (!Object.hasOwn(presets, config.preset))
    throw new Error(
      `becket.config.json: unknown preset "${config.preset}"; use ${Object.keys(presets).join(', ')}`,
    );
  for (const [id, level] of Object.entries(config.rules)) {
    if (!rules.some((rule) => rule.id === id))
      throw new Error(`becket.config.json: unknown rule "${id}"`);
    // A level doesn't turn a rule on, so one for a rule the preset skips would check nothing.
    if (!presets[config.preset].includes(id))
      throw new Error(
        `becket.config.json: rule "${id}" isn't in the ${config.preset} preset, so its level changes nothing; use a preset that runs it`,
      );
    if (!['off', 'must', 'prefer', 'review'].includes(level))
      throw new Error(
        `becket.config.json: rule "${id}" is "${level}"; use off, must, prefer or review`,
      );
  }
  return config;
}
