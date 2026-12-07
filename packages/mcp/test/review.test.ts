import { existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadData, type Data } from '../src/data';
import { formatReview, reviewPaths, reviewUsage } from '../src/review';

const dataDir = join(__dirname, '..', 'dist', 'data');
let data: Data;
let project: string;
let outside: string;

beforeAll(() => {
  if (!existsSync(dataDir))
    throw new Error('Run `pnpm -F @becket-ui/mcp build` first (generates dist/data).');
  data = loadData(dataDir);
  outside = mkdtempSync(join(tmpdir(), 'becket-outside-'));
  writeFileSync(join(outside, 'secret.tsx'), '<button>Hidden</button>\n');
  project = mkdtempSync(join(tmpdir(), 'becket-project-'));
  mkdirSync(join(project, 'src', 'nested'), { recursive: true });
  mkdirSync(join(project, 'node_modules', 'dep'), { recursive: true });
  writeFileSync(
    join(project, 'src', 'Page.tsx'),
    "import { Button } from '@becket-ui/react';\n\n<button onClick={save}>Save</button>;\n",
  );
  writeFileSync(join(project, 'src', 'nested', 'Row.tsx'), '<div style={{ display: "flex" }} />\n');
  writeFileSync(join(project, 'src', 'styles.css'), '.a { color: rgb(0, 0, 0); display: flex; }\n');
  writeFileSync(join(project, 'src', 'notes.md'), '<button>not read</button>\n');
  writeFileSync(join(project, 'node_modules', 'dep', 'index.tsx'), '<button>not read</button>\n');
  symlinkSync(outside, join(project, 'src', 'escape'));
});

describe('severity', () => {
  it('ranks a raw control as primary and an inline flex layout as advisory', () => {
    expect(
      reviewUsage({ code: '<button>Save</button>', data }).map(({ rule, severity }) => [
        rule,
        severity,
      ]),
    ).toEqual([['no-raw-controls', 'primary']]);
    expect(
      reviewUsage({ code: "<div style={{ display: 'flex' }} />", data }).map(
        ({ rule, severity }) => [rule, severity],
      ),
    ).toEqual([['no-raw-flex-or-grid', 'advisory']]);
  });

  it('counts only primary findings in the summary and lists advisories apart', () => {
    const both = formatReview(
      reviewUsage({ code: "<button>Save</button>\n<div style={{ display: 'flex' }} />", data }),
    );
    expect(both).toMatch(/^1 issue\(s\):\n- line 1 \[no-raw-controls\]/);
    expect(both).toContain(
      '1 advisory (worth a look, never a failure):\n- line 2 [no-raw-flex-or-grid]',
    );
    const advisoryOnly = formatReview(
      reviewUsage({ code: "<div style={{ display: 'flex' }} />", data }),
    );
    expect(advisoryOnly).toMatch(/^No issues found\./);
    expect(advisoryOnly).toContain('1 advisory');
    expect(advisoryOnly).not.toContain('Fix them and run review_usage again');
  });
});

describe('paths', () => {
  it('reports the file and line of each finding across a folder, skipping other files and node_modules', () => {
    expect(
      reviewPaths({ paths: ['src'], data, cwd: project }).map(({ file, line, rule }) => [
        file,
        line,
        rule,
      ]),
    ).toEqual(
      expect.arrayContaining([
        [join('src', 'Page.tsx'), 3, 'no-raw-controls'],
        [join('src', 'nested', 'Row.tsx'), 1, 'no-raw-flex-or-grid'],
        [join('src', 'styles.css'), 1, 'no-color-literals'],
      ]),
    );
    const files = new Set(
      reviewPaths({ paths: ['src'], data, cwd: project }).map(({ file }) => file),
    );
    expect(files.has(join('src', 'notes.md'))).toBe(false);
    expect([...files].some((file) => file?.includes('node_modules'))).toBe(false);
    expect([...files].some((file) => file?.includes('escape'))).toBe(false);
  });

  it('reviews a file once when the paths overlap', () => {
    expect(
      reviewPaths({ paths: ['src', join('src', 'Page.tsx')], data, cwd: project }).filter(({ file, rule }) => file === join('src', 'Page.tsx') && rule === 'no-raw-controls'),
    ).toHaveLength(1);
  });

  it('reads css for the rules that apply to it only', () => {
    expect(
      reviewPaths({ paths: [join('src', 'styles.css')], data, cwd: project }).map(
        ({ rule }) => rule,
      ),
    ).toEqual(['no-color-literals']);
  });

  it('refuses a path outside the working directory, by ../, by an absolute path and through a symlink', () => {
    expect(() => reviewPaths({ paths: ['../'], data, cwd: project })).toThrow(
      /outside the working directory/,
    );
    expect(() => reviewPaths({ paths: [outside], data, cwd: project })).toThrow(
      /outside the working directory/,
    );
    expect(() =>
      reviewPaths({ paths: [join('src', 'escape', 'secret.tsx')], data, cwd: project }),
    ).toThrow(/outside the working directory/);
  });

  it('says so when a path does not exist or holds nothing to review', () => {
    expect(() => reviewPaths({ paths: ['missing'], data, cwd: project })).toThrow(/does not exist/);
    expect(() => reviewPaths({ paths: [join('src', 'notes.md')], data, cwd: project })).toThrow(
      /No \.tsx, \.jsx, \.ts or \.css files/,
    );
  });

  it('echoes an imported name only when it is a plain identifier', () => {
    const messages = reviewUsage({ code: "import { a-b, X } from '@becket-ui/react';", data })
      .map((finding) => finding.message)
      .join('\n');
    expect(messages).not.toContain('a-b');
    expect(messages).toContain('"X"');
    expect(messages).toContain('<unrecognised value>');
  });

  it('skips a line over 2,000 characters quickly and says so', () => {
    // style-check keep: the timer must start before the review it measures; inlined, it would start after.
    const started = performance.now();
    expect(
      reviewUsage({ code: `<p ${'a'.repeat(400_000)} style={{ color: 1 }}`, data }).map((finding) => finding.rule),
    ).toEqual(['line-skipped']);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
