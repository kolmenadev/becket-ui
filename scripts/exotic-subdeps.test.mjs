import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse, stringify } from 'yaml';

// MAV-545. pnpm before 12.23.0 let a frozen install take a lockfile that moved a transitive
// dependency off the registry, said "Lockfile passes supply-chain policies" and ran it. Each case
// moves `helper`, which `app-dep` depends on, and the pinned pnpm must refuse it. Every host here is
// a loopback server this test starts; nothing reaches the network.
test('a frozen install refuses a lockfile that moves a subdependency off the registry', async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'becket-exotic-subdeps-'));
  // A spawnSync install would block the event loop the two servers answer on.
  const pnpm = (cwd, command) =>
    new Promise((resolve, reject) => {
      const child = spawn(`pnpm ${command}`, {
        cwd,
        // On Windows pnpm can be a `pnpm.cmd` shim, which only a shell can start.
        shell: true,
        env: {
          // Nothing from the contributor's own pnpm or npm config: no registry, token or proxy. pnpm
          // reads PNPM_CONFIG_* in either case, ahead of the fixture's .npmrc and pnpm-workspace.yaml.
          ...Object.fromEntries(
            Object.entries(process.env).filter(([name]) => !/^pnpm_config_/i.test(name)),
          ),
          npm_config_userconfig: join(folder, 'no-npmrc'),
          XDG_CONFIG_HOME: join(folder, 'xdg', 'config'),
          XDG_CACHE_HOME: join(folder, 'xdg', 'cache'),
          XDG_DATA_HOME: join(folder, 'xdg', 'data'),
          XDG_STATE_HOME: join(folder, 'xdg', 'state'),
        },
      });
      let output = '';
      child.stdout.on('data', (chunk) => (output += chunk));
      child.stderr.on('data', (chunk) => (output += chunk));
      child.on('error', reject);
      child.on('close', (status) => resolve({ status, output }));
    });
  const tarballs = Object.fromEntries(
    [
      ['helper', {}],
      ['app-dep', { helper: '1.0.0' }],
    ].map(([name, dependencies]) => {
      mkdirSync(join(folder, 'packages', name, 'package'), { recursive: true });
      writeFileSync(
        join(folder, 'packages', name, 'package', 'package.json'),
        JSON.stringify({ name, version: '1.0.0', dependencies }),
      );
      spawnSync('tar', ['-czf', `${name}.tgz`, 'package'], {
        cwd: join(folder, 'packages', name),
      });
      return [name, readFileSync(join(folder, 'packages', name, `${name}.tgz`))];
    }),
  );
  const registry = createServer((request, response) => {
    const [name, file] = decodeURIComponent(request.url.slice(1)).split('/-/');
    if (!tarballs[name]) return response.writeHead(404).end('{}');
    if (file) return response.end(tarballs[name]);
    response.setHeader('content-type', 'application/json');
    response.end(
      JSON.stringify({
        name,
        'dist-tags': { latest: '1.0.0' },
        // Older than minimumReleaseAge, so the age check doesn't refuse the fixture's own packages.
        time: { created: '2020-01-01T00:00:00.000Z', '1.0.0': '2020-01-01T00:00:00.000Z' },
        versions: {
          '1.0.0': {
            name,
            version: '1.0.0',
            dependencies: name === 'app-dep' ? { helper: '1.0.0' } : {},
            dist: {
              tarball: `http://127.0.0.1:${registry.address().port}/${name}/-/${name}-1.0.0.tgz`,
              integrity: `sha512-${createHash('sha512').update(tarballs[name]).digest('base64')}`,
            },
          },
        },
      }),
    );
  });
  const outsideRequests = [];
  // Serves the tarball, so only pnpm's guard stands between the lockfile and the install.
  const outside = createServer((request, response) => {
    outsideRequests.push(`${request.method} ${request.url}`);
    if (request.url.endsWith('.tgz')) return response.end(tarballs.helper);
    response.writeHead(404).end();
  });
  await Promise.all(
    [registry, outside].map(
      (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', resolve)),
    ),
  );
  try {
    // `packages` stays out: the fixture is a single package, not this repo's workspace.
    const { packages, ...settings } = parse(
      readFileSync(join(import.meta.dirname, '..', 'pnpm-workspace.yaml'), 'utf8'),
    );
    const project = join(folder, 'project');
    mkdirSync(project);
    writeFileSync(
      join(project, 'package.json'),
      JSON.stringify({ name: 'fixture', private: true, dependencies: { 'app-dep': '1.0.0' } }),
    );
    writeFileSync(
      join(project, '.npmrc'),
      `registry=http://127.0.0.1:${registry.address().port}/\n`,
    );
    writeFileSync(
      join(project, 'pnpm-workspace.yaml'),
      stringify({ ...settings, storeDir: join(folder, 'project-store') }),
    );
    cpSync(join(folder, 'packages', 'helper', 'helper.tgz'), join(project, 'helper-1.0.0.tgz'));
    cpSync(join(folder, 'packages', 'helper', 'package'), join(project, 'helper'), {
      recursive: true,
    });
    assert.equal(
      `pnpm@${(await pnpm(project, '--version')).output.trim()}`,
      JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'))
        .packageManager,
      'the pnpm on PATH must be the version package.json pins',
    );
    // This install writes the lockfile, so it must not be frozen, whatever CI defaults to.
    const install = await pnpm(project, 'install --no-frozen-lockfile');
    assert.equal(install.status, 0, install.output);
    // The fixture itself installs frozen, so a refusal below comes from the edit alone.
    rmSync(join(project, 'node_modules'), { recursive: true });
    const unchanged = await pnpm(project, 'install --frozen-lockfile');
    assert.equal(unchanged.status, 0, unchanged.output);
    rmSync(join(project, 'node_modules'), { recursive: true });
    const lockfile = parse(readFileSync(join(project, 'pnpm-lock.yaml'), 'utf8'));

    for (const [name, reference, resolution] of [
      [
        'a tarball URL on another host',
        `http://127.0.0.1:${outside.address().port}/helper/-/helper-1.0.0.tgz`,
        {
          // With the integrity of what the host serves: without it pnpm refuses for that alone.
          integrity: lockfile.packages['helper@1.0.0'].resolution.integrity,
          tarball: `http://127.0.0.1:${outside.address().port}/helper/-/helper-1.0.0.tgz`,
        },
      ],
      [
        'a git URL on another host',
        `git+http://127.0.0.1:${outside.address().port}/helper.git#${'a'.repeat(40)}`,
        {
          type: 'git',
          repo: `http://127.0.0.1:${outside.address().port}/helper.git`,
          commit: 'a'.repeat(40),
        },
      ],
      [
        'a committed file: tarball',
        'file:helper-1.0.0.tgz',
        {
          integrity: lockfile.packages['helper@1.0.0'].resolution.integrity,
          tarball: 'file:helper-1.0.0.tgz',
        },
      ],
      ['a file: folder', 'file:helper', { type: 'directory', directory: 'helper' }],
    ]) {
      await t.test(name, async () => {
        const copy = join(folder, name.replaceAll(/\W+/g, '-'));
        cpSync(project, copy, { recursive: true });
        writeFileSync(
          join(copy, 'pnpm-workspace.yaml'),
          stringify({ ...settings, storeDir: join(copy, '.store') }),
        );
        writeFileSync(
          join(copy, 'pnpm-lock.yaml'),
          stringify({
            ...lockfile,
            packages: {
              'app-dep@1.0.0': lockfile.packages['app-dep@1.0.0'],
              [`helper@${reference}`]: { resolution, version: '1.0.0' },
            },
            snapshots: {
              'app-dep@1.0.0': { dependencies: { helper: reference } },
              [`helper@${reference}`]: {},
            },
          }),
        );
        // style-check keep: read before the install, which is what could add requests.
        const requestsBefore = outsideRequests.length;
        const frozen = await pnpm(copy, 'install --frozen-lockfile');
        assert.notEqual(frozen.status, 0, frozen.output);
        assert.match(frozen.output, /EXOTIC_SUBDEP|LOCAL_SUBDEP_NOT_ALLOWED/);
        assert.deepEqual(outsideRequests.slice(requestsBefore), []);
      });
    }
  } finally {
    registry.close();
    outside.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
