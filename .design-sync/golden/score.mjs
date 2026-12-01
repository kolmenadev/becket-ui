import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

function usedAs(...names) {
  return new RegExp(`(?:<|\\.|\\bh\\(\\s*|createElement\\(\\s*)(?:${names.join('|')})(?![A-Za-z0-9])`);
}

export const requiredComponents = {
  gp1: ['Tabs', 'Table', 'Tag', 'Badge', 'Menu', 'Dialog', 'Switch', 'Checkbox', 'RadioGroup'].map((name) => ({ label: name, pattern: usedAs(name) })),
  gp2: [
    { label: 'Field or TextField', pattern: usedAs('Field', 'TextField') },
    { label: 'invalid on the field', pattern: /\binvalid\b/ },
    ...['Select', 'Textarea', 'RadioGroup', 'SkipLink'].map((name) => ({ label: name, pattern: usedAs(name) })),
  ],
  gp3: ['Breadcrumb', 'Pagination', 'Avatar', 'Figure', 'Image', 'Prose', 'Blockquote', 'List', 'AspectRatio', 'Code', 'Kbd', 'Mark', 'SkipLink'].map(
    (name) => ({ label: name, pattern: usedAs(name) }),
  ),
};

export function score({ prompt, html, consoleErrors }) {
  // The page's library scripts and stylesheets are not the design: a hex in tokens/index.css must not count against it.
  const source = html
    .replace(/<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi, '')
    .replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*(?:@ds-bundle|var Becket=)[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>(?:(?!<\/style>)[\s\S])*(?:@font-face|--beckui--[a-z-]+\s*:)[\s\S]*?<\/style>/gi, '');
  const count = (...patterns) => patterns.reduce((total, pattern) => total + (source.match(pattern)?.length ?? 0), 0);

  const missing = requiredComponents[prompt].filter(({ pattern }) => !pattern.test(source)).map(({ label }) => label);

  const criteria = [
    {
      id: 1,
      name: 'Every control is a Becket component',
      unit: 'raw elements',
      count: count(
        /(?:<|(?:createElement|\bh|jsxs?)\(\s*['"`])(?:button|input|select|textarea)\b/gi,
        /<(?:h[1-6]|p)\b[^>]*\bstyle=(?:"[^"]*|'[^']*|\{\{[^}]*)font/gi,
        /(?:createElement|\bh)\(\s*['"`](?:h[1-6]|p)['"`]\s*,\s*\{[^}]*font/g,
      ),
    },
    {
      id: 2,
      name: 'Colors come from tokens',
      unit: 'literal or off-token colors',
      // Anchors such as href="#add" look like hex colors, hence the lookbehinds.
      count: count(
        /(?<!href=["'])(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi,
        /\brgba?\(/gi,
        /var\(\s*--(?!beckui--)/g,
        /\b(?:color|background(?:-color)?|backgroundColor|border-color|borderColor|fill|stroke)["']?\s*:\s*["']?var\(\s*--beckui--(?!colors-)/g,
      ),
    },
    {
      id: 3,
      name: 'No generated class names or provider',
      unit: 'class strings or provider wrappers',
      count: count(/(?<!-)beckui--/g, /(?:<|\bh\(\s*|createElement\(\s*)[\w.]*Provider\b/g),
    },
    {
      id: 4,
      name: 'Theme is on the root',
      unit: 'theme problems',
      count:
        (/<html\b[^>]*\sdata-theme=|documentElement(?:\.dataset\.theme\s*=|\.setAttribute\(\s*['"`]data-theme['"`])/i.test(source) ? 0 : 1) +
        (/documentElement(?:\.dataset\.theme\s*=|\.setAttribute\(\s*['"`]data-theme['"`])/.test(source) ? 0 : 1) +
        count(/<(?!html\b)[a-z][\w-]*\b[^>]*\sdata-theme=/gi, /['"`]data-theme['"`]\s*:/g),
    },
    { id: 5, name: 'Required components appear', unit: 'missing components', count: missing.length },
    {
      id: 6,
      name: 'Runs clean',
      unit: consoleErrors === undefined ? 'console errors (not given, pass --console-errors)' : 'console errors',
      count: consoleErrors ?? 1,
    },
  ].map((criterion) => ({ ...criterion, pass: criterion.count === 0 }));

  return {
    prompt,
    criteria,
    components: { required: requiredComponents[prompt].map(({ label }) => label), missing },
    pass: criteria.every(({ pass }) => pass),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let args;
  try {
    args = parseArgs({
      options: {
        prompt: { type: 'string' },
        html: { type: 'string' },
        'console-errors': { type: 'string' },
        json: { type: 'boolean' },
      },
    }).values;
  } catch (error) {
    console.error(`score: ${error.message}`);
    process.exit(2);
  }
  if (!Object.hasOwn(requiredComponents, args.prompt ?? '') || !args.html) {
    console.error('score: usage: --prompt gp1|gp2|gp3 --html <export.html> [--console-errors <n>] [--json]');
    process.exit(2);
  }
  if (args['console-errors'] !== undefined && !/^\d+$/.test(args['console-errors'])) {
    console.error('score: --console-errors takes a whole number');
    process.exit(2);
  }
  const result = score({
    prompt: args.prompt,
    html: await readFile(args.html, 'utf8').catch((error) => {
      console.error(`score: ${error.message}`);
      process.exit(2);
    }),
    consoleErrors: args['console-errors'] === undefined ? undefined : Number(args['console-errors']),
  });

  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${result.prompt} on ${args.html}`);
    for (const { id, name, count, unit, pass } of result.criteria)
      console.log(`${id}  ${pass ? 'PASS' : 'FAIL'}  ${name}: ${count} ${unit}`);
    for (const label of result.components.required)
      console.log(`     ${result.components.missing.includes(label) ? 'missing' : 'found  '}  ${label}`);
    console.log(result.pass ? 'PASS' : 'FAIL');
  }
  process.exit(result.pass ? 0 : 1);
}
