import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadData, type Data } from '../src/data';
import { formatReview, guideRules, reviewUsage } from '../src/review';
import { guidelines } from '../src/tools';

const dataDir = join(__dirname, '..', 'dist', 'data');
let data: Data;

beforeAll(() => {
  if (!existsSync(dataDir))
    throw new Error('Run `pnpm -F @becket-ui/mcp build` first (generates dist/data).');
  data = loadData(dataDir);
});

// style-check keep: called by every check-rules test below.
function checkRules(...texts: string[]) {
  // style-check keep: the map callback below writes every file into it, and finally removes it.
  const folder = mkdtempSync(join(tmpdir(), 'becket-rules-'));
  try {
    return spawnSync(
      process.execPath,
      [
        join(__dirname, '..', 'scripts', 'check-rules.mjs'),
        ...texts.map((text, index) => {
          writeFileSync(join(folder, `${index}.md`), text);
          return join(folder, `${index}.md`);
        }),
      ],
      { encoding: 'utf8' },
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// LF, so the needles below match on a Windows checkout too.
// style-check keep: the guide text every broken-copy test below starts from.
const guide = readFileSync(
  join(__dirname, '..', '..', 'react', 'guides', 'building-with-becket.md'),
  'utf8',
).replaceAll('\r\n', '\n');

describe('check-rules.mjs', () => {
  it('passes the guide: every rule tagged once, no id repeated', () => {
    const result = checkRules();
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout.split('\n')[0]).toBe('line | kind | id');
    expect(result.stdout).toMatch(/\n\d+ \| becket \| use-becket-component\n/);
    expect(result.stdout).toMatch(/\n\d+ \| house-style \| compose-dont-configure\n/);
  });

  it('passes a Windows checkout, where the guide and CODING-STYLE have CRLF line endings', () => {
    const result = checkRules(
      guide.replaceAll('\n', '\r\n'),
      readFileSync(join(__dirname, '..', '..', '..', 'docs', 'CODING-STYLE.md'), 'utf8').replace(
        /\r?\n/g,
        '\r\n',
      ),
    );
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('fails a new bullet with no tag, naming its line', () => {
    const lines = guide.split('\n');
    // style-check keep: read twice, to insert the bullet and to name its line.
    const after = lines.findIndex((text) => text.includes('rule becket:no-text-transform'));
    const result = checkRules(lines.toSpliced(after + 1, 0, '- Never ship a carousel.').join('\n'));
    expect(result.status).toBe(1);
    expect(result.stderr).toBe(
      `line ${after + 2}: No rule tag. End the rule with <!-- rule becket:<id> --> or <!-- rule house-style:<id> -->.\n`,
    );
  });

  it.each([
    [
      'two tags',
      'becket:no-text-transform -->',
      'becket:no-text-transform --> <!-- rule becket:x -->',
      /2 rule tags; a rule takes one\./,
    ],
    [
      'an unknown kind',
      'rule becket:no-text-transform',
      'rule vendor:no-text-transform',
      /Kind "vendor" is not becket or house-style\./,
    ],
    [
      'a repeated id',
      'rule becket:no-text-transform',
      'rule becket:plural-categories',
      /Id "plural-categories" repeats line \d+\./,
    ],
    [
      'an id outside [a-z0-9-]',
      'rule becket:no-text-transform',
      'rule becket:No_Text',
      /Id "No_Text" is not kebab-case/,
    ],
    [
      'a tag in the worked example',
      '- Pixel gaps.',
      '- Pixel gaps. <!-- rule becket:pixel-gaps -->',
      /A rule tag outside the rule sections/,
    ],
    [
      'a link to a CODING-STYLE section that is gone',
      '#prefer-sorted-imports',
      '#prefer-sorted-importz',
      /CODING-STYLE\.md has no section #prefer-sorted-importz\./,
    ],
    [
      'a checklist item whose kind differs from the rule it restates',
      '<!-- rule becket:a11y-not-color-alone -->\n- [ ] Theme',
      '<!-- rule house-style:a11y-not-color-alone -->\n- [ ] Theme',
      /"a11y-not-color-alone" is becket above, not house-style\./,
    ],
  ])('fails %s', (_, before, after, message) => {
    expect(guide).toContain(before);
    const result = checkRules(guide.replace(before, after));
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(message);
  });

  it('fails a house-style rule with no CODING-STYLE link', () => {
    const result = checkRules(
      guide.replace(/\n {2}\(\[CODING-STYLE § Must use stable keys\]\([^)]*\)\)\./, '.'),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/A house-style rule links to its section of CODING-STYLE\.md\./);
  });
});

describe('get_guidelines kind', () => {
  // style-check keep: called by both kind tests below.
  const textOf = (rule: Data['rules'][number]) =>
    data.guidelines
      .split('\n')
      .slice(rule.line - 1, rule.end)
      .join('\n')
      .trim();

  it('returns every becket rule and no house-style rule for kind "becket"', () => {
    const becket = guidelines({ data, kind: 'becket' });
    expect(becket).toMatch(/^Kind "becket" only/);
    for (const rule of data.rules)
      if (rule.kind === 'becket') expect(becket).toContain(textOf(rule));
      else expect(becket).not.toContain(textOf(rule).split('\n')[0]);
    expect(becket).not.toContain('<!-- rule house-style:');
    expect(becket).not.toContain('## 4. Avoid hasty abstraction');
    expect(becket).toContain('## 10. Example: a settings screen');
  });

  it('returns every house-style rule and no becket rule for kind "house-style"', () => {
    const houseStyle = guidelines({ data, kind: 'house-style' });
    expect(houseStyle).toMatch(/^Kind "house-style" only/);
    for (const rule of data.rules)
      if (rule.kind === 'house-style') expect(houseStyle).toContain(textOf(rule));
      else expect(houseStyle).not.toContain(textOf(rule).split('\n')[0]);
    // Not after a backtick: the intro shows a tag as an example in a code span.
    expect(houseStyle).not.toMatch(/(?<!`)<!-- rule becket:/);
    expect(houseStyle).not.toContain('## 8. Accessibility');
  });

  it('returns the whole guide, both kinds, with no kind or kind "all"', () => {
    expect(guidelines({ data })).toBe(data.guidelines);
    expect(guidelines({ data, kind: 'all' })).toBe(data.guidelines);
    expect(data.rules.some((rule) => rule.kind === 'becket')).toBe(true);
    expect(data.rules.some((rule) => rule.kind === 'house-style')).toBe(true);
  });

  it('filters by kind before it picks a section', () => {
    expect(guidelines({ data, kind: 'becket', topic: 'accessibility' })).toMatch(
      /^Kind "becket" only[^\n]*\n\n## 8\. Accessibility/,
    );
    expect(guidelines({ data, kind: 'becket', topic: 'abstraction' })).toMatch(
      /^Kind "becket" only[^\n]*\n\nNo section matches "abstraction"/,
    );
  });

  it('reads a blank topic as no topic', () => {
    expect(guidelines({ data, topic: ' ' })).toBe(data.guidelines);
    expect(guidelines({ data, kind: 'becket', topic: '\t' })).toBe(
      guidelines({ data, kind: 'becket' }),
    );
  });
});

describe('review_usage rule IDs', () => {
  const exceptions: Record<string, string> = {
    'line-skipped':
      'says a line over 2,000 characters was not checked; it is about the review, not the code',
    'style-values-skipped':
      'says the style-value walk stopped early; it is about the review, not the code',
  };

  it('links every check to a rule in the guide, or lists it as an exception with a reason', () => {
    for (const [check, ruleID] of Object.entries(guideRules)) {
      if (ruleID === null) expect(exceptions[check], check).toMatch(/\w/);
      else
        expect(
          data.rules.filter((rule) => !rule.isRestatement).map(({ kind, id }) => `${kind}:${id}`),
          check,
        ).toContain(ruleID);
    }
    expect(
      Object.entries(guideRules)
        .filter(([, ruleID]) => ruleID === null)
        .map(([check]) => check),
    ).toEqual(Object.keys(exceptions));
  });

  it('reports a house-style rule as advisory only', () => {
    // House style is code style, not Becket, so an app can follow its own guide instead (MAV-102).
    // Whoever adds a house-style check adds its sample here.
    const findings = reviewUsage({ code: '[{ id: 1 }].map((row) => <Row {...row} />)', data });
    expect(findings.map(({ ruleID, severity }) => [ruleID, severity])).toEqual(
      Object.values(guideRules)
        .filter((ruleID) => ruleID?.startsWith('house-style:'))
        .map((ruleID) => [ruleID, 'advisory']),
    );
    expect(formatReview(findings)).toMatch(/^No issues found\.[\s\S]*\[house-style:static-rows\]$/);
  });

  it('ends each printed finding with its [kind:id]', () => {
    expect(
      formatReview(
        reviewUsage({ code: "<button>Save</button>\n<div style={{ display: 'flex' }} />", data }),
      ),
    ).toMatch(
      /^- line 1 \[no-raw-controls\] .* \[becket:use-becket-component\]$[\s\S]*^- line 2 \[no-raw-flex-or-grid\] .* \[becket:use-becket-component\]$/m,
    );
    expect(reviewUsage({ code: '<h1>Hi</h1>', data })).toEqual([
      expect.objectContaining({ rule: 'no-raw-heading', ruleID: 'becket:use-becket-component' }),
    ]);
  });
});
