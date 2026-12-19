import { spawnSync } from 'node:child_process';

// A relative core.hooksPath runs the hooks of whatever branch is checked out, so checking out an
// outside PR ran its hooks (MAV-516). Earlier installs set `.githooks`: remove that value only, and
// leave a hooks path the user chose. Outside a Git checkout stdout is empty, and without Git null.
if (
  spawnSync('git', ['config', '--local', '--get', 'core.hooksPath'], {
    encoding: 'utf8',
  }).stdout?.trim() === '.githooks' &&
  spawnSync('git', ['config', '--local', '--unset', 'core.hooksPath'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  }).status !== 0
) {
  // A locked config, say. Passing here would leave the checked-out branch's hooks on, unnoticed.
  console.error(
    'core.hooksPath=.githooks is still set, so git runs the hooks of any branch you check out. Fix the git error above and run pnpm install again.',
  );
  process.exitCode = 1;
}
