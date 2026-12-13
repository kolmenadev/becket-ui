import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { button } from '@becket-ui/tokens/recipes';
import { JSDOM, VirtualConsole } from 'jsdom';

import { checkSystem } from './checkSystem.mjs';

const packageDir = join(import.meta.dirname, '..');
const fixture = join(import.meta.dirname, '__fixtures__', 'converter-output');
const sha = 'a'.repeat(40);

let work;
let tokensPath;
let built;

function run(extra) {
  return spawnSync(
    'node',
    [join(import.meta.dirname, 'to-type-layout.mjs'), '--in', fixture, '--tokens', tokensPath, '--sha', sha, ...extra],
    { encoding: 'utf8' },
  );
}

async function readJSON(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

// Copies the good output so each rule can break one thing and look at what the check says.
async function failuresAfter(change) {
  const copy = await mkdtemp(join(work, 'copy-'));
  await cp(built, copy, { recursive: true });
  await change(join(copy, 'project'));
  return (await checkSystem(copy)).map(({ file, message }) => `${file}: ${message}`);
}

async function editTokens(project, change) {
  const path = join(project, 'tokens.json');
  const tokens = await readJSON(path);
  change(tokens);
  await writeFile(path, JSON.stringify(tokens));
}

before(async () => {
  work = await mkdtemp(join(tmpdir(), 'to-type-layout-'));
  tokensPath = join(work, 'tokens.json');
  execFileSync('node', ['node_modules/@becket-ui/tokens/scripts/export-tokens.mjs', '--tokens-json', tokensPath], {
    cwd: packageDir,
    stdio: 'ignore',
  });
  built = join(work, 'good');
  const result = run(['--out', built, '--check']);
  assert.equal(result.status, 0, result.stderr);
});

after(() => rm(work, { recursive: true, force: true }));

describe('to-type-layout output', () => {
  it('writes every component folder with a @dsCard first line', async () => {
    for (const name of ['Button', 'Dialog', 'Field']) {
      assert.match(
        (await readFile(join(built, 'project', 'components', name, 'preview.html'), 'utf8')).split('\n')[0],
        /^<!-- @dsCard group="[^"]+" height=\d+ -->$/,
      );
      for (const file of ['README.md', `${name}.d.ts`])
        assert.ok((await readFile(join(built, 'project', 'components', name, file), 'utf8')).length > 0);
    }
    assert.match(
      await readFile(join(built, 'project', 'components', 'Button', 'preview.html'), 'utf8'),
      /^<!-- @dsCard group="Buttons" height=240 -->/,
    );
  });

  it('sets the page language on every preview, the Cover included (WCAG 3.1.1)', async () => {
    for (const name of ['Button', 'Dialog', 'Field', 'Cover'])
      assert.match(
        await readFile(join(built, 'project', 'components', name, 'preview.html'), 'utf8'),
        /<html lang="en">/,
      );
  });

  it('mounts one story per card: the config override, else Default, else the first PascalCase function export', async () => {
    // Open is Dialog's primaryStory in .design-sync/config.json; Field's fixture has no Default.
    for (const [name, story] of [
      ['Button', 'Default'],
      ['Dialog', 'Open'],
      ['Field', 'Invalid'],
    ])
      assert.match(await readFile(join(built, 'project', 'components', name, 'preview.html'), 'utf8'), new RegExp(`^var storyName = "${story}";$`, 'm'), name);
  });

  it("renders the story into #root, or says in the card which story it can't find", async () => {
    const copy = await mkdtemp(join(work, 'render-'));
    await cp(built, copy, { recursive: true });
    const missing = join(copy, 'project', 'components', 'Button', 'preview.html');
    await writeFile(missing, (await readFile(missing, 'utf8')).replace('var storyName = "Default";', 'var storyName = "Missing";'));
    for (const [path, text] of [
      [join(built, 'project', 'components', 'Button', 'preview.html'), 'Save'],
      [join(built, 'project', 'components', 'Dialog', 'preview.html'), 'Delete project?'],
      [join(built, 'project', 'components', 'Field', 'preview.html'), 'Email'],
      [missing, '_preview/Button.js exports no story named "Missing", so this card has nothing to show.'],
    ]) {
      const errors = [];
      const { window } = await JSDOM.fromFile(path, {
        runScripts: 'dangerously',
        resources: 'usable',
        pretendToBeVisual: true,
        virtualConsole: new VirtualConsole().on('jsdomError', (error) => errors.push(error.message)).on('error', (message) => errors.push(String(message))),
      });
      await new Promise((resolve) => window.addEventListener('load', resolve));
      // createRoot renders on a later task, so wait for it rather than for a fixed time.
      for (let tries = 0; tries < 50 && !window.document.getElementById('root').textContent; tries++) await new Promise((resolve) => setTimeout(resolve, 20));
      assert.equal(window.document.getElementById('root').textContent, text, path);
      assert.deepEqual(errors, [], path);
      window.close();
    }
  });

  it('puts the @ds-bundle header on line 1 of bundle.js, listing the three components', async () => {
    assert.deepEqual(
      JSON.parse(
        (await readFile(join(built, 'project', 'components', 'bundle.js'), 'utf8')).split('\n')[0].match(/^\/\* @ds-bundle: (.*) \*\/$/)[1],
      ),
      {
        format: 4,
        namespace: 'Becket',
        components: [{ name: 'Button' }, { name: 'Dialog' }, { name: 'Field' }],
      },
    );
  });

  it('writes an index whose lastChange.via starts with "Claude Code ·" and never "CI"', async () => {
    const index = await readJSON(join(built, 'project', 'design-system.json'));
    assert.equal(index.v, 3);
    assert.equal(index.layout, 'files');
    assert.equal(index.namespace, 'Becket');
    assert.equal(index.lastChange.via, `Claude Code · kolmenadev/becket-ui@${sha}`);
    assert.deepEqual(
      index.libraries.map(({ name, version, global, file }) => ({ name, version, global, file })),
      // The installed React's version, read the way the script reads it, so a React bump doesn't fail this.
      [
        { name: 'react', global: 'React', file: 'components/lib/react.js' },
        { name: 'react-dom', global: 'ReactDOM', file: 'components/lib/react-dom.js' },
      ].map((library) => ({ ...library, version: createRequire(import.meta.url)('react/package.json').version })),
    );
  });

  it('lists the layout the page expects', async () => {
    const readme = await readFile(join(built, 'project', 'README.md'), 'utf8');
    assert.ok(!readme.includes('theme/i18n providers'));
    assert.ok(readme.includes('Building with Becket UI'));
    await readFile(join(built, 'project', 'components', 'Cover', 'preview.html'), 'utf8');
    for (const file of ['react.js', 'react-dom.js']) await readFile(join(built, 'project', 'components', 'lib', file), 'utf8');
    await readFile(join(built, 'project', 'components', 'bundle.css'), 'utf8');
    await readFile(join(built, 'project', 'components', 'index.d.ts'), 'utf8');
    assert.deepEqual(await readdir(join(built, 'project', 'fonts')), ['inter-latin-400-normal.woff2']);
    assert.deepEqual(await readdir(join(built, 'project', 'assets', 'Notes')), ['COMPONENTS.md', 'MIGRATION-REPORT.md']);
  });

  it("lists Button's variants from its recipe, not the converter's Visuals line", async () => {
    const readme = await readFile(join(built, 'project', 'components', 'Button', 'README.md'), 'utf8');
    const lines = readme.split('## Variants\n')[1].trim().split('\n');
    for (const axis of ['variant', 'size']) assert.ok(lines.includes(`- ${axis}: ${button.variantMap[axis].join(' | ')}`), axis);
    assert.ok(lines.includes('- fullWidth: boolean'));
    assert.doesNotMatch(readme, /Visuals:/);
  });

  it('adds no Variants section for a component without a recipe, or with a recipe without axes', async () => {
    const copy = join(work, 'input-no-recipe');
    await cp(fixture, copy, { recursive: true });
    await mkdir(join(copy, 'components', 'misc', 'Spacer'), { recursive: true });
    await writeFile(join(copy, 'components', 'misc', 'Spacer', 'Spacer.d.ts'), 'export declare const Spacer: () => unknown;\n');
    await writeFile(join(copy, 'components', 'misc', 'Spacer', 'Spacer.prompt.md'), '# Spacer\n\nAdds space.\n');
    const out = join(work, 'no-recipe');
    assert.equal(run(['--in', copy, '--out', out]).status, 0);
    for (const name of ['Spacer', 'Dialog'])
      assert.doesNotMatch(await readFile(join(out, 'project', 'components', name, 'README.md'), 'utf8'), /## Variants/, name);
  });

  it('drops story keep comments and ticket parentheticals from a component README, and the check still fails any other ticket', async () => {
    const copy = join(work, 'input-tickets');
    await cp(fixture, copy, { recursive: true });
    const prompt = join(copy, 'components', 'forms', 'Field', 'Field.prompt.md');
    await writeFile(
      prompt,
      `${await readFile(prompt, 'utf8')}\n\`\`\`jsx\n  // style-check keep: MAV-218 names this story RTL.\n// Field takes no width prop (MAV-194), so a Box sets it.\n// TODO (MAV-90): drop the Box.\n\`\`\`\n`,
    );
    const out = join(work, 'tickets');
    assert.equal(run(['--in', copy, '--out', out, '--check']).status, 0);
    const readme = await readFile(join(out, 'project', 'components', 'Field', 'README.md'), 'utf8');
    assert.doesNotMatch(readme, /MAV-|style-check/);
    assert.match(readme, /^\/\/ Field takes no width prop, so a Box sets it\.$/m);
    assert.match(readme, /^\/\/ TODO: drop the Box\.$/m);

    await writeFile(prompt, `${await readFile(prompt, 'utf8')}\nSee MAV-106 for why.\n`);
    const result = run(['--in', copy, '--out', out, '--check']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /components\/Field\/README\.md: names the private ticket MAV-106/);
  });

  it('points docs.readme at the README, relative to the folder holding the index', async () => {
    await readFile(join(built, 'project', (await readJSON(join(built, 'project', 'design-system.json'))).docs.readme), 'utf8');
  });

  it('copies every brand SVG to assets/Logos', async () => {
    const brand = (await readdir(join(packageDir, '..', '..', 'apps', 'docs', 'public', 'brand'))).filter((name) => name.endsWith('.svg')).toSorted();
    assert.ok(brand.length > 0);
    assert.deepEqual((await readdir(join(built, 'project', 'assets', 'Logos'))).toSorted(), brand);
  });

  it('writes tokens.json with dark first and the provenance meta, and sync-draft.json', async () => {
    const tokens = await readJSON(join(built, 'project', 'tokens.json'));
    assert.deepEqual(
      tokens.color.themes.map(({ id }) => id),
      ['dark', 'light'],
    );
    const draft = await readJSON(join(built, 'sync-draft.json'));
    assert.equal(tokens.meta.ref, `main@${sha}`);
    assert.equal(tokens.meta.bundleSha256, draft.bundleSha256);
    assert.deepEqual(draft.components, ['Button', 'Dialog', 'Field']);
    assert.deepEqual(draft.cards, ['Button', 'Dialog', 'Field']);
    assert.equal(draft.sha, sha);
  });
});

describe('to-type-layout exit codes', () => {
  it('exits 1 and names the token when a token value has var()', async () => {
    const tokens = await readJSON(tokensPath);
    tokens.spacing.tokens[0].value = 'var(--beckui--spacing-sm)';
    const bad = join(work, 'bad-tokens.json');
    await writeFile(bad, JSON.stringify(tokens));
    const result = spawnSync(
      'node',
      [join(import.meta.dirname, 'to-type-layout.mjs'), '--in', fixture, '--tokens', bad, '--sha', sha, '--out', join(work, 'bad'), '--check'],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`tokens.json: spacing token "${tokens.spacing.tokens[0].name}" uses var\\(\\)`));
  });

  it('exits 1 and names the component when its _preview script exports no story to mount, or throws', async () => {
    const copy = join(work, 'input-no-stories');
    await cp(fixture, copy, { recursive: true });
    await writeFile(join(copy, '_preview', 'Button.js'), 'var __dsPreview = {};\n');
    await writeFile(join(copy, '_preview', 'Field.js'), "throw new Error('no DOM here');\n");
    const result = run(['--in', copy, '--out', join(work, 'no-stories'), '--check']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /components\/Button\/preview\.html: mounts the story "Default", which _preview\/Button\.js does not export \(it exports no stories\)/);
    assert.match(result.stderr, /components\/Field\/preview\.html: its _preview script throws when it runs: no DOM here/);
  });

  it('exits 2 when --in does not exist, a required flag is missing or --sha is not 40 hex', () => {
    assert.equal(
      spawnSync('node', [join(import.meta.dirname, 'to-type-layout.mjs'), '--in', join(work, 'nope'), '--tokens', tokensPath, '--sha', sha, '--out', join(work, 'x')]).status,
      2,
    );
    assert.equal(run([]).status, 2);
    assert.equal(run(['--out', join(work, 'x'), '--sha', 'abc']).status, 2);
  });

  it('exits 2 when the tokens file is missing', () => {
    assert.equal(
      spawnSync('node', [join(import.meta.dirname, 'to-type-layout.mjs'), '--in', fixture, '--tokens', join(work, 'nope.json'), '--sha', sha, '--out', join(work, 'x')]).status,
      2,
    );
  });
});

describe('to-type-layout invalid input', () => {
  it('exits 2 and keeps the previous output when --tokens is invalid JSON or has no color.themes', async () => {
    const out = join(work, 'kept');
    await mkdir(join(out, 'project'), { recursive: true });
    await writeFile(join(out, 'project', 'marker.txt'), 'previous');
    const noThemes = join(work, 'no-themes.json');
    await writeFile(noThemes, JSON.stringify({ ...(await readJSON(tokensPath)), color: { tokens: [] } }));
    const notJSON = join(work, 'not-json.json');
    await writeFile(notJSON, '{ nope');
    for (const tokens of [noThemes, notJSON]) {
      assert.equal(run(['--out', out, '--tokens', tokens]).status, 2, tokens);
      assert.equal(await readFile(join(out, 'project', 'marker.txt'), 'utf8'), 'previous');
    }
  });

  it('exits 2 and keeps the previous output when a component has no .d.ts or no .prompt.md', async () => {
    const out = join(work, 'kept-components');
    await mkdir(join(out, 'project'), { recursive: true });
    await writeFile(join(out, 'project', 'marker.txt'), 'previous');
    for (const missing of ['forms/Field/Field.d.ts', 'overlays/Dialog/Dialog.prompt.md']) {
      const copy = join(work, `input-${missing.replaceAll('/', '-')}`);
      await cp(fixture, copy, { recursive: true });
      await rm(join(copy, 'components', missing));
      assert.equal(run(['--in', copy, '--out', out]).status, 2, missing);
      assert.equal(await readFile(join(out, 'project', 'marker.txt'), 'utf8'), 'previous');
    }
  });

  it('escapes a closing script tag in any letter case inside a preview script', async () => {
    const copy = join(work, 'input-uppercase-script');
    await cp(fixture, copy, { recursive: true });
    await writeFile(join(copy, '_preview', 'Button.js'), 'console.log("</SCRIPT> </Script> </script>");\n');
    const out = join(work, 'uppercase-script');
    assert.equal(run(['--in', copy, '--out', out]).status, 0);
    // The inline script must not contain a tag close the HTML tokenizer would end it on.
    assert.doesNotMatch(
      (await readFile(join(out, 'project', 'components', 'Button', 'preview.html'), 'utf8'))
        .split('<script>\n')[1]
        .split('\n</script>')[0],
      /<\/script/i,
    );
  });
});

describe('--check rules', () => {
  it('passes the unchanged output', async () => {
    assert.deepEqual(await failuresAfter(() => {}), []);
  });

  it('fails a bundle over 6 MB, or with </script or <!--', async () => {
    const append = (text) => (project) =>
      readFile(join(project, 'components', 'bundle.js'), 'utf8').then((bundle) => writeFile(join(project, 'components', 'bundle.js'), bundle + text));
    assert.ok((await failuresAfter(append(`/*${'x'.repeat(6 * 1024 * 1024)}*/`))).some((line) => line.includes('components/bundle.js: is larger than 6 MB')));
    assert.ok((await failuresAfter(append('"</script>"'))).some((line) => line.includes('components/bundle.js: contains "</script"')));
    assert.ok((await failuresAfter(append('"<!--"'))).some((line) => line.includes('components/bundle.js: contains "<!--"')));
  });

  it('fails a bundle header that does not list the component folders', async () => {
    assert.ok(
      (
        await failuresAfter(async (project) => {
          const path = join(project, 'components', 'bundle.js');
          await writeFile(path, (await readFile(path, 'utf8')).replace('{"name":"Dialog"},', ''));
        })
      ).some((line) => line.startsWith('components/bundle.js: header lists')),
    );
  });

  it('fails tokens.json over 512 KB, over 600 colors or over 60 tokens in a family', async () => {
    assert.ok(
      (await failuresAfter((project) => editTokens(project, (tokens) => (tokens.padding = 'x'.repeat(512 * 1024))))).some((line) =>
        line.includes('tokens.json: is larger than 512 KB'),
      ),
    );
    assert.ok(
      (
        await failuresAfter((project) =>
          editTokens(project, (tokens) => {
            for (let index = 0; index < 600; index++) tokens.color.tokens.push({ name: `extra-color-${index}`, value: '0rem', usage: 'extra' });
          }),
        )
      ).some((line) => line.includes('colors, the limit is 600')),
    );
    assert.ok(
      (
        await failuresAfter((project) =>
          editTokens(project, (tokens) => {
            for (let index = 0; index < 60; index++) tokens.radius.tokens.push({ name: `extra-radius-${index}`, value: '0rem', usage: 'extra' });
          }),
        )
      ).some((line) => line.includes('radius has') && line.includes('the limit is 60')),
    );
  });

  it('fails an invalid, duplicate or usage-less token name, and names the token', async () => {
    const failures = await failuresAfter((project) =>
      editTokens(project, (tokens) => {
        tokens.radius.tokens.push({ name: '-bad name', value: '0rem', usage: 'x' });
        tokens.radius.tokens.push({ ...tokens.spacing.tokens[0] });
        tokens.radius.tokens.push({ name: 'no-usage', value: '0rem' });
        tokens.radius.tokens.push({ value: '0rem', usage: 'x' });
      }),
    );
    assert.ok(failures.includes('tokens.json: radius token "undefined" has an invalid name'));
    assert.ok(failures.includes('tokens.json: radius token "-bad name" has an invalid name'));
    assert.ok(failures.some((line) => line.endsWith('is defined twice')));
    assert.ok(failures.includes('tokens.json: radius token "no-usage" has no usage'));
  });

  it('fails var(), color-mix() and named colors in a token value, but not alias braces', async () => {
    const failures = await failuresAfter((project) =>
      editTokens(project, (tokens) => {
        tokens.color.tokens.push({ name: 'with-var', value: 'var(--x)', usage: 'x' });
        tokens.color.tokens.push({ name: 'with-mix', value: { dark: 'color-mix(in oklch, red, blue)', light: '#fff' }, usage: 'x' });
        tokens.color.tokens.push({ name: 'with-name', value: 'rebeccapurple', usage: 'x' });
        tokens.color.tokens.push({ name: 'with-alias', value: '{red-500}', usage: 'x' });
      }),
    );
    assert.ok(failures.some((line) => line.includes('color token "with-var" uses var()')));
    assert.ok(failures.some((line) => line.includes('color token "with-mix" uses color-mix()')));
    assert.ok(failures.some((line) => line.includes('color token "with-name" uses a named color')));
    assert.ok(!failures.some((line) => line.includes('with-alias')));
  });

  it('fails a preview over 256 KB or without the @dsCard first line', async () => {
    assert.ok(
      (
        await failuresAfter((project) =>
          writeFile(join(project, 'components', 'Button', 'preview.html'), `<!-- @dsCard group="Buttons" height=10 -->\n${'x'.repeat(256 * 1024)}`),
        )
      ).includes('components/Button/preview.html: is larger than 256 KB'),
    );
    assert.ok(
      (await failuresAfter((project) => writeFile(join(project, 'components', 'Dialog', 'preview.html'), '<!doctype html>'))).includes(
        'components/Dialog/preview.html: line 1 is not the "@dsCard" marker',
      ),
    );
  });

  it('fails a preview that mounts no story, or mounts one its _preview script does not export, and names the component', async () => {
    assert.ok(
      (
        await failuresAfter(async (project) => {
          const path = join(project, 'components', 'Button', 'preview.html');
          await writeFile(path, (await readFile(path, 'utf8')).replace(/<script>\nvar storyName[\s\S]*?<\/script>\n/, ''));
        })
      ).includes('components/Button/preview.html: mounts no story into #root'),
    );
    assert.ok(
      (
        await failuresAfter(async (project) => {
          const path = join(project, 'components', 'Field', 'preview.html');
          await writeFile(path, (await readFile(path, 'utf8')).replace('var storyName = "Invalid";', 'var storyName = "Missing";'));
        })
      ).includes('components/Field/preview.html: mounts the story "Missing", which _preview/Field.js does not export (it exports Invalid, Required)'),
    );
    // The producer writes "<" in a story name as \u003c, so the check still reads the name instead of reporting no mount.
    assert.ok(
      (
        await failuresAfter(async (project) => {
          const path = join(project, 'components', 'Field', 'preview.html');
          await writeFile(path, (await readFile(path, 'utf8')).replace('var storyName = "Invalid";', 'var storyName = "\\u003c/script>";'));
        })
      ).includes('components/Field/preview.html: mounts the story "\\u003c/script>", which _preview/Field.js does not export (it exports Invalid, Required)'),
    );
  });

  it('fails a README over 200 KB, with the converter paragraph, or naming something that does not exist', async () => {
    const edit = (change) => (project) => readFile(join(project, 'README.md'), 'utf8').then((readme) => writeFile(join(project, 'README.md'), change(readme)));
    assert.ok((await failuresAfter(edit((readme) => readme + 'x'.repeat(200 * 1024)))).includes('README.md: is larger than 200 KB'));
    assert.ok((await failuresAfter(edit((readme) => `${readme}\ntheme/i18n providers`))).some((line) => line.includes('"theme/i18n providers"')));
    assert.ok(
      (await failuresAfter(edit((readme) => `${readme}\nUse \`Carousel\`.`))).includes('README.md: names "Carousel", which neither index.d.ts nor bundle.js exports'),
    );
    assert.ok(
      (await failuresAfter(edit((readme) => `${readme}\nPaint with \`var(--beckui--colors-nope)\`.`))).includes(
        "README.md: names --beckui--colors-nope, which neither a token's usage nor bundle.css defines",
      ),
    );
  });

  it('passes a README naming a part, alias or icon the bundle exports, or a font variable bundle.css declares', async () => {
    assert.deepEqual(
      await failuresAfter((project) =>
        readFile(join(project, 'README.md'), 'utf8').then((readme) =>
          writeFile(
            join(project, 'README.md'),
            `${readme}\nUse \`CardHeader\`, \`HStack\`, \`Thead\` and \`ChevronDownIcon\`, set in \`var(--beckui--fonts-sans)\`.\n`,
          ),
        ),
      ),
      [],
    );
  });

  it('fails a bundle that throws when it runs', async () => {
    assert.ok(
      (
        await failuresAfter((project) =>
          readFile(join(project, 'components', 'bundle.js'), 'utf8').then((bundle) =>
            writeFile(join(project, 'components', 'bundle.js'), `${bundle}\nthrow new Error("boom");\n`),
          ),
        )
      ).includes('components/bundle.js: throws when it runs: boom'),
    );
  });

  it('fails a component README that names a missing part, a ticket id, or a first sentence that is long or unfinished', async () => {
    const edit = (change) => (project) =>
      readFile(join(project, 'components', 'Field', 'README.md'), 'utf8').then((readme) =>
        writeFile(join(project, 'components', 'Field', 'README.md'), change(readme)),
      );
    assert.ok(
      (await failuresAfter(edit((readme) => `${readme}\nWrap it in \`FieldBogus\`.\n`))).includes(
        'components/Field/README.md: names "FieldBogus", which neither index.d.ts nor bundle.js exports',
      ),
    );
    assert.ok(
      (await failuresAfter(edit((readme) => `${readme}\nSee MAV-106.\n`))).includes('components/Field/README.md: names the private ticket MAV-106'),
    );
    assert.ok(
      (await failuresAfter(edit((readme) => readme.replace('Labels a form control', `Labels ${'a very '.repeat(30)}form control`)))).some((line) =>
        line.startsWith('components/Field/README.md: first sentence is'),
      ),
    );
    assert.ok(
      (await failuresAfter(edit(() => '# Field\n\nLabels a form control\n'))).includes(
        'components/Field/README.md: first sentence does not end with a period',
      ),
    );
  });

  it('fails a meta that is not github, main@<sha> or the bundle hash', async () => {
    // style-check keep: inlining would copy and re-check the whole output once per message
    const failures = await failuresAfter((project) =>
      editTokens(project, (tokens) => {
        tokens.meta = { ...tokens.meta, source: 'local', ref: 'dev', bundleSha256: '0' };
        delete tokens.meta.repo;
      }),
    );
    for (const message of ['meta.source is not "github"', 'meta.repo is missing', 'meta.ref is not "main@<sha>"', 'meta.bundleSha256 does not match components/bundle.js'])
      assert.ok(failures.includes(`tokens.json: ${message}`), message);
  });

  it('fails a docs.sections entry under docs/components/', async () => {
    assert.ok(
      (
        await failuresAfter(async (project) => {
          const path = join(project, 'design-system.json');
          const index = await readJSON(path);
          index.docs.sections = ['docs/components/Button.prompt.md'];
          await writeFile(path, JSON.stringify(index));
        })
      ).includes('design-system.json: docs.sections has a "docs/components/" entry'),
    );
  });

  it('reports a malformed @ds-bundle header, invalid JSON and null token values instead of crashing', async () => {
    for (const header of ['{"format":4}', 'not json'])
      assert.ok(
        (
          await failuresAfter(async (project) => {
            const path = join(project, 'components', 'bundle.js');
            await writeFile(path, (await readFile(path, 'utf8')).replace(/^\/\* @ds-bundle: .* \*\//, `/* @ds-bundle: ${header} */`));
          })
        ).some((line) => line.startsWith('components/bundle.js: header')),
        header,
      );
    assert.ok(
      (await failuresAfter((project) => writeFile(join(project, 'tokens.json'), '{ nope'))).includes('tokens.json: is not valid JSON'),
    );
    assert.ok(
      (
        await failuresAfter((project) =>
          editTokens(project, (tokens) => {
            tokens.radius.tokens.push({ name: 'null-value', value: null, usage: 'x' });
          }),
        )
      ).includes('tokens.json: radius token "null-value" has no value'),
    );
    assert.ok(
      (await failuresAfter((project) => writeFile(join(project, 'design-system.json'), '{ nope'))).includes(
        'design-system.json: is not valid JSON',
      ),
    );
  });
});
