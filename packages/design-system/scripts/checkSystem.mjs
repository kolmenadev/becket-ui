import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runInContext } from 'node:vm';

import { JSDOM } from 'jsdom';
import React from 'react';
import ReactDOM from 'react-dom';

// One fresh page per call, as each card is its own document: a story module can change globals the next one would read.
export function loadBundle(bundle) {
  const dom = new JSDOM('', { runScripts: 'outside-only' });
  Object.assign(dom.window, { React, ReactDOM });
  const page = dom.getInternalVMContext();
  runInContext(bundle, page);
  return page;
}

// CSS named colors plus transparent and currentcolor: the page's validator rejects them in token values.
// style-check keep: building this pattern once, not for every token value
const namedColors = new RegExp(
  `\\b(${(
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
    'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray ' +
    'darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
    'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
    'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
    'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
    'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
    'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue ' +
    'mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred ' +
    'midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid ' +
    'palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
    'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue ' +
    'slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white ' +
    'whitesmoke yellow yellowgreen transparent currentcolor'
  )
    .split(' ')
    .join('|')})\\b`,
  'i',
);

async function readOptional(path) {
  return readFile(path, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
}

export async function checkSystem(outDir) {
  const project = join(outDir, 'project');
  const failures = [];
  const fail = (file, message) => failures.push({ file, message });

  const bundle = await readOptional(join(project, 'components', 'bundle.js'));
  const componentNames = (await readdir(join(project, 'components'), { withFileTypes: true }).catch(() => []))
    .filter((entry) => entry.isDirectory() && entry.name !== 'lib' && entry.name !== 'Cover')
    .map((entry) => entry.name);

  if (bundle === undefined) fail('components/bundle.js', 'is missing');
  else {
    const bundleFile = 'components/bundle.js';
    if (Buffer.byteLength(bundle) > 6 * 1024 * 1024) fail(bundleFile, 'is larger than 6 MB');
    if (bundle.includes('</script')) fail(bundleFile, 'contains "</script"');
    if (bundle.includes('<!--')) fail(bundleFile, 'contains "<!--"');
    const header = bundle.slice(0, bundle.indexOf('\n')).match(/^\/\* @ds-bundle: (.*) \*\/$/);
    if (!header) fail(bundleFile, 'line 1 is not the "@ds-bundle" header');
    else {
      let listed;
      try {
        listed = JSON.parse(header[1]).components.map((component) => component.name).toSorted();
      } catch {
        fail(bundleFile, 'header is not JSON with a components list');
      }
      if (listed && listed.join() !== componentNames.toSorted().join())
        fail(bundleFile, `header lists [${listed}] but the folders are [${componentNames.toSorted()}]`);
    }
  }

  const tokensText = await readOptional(join(project, 'tokens.json'));
  let tokens = null;
  try {
    tokens = tokensText && JSON.parse(tokensText);
    if (tokensText !== undefined && (!tokens || typeof tokens !== 'object')) {
      fail('tokens.json', 'is not a JSON object');
      tokens = null;
    }
  } catch {
    fail('tokens.json', 'is not valid JSON');
  }
  const exportedNames = new Set(['Becket']);
  const cssVariables = new Set();
  if (tokensText === undefined) fail('tokens.json', 'is missing');
  else if (tokens) {
    if (Buffer.byteLength(tokensText) > 512 * 1024) fail('tokens.json', 'is larger than 512 KB');
    const seen = new Set();
    for (const family of ['color', 'spacing', 'size', 'radius', 'shadow', 'breakpoint']) {
      const list = Array.isArray(tokens[family]?.tokens) ? tokens[family].tokens : [];
      if (family === 'color' && list.length > 600) fail('tokens.json', `has ${list.length} colors, the limit is 600`);
      if (family !== 'color' && list.length > 60) fail('tokens.json', `${family} has ${list.length} tokens, the limit is 60`);
      for (const token of list) {
        if (!token || typeof token !== 'object') {
          fail('tokens.json', `${family} has an entry that is not an object`);
          continue;
        }
        const where = `${family} token "${token.name}"`;
        // RegExp.test coerces a missing name to "undefined", which the pattern accepts.
        if (typeof token.name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(token.name)) fail('tokens.json', `${where} has an invalid name`);
        if (seen.has(token.name)) fail('tokens.json', `${where} is defined twice`);
        seen.add(token.name);
        if (!token.usage) fail('tokens.json', `${where} has no usage`);
        for (const match of String(token.usage).matchAll(/--beckui--[a-z0-9-]+/g)) cssVariables.add(match[0]);
        // Alias braces name another token, so a color word inside them is not a named color.
        if (token.value === null || token.value === undefined) fail('tokens.json', `${where} has no value`);
        for (const value of token.value && typeof token.value === 'object' ? Object.values(token.value) : [token.value]) {
          if (value === null || value === undefined) continue;
          const literal = String(value).replace(/\{[^}]*\}/g, '');
          if (literal.includes('var(')) fail('tokens.json', `${where} uses var(): ${value}`);
          if (literal.includes('color-mix(')) fail('tokens.json', `${where} uses color-mix(): ${value}`);
          if (namedColors.test(literal)) fail('tokens.json', `${where} uses a named color: ${value}`);
        }
      }
    }
    const { meta } = tokens;
    const expectedSha = bundle === undefined ? undefined : createHash('sha256').update(bundle).digest('hex');
    if (meta?.source !== 'github') fail('tokens.json', 'meta.source is not "github"');
    if (!meta?.repo) fail('tokens.json', 'meta.repo is missing');
    if (!/^main@[0-9a-f]{40}$/.test(meta?.ref ?? '')) fail('tokens.json', 'meta.ref is not "main@<sha>"');
    if (!meta?.package) fail('tokens.json', 'meta.package is missing');
    if (!meta?.synced) fail('tokens.json', 'meta.synced is missing');
    if (expectedSha && meta?.bundleSha256 !== expectedSha) fail('tokens.json', 'meta.bundleSha256 does not match components/bundle.js');
  }

  for (const match of ((await readOptional(join(project, 'components', 'index.d.ts'))) ?? '').matchAll(/\bexport\s+(?:declare\s+)?(?:const|function|class|interface|type|enum)\s+([A-Za-z0-9_]+)/g))
    exportedNames.add(match[1]);
  // The converter's .d.ts files declare only each card's own component, so compound parts
  // (CardHeader), aliases (Thead) and icons are read from what the bundle puts on window.Becket.
  let bundleRuns = false;
  if (bundle !== undefined) {
    try {
      for (const name of Object.keys(runInContext('window.Becket', loadBundle(bundle)) ?? {})) exportedNames.add(name);
      bundleRuns = true;
    } catch (error) {
      fail('components/bundle.js', `throws when it runs: ${error.message}`);
    }
  }
  // tokens.json's type family has no usage strings, so the font variables are only declared here.
  for (const [, name] of ((await readOptional(join(project, 'components', 'bundle.css'))) ?? '').matchAll(/(--beckui--[a-z0-9-]+)\s*:/g))
    cssVariables.add(name);

  const readmes = [];
  const readme = await readOptional(join(project, 'README.md'));
  if (readme === undefined) fail('README.md', 'is missing');
  else {
    readmes.push(['README.md', readme]);
    if (Buffer.byteLength(readme) > 200 * 1024) fail('README.md', 'is larger than 200 KB');
    if (readme.includes('theme/i18n providers')) fail('README.md', 'still has the converter paragraph ("theme/i18n providers")');
    for (const [name] of readme.matchAll(/--beckui--[a-z0-9-]+/g)) {
      if (tokens && !cssVariables.has(name)) fail('README.md', `names ${name}, which neither a token's usage nor bundle.css defines`);
    }
  }

  for (const name of componentNames) {
    const readmeFile = `components/${name}/README.md`;
    const componentReadme = await readOptional(join(project, readmeFile));
    if (componentReadme !== undefined) {
      readmes.push([readmeFile, componentReadme]);
      // The card shows the first sentence as the component's summary; the repo is public, its tickets aren't.
      const sentence = componentReadme
        .replace(/^# .*\n+/, '')
        .split(/\n{2,}/)[0]
        .match(/^[\s\S]*?\.(?=\s|$)/)?.[0];
      if (!sentence) fail(readmeFile, 'first sentence does not end with a period');
      else if (sentence.length > 160) fail(readmeFile, `first sentence is ${sentence.length} characters, the limit is 160`);
      for (const [id] of componentReadme.matchAll(/MAV-\d+/g)) fail(readmeFile, `names the private ticket ${id}`);
    }

    const file = `components/${name}/preview.html`;
    const preview = await readOptional(join(project, file));
    if (preview === undefined) continue;
    if (Buffer.byteLength(preview) > 256 * 1024) fail(file, 'is larger than 256 KB');
    if (!/^<!-- @dsCard group="[^"]+" height=\d+ -->\n/.test(preview)) fail(file, 'line 1 is not the "@dsCard" marker');
    // The host doesn't mount window.__dsPreview, so without this script the card publishes blank.
    const story = preview.match(
      /<script>\nvar storyName = ("[^"\n]*");\nvar story = window\.__dsPreview && window\.__dsPreview\[storyName\];\nif \(typeof story === 'function'\) ReactDOM\.createRoot\(document\.getElementById\('root'\)\)\.render\(React\.createElement\(story\)\);\n/,
    )?.[1];
    if (story === undefined) fail(file, 'mounts no story into #root');
    // A bundle that throws is already reported, and every preview would throw with it.
    else if (bundleRuns) {
      let stories;
      try {
        // The first inline script is the _preview file; the producer escaped its "</script", which runs the same.
        const exports = runInContext(`${preview.split('<script>\n')[1].split('\n</script>')[0]}\n;window.__dsPreview`, loadBundle(bundle)) ?? {};
        stories = Object.keys(exports).filter((key) => /^[A-Z]/.test(key) && typeof exports[key] === 'function');
      } catch (error) {
        fail(file, `its _preview script throws when it runs: ${error.message}`);
      }
      if (stories && !stories.includes(JSON.parse(story)))
        fail(file, `mounts the story ${story}, which _preview/${name}.js does not export (it exports ${stories.join(', ') || 'no stories'})`);
    }
  }

  for (const [file, text] of readmes) {
    for (const [, span] of text.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)) {
      if (/^[A-Z][A-Za-z0-9]*$/.test(span) && !exportedNames.has(span)) fail(file, `names "${span}", which neither index.d.ts nor bundle.js exports`);
    }
  }

  const index = await readOptional(join(project, 'design-system.json'));
  if (index === undefined) fail('design-system.json', 'is missing');
  else {
    try {
      if (JSON.stringify(JSON.parse(index)?.docs?.sections ?? []).includes('docs/components/'))
        fail('design-system.json', 'docs.sections has a "docs/components/" entry');
    } catch {
      fail('design-system.json', 'is not valid JSON');
    }
  }

  return failures;
}
