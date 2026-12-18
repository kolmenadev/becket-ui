import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repository = 'https://api.github.com/repos/kolmenadev/becket-ui';
const react = 'https://api.npmjs.org/downloads/point/last-week/@becket-ui/react';
const tokens = 'https://api.npmjs.org/downloads/point/last-week/@becket-ui/tokens';
const answers = {
  [repository]: {
    status: 200,
    body: { full_name: 'kolmenadev/becket-ui', stargazers_count: 42, forks_count: 7 },
  },
  [react]: { status: 200, body: { package: '@becket-ui/react', downloads: 1200 } },
  [tokens]: { status: 200, body: { package: '@becket-ui/tokens', downloads: 900 } },
};

// The script finds the workspace from its own location, so the fixture repo gets a copy of it, with
// two public packages, two private ones and a public one outside the scope. `fetch` is replaced
// before the script loads: a request with no stubbed answer, or one carrying credentials, throws,
// so the tests never reach the network.
function snapshot({ responses, output = 'snapshot.json', linkTo }) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-metrics-fixture-'));
  try {
    mkdirSync(join(folder, 'repo', 'scripts', 'metrics'), { recursive: true });
    copyFileSync(
      join(dirname(fileURLToPath(import.meta.url)), 'snapshot.mjs'),
      join(folder, 'repo', 'scripts', 'metrics', 'snapshot.mjs'),
    );
    writeFileSync(
      join(folder, 'repo', 'package.json'),
      JSON.stringify({ private: true, workspaces: ['apps/docs', 'packages/*'] }),
    );
    for (const [path, json] of Object.entries({
      'apps/docs': { name: 'docs', private: true },
      'packages/react': { name: '@becket-ui/react' },
      'packages/tokens': { name: '@becket-ui/tokens' },
      'packages/cli': { name: '@becket-ui/cli', private: true },
      'packages/vendored': { name: 'left-pad' },
    })) {
      mkdirSync(join(folder, 'repo', path), { recursive: true });
      writeFileSync(join(folder, 'repo', path, 'package.json'), JSON.stringify(json));
    }
    writeFileSync(
      join(folder, 'fetch-stub.mjs'),
      `const responses = ${JSON.stringify(responses)};
import { rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
const folder = ${JSON.stringify(folder)};
globalThis.fetch = async (url, init) => {
  if (new Headers(init?.headers).has('authorization')) throw new Error('sent credentials to ' + url);
  if (!(url in responses)) throw new Error('no stubbed answer for ' + url);
  // A path replaced with a symlink while the request is in flight.
  if (responses[url].swap) {
    rmSync(join(folder, responses[url].swap.path), { recursive: true, force: true });
    symlinkSync(join(folder, responses[url].swap.to), join(folder, responses[url].swap.path));
  }
  if (responses[url].cause) {
    throw new TypeError('fetch failed', {
      cause: Object.assign(new AggregateError([], responses[url].cause.message), { code: responses[url].cause.code }),
    });
  }
  if ('text' in responses[url]) return new Response(responses[url].text);
  if (responses[url].breakOff) {
    // A body that breaks off rejects like undici's: "terminated", with the socket error as cause.
    return new Response(
      new ReadableStream({
        start(controller) {
          controller.error(new TypeError('terminated', { cause: new Error(responses[url].breakOff) }));
        },
      }),
    );
  }
  return new Response(JSON.stringify(responses[url].body), { status: responses[url].status });
};
`,
    );
    mkdirSync(dirname(join(folder, output)), { recursive: true });
    if (linkTo) symlinkSync(join(folder, linkTo), join(folder, output));
    // Properties evaluate in order: the script runs before `written` reads what it left.
    return {
      ...spawnSync(
        process.execPath,
        [
          '--import',
          pathToFileURL(join(folder, 'fetch-stub.mjs')).href,
          join(folder, 'repo', 'scripts', 'metrics', 'snapshot.mjs'),
          join(folder, output),
        ],
        // A token in the environment must not reach the request.
        {
          encoding: 'utf8',
          env: { ...process.env, GITHUB_TOKEN: 'test-token', NPM_TOKEN: 'test-token' },
        },
      ),
      written: existsSync(join(folder, output))
        ? // An empty file reads as null: a refused run can leave one (see the folder-swap test).
          JSON.parse(readFileSync(join(folder, output), 'utf8') || 'null')
        : undefined,
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('writes the date, one download count per public package, and the stars and forks', () => {
  const result = snapshot({
    responses: {
      [repository]: {
        status: 200,
        body: { full_name: 'kolmenadev/becket-ui', stargazers_count: 42, forks_count: 7 },
      },
      [react]: {
        status: 200,
        body: {
          package: '@becket-ui/react',
          downloads: 1200,
          start: '2026-12-09',
          end: '2026-12-15',
        },
      },
      [tokens]: {
        status: 200,
        body: {
          package: '@becket-ui/tokens',
          downloads: 900,
          start: '2026-12-09',
          end: '2026-12-15',
        },
      },
    },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.written.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(result.written.github, {
    repository: 'kolmenadev/becket-ui',
    stars: 42,
    forks: 7,
  });
  assert.deepEqual(result.written.npm, {
    period: 'last-week',
    downloads: { '@becket-ui/react': 1200, '@becket-ui/tokens': 900 },
  });
});

for (const status of [404, 500]) {
  test(`an HTTP ${status} names the URL and the status, exits non-zero and writes no file`, () => {
    const result = snapshot({
      responses: {
        [repository]: {
          status: 200,
          body: { full_name: 'kolmenadev/becket-ui', stargazers_count: 42, forks_count: 7 },
        },
        [react]: { status: 200, body: { package: '@becket-ui/react', downloads: 1200 } },
        [tokens]: { status, body: { error: 'failed' } },
      },
    });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`${tokens}: HTTP ${status}\n`), result.stderr);
    assert.equal(result.written, undefined);
  });
}

for (const [cause, reason] of [
  [{ message: 'getaddrinfo ENOTFOUND api.github.com' }, 'getaddrinfo ENOTFOUND api.github.com'],
  // Every address refused: Node's AggregateError has a code and an empty message.
  [{ message: '', code: 'ECONNREFUSED' }, 'ECONNREFUSED'],
]) {
  test(`a network failure names the URL and "${reason}", and writes no file`, () => {
    const result = snapshot({
      responses: {
        [repository]: { cause },
        [react]: { status: 200, body: { package: '@becket-ui/react', downloads: 1200 } },
        [tokens]: { status: 200, body: { package: '@becket-ui/tokens', downloads: 900 } },
      },
    });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`${repository}: ${reason}\n`), result.stderr);
    assert.equal(result.written, undefined);
  });
}

for (const [body, reason] of [
  [{ text: 'not json' }, /JSON/],
  [{ breakOff: 'other side closed' }, /other side closed/],
]) {
  test(`a body that fails (${reason.source}) names the URL, and writes no file`, () => {
    const result = snapshot({
      responses: {
        [repository]: {
          status: 200,
          body: { full_name: 'kolmenadev/becket-ui', stargazers_count: 42, forks_count: 7 },
        },
        [react]: { status: 200, body: { package: '@becket-ui/react', downloads: 1200 } },
        [tokens]: body,
      },
    });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`metrics snapshot failed: ${tokens}: `), result.stderr);
    assert.match(result.stderr, reason);
    assert.equal(result.written, undefined);
  });
}

// `C:metrics` and `\metrics` are folder names on POSIX, inside the repo; Windows doesn't allow them.
for (const folder of ['repo', join('repo', 'C:metrics'), join('repo', '\\metrics')]) {
  test(
    `refuses to write the snapshot in ${folder}`,
    { skip: process.platform === 'win32' && folder !== 'repo' },
    () => {
      const result = snapshot({ responses: {}, output: join(folder, 'snapshot.json') });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /outside the repo/);
      assert.equal(result.written, undefined);
    },
  );
}

test('refuses to write through a symlink, even from outside the repo', () => {
  const result = snapshot({ responses: answers, linkTo: join('repo', 'package.json') });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /is a symlink/);
  // `written` reads through the link: the repo file it points to is unchanged.
  assert.deepEqual(result.written, { private: true, workspaces: ['apps/docs', 'packages/*'] });
});

// The swap happens while the GitHub request is in flight, after every check before the requests.
test('refuses a file swapped for a symlink into the repo during the requests', () => {
  const result = snapshot({
    responses: {
      ...answers,
      [repository]: {
        ...answers[repository],
        swap: { path: join('out', 'snapshot.json'), to: join('repo', 'package.json') },
      },
    },
    output: join('out', 'snapshot.json'),
  });
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.written, { private: true, workspaces: ['apps/docs', 'packages/*'] });
});

// `package.json` exists in the folder the swap points to; `snapshot.json` would be created there.
for (const name of ['package.json', 'snapshot.json']) {
  test(`refuses a folder swapped for a symlink into the repo during the requests (${name})`, () => {
    const result = snapshot({
      responses: {
        ...answers,
        [repository]: {
          ...answers[repository],
          swap: { path: 'out', to: join('repo', 'packages', 'react') },
        },
      },
      output: join('out', name),
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /outside the repo/);
    assert.deepEqual(
      result.written,
      // The empty file the run created stays: removing it by path could remove a repo file.
      name === 'package.json' ? { name: '@becket-ui/react' } : null,
    );
  });
}

test('leaves no file when an npm answer is null', () => {
  const result = snapshot({
    responses: { ...answers, [react]: { status: 200, body: null } },
    output: join('out', 'snapshot.json'),
  });
  assert.notEqual(result.status, 0);
  assert.equal(result.written, undefined);
});
