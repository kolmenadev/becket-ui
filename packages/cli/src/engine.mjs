import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, sep } from 'node:path';

import { presets } from './presets.mjs';
import { rules } from './rules/index.mjs';

// Not path.matchesGlob: it is experimental on Node 22.12, the floor (MAV-17), and its warning lands in the report.
// Supports `**`, `*`, `?`, `{a,b}` and `[...]`, which is what path.matchesGlob took.
export function matchesGlob(file, glob) {
  let source = '';
  let isInBraces = false;
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === '*' && glob[i + 1] === '*') {
      const isDirectory = glob[i + 2] === '/';
      source += isDirectory ? '(?:.*/)?' : '.*';
      i += isDirectory ? 2 : 1;
    } else if (char === '*') source += '[^/]*';
    else if (char === '?') source += '[^/]';
    else if (char === '[' && glob.includes(']', i)) {
      const end = glob.indexOf(']', i);
      source += glob.slice(i, end + 1).replace(/^\[!/, '[^');
      i = end;
    } else if (char === '{' && glob.includes('}', i)) {
      source += '(?:';
      isInBraces = true;
    } else if (char === '}' && isInBraces) {
      source += ')';
      isInBraces = false;
    } else if (char === ',' && isInBraces) source += '|';
    else source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`).test(file);
}

export function check({ repo, mode, base, paths = [], config }) {
  const git = (...gitArgs) =>
    execFileSync('git', ['-C', repo, ...gitArgs], {
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    });

  // Which lines of which files to check: every line (null) or only the lines a diff adds.
  const scope = new Map();
  const findings = [];
  if (mode === 'all' || mode === 'paths') {
    // -z: without it, git quotes a name with a non-ASCII or special character.
    for (const file of git(
      'ls-files',
      '-z',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      ...paths,
    ).split('\u0000'))
      if (file && existsSync(join(repo, file))) scope.set(file, null);
  } else {
    // style-check keep: both diffs below have to cover the same change; written twice, they could drift apart.
    const range = { staged: ['--cached'], head: ['HEAD'], base: [`${base}...HEAD`] }[mode];
    // A binary file's diff has no lines, so without this its code would pass unread. --numstat counts
    // one as `-`, and -z leaves its name unquoted. --no-renames: a renamed file is a new one here.
    for (const [, file] of git(
      'diff',
      '--numstat',
      '-z',
      '--no-renames',
      '--diff-filter=AM',
      ...range,
    ).matchAll(/(?<=^|\0)-\t-\t([^\0]+\.(?:[jt]sx?|mjs|cjs))\0/g))
      findings.push({
        file,
        line: 1,
        level: 'must',
        rule: 'becket-guides § Files git shows as binary',
        message:
          'git shows this file as binary, so neither this check nor a reviewer sees its code: remove the NUL byte, or the .gitattributes entry that marks it',
        isKeepable: false,
      });
    let lines;
    for (const line of git(
      '-c',
      'core.quotePath=false',
      'diff',
      '-U0',
      '--diff-filter=AM',
      ...range,
    ).split('\n')) {
      if (line.startsWith('+++ ')) {
        lines = new Set();
        // Git quotes a name with a quote, backslash or control character (C-style), and ends one
        // with a space in a tab; core.quotePath=false leaves every other character as it is.
        const name = line.slice(4).replace(/\t$/, '');
        scope.set(
          (name.startsWith('"')
            ? name
                .slice(1, -1)
                .replace(/\\([0-7]{3}|.)/g, (_, escape) =>
                  escape.length === 3
                    ? String.fromCharCode(Number.parseInt(escape, 8))
                    : ({ a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }[
                        escape
                      ] ?? escape),
                )
            : name
          ).slice(2),
          lines,
        );
      }
      const hunk = line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
      for (let offset = 0; hunk && offset < Number(hunk[2] ?? 1); offset += 1)
        lines.add(Number(hunk[1]) + offset);
    }
  }
  // Generated or vendored code isn't written by hand, so the guides don't apply to it.
  for (const file of scope.keys()) {
    if (
      !/\.([jt]sx?|mjs|cjs)$/.test(file) ||
      file.endsWith('.d.ts') ||
      /(^|\/)(dist|styled-system|node_modules|storybook-static|\.next)\//.test(file)
    )
      scope.delete(file);
  }
  if (scope.size === 0) return { kept: [], blocking: findings };

  // TypeScript comes from the checked project (a peer dependency), so the check parses with the
  // project's own version. The rules need the classic compiler API (symbols and a checker), which
  // TypeScript 7's package doesn't expose; `@typescript/typescript6` is the fallback that does.
  let ts;
  for (const name of ['typescript', '@typescript/typescript6']) {
    try {
      ts = createRequire(join(repo, 'package.json'))(name);
    } catch {
      continue;
    }
    if (ts.createProgram) break;
    ts = undefined;
  }
  if (!ts)
    throw new Error(
      `No TypeScript with the compiler API in ${repo}: install typescript 5 or 6, or @typescript/typescript6 next to TypeScript 7.`,
    );

  // TypeScript passes slash-separated paths to the host, including on Windows.
  const pathKey = (path) => path.split(sep).join('/');
  const contents = new Map(
    [...scope.keys()].map((file) => [
      pathKey(join(repo, file)),
      // --staged checks the index and --base the commits: each reads the file its line numbers
      // came from.
      ['staged', 'base'].includes(mode)
        ? git('show', `${mode === 'base' ? 'HEAD' : ''}:${file}`)
        : readFileSync(join(repo, file), 'utf8'),
    ]),
  );
  const options = {
    allowJs: true,
    noResolve: true,
    noEmit: true,
    target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.Preserve,
  };
  const host = ts.createCompilerHost(options);
  host.readFile = (path) => contents.get(pathKey(path)) ?? ts.sys.readFile(path);
  host.fileExists = (path) => contents.has(pathKey(path)) || existsSync(path);
  const program = ts.createProgram([...contents.keys()], options, host);
  const enabled = rules.filter(
    (rule) => presets[config.preset].includes(rule.id) && config.rules[rule.id] !== 'off',
  );

  // One object per rule for the whole run, so a rule can compare what it saw in different files.
  const shared = new Map(enabled.map((rule) => [rule.id, {}]));
  for (const [file, lines] of scope) {
    const source = program.getSourceFile(join(repo, file));
    const lineOf = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    // Real comments only (from the parser): a string or regex that spells a directive doesn't
    // count.
    const comments = new Map();
    const collectComments = (node) => {
      for (const range of [
        ...(ts.getLeadingCommentRanges(source.getFullText(), node.pos) ?? []),
        ...(ts.getTrailingCommentRanges(source.getFullText(), node.end) ?? []),
      ])
        comments.set(range.pos, range);
      ts.forEachChild(node, collectComments);
    };
    collectComments(source);
    collectComments(source.endOfFileToken);
    // style-check keep: inlined into the callback below, every rule would rebuild the comment list.
    const context = {
      ts,
      checker: program.getTypeChecker(),
      source,
      file,
      repo,
      lines,
      lineOf,
      text: source.getFullText().split(/\r?\n/),
      inScope: (node) => lines === null || lines.has(lineOf(node)),
      comments: [...comments.values()]
        .map((range) => ({
          comment: source.getFullText().slice(range.pos, range.end),
          line: source.getLineAndCharacterOfPosition(range.pos).line + 1,
          pos: range.pos,
          end: range.end,
        }))
        .filter(({ line }) => lines === null || lines.has(line)),
      isAppCode: config.appCode.some((glob) => matchesGlob(file, glob)),
      // Stories, tests, examples, fixtures and build scripts never ship, so they're not API.
      isPublicAPI:
        config.publicAPI.some((glob) => matchesGlob(file, glob)) &&
        !/\.(stories|test|examples|fixture)\.|\/scripts\//.test(file),
      // The Storybook conventions (CSF names) follow the `storybook` rule: a preset that runs it
      // opts in, and turning the rule off opts out.
      isStorybook: enabled.some((rule) => rule.id === 'storybook'),
      isComponent:
        config.components.some((glob) => matchesGlob(file, glob)) &&
        !/\.(stories|test|examples)\.[cm]?[jt]sx?$/.test(file),
    };
    const runs = enabled.map((rule) =>
      rule.check({
        ...context,
        shared: shared.get(rule.id),
        report: ({ node, line = lineOf(node), level, message, isKeepable = true }) =>
          findings.push({
            file,
            line,
            level: config.rules[rule.id] ?? level,
            rule: rule.guide,
            message,
            isKeepable,
          }),
      }),
    );
    const visit = (node) => {
      for (const run of runs) run.visit?.(node);
      ts.forEachChild(node, visit);
    };
    visit(source);
    for (const run of runs) run.finish?.();
  }
  for (const rule of enabled) rule.finishAll?.(shared.get(rule.id));

  // A `// style-check keep: <reason>` line right above a finding moves it to the kept list, unless
  // its rule says the guide never excuses it. The marker is read from the content that was checked
  // (the index for --staged), so an unstaged marker can't keep a staged finding.
  const { kept = [], blocking = [] } = Object.groupBy(
    findings.map(({ isKeepable, ...finding }) => ({
      ...finding,
      reason: isKeepable
        ? contents
            .get(pathKey(join(repo, finding.file)))
            .split(/\r?\n/)
            [finding.line - 2]?.match(/^\s*\/\/\s*style-check keep:\s*(\S.*)$/)?.[1]
        : undefined,
    })),
    (finding) => (finding.reason ? 'kept' : 'blocking'),
  );
  return { kept, blocking };
}
