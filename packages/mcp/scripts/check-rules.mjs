#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A rule is a top-level bullet, numbered item or paragraph outside the intro and the worked example.
// The tables, code blocks and bold labels after it belong to it, so `end` covers them too. A
// checklist item (`- [ ]`) restates a rule above it and reuses that rule's kind and id.
// style-check keep: exported for build-data.mjs, which stores the rules for get_guidelines.
export function parseRules({ guide, codingStyle }) {
  // GitHub's heading anchors, so a house-style rule can't link to a CODING-STYLE section that's gone.
  const anchors = new Set();
  let isInFence = false;
  // \r?\n: a Windows checkout has CRLF, and a heading's \r would end its anchor in `-`.
  for (const text of codingStyle.split(/\r?\n/)) {
    if (/^\s*```/.test(text)) isInFence = !isInFence;
    else if (!isInFence && /^#{1,6} /.test(text))
      anchors.add(
        text
          .replace(/^#+ /, '')
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .replace(/\s/g, '-'),
      );
  }

  const units = [];
  let section = 'intro';
  let open = null;
  let isInBlock = false;
  isInFence = false;
  guide.split(/\r?\n/).forEach((text, index) => {
    if (/^\s*```/.test(text)) {
      isInFence = !isInFence;
      isInBlock = false;
      return;
    }
    if (isInFence) return;
    if (/^#{2,6} /.test(text)) {
      if (text.startsWith('## ')) section = /^## \d+\. Example\b/.test(text) ? 'example' : 'rules';
      if (open) open.end = index;
      open = null;
      isInBlock = false;
      return;
    }
    if (text.trim() === '' || text.startsWith('|') || /^\*\*[^*]+\*\*$/.test(text.trim())) {
      isInBlock = false;
      return;
    }
    // An indented line after a blank still belongs to the item above it.
    if (open && (isInBlock || /^\s/.test(text)) && !/^(?:- |\d+\. )/.test(text)) {
      open.text += `\n${text}`;
      isInBlock = true;
      return;
    }
    if (open) open.end = index;
    open = { line: index + 1, end: 0, section, text, isRestatement: text.startsWith('- [ ]') };
    units.push(open);
    isInBlock = true;
  });
  if (open) open.end = guide.split(/\r?\n/).length;

  const rules = [];
  const problems = [];
  // Ids are unique among the rules, and again among the checklist items that restate them.
  const seen = { rule: new Map(), restatement: new Map() };
  for (const unit of units) {
    // Code spans are stripped first, so a tag written as an example (`<!-- rule … -->`) isn't one.
    const prose = unit.text.replace(/(`+)[\s\S]*?\1/g, '');
    const tags = [...prose.matchAll(/<!--\s*rule\b([\s\S]*?)-->/g)];
    if (unit.section !== 'rules') {
      if (tags.length > 0)
        problems.push({
          line: unit.line,
          message:
            'A rule tag outside the rule sections: the intro and the worked example take none.',
        });
      continue;
    }
    if (tags.length !== 1) {
      problems.push({
        line: unit.line,
        message:
          tags.length === 0
            ? 'No rule tag. End the rule with <!-- rule becket:<id> --> or <!-- rule house-style:<id> -->.'
            : `${tags.length} rule tags; a rule takes one.`,
      });
      continue;
    }
    const [, kind, id] = /^\s*([^\s:]+):(\S+)\s*$/.exec(tags[0][1]) ?? [];
    const problem =
      (!prose.trimEnd().endsWith(tags[0][0]) && 'The tag must end the rule.') ||
      (kind === undefined && 'The tag must read <!-- rule <kind>:<id> -->.') ||
      (!['becket', 'house-style'].includes(kind) &&
        `Kind "${kind}" is not becket or house-style.`) ||
      (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
        `Id "${id}" is not kebab-case: a-z, 0-9 and single hyphens.`) ||
      (seen[unit.isRestatement ? 'restatement' : 'rule'].has(id) &&
        `Id "${id}" repeats line ${seen[unit.isRestatement ? 'restatement' : 'rule'].get(id).line}.`) ||
      (unit.isRestatement &&
        !seen.rule.has(id) &&
        `"${id}" restates no rule above; a checklist item takes the id of the rule it restates.`) ||
      (unit.isRestatement &&
        seen.rule.get(id).kind !== kind &&
        `"${id}" is ${seen.rule.get(id).kind} above, not ${kind}.`) ||
      (!unit.isRestatement &&
        kind === 'house-style' &&
        !/CODING-STYLE\.md#/.test(prose) &&
        'A house-style rule links to its section of CODING-STYLE.md.') ||
      [...prose.matchAll(/CODING-STYLE\.md#([\w-]+)/g)]
        .filter(([, anchor]) => !anchors.has(anchor))
        .map(([, anchor]) => `CODING-STYLE.md has no section #${anchor}.`)[0];
    if (problem) {
      problems.push({ line: unit.line, message: problem });
      continue;
    }
    const rule = { line: unit.line, end: unit.end, kind, id, isRestatement: unit.isRestatement };
    seen[unit.isRestatement ? 'restatement' : 'rule'].set(id, rule);
    rules.push(rule);
  }
  return { rules, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  // Optional paths, `[guide] [coding-style]`, so tests can check a broken copy.
  const [guidePath, codingStylePath] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const { rules, problems } = parseRules({
    guide: readFileSync(
      guidePath ?? join(repo, 'packages', 'react', 'guides', 'building-with-becket.md'),
      'utf8',
    ),
    codingStyle: readFileSync(codingStylePath ?? join(repo, 'docs', 'CODING-STYLE.md'), 'utf8'),
  });
  if (process.argv.includes('--json')) console.log(JSON.stringify({ rules, problems }, null, 2));
  else {
    console.log(
      ['line | kind | id', ...rules.map(({ line, kind, id }) => `${line} | ${kind} | ${id}`)].join(
        '\n',
      ),
    );
    for (const { line, message } of problems) console.error(`line ${line}: ${message}`);
    console.log(
      `${rules.length} tagged, ${problems.length} problem(s): ${rules.filter((rule) => rule.kind === 'becket').length} becket, ${rules.filter((rule) => rule.kind === 'house-style').length} house-style.`,
    );
  }
  process.exitCode = problems.length > 0 ? 1 : 0;
}
