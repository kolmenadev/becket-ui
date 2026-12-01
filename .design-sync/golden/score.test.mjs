import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const components = {
  gp1: ['Tabs', 'Table', 'Tag', 'Badge', 'Menu', 'Dialog', 'Switch', 'Checkbox', 'RadioGroup'],
  gp2: ['TextField', 'Select', 'Textarea', 'RadioGroup', 'SkipLink'],
  gp3: ['Breadcrumb', 'Pagination', 'Avatar', 'Figure', 'Image', 'Prose', 'Blockquote', 'List', 'AspectRatio', 'Code', 'Kbd', 'Mark', 'SkipLink'],
};

let work;

function exportFor(prompt, { without, body = '', head = '<html data-theme="dark">' } = {}) {
  return `<!doctype html>
${head}
<body>
<div id="root"></div>
<script src="components/bundle.js"></script>
<script>
  var B = window.Becket, h = React.createElement;
  function toggle(next) { document.documentElement.setAttribute('data-theme', next); }
  ReactDOM.createRoot(document.getElementById('root')).render(
    h(B.Stack, { gap: 'md' }, ${components[prompt]
      .filter((name) => name !== without)
      .map((name) => `h(B.${name}, ${name === 'TextField' ? '{ invalid: true }' : 'null'})`)
      .join(', ')}));
</script>
${body}
</body>
</html>
`;
}

function run(prompt, { html, extra = ['--console-errors', '0'] }) {
  const file = join(work, `export-${randomUUID()}.html`);
  return writeFile(file, html).then(() =>
    spawnSync('node', [join(import.meta.dirname, 'score.mjs'), '--prompt', prompt, '--html', file, '--json', ...extra], { encoding: 'utf8' }),
  );
}

before(async () => {
  work = await mkdtemp(join(tmpdir(), 'score-'));
});

after(() => rm(work, { recursive: true, force: true }));

describe('score.mjs passes a clean export', () => {
  for (const prompt of Object.keys(components)) {
    it(`${prompt} exits 0 with every criterion at zero`, async () => {
      const result = await run(prompt, { html: exportFor(prompt) });
      assert.equal(result.status, 0, result.stdout);
      assert.ok(JSON.parse(result.stdout).criteria.every(({ pass, count }) => pass && count === 0));
    });
  }

  it('ignores the library scripts and stylesheets the page loads, and anchors that look like hex', async () => {
    const result = await run('gp1', {
      html: exportFor('gp1', {
        body: `<style>@font-face { font-family: Inter; } :root { --beckui--colors-text: #ffffff; } .beckui--button { color: rgb(0, 0, 0); }</style>
<script>/* @ds-bundle: {} */ var x = '<button>'; var Becket=(()=>{})();</script>
<a href="#add">skip</a><a href='#face'>skip</a>`,
      }),
    });
    assert.equal(result.status, 0, result.stdout);
  });
});

describe('score.mjs fails one thing per criterion', () => {
  for (const [id, label, html, extra] of [
    [1, 'a raw <button>', exportFor('gp1', { body: '<button>Save</button>' })],
    [1, 'a raw <input> written as createElement', exportFor('gp1', { body: "<script>h('input', { type: 'text' })</script>" })],
    [1, 'a heading with inline font styles', exportFor('gp1', { body: '<h2 style="font-size: 20px">Team</h2>' })],
    [2, 'a hex literal in an inline style', exportFor('gp1', { body: '<div style="color: #ff0000"></div>' })],
    [2, 'an rgb() literal', exportFor('gp1', { body: '<div style="background: rgb(1, 2, 3)"></div>' })],
    [2, 'a page-style variable', exportFor('gp1', { body: '<div style="color: var(--background)"></div>' })],
    [2, 'a non-color token used as a color', exportFor('gp1', { body: '<div style="color: var(--beckui--spacing-md)"></div>' })],
    [3, 'a generated class string', exportFor('gp1', { body: '<div class="beckui--button"></div>' })],
    [3, 'a Provider wrapper', exportFor('gp1', { body: '<script>h(B.Provider, null)</script>' })],
    [4, 'no theme on the root', exportFor('gp1', { head: '<html>' }).replace(/\n {2}function toggle[^\n]*/, '')],
    [4, 'a theme on <html> but no toggle that reaches it', exportFor('gp1').replace(/\n {2}function toggle[^\n]*/, '')],
    [4, 'a theme on an inner wrapper', exportFor('gp1', { body: '<div data-theme="light"></div>' })],
    [5, 'a missing Tabs', exportFor('gp1', { without: 'Tabs' })],
    [6, 'console errors', exportFor('gp1'), ['--console-errors', '2']],
  ]) {
    it(`criterion ${id}: ${label}`, async () => {
      const result = await run('gp1', { html, extra });
      assert.equal(result.status, 1, result.stdout);
      const { criteria } = JSON.parse(result.stdout);
      assert.equal(criteria.find((criterion) => criterion.id === id).pass, false);
      assert.deepEqual(
        criteria.filter(({ pass }) => !pass).map(({ id: failed }) => failed),
        [id],
      );
    });
  }

  it('criterion 6: fails when --console-errors is not given', async () => {
    const result = await run('gp1', { html: exportFor('gp1'), extra: [] });
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stdout).criteria[5].pass, false);
  });

  for (const prompt of ['gp2', 'gp3']) {
    for (const name of components[prompt]) {
      it(`criterion 5: ${prompt} without ${name} lists it as missing`, async () => {
        const result = await run(prompt, { html: exportFor(prompt, { without: name }) });
        assert.equal(result.status, 1);
        assert.deepEqual(JSON.parse(result.stdout).components.missing, name === 'TextField' ? ['Field or TextField', 'invalid on the field'] : [name]);
      });
    }
  }

  it('criterion 5: gp2 needs the invalid state on the field', async () => {
    const result = await run('gp2', { html: exportFor('gp2').replace('{ invalid: true }', 'null') });
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stdout).components.missing, ['invalid on the field']);
  });
});

describe('score.mjs usage', () => {
  it('prints each criterion and every required component as text', async () => {
    const file = join(work, 'text.html');
    await writeFile(file, exportFor('gp3', { without: 'Kbd' }));
    const result = spawnSync('node', [join(import.meta.dirname, 'score.mjs'), '--prompt', 'gp3', '--html', file, '--console-errors', '0'], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^5  FAIL  Required components appear: 1 missing components$/m);
    assert.match(result.stdout, /^ {5}missing {2}Kbd$/m);
    assert.match(result.stdout, /^ {5}found {4}Prose$/m);
  });

  it('exits 2 for an unknown prompt, a missing --html or an unreadable file', async () => {
    const file = join(work, 'usage.html');
    await writeFile(file, exportFor('gp1'));
    for (const argv of [['--prompt', 'gp9', '--html', file], ['--prompt', 'gp1'], ['--prompt', 'gp1', '--html', join(work, 'nope.html')], ['--prompt', 'gp1', '--html', file, '--console-errors', 'x']])
      assert.equal(spawnSync('node', [join(import.meta.dirname, 'score.mjs'), ...argv]).status, 2, argv.join(' '));
  });
});

describe('golden prompt files', () => {
  it('keep gp2 and gp3 as one line each, and gp1 as the showcase prompt from docs/CLAUDE-DESIGN.md', async () => {
    const prompts = join(import.meta.dirname, 'prompts');
    assert.equal(
      await readFile(join(prompts, 'gp1.md'), 'utf8'),
      `${(await readFile(join(import.meta.dirname, '..', '..', 'docs', 'CLAUDE-DESIGN.md'), 'utf8')).match(/```text\n(Design a team settings page[\s\S]*?)\n```/)[1]}\n`,
    );
    for (const name of ['gp2', 'gp3']) assert.equal((await readFile(join(prompts, `${name}.md`), 'utf8')).trim().split('\n').length, 1);
  });
});
