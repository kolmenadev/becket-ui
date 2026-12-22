import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const passed = `console.log(' Test Files  26 passed | 1 skipped (27)');`;
const failedFile = `console.log(' \\x1b[31m❯\\x1b[39m src/components/Toast.browser.test.tsx \\x1b[2m(\\x1b[22m29 tests | \\x1b[31m1 failed\\x1b[39m)');`;
// Only SIGKILL ends it early, and its child, which stands in for safaridriver, holds the output open.
const hang = `
process.on('SIGTERM', () => {});
spawn(process.execPath, ['-e', "process.on('SIGTERM', () => {}); setTimeout(() => {}, 30000)"], { stdio: 'inherit' });
setTimeout(() => {}, 30000);`;
// WebdriverIO's log when a command gets no answer: the job log says nothing yet.
const timedOutCommand = `
appendFileSync(process.env.WDIO_LOG_PATH, 'INFO webdriver: [POST] http://localhost:49262/session/68E3/actions\\n');
appendFileSync(process.env.WDIO_LOG_PATH, 'WARN webdriver: WebDriverError: Request timed out! Consider increasing the "connectionRetryTimeout" option. when running "http://localhost:49262/session/68E3/actions" with method "POST"\\n');`;

// `vitest` and `killall` are the only commands on the script's PATH, so no test can start Safari or
// close yours. `runs` holds what each start of the test suite does.
function safariTests({ runs, env = { CI: 'true' } }) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-safari-tests-'));
  try {
    writeFileSync(
      join(folder, 'vitest'),
      `#!${process.execPath}
const { spawn } = require('node:child_process');
const { appendFileSync, readFileSync } = require('node:fs');
appendFileSync(${JSON.stringify(join(folder, 'calls'))}, 'vitest ' + process.argv.slice(2).join(' ') + '\\n');
[${runs.map((run) => `() => {${run}}`).join(',')}][
  readFileSync(${JSON.stringify(join(folder, 'calls'))}, 'utf8').match(/^vitest/gm).length - 1
]();
`,
      { mode: 0o755 },
    );
    writeFileSync(
      join(folder, 'killall'),
      `#!${process.execPath}
require('node:fs').appendFileSync(${JSON.stringify(join(folder, 'calls'))}, 'killall ' + process.argv.slice(2).join(' ') + '\\n');
`,
      { mode: 0o755 },
    );
    // Properties evaluate in order: the script runs before `calls` reads what it started.
    return {
      ...spawnSync(
        process.execPath,
        [fileURLToPath(new URL('./safari-tests.mjs', import.meta.url))],
        {
          encoding: 'utf8',
          timeout: 20_000,
          env: { ...env, PATH: folder, RUNNER_TEMP: folder },
        },
      ),
      calls: readFileSync(join(folder, 'calls'), 'utf8').trimEnd().split('\n'),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const suite = 'vitest run -c vitest.browser.config.ts --project safari';
const cleanup = 'killall -9 safaridriver Safari';

test('runs the suite once when it passes, with no warning', () => {
  const result = safariTests({ runs: [passed] });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [suite]);
  assert.match(result.stdout, /26 passed/);
  assert.doesNotMatch(result.stdout, /::warning::/);
});

test('fails on a failed test, with no second run', () => {
  const result = safariTests({
    runs: [`${failedFile} console.log('Failed Tests 1'); process.exitCode = 1;`],
  });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite]);
  assert.doesNotMatch(result.stdout, /::warning::/);
});

test('fails on any other error, such as Safari closing, with no second run', () => {
  const result = safariTests({
    runs: [
      `console.error('Error: [vitest] Browser connection was closed while running tests.'); process.exitCode = 1;`,
    ],
  });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite]);
});

// The errors of a driver that never took the session (MAV-447).
for (const error of [
  'Error: Unable to connect to "http://localhost:49292/", make sure browser driver is running on that address.',
  'Error: Failed to connect to the browser session "d20a6f48-ab66-40db-9252-707628ff5838" [safari] within the timeout.',
]) {
  test(`runs the suite once more after "${error}"`, () => {
    const result = safariTests({
      runs: [`console.error(${JSON.stringify(error)}); process.exitCode = 1;`, passed],
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.calls, [suite, cleanup, suite]);
    assert.match(result.stdout, /::warning::Safari didn't answer WebDriver.*connect to/);
  });
}

test('stops a run whose command gets no answer, names the command and runs the suite once more', () => {
  const result = safariTests({ runs: [`${timedOutCommand}${hang}`, passed] });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [suite, cleanup, suite]);
  assert.match(
    result.stdout,
    /::group::The last WebDriver commands\nINFO webdriver: \[POST\] .*\/actions/,
  );
  assert.match(
    result.stdout,
    /::warning::Safari didn't answer WebDriver.*Request timed out!.*\/actions" with method "POST"/,
  );
});

// Vitest prints this one, and WebdriverIO's log doesn't have it.
test('stops a run whose failure screenshot gets no answer, and runs the suite once more', () => {
  const result = safariTests({
    runs: [
      `console.error('[vitest] Failed to take a screenshot [Error: WebDriverError: Request failed with error code UND_ERR_HEADERS_TIMEOUT when running "http://localhost:49280/session/8C0D/element" with method "POST"]');${hang}`,
      passed,
    ],
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [suite, cleanup, suite]);
});

test('fails when the second run gets no answer either, with no third run', () => {
  const result = safariTests({
    runs: [`${timedOutCommand}${hang}`, `${timedOutCommand}${hang}`],
  });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite, cleanup, suite]);
});

test('fails when a test fails in the second run', () => {
  const result = safariTests({
    runs: [`${timedOutCommand}${hang}`, `${failedFile} process.exitCode = 1;`],
  });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite, cleanup, suite]);
});

test('stops a run that gets no answer after a failed test, and fails with no second run', () => {
  const result = safariTests({ runs: [`${failedFile}${timedOutCommand}${hang}`] });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite]);
  assert.doesNotMatch(result.stdout, /::warning::/);
});

// The fake suite signals its parent, the script, as Ctrl+C or a cancelled job does.
for (const signal of ['SIGINT', 'SIGTERM']) {
  test(`passes ${signal} on to the suite, waits for it to end, and starts no second run`, () => {
    const result = safariTests({
      runs: [
        `process.on('${signal}', () => { console.log('closed Safari'); process.exit(130); });
process.kill(process.ppid, '${signal}');
setTimeout(() => {}, 30000);`,
      ],
    });
    assert.equal(result.status, 130, result.stderr);
    assert.match(result.stdout, /closed Safari/);
    assert.deepEqual(result.calls, [suite]);
  });
}

test('starts no second run when it is stopped while Safari gives no answer', () => {
  const result = safariTests({
    runs: [`${timedOutCommand}${hang}process.kill(process.ppid, 'SIGTERM');`],
  });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, [suite]);
});

test("leaves your Mac's Safari open outside CI", () => {
  const result = safariTests({ runs: [`${timedOutCommand}${hang}`, passed], env: {} });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [suite, suite]);
});
