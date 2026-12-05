#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function compareSizes(sizes, budgets) {
  return Object.entries(budgets).map(([measure, budget]) => {
    const bytes = sizes[measure];
    return {
      measure,
      bytes,
      budget,
      headroom: bytes === undefined ? undefined : ((budget - bytes) / budget) * 100,
      isOver: bytes === undefined || bytes > budget,
    };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const css = readFileSync(join(root, 'packages/tokens/index.css'));
  const sizes = { 'index.css gzip': gzipSync(css).length, 'index.css raw': css.length };
  for (const [measure, name] of [
    ['react tarball', '@becket-ui/react'],
    ['tokens tarball', '@becket-ui/tokens'],
    ['mcp tarball', '@becket-ui/mcp'],
  ]) {
    // pnpm pack has no --dry-run: pack to a temp dir, measure the .tgz and delete it.
    const dir = mkdtempSync(join(tmpdir(), 'becket-size-'));
    try {
      execFileSync('pnpm', ['--filter', name, 'pack', '--pack-destination', dir], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      sizes[measure] = statSync(join(dir, readdirSync(dir)[0])).size;
    } catch (error) {
      // pnpm can print a failing prepack's output on stdout; show it, since the pipe above swallowed it.
      process.stderr.write(error.stdout ?? '');
      throw error;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const rows = compareSizes(sizes, JSON.parse(readFileSync(join(root, 'scripts/size-budget.json'), 'utf8')));
  const table = [
    '| Measure | Bytes | Budget | Headroom |',
    '| --- | ---: | ---: | ---: |',
    ...rows.map(
      (row) =>
        `| ${row.measure} | ${row.bytes ?? 'not measured'} | ${row.budget} | ${row.headroom === undefined ? 'n/a' : `${row.headroom.toFixed(1)} %`} |`,
    ),
  ].join('\n');
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Size budget\n\n${table}\n`);
  }

  const failures = rows.filter((row) => row.isOver);
  for (const row of failures) {
    console.error(
      row.bytes === undefined
        ? `Size budget: ${row.measure} was not measured.`
        : `Size budget: ${row.measure} is ${row.bytes - row.budget} B over its ${row.budget} B budget.`,
    );
  }
  if (failures.length) process.exit(1);
}
