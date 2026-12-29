import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadData, type Data } from '../src/data';
import { formatReview, reviewUsage } from '../src/review';
import {
  componentExample,
  componentProps,
  findComponent,
  guidelines,
  installation,
  listComponents,
  theme,
} from '../src/tools';

const dataDir = join(__dirname, '..', 'dist', 'data');
let data: Data;

beforeAll(() => {
  if (!existsSync(dataDir))
    throw new Error('Run `pnpm -F @becket-ui/mcp build` first (generates dist/data).');
  data = loadData(dataDir);
});

describe('catalog', () => {
  it('covers every public component export in @becket-ui/react', () => {
    // style-check keep: the filter callback below checks every export against this set; inlined, it would be rebuilt per name.
    const catalogued = new Set(data.catalog.components.flatMap((component) => component.exports));
    expect(
      [
        ...readFileSync(join(__dirname, '..', '..', 'react', 'src', 'index.ts'), 'utf8').matchAll(
          /export\s+\{([^}]*)\}\s+from\s+'\.\/components\//g,
        ),
      ]
        .flatMap(([, names]) => names.split(','))
        .map((name) => name.trim())
        .filter((name) => /^[A-Z]/.test(name))
        .filter((name) => !catalogued.has(name)),
    ).toEqual([]);
  });

  it('lists no export that @becket-ui/react no longer ships', () => {
    // The reverse of the check above: a removed export must not stay described in the catalog.
    // style-check keep: the filter callback below looks every catalog export up in this list; inlined, the barrel would be re-read per name.
    const shipped = [
      ...readFileSync(join(__dirname, '..', '..', 'react', 'src', 'index.ts'), 'utf8').matchAll(
        /export\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'\.\/components\//g,
      ),
    ].flatMap(([, names]) => names.split(',').map((name) => name.trim().replace(/^type\s+/, '')));
    expect(
      data.catalog.components
        .flatMap((component) => component.exports)
        .filter((name) => !shipped.includes(name)),
    ).toEqual([]);
  });

  it('gives every component a summary whose first line is a sentence', () => {
    // list_components prints line one only, so it must say what the component is for on its own.
    expect(
      data.catalog.components
        .filter((component) => !/^[A-Z0-9`].*\.$/.test(component.summary?.split('\n')[0] ?? ''))
        .map((component) => [component.name, component.summary]),
    ).toEqual([]);
  });

  it('finds components by part and family names', () => {
    expect(findComponent(data, 'CardHeader')?.name).toBe('Card');
    expect(findComponent(data, 'Thead')?.name).toBe('Table');
    expect(findComponent(data, 'searchicon')?.name).toBe('Glyphs');
  });
});

describe('tools', () => {
  it('installation names the CSS import and the theme on <html>', () => {
    expect(installation(data)).toContain("import '@becket-ui/tokens/index.css'");
    expect(installation(data)).toContain('data-theme');
  });

  it('installation names the opt-in fonts import and how to use your own fonts instead', () => {
    expect(installation(data)).toContain("import '@becket-ui/tokens/fonts.css'");
    expect(installation(data)).toContain('To use your own fonts instead');
  });

  it('list_components groups components and shows each runtime tier', () => {
    const text = listComponents(data);
    expect(text).toContain('## Layout');
    expect(text).toMatch(/- Dialog \(also: [^)]*DialogHeader[^)]*\) \[runtime:required/);
    expect(text).toMatch(/- Button \[runtime:optional/);
    expect(text).not.toContain('server-safe');
  });

  it('puts every component that has stories in a Storybook sidebar group', () => {
    // style-check keep: inlined, every component would read and parse the file again.
    const order = readFileSync(
      join(__dirname, '..', '..', '..', 'apps', 'docs', '.storybook', 'main.ts'),
      'utf8',
    ).match(/order: \[([^\]]*)\]/)?.[1];
    expect(order, "Storybook's main.ts has no sidebar order this test can read").toBeTruthy();
    expect(
      data.catalog.components
        .filter(
          ({ file, group }) =>
            existsSync(
              join(__dirname, '..', '..', 'react', 'src', 'components', `${file}.stories.tsx`),
            ) && !order?.includes(`'${group}'`),
        )
        .map(({ name, group }) => [name, group]),
    ).toEqual([]);
  });

  it('catalogs the runtime tag of every component that has stories', () => {
    for (const component of data.catalog.components) {
      const storiesPath = join(
        __dirname,
        '..',
        '..',
        'react',
        'src',
        'components',
        `${component.file}.stories.tsx`,
      );
      if (!existsSync(storiesPath)) continue;
      expect([component.name, component.runtime]).toEqual([
        component.name,
        readFileSync(storiesPath, 'utf8').match(/'runtime:(\w+)'/)?.[1],
      ]);
    }
  });

  it('lists a component with no runtime tier without a tier label', () => {
    expect(
      listComponents({
        ...data,
        catalog: {
          ...data.catalog,
          components: [
            {
              ...data.catalog.components[0],
              name: 'Untagged',
              exports: ['Untagged'],
              runtime: null,
              examples: [],
            },
          ],
        },
      }),
    ).toMatch(/^- Untagged( —.*)?$/m);
  });

  it('get_component_props returns declarations and exact variant values', () => {
    const text = componentProps(data, 'Button');
    expect(text).toContain('export type ButtonProps');
    expect(text).toContain('- variant: "primary" | "secondary" | "neutral" | "outline"');
  });

  it('get_component_example returns one story or all of them', () => {
    expect(componentExample({ data, name: 'Dialog', story: 'Open' })).toContain('useState(true)');
    expect(componentExample({ data, name: 'Dialog' })).toContain('## Alert');
    expect(componentExample({ data, name: 'Dialog', story: 'Nope' })).toContain(
      'Available: Default, ForcedColors, Alert, Open',
    );
  });

  it('get_theme returns dark and light values', () => {
    expect(theme(data, 'colors')).toMatch(
      /\| background \| `var\(--beckui--colors-background\)` \| oklch\([^|]+\| oklch\(/,
    );
    expect(theme(data, 'nope')).toContain('Unknown token group');
  });

  it('get_theme lists the tier 2 tokens and none of the ones removed before 1.0', () => {
    expect(theme(data, 'colors')).toMatch(
      /\| surface-subtle \| `var\(--beckui--colors-surface-subtle\)`/,
    );
    expect(theme(data, 'shadows')).toMatch(/\| raised \| /);
    // Removed in the last breaking 0.x release (MAV-288).
    expect(theme(data, 'colors')).not.toMatch(/\| light-(background|text) /);
    expect(theme(data, 'shadows')).not.toMatch(/\| outline /);
  });

  it('get_guidelines filters by section', () => {
    expect(guidelines({ data, topic: 'checklist' })).toContain('Before you finish');
    expect(guidelines({ data, topic: 'zzz' })).toContain('Sections:');
  });

  it('get_guidelines("choosing") returns the choosing section and only it', () => {
    expect(guidelines({ data, topic: 'choosing' })).toMatch(/^## 2a\. Choosing[\s\S]*Steps/);
    expect(guidelines({ data, topic: 'choosing' })).not.toContain('## 3.');
  });

  it('names only components the catalog has in the choosing section', () => {
    // A rename or removal must not leave the section pointing agents at a component that's gone.
    expect(
      [...guidelines({ data, topic: 'choosing' }).matchAll(/`([A-Z][a-z]\w*)/g)]
        .map(([, name]) => name)
        .filter((name) => !findComponent(data, name)),
    ).toEqual([]);
  });

  it('unknown names list what exists', () => {
    expect(componentProps(data, 'Carousel')).toContain('No Becket component named "Carousel"');
  });
});

describe('review_usage', () => {
  it('flags each raw pattern with its Becket fix', () => {
    // Trimmed from a real Claude Design → Claude Code handoff (2026-10-13). The exact set, so the
    // token variables in it can't raise no-recipe-classes unnoticed (MAV-367).
    expect([
      ...new Set(
        reviewUsage({
          code: `import { Badge, Switch, Spacer } from '@becket-ui/react';
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <h1 style={{ margin: 0, fontSize: 'var(--beckui--font-sizes-2xl)' }}>Workspace settings</h1>
          <span style={{ color: '#8a8a8a', fontWeight: 600 }}>Muted</span>
          <div style={{ height: 1, background: 'var(--beckui--colors-border)' }} />
          <button onClick={save}>Save</button>
        </div>`,
          data,
        }).map((finding) => finding.rule),
      ),
    ]).toEqual([
      'unknown-export',
      'no-raw-flex-or-grid',
      'no-pixel-spacing',
      'no-raw-heading',
      'no-raw-text',
      'no-color-literals',
      'no-raw-divider',
      'no-raw-controls',
    ]);
  });

  it('passes Becket code and honors TODO-acknowledged gaps', () => {
    expect(
      reviewUsage({
        code: `import { Container, Heading, Separator, Text, VStack } from '@becket-ui/react';
<Container as="main" size="md">
  <VStack gap="xl">
    <Heading as="h1" size="2xl">Workspace settings</Heading>
    <Text fontSize="sm" color="muted">Manage the workspace.</Text>
    <Separator />
    <div style={{ display: 'grid' }} /> {/* TODO (MAV-90): Grid */}
  </VStack>
</Container>`,
        data,
      }),
    ).toEqual([]);
    expect(formatReview([])).toContain('No issues found');
  });
});
