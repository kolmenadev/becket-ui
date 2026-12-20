import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { context } from 'esbuild';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');

let timer;
let isBuilding = false;
let shouldRebuild = false;
// style-check keep: calls itself when a change came in during a build.
function build() {
  // Two builds at once write the same dist, and the older one can finish last.
  if (isBuilding) {
    shouldRebuild = true;
    return;
  }
  isBuilding = true;
  // A new process per build: Node caches the render bundle by its path, so a second import would be
  // stale. A build that fails prints its error, and the server stays up for the next change.
  spawn(process.execPath, [join(site, 'scripts/build.mjs')], { stdio: 'inherit' }).on(
    'exit',
    () => {
      isBuilding = false;
      if (!shouldRebuild) return;
      shouldRebuild = false;
      build();
    },
  );
}
for (const [folder, only] of [['content'], ['src'], ['.', 'site.config.json']]) {
  // An editor can save by replacing the file, which ends a watch on the file itself, so the config is
  // watched through its folder.
  watch(join(site, folder), { recursive: !only }, (_event, file) => {
    if (only && file !== only) return;
    // One save fires several events; only the last one builds.
    clearTimeout(timer);
    timer = setTimeout(build, 100);
  });
}

const { port } = await (
  await context({})
).serve({ servedir: join(site, 'dist'), host: '127.0.0.1', port: 3003 });
console.log(`http://localhost:${port}`);
