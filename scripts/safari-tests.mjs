import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { stripVTControlCharacters } from 'node:util';

const commandLog = join(process.env.RUNNER_TEMP ?? tmpdir(), 'safari-webdriver.log');

let tests;
let stopSignal;
// The run below is outside the terminal's process group, so Ctrl+C and a cancelled job reach only this
// script. vitest gets the signal from here, and closes its Safari session before it exits.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopSignal = signal;
    try {
      process.kill(-tests.pid, signal);
    } catch {
      // The run has ended.
    }
  });
}

for (const isRetry of [false, true]) {
  rmSync(commandLog, { force: true });
  // vitest itself, which `pnpm test:safari` puts on the PATH: pnpm runs a script in a process group of
  // its own, so killing a `pnpm test:browser` would leave vitest and safaridriver running.
  tests = spawn('vitest', ['run', '-c', 'vitest.browser.config.ts', '--project', 'safari'], {
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    // With a log path WebdriverIO writes its commands there and none to the job log.
    env: { ...process.env, WDIO_LOG_LEVEL: 'info', WDIO_LOG_PATH: commandLog },
  });
  let output = '';
  tests.stdout.on('data', (chunk) => {
    output += chunk;
    process.stdout.write(chunk);
  });
  tests.stderr.on('data', (chunk) => {
    output += chunk;
    process.stderr.write(chunk);
  });
  let hasEnded = false;
  // 'close', not 'exit': the last lines of output can arrive after the exit.
  // style-check keep: it listens from the start, so the loop below can't miss the event.
  const closed = once(tests, 'close').finally(() => {
    hasEnded = true;
  });

  let commands = '';
  let lostDriver;
  let isLastLook = false;
  while (!lostDriver && !isLastLook) {
    await setTimeout(1000);
    // Set before the look, so a run that ends during this pass gets one more.
    isLastLook = hasEnded;
    // WebdriverIO creates the file with its first line.
    commands = existsSync(commandLog) ? readFileSync(commandLog, 'utf8') : '';
    // safaridriver never took the session (MAV-447), or took it and stopped answering (MAV-576).
    lostDriver = `${stripVTControlCharacters(output)}\n${commands}`.match(
      /Unable to connect to "http:\/\/localhost:\d+\/"|Failed to connect to the browser session .* within the timeout|Request timed out! Consider increasing the "connectionRetryTimeout" option.*|Request failed with error code UND_ERR_HEADERS_TIMEOUT.*/,
    )?.[0];
  }
  if (lostDriver && !hasEnded) {
    try {
      // SIGKILL: on SIGTERM vitest asks the stuck safaridriver to end the session, and waits for it.
      process.kill(-tests.pid, 'SIGKILL');
    } catch {
      // The run ended by itself since the last look.
    }
  }
  const [status] = await closed;
  // A killed run has no exit code.
  process.exitCode = status ?? 1;
  if (status === 0 || stopSignal || !lostDriver) break;

  console.log(
    `::group::The last WebDriver commands\n${commands
      .trimEnd()
      .split('\n')
      .slice(-30)
      // A command can carry a whole script or a screenshot.
      .map((line) => line.slice(0, 300))
      .join('\n')}\n::endgroup::`,
  );
  // A reported failure never gets a second run, even when Safari stops answering after it. Vitest
  // reports a file's failures when the file ends, so one in the file that hung runs, and fails, again.
  if (isRetry || /Failed Tests|\d+ failed/.test(stripVTControlCharacters(output))) break;

  console.log(
    `::warning::Safari didn't answer WebDriver, so its tests run once more (MAV-447, MAV-576): ${lostDriver}`,
  );
  // A driver and a Safari left from the first run would refuse the second one's session. Only in CI:
  // on your own Mac this would close your windows.
  if (process.env.CI) spawnSync('killall', ['-9', 'safaridriver', 'Safari'], { stdio: 'inherit' });
}
