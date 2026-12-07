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
});
