import { spawnSync } from 'node:child_process';

// Hook setup is optional for source archives and environments without Git.
if (spawnSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' }).status === 0) {
  spawnSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}
