import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sha = 'c'.repeat(40);
// The shape `changeset pack` writes: chunks of releases, each tagged `<name>@<version>` after the publish.
const plan = {
  version: 1,
  plan: [
    [{ kind: 'publish', name: '@becket-ui/tokens', version: '1.0.0-rc.1', tag: 'rc' }],
    [
      { kind: 'publish', name: '@becket-ui/react', version: '1.0.0-rc.1', tag: 'rc' },
      { kind: 'publish', name: '@becket-ui/mcp', version: '1.0.0-rc.1', tag: 'rc' },
    ],
  ],
};

// `fetch` is replaced before the script loads: each request is logged, and one with no stubbed answer
// throws, so the tests never reach the network. A tag with no answer is a 404.
function releaseTags({ args, tags = {}, publishPlan = plan, attempt = '1' }) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-release-tags-'));
  try {
    writeFileSync(join(folder, 'publish-plan.json'), JSON.stringify(publishPlan));
    writeFileSync(
      join(folder, 'fetch-stub.mjs'),
      `import { appendFileSync } from 'node:fs';
const tags = ${JSON.stringify(tags)};
globalThis.fetch = async (url, init) => {
  appendFileSync(${JSON.stringify(join(folder, 'requests.log'))}, JSON.stringify({ url, authorization: new Headers(init?.headers).get('authorization') }) + '\\n');
  const prefix = 'https://api.github.com/repos/kolmenadev/becket-ui/git/ref/tags/';
  if (!url.startsWith(prefix)) throw new Error('no stubbed answer for ' + url);
  const answer = tags[decodeURIComponent(url.slice(prefix.length))];
  if (typeof answer === 'number') return new Response('{}', { status: answer });
  if (!answer) return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
  return new Response(JSON.stringify({ object: answer }), { status: 200 });
};
`,
    );
    // Properties evaluate in order: the script runs before `requests` reads what it logged.
    return {
      ...spawnSync(
        process.execPath,
        [
          '--import',
          pathToFileURL(join(folder, 'fetch-stub.mjs')).href,
          join(dirname(fileURLToPath(import.meta.url)), 'release-tags.mjs'),
          '--plan',
          join(folder, 'publish-plan.json'),
          ...args,
        ],
        {
          encoding: 'utf8',
          env: {
            ...process.env,
            GITHUB_API_URL: 'https://api.github.com',
            GITHUB_REPOSITORY: 'kolmenadev/becket-ui',
            GITHUB_TOKEN: 'test-token',
            GITHUB_SHA: sha,
            GITHUB_RUN_ATTEMPT: attempt,
          },
        },
      ),
      requests: readFileSync(join(folder, 'requests.log'), { encoding: 'utf8', flag: 'a+' })
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('before the publish, passes when no planned tag exists, with one request per tag', () => {
  const result = releaseTags({ args: ['--absent'] });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.requests.map((request) => request.url).toSorted(),
    ['mcp', 'react', 'tokens'].map(
      (name) =>
        `https://api.github.com/repos/kolmenadev/becket-ui/git/ref/tags/%40becket-ui/${name}%401.0.0-rc.1`,
    ),
  );
  assert.ok(result.requests.every((request) => request.authorization === 'Bearer test-token'));
});

test('before the publish, fails and names every planned tag that already exists', () => {
  const result = releaseTags({
    args: ['--absent'],
    tags: {
      '@becket-ui/react@1.0.0-rc.1': { type: 'commit', sha: 'a'.repeat(40) },
      // On a first attempt, an existing tag means something other than this run made it, even on this commit.
      '@becket-ui/mcp@1.0.0-rc.1': { type: 'commit', sha },
    },
  });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /::error::the tag @becket-ui\/react@1\.0\.0-rc\.1 already exists, on commit a{40}/,
  );
  assert.match(result.stderr, /::error::the tag @becket-ui\/mcp@1\.0\.0-rc\.1 already exists/);
  assert.doesNotMatch(result.stderr, /tokens/);
});

test('on a re-run, before the publish, passes a lightweight tag on this commit and fails any other', () => {
  const result = releaseTags({
    args: ['--absent'],
    attempt: '2',
    tags: {
      '@becket-ui/tokens@1.0.0-rc.1': { type: 'commit', sha },
      '@becket-ui/react@1.0.0-rc.1': { type: 'commit', sha: 'a'.repeat(40) },
      '@becket-ui/mcp@1.0.0-rc.1': { type: 'tag', sha },
    },
  });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /tokens/);
  assert.match(
    result.stderr,
    /::error::the tag @becket-ui\/react@1\.0\.0-rc\.1 already exists, on commit a{40}/,
  );
  assert.match(
    result.stderr,
    /::error::the tag @becket-ui\/mcp@1\.0\.0-rc\.1 already exists, on tag c{40}/,
  );
});

test('after the publish, passes when every planned tag points at the published commit', () => {
  const result = releaseTags({
    args: ['--at', sha],
    tags: Object.fromEntries(
      ['tokens', 'react', 'mcp'].map((name) => [
        `@becket-ui/${name}@1.0.0-rc.1`,
        { type: 'commit', sha },
      ]),
    ),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.requests.length, 3);
});

test('after the publish, fails and names a tag on another commit, an annotated tag and a missing one', () => {
  const result = releaseTags({
    args: ['--at', sha],
    tags: {
      '@becket-ui/tokens@1.0.0-rc.1': { type: 'commit', sha: 'a'.repeat(40) },
      // The action creates a lightweight tag on the commit, never an annotated one.
      '@becket-ui/react@1.0.0-rc.1': { type: 'tag', sha },
    },
  });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    new RegExp(
      `::error::the tag @becket-ui/tokens@1\\.0\\.0-rc\\.1 points at commit a{40}, not at ${sha}`,
    ),
  );
  assert.match(
    result.stderr,
    /::error::the tag @becket-ui\/react@1\.0\.0-rc\.1 points at tag c{40}/,
  );
  assert.match(result.stderr, /::error::the tag @becket-ui\/mcp@1\.0\.0-rc\.1 was not created/);
});

test('fails when GitHub answers with anything but the tag or a 404', () => {
  for (const args of [['--absent'], ['--at', sha]]) {
    const result = releaseTags({ args, tags: { '@becket-ui/react@1.0.0-rc.1': 500 } });
    assert.equal(result.status, 1, args.join(' '));
    assert.match(
      result.stderr,
      /::error::can't read the tag @becket-ui\/react@1\.0\.0-rc\.1: HTTP 500/,
    );
  }
});

test('fails on a plan in another format, and plans no tag from an empty one', () => {
  for (const publishPlan of [{ version: 2, plan: plan.plan }, { version: 1 }, [], null]) {
    const result = releaseTags({ args: ['--absent'], publishPlan });
    assert.equal(result.status, 1, JSON.stringify(publishPlan));
    assert.match(result.stderr, /is not a version 1 publish plan/);
    assert.deepEqual(result.requests, []);
  }
  const empty = releaseTags({ args: ['--absent'], publishPlan: { version: 1, plan: [] } });
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(empty.requests, []);
});

test('takes exactly one of --absent and --at', () => {
  for (const args of [[], ['--absent', '--at', sha]]) {
    const result = releaseTags({ args });
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /^usage:/);
  }
});
