import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = join(import.meta.dirname, '..');

export const templateHeadings = [
  'Summary',
  'Timeline',
  'Before you start',
  'Breaking changes',
  'Token and CSS variable mapping',
  'Automated migration',
  'Theme and Panda consumers',
  'Claude Design and agents',
  'Verify',
  'Help',
];

export function checkMigration({ files, apiDiff = [] }) {
  const problems = [];
  const snippets = [];
  const breakingRows = [];
  for (const file of files) {
    const name = basename(file);
    const found = [];
    let section = '';
    let fence = null;
    let table = null;
    for (const [index, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
      // A fence can hold `## ` and `|` lines that aren't the guide's own headings or rows.
      if (fence) {
        // Only a run of the opening character, at least as long as the opening one, closes a fence.
        if (!(/^(`+|~+)$/.test(line.trim()) && line.trim().startsWith(fence.marker)))
          fence.code.push(line);
        else {
          if (fence.isAfter) snippets.push(fence);
          fence = null;
        }
        continue;
      }
      const opening = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (opening) {
        table = null;
        const [language, kind, row] = opening[2].trim().split(/\s+/);
        fence = {
          file: name,
          line: index + 1,
          row,
          marker: opening[1],
          isAfter: language === 'tsx' && kind === 'after',
          code: [],
        };
        continue;
      }
      if (line.startsWith('## ')) {
        section = line.slice(3).trim();
        found.push(section);
      }
      // Once a table has started, GitHub reads every line as a row, pipes or not, until a blank line
      // or another block: a heading, a fence (handled above), a quote, a list item, a thematic break
      // or an HTML block. Only CommonMark's HTML block starts 1 to 6 interrupt; any other tag, such
      // as `<code>`, is inline and stays in the row.
      if (
        table
          ? line.trim() === '' ||
            /^(#{1,6}(\s|$)|>|[-*+]\s|\d+[.)]\s|([-*_])(\s*\3){2,}$)/.test(line.trim()) ||
            /^<((script|pre|style|textarea)(\s|>|$)|!--|\?|![a-z]|!\[CDATA\[|\/?(address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(\s|\/?>|$))/i.test(
              line.trim(),
            )
          : !/^\|.*\|$/.test(line.trim())
      ) {
        table = null;
        continue;
      }
      // An escaped pipe stays inside its cell, as in GitHub's own table parser.
      const cells = line
        .trim()
        .replace(/^\|/, '')
        .replace(/(?<!\\)\|$/, '')
        .split(/(?<!\\)\|/)
        .map((cell) => cell.trim());
      if (!table) {
        table = { header: cells, line: index };
        continue;
      }
      // The delimiter row is the one under the header, and has dashes: `|  |  |` is an empty row.
      if (index === table.line + 1 && cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
      // Walk the header, not the row: GitHub renders a cell missing from a short row as empty.
      for (const [column, title] of table.header.entries())
        if (!cells[column])
          problems.push(
            `${name}:${index + 1}: row ${cells[0] || '?'} has an empty "${title || column + 1}" cell`,
          );
      if (section === 'Breaking changes') breakingRows.push(line);
    }
    if (fence) problems.push(`${name}:${fence.line}: a code fence is never closed`);
    for (const heading of templateHeadings.filter((heading) => !found.includes(heading)))
      problems.push(`${name}: no "## ${heading}" heading`);
    if (
      found.filter((heading) => templateHeadings.includes(heading)).join('\n') !==
      templateHeadings.filter((heading) => found.includes(heading)).join('\n')
    )
      problems.push(
        `${name}: the template headings are out of order (${found.join(', ')}); the template has ${templateHeadings.join(', ')}`,
      );
  }

  for (const [index, entry] of apiDiff.entries()) {
    if (
      typeof entry?.export !== 'string' ||
      !['removed', 'renamed', 'narrowed', 'signature'].includes(entry.change)
    ) {
      problems.push(
        `API diff entry ${index + 1} is not { "export": string, "change": "removed|renamed|narrowed|signature" }`,
      );
      continue;
    }
    // A row about `Button` covers `ButtonProps`: rows name the component a consumer writes.
    // `$` is legal in an export name; a bare \b would treat `$x` and `x` as one word.
    // style-check keep: built once per entry, not once per row it's tested against.
    const word = new RegExp(
      `(?<![\\w$])(?:${[...new Set([entry.export, entry.export.replace(/Props$/, '')])]
        .map((name) => name.replace(/[$.*+?^()[\]{}|\\]/g, '\\$&'))
        .join('|')})(?![\\w$])`,
    );
    if (!breakingRows.some((row) => word.test(row)))
      problems.push(
        `${entry.export} (${entry.change}) has no row under "Breaking changes" in ${files.map((file) => basename(file)).join(', ')}`,
      );
  }

  if (snippets.length === 0) return problems;
  const dist = join(root, 'packages', 'react', 'dist', 'index.d.ts');
  if (!existsSync(dist))
    return [
      ...problems,
      `${dist} is missing: run pnpm build, since the after snippets typecheck against the built @becket-ui/react`,
    ];
  const folder = mkdtempSync(join(tmpdir(), 'becket-migration-'));
  try {
    mkdirSync(join(folder, 'node_modules', '@types'), { recursive: true });
    for (const types of ['react', 'react-dom'])
      symlinkSync(
        realpathSync(join(root, 'packages', 'react', 'node_modules', '@types', types)),
        join(folder, 'node_modules', '@types', types),
        // A junction needs no admin rights or Developer Mode on Windows; other systems ignore the type.
        'junction',
      );
    for (const [index, snippet] of snippets.entries())
      writeFileSync(join(folder, `snippet-${index}.tsx`), snippet.code.join('\n'));
    writeFileSync(
      join(folder, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'es2022',
          jsx: 'react-jsx',
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          moduleDetection: 'force',
          paths: { '@becket-ui/react': [dist] },
        },
        include: ['*.tsx'],
      }),
    );
    // tsc's own entry through Node: the `.bin/tsc` shim is a shell script, which Windows can't spawn.
    const typecheck = spawnSync(
      process.execPath,
      [
        join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
        '-p',
        'tsconfig.json',
        '--pretty',
        'false',
      ],
      {
        cwd: folder,
        encoding: 'utf8',
      },
    );
    const errors = `${typecheck.stdout}`.split(/\r?\n/).flatMap((line) => {
      const match = line.match(/^snippet-(\d+)\.tsx\((\d+),\d+\): (error TS\d+: .*)$/);
      if (!match) return [];
      const snippet = snippets[Number(match[1])];
      return [
        `${snippet.file}:${snippet.line + Number(match[2])}: ${snippet.row ? `row ${snippet.row}: ` : ''}the after snippet doesn't typecheck: ${match[3]}`,
      ];
    });
    if (typecheck.status !== 0 && errors.length === 0)
      errors.push(
        `tsc failed on the after snippets: ${`${typecheck.stdout}${typecheck.stderr}${typecheck.error?.message ?? ''}`.split('\n').slice(0, 5).join('\n')}`,
      );
    return [...problems, ...errors];
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      template: { type: 'boolean' },
      'api-diff': { type: 'string' },
      json: { type: 'boolean' },
    },
  });
  // An empty path would skip the API check the caller asked for and pass.
  if (values['api-diff'] === '') {
    console.error(
      'Usage: node scripts/check-migration.mjs [--template] [--api-diff <file>] [--json] [guide.md ...]',
    );
    process.exit(2);
  }
  const guides = join(root, 'docs', 'migrate');
  const files = positionals.length
    ? positionals
    : values.template
      ? [join(guides, 'TEMPLATE.md')]
      : readdirSync(guides)
          .filter((file) => /^\d.*-to-.*\.md$/.test(file))
          .map((file) => join(guides, file));
  const problems = checkMigration({
    files,
    apiDiff: values['api-diff'] ? JSON.parse(readFileSync(values['api-diff'], 'utf8')) : [],
  });
  if (values.json)
    console.log(JSON.stringify({ files: files.map((file) => basename(file)), problems }, null, 2));
  else for (const problem of problems) console.error(problem);
  process.exit(problems.length ? 1 : 0);
}
