import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// style-check keep: read once and searched for every Props name; inlined, the file would be read again for each.
const barrel = readFileSync(join(__dirname, 'index.ts'), 'utf8');

describe('package barrel', () => {
  it('exports every component Props type', () => {
    expect(
      readdirSync(join(__dirname, 'components'))
        .filter((file) => /^[A-Z]\w+\.tsx$/.test(file))
        .flatMap((file) => [
          ...readFileSync(join(__dirname, 'components', file), 'utf8').matchAll(
            /^export (?:type|interface) (\w+Props)\b/gm,
          ),
        ])
        .map((match) => match[1])
        .filter((name) => !new RegExp(`\\b${name}\\b`).test(barrel)),
    ).toEqual([]);
  });

  it('has none of the aliases deprecated for 1.0 in its API report (MAV-288)', () => {
    // style-check keep: read once; inlined, the report would be read again for every alias.
    const report = readFileSync(join(__dirname, '../../../api/react.api.md'), 'utf8');
    expect(
      [
        /\bvisual\?:/,
        /\bborderRadius\?:/,
        /\bwithGradient\?:/,
        /\basContents\?:/,
        /\bFieldControl\b/,
        /\bLabelVisual\b/,
        /\bSemanticBreakpoint\b/,
        /\bBreakpointAlias\b/,
        /\bBREAKPOINTS\b/,
        /\bSEMANTIC_BREAKPOINTS\b/,
        /\bSEMANTIC_TO_BREAKPOINT\b/,
        /\bSPACING_SCALE\b/,
        /\bnormalizeResponsiveValue\b/,
        /\bnormalizeGapValue\b/,
        /\bresolveBreakpointAlias\b/,
        /'mobile'|'tablet'|'desktop'|'largeDesktop'/,
      ].filter((alias) => alias.test(report)),
    ).toEqual([]);
  });
});
