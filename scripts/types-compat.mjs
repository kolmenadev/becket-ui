#!/usr/bin/env node
import { execFile, execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = resolve(process.argv[2] ?? join(root, 'scripts', 'types-compat.fixture.tsx'));
const scratch = mkdtempSync(join(tmpdir(), 'becket-types-compat-'));

try {
  // Always built, so a stale dist can't pass for the branch's types; Turbo's cache makes a repeat
  // nearly free. Its stdout goes to stderr: stdout carries only the result lines.
  execSync('pnpm exec turbo run build --filter=@becket-ui/react --output-logs=errors-only', { cwd: root, stdio: ['ignore', 2, 'inherit'] });
  mkdirSync(join(scratch, 'packed'));
  execSync(`pnpm --filter @becket-ui/tokens --filter @becket-ui/react pack --pack-destination ${JSON.stringify(join(scratch, 'packed'))}`, {
    cwd: root,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const consumer = join(scratch, 'consumer');
  mkdirSync(join(consumer, 'node_modules', '@becket-ui'), { recursive: true });
  mkdirSync(join(consumer, 'node_modules', '@types'));
  for (const tarball of readdirSync(join(scratch, 'packed'))) {
    const unpacked = mkdtempSync(join(scratch, 'unpacked-'));
    execSync(`tar -xzf ${JSON.stringify(join(scratch, 'packed', tarball))} -C ${JSON.stringify(unpacked)}`);
    renameSync(
      join(unpacked, 'package'),
      join(consumer, 'node_modules', JSON.parse(readFileSync(join(unpacked, 'package', 'package.json'), 'utf8')).name),
    );
  }
  // The peers come from the workspace lockfile, the versions Becket is built and tested with. Panda
  // is the preset's optional peer.
  for (const peer of ['react', 'react-dom', '@types/react', '@types/react-dom']) {
    // A junction needs no admin rights or Developer Mode on Windows; other systems ignore the type.
    symlinkSync(realpathSync(join(root, 'packages', 'react', 'node_modules', peer)), join(consumer, 'node_modules', peer), 'junction');
  }
  symlinkSync(realpathSync(join(root, 'packages', 'tokens', 'node_modules', '@pandacss')), join(consumer, 'node_modules', '@pandacss'), 'junction');
  writeFileSync(join(consumer, 'package.json'), '{"type":"module","private":true}\n');
  copyFileSync(fixture, join(consumer, basename(fixture)));
  // A type error on purpose: after a syntax error in any file, a dependency's included, tsc skips the
  // type check, so only a run that reports this one has checked Becket's declarations.
  writeFileSync(join(consumer, 'node_modules/@becket-ui/react/dist/types-compat-probe.d.ts'), 'export declare const probe: MissingOnPurpose;\n');

  // Consumers on TypeScript 5.0 and up (MAV-506): the floor, the last 5.x, 6 and 7, each an exact
  // root devDependency. Each tsc runs in its own process, all at once: the JavaScript compilers
  // take most of a minute each with skipLibCheck off.
  const runs = await Promise.all(
    [
      ['typescript-5.0', 'bin/tsc'],
      ['typescript-5.9', 'bin/tsc'],
      ['@typescript/typescript6', 'bin/tsc6'],
      ['typescript', 'bin/tsc'],
    ].flatMap(([compiler, bin]) =>
      [
        ['bundler', 'esnext'],
        ['node16', 'node16'],
      ].map(async ([resolution, module]) => ({
        // What the compiler reports, not its package's version: @typescript/typescript6 6.0.2 runs 6.0.3.
        label: `${(await promisify(execFile)(process.execPath, [join(root, 'node_modules', compiler, bin), '--version'])).stdout.trim().replace('Version', 'TypeScript')} ${resolution}`,
        // tsc's own entry through Node: the `.bin/tsc` shim is a shell script, which Windows can't spawn.
        output: await promisify(execFile)(
          process.execPath,
          [
            join(root, 'node_modules', compiler, bin),
            ...['--module', module, '--moduleResolution', resolution, '--target', 'es2022', '--jsx', 'react-jsx'],
            ...['--strict', '--skipLibCheck', 'false', '--noEmit', '--pretty', 'false'],
            ...[basename(fixture), 'node_modules/@becket-ui/react/dist/types-compat-probe.d.ts'],
          ],
          { cwd: consumer, maxBuffer: 64 * 1024 * 1024 },
        ).then(
          () => "tsc passed without reporting the probe's error, so it didn't check Becket's types.",
          (error) =>
            // tsc exits 1 or 2 when it reports errors. A run that was killed, or cut off at maxBuffer, has
            // another code, and its output may stop before a Becket error.
            [1, 2].includes(error.code) && /types-compat-probe\.d\.ts\(1,\d+\): error TS2304/.test(error.stdout)
              ? error.stdout
                  .split('\n')
                  // Panda's and React's declarations aren't Becket's to fix, and Panda's fail on
                  // every compiler with skipLibCheck off: an error counts when it names the fixture
                  // or a Becket file, or no file at all (a bad option).
                  .filter(
                    (line) =>
                      /error TS\d+/.test(line) &&
                      !line.includes('types-compat-probe.d.ts') &&
                      (!/^.+\(\d+,\d+\): error/.test(line) || line.startsWith(basename(fixture)) || line.startsWith('node_modules/@becket-ui/')),
                  )
                  .join('\n')
              : `tsc stopped before it finished checking Becket's types:\n${error.stdout || error.stderr || error.message}`,
        ),
      })),
    ),
  );
  for (const { label, output } of runs) console.log(`${label.padEnd(26)} ${output ? 'fail' : 'ok'}`);
  for (const { label, output } of runs.filter((run) => run.output)) {
    console.error(`\n${label}:\n${output.split('\n').slice(0, 10).join('\n')}`);
    process.exitCode = 1;
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
