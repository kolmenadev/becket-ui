## T01  `scripts/check-conventions.test.mjs` line 12

Earlier comment: **Keep marker gives a performance reason the guide does not accept**

`notes` is used once (line 31). The marker's reason, avoiding a rebuild per line, is not one of the accepted reasons (3+ uses, recursion, public API, behaviour change). Inlining it into the one `.get` call would be a build-time cost only. This silences the checker rather than justifying the name. `docs/CODING-STYLE.md § Coding` (keep markers).

The author's last reply:

> Invalid. `notes` is read inside the `conventions.split('\n').flatMap(…)` callback, so inlining it means the regex that scans every React source file for @deprecated JSDoc runs again for every line of conventions.md. CODING-STYLE § Avoid hasty abstraction accepts that as a keep reason: "inlining would change what the code does: work repeated on every pass of a loop or callback". The marker names that reason, so I'm leaving it as is.

The guide sections the reply cites, from base commit dbf114800702:

### From `docs/CODING-STYLE.md` § Avoid hasty abstraction

#### Avoid hasty abstraction

**Prefer** duplication over the wrong abstraction: duplication is far cheaper to undo. **Avoid**
abstracting until code repeats a third time
([Rule of 3](<https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming)>)). By the third
copy a real pattern has emerged, and you can name it accurately.

**Why?**

- Abstraction has a readability cost: the reader has to hold several pieces in their head and
  assemble them.
- The wrong abstraction makes change risky. Every caller now depends on its quirks.
- Naming an abstraction is hard, and the name is less accurate than the code it hides.
- Abstractions make dead code easy to leave behind.

When the third copy does appear, extract the smallest thing that removes the duplication, and keep
it next to its callers ([colocation](#prefer-code-colocation)).

This covers **every name**: constants, helper functions and types, and local variables and
aliases inside a function too. A name used once is an abstraction with one caller: the reader stops,
remembers what it holds, and puts it back together at the use. A function used twice is still below
the Rule of 3: write it out at both uses, or restructure so it's needed once.

```ts
// Avoid: `seen` only renames `input.colors`, and `colors` is passed on once
const seen = input.colors;
const colors = seen.map((value) => {
  const color = parseColor(value);
  if (!color) throw new Error(`Can't read the color "${value}".`);
  return { hex: formatHex(color), color, share: 1 / seen.length };
});
return formatSuggestion({ label: 'the colors you read from the image', colors });

// Prefer: the expression where it's used; nothing to remember on the way down
return formatSuggestion({
  label: 'the colors you read from the image',
  colors: input.colors.map((value, _, all) => {
    const color = parseColor(value);
    if (!color) throw new Error(`Can't read the color "${value}".`);
    return { hex: formatHex(color), color, share: 1 / all.length };
  }),
});
```

The reason a value is what it is goes in a comment at the use, not in a name.

Keep a name only when:

- it's used three or more times, a function calls itself, or it's part of a public API, or
- inlining would change what the code does: work repeated on every pass of a loop or callback,
  evaluation order (a timer started before the work it measures, a value read before it's
  changed), or TypeScript's narrowing. Say which in a comment. Write it as
  `// style-check keep: <reason>` on the line above, so `pnpm lint:style` reads it too.

Before you commit, check every new name, top-level and local: if it has one use (or it only
renames something), inline it.

**Related reads**

- https://kentcdodds.com/blog/aha-programming
- https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction

Changes to this file since that review:

```
---new_hunk---  (lines added or changed: 1-135)  (changed since the last review: 36-40, 48-50, 80, 90, 92-96, 107-123)
1: import assert from 'node:assert/strict';
2: import { readdirSync, readFileSync } from 'node:fs';
3: import { dirname, join } from 'node:path';
4: import { test } from 'node:test';
5: import { fileURLToPath } from 'node:url';
6: 
7: import { attributeRenames } from './codemods/renames.mjs';
8: 
9: // .design-sync/conventions.md is the README of the Claude Design artifact: the first thing the
10: // design agent reads. A deprecated name there ends up in hand-off code that breaks in rc.1.
11: function findDeprecatedUses({ conventions, apiReport, sources }) {
12:   // style-check keep: built once; inlined, the map would be rebuilt for every line.
13:   const notes = new Map(
14:     [
15:       ...sources.matchAll(
16:         /@deprecated ([^\n]+)\n(?:[^\n]*\n){0,4}?export (?:const|type|function|interface) (\w+)/g,
17:       ),
18:     ].map(([, note, name]) => [name, note.trim()]),
19:   );
20:   // style-check keep: built once; inlined, the list would be rebuilt for every line.
21:   const deprecatedExports = [
22:     ...apiReport.matchAll(
23:       /\/\/ @\w+ @deprecated[^\n]*\n(?:\/\/[^\n]*\n)*export (?:declare )?(?:const|type|function|interface|class) (\w+)/g,
24:     ),
25:   ].map(([, name]) => name);
26:   return conventions.split('\n').flatMap((line, index) => [
27:     ...deprecatedExports
28:       .filter((name) => new RegExp(`\\b${name}\\b`).test(line))
29:       .map(
30:         (name) =>
31:           `conventions.md:${index + 1}: ${name} is deprecated. ${notes.get(name) ?? 'See api/react.api.md.'}`,
32:       ),
33:     // Merged into one object so a rename shared by several components is reported once.
34:     ...Object.entries(Object.assign({}, ...Object.values(attributeRenames)))
35:       // A camelCase prop (borderRadius, asContents) can't be an English word in the prose, and
36:       // asContents takes no value, but a style object key (`borderRadius: …`) is CSS, not the prop.
37:       // `visual` can be prose, so it counts only before `=`.
38:       .filter(([old]) =>
39:         new RegExp(`\\b${old}${/[A-Z]/.test(old) ? '\\b(?!\\s*:)' : '\\s*='}`).test(line),
40:       )
41:       .map(
42:         ([old, replacement]) =>
43:           `conventions.md:${index + 1}: the ${old} prop is deprecated. Use ${replacement}.`,
44:       ),
45:     // The API report lists deprecated exports but not deprecated prop values, so the device words
46:     // are written out here. MAV-288 removes them, and this list, in rc.1.
47:     ...Object.entries({ mobile: 'base', tablet: 'md', desktop: 'lg', largeDesktop: 'xl' })
48:       // A quoted value (`below="desktop"`) or a key in a responsive object (`{ base: 1, tablet: 2 }`);
49:       // a device word in the prose is neither.
50:       .filter(([word]) => new RegExp(`["']${word}["']|[{,]\\s*${word}\\s*:`).test(line))
51:       .map(
52:         ([word, breakpoint]) =>
53:           `conventions.md:${index + 1}: the breakpoint "${word}" is deprecated. Use "${breakpoint}".`,
54:       ),
55:   ]);
56: }
57: 
58: // style-check keep: the repo root, joined in four paths below.
59: const root = join(dirname(fileURLToPath(import.meta.url)), '..');
60: // style-check keep: the real files, read once for the passing case and reused as the fixtures'
61: // API report and sources so each failing case changes only the text it tests.
62: const repo = {
63:   conventions: readFileSync(join(root, '.design-sync', 'conventions.md'), 'utf8'),
64:   apiReport: readFileSync(join(root, 'api', 'react.api.md'), 'utf8'),
65:   sources: readdirSync(join(root, 'packages', 'react', 'src'), { recursive: true })
66:     .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\./.test(file))
67:     .map((file) => readFileSync(join(root, 'packages', 'react', 'src', file), 'utf8'))
68:     .join('\n'),
69: };
70: 
71: test('conventions.md names no deprecated export, prop or breakpoint', () => {
72:   assert.deepEqual(findDeprecatedUses(repo), []);
73: });
74: 
75: test('a deprecated prop prints its line and its replacement', () => {
76:   assert.deepEqual(
77:     findDeprecatedUses({
78:       ...repo,
79:       conventions:
80:         'Intro\n`Button visual = "primary"`, `<Hide asContents>` and `Tag borderRadius="md"`',
81:     }),
82:     [
83:       'conventions.md:2: the visual prop is deprecated. Use variant.',
84:       'conventions.md:2: the borderRadius prop is deprecated. Use radius.',
85:       'conventions.md:2: the asContents prop is deprecated. Use contents.',
86:     ],
87:   );
88: });
89: 
90: test('the word "visual" in prose and a borderRadius style key are not props', () => {
91:   assert.deepEqual(
92:     findDeprecatedUses({
93:       ...repo,
94:       conventions:
95:         "A visual design, made visually.\n`style={{ borderRadius: 'var(--beckui--radii-md)' }}`",
96:     }),
97:     [],
98:   );
99: });
100: 
101: test('a deprecated export prints the note from its JSDoc', () => {
102:   assert.deepEqual(findDeprecatedUses({ ...repo, conventions: '`Field` + `FieldControl`' }), [
103:     'conventions.md:1: FieldControl is deprecated. Use `FieldInput`. Removed in 1.0.',
104:   ]);
105: });
106: 
107: test('a device-word breakpoint, quoted or as a responsive key, prints the token breakpoint to use', () => {
108:   assert.deepEqual(
109:     findDeprecatedUses({
110:       ...repo,
111:       conventions: [
112:         '`Hide below="desktop"`',
113:         "`Hide from='tablet'`",
114:         '`SimpleGrid columns={{ base: 1, largeDesktop: 4 }}`',
115:         'On a tablet: two columns. On mobile, one.',
116:       ].join('\n'),
117:     }),
118:     [
119:       'conventions.md:1: the breakpoint "desktop" is deprecated. Use "lg".',
120:       'conventions.md:2: the breakpoint "tablet" is deprecated. Use "md".',
121:       'conventions.md:3: the breakpoint "largeDesktop" is deprecated. Use "xl".',
122:     ],
123
```

Current code, lines 1-32:

```
1: import assert from 'node:assert/strict';
2: import { readdirSync, readFileSync } from 'node:fs';
3: import { dirname, join } from 'node:path';
4: import { test } from 'node:test';
5: import { fileURLToPath } from 'node:url';
6: 
7: import { attributeRenames } from './codemods/renames.mjs';
8: 
9: // .design-sync/conventions.md is the README of the Claude Design artifact: the first thing the
10: // design agent reads. A deprecated name there ends up in hand-off code that breaks in rc.1.
11: function findDeprecatedUses({ conventions, apiReport, sources }) {
12:   // style-check keep: built once; inlined, the map would be rebuilt for every line.
13:   const notes = new Map(
14:     [
15:       ...sources.matchAll(
16:         /@deprecated ([^\n]+)\n(?:[^\n]*\n){0,4}?export (?:const|type|function|interface) (\w+)/g,
17:       ),
18:     ].map(([, note, name]) => [name, note.trim()]),
19:   );
20:   // style-check keep: built once; inlined, the list would be rebuilt for every line.
21:   const deprecatedExports = [
22:     ...apiReport.matchAll(
23:       /\/\/ @\w+ @deprecated[^\n]*\n(?:\/\/[^\n]*\n)*export (?:declare )?(?:const|type|function|interface|class) (\w+)/g,
24:     ),
25:   ].map(([, name]) => name);
26:   return conventions.split('\n').flatMap((line, index) => [
27:     ...deprecatedExports
28:       .filter((name) => new RegExp(`\\b${name}\\b`).test(line))
29:       .map(
30:         (name) =>
31:           `conventions.md:${index + 1}: ${name} is deprecated. ${notes.get(name) ?? 'See api/react.api.md.'}`,
32:       ),
```

## T02  `scripts/check-conventions.test.mjs` line 20

Earlier comment: **Keep marker on single-use list gives an unaccepted reason**

`deprecatedExports` is read once (line 27). "Would be rebuilt for every line" is a performance argument, not a reason the guide accepts for keeping a single-use name. `docs/CODING-STYLE.md § Coding` (keep markers, hasty abstraction).

The author's last reply:

> Invalid. `deprecatedExports` is read inside the `conventions.split('\n').flatMap(…)` callback, so inlining it means the regex that scans the whole API report runs again for every line of conventions.md. CODING-STYLE § Avoid hasty abstraction accepts that as a keep reason: "inlining would change what the code does: work repeated on every pass of a loop or callback". The marker names that reason, so I'm leaving it as is.

The guide sections the reply cites, from base commit dbf114800702:

### From `docs/CODING-STYLE.md` § Avoid hasty abstraction

#### Avoid hasty abstraction

**Prefer** duplication over the wrong abstraction: duplication is far cheaper to undo. **Avoid**
abstracting until code repeats a third time
([Rule of 3](<https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming)>)). By the third
copy a real pattern has emerged, and you can name it accurately.

**Why?**

- Abstraction has a readability cost: the reader has to hold several pieces in their head and
  assemble them.
- The wrong abstraction makes change risky. Every caller now depends on its quirks.
- Naming an abstraction is hard, and the name is less accurate than the code it hides.
- Abstractions make dead code easy to leave behind.

When the third copy does appear, extract the smallest thing that removes the duplication, and keep
it next to its callers ([colocation](#prefer-code-colocation)).

This covers **every name**: constants, helper functions and types, and local variables and
aliases inside a function too. A name used once is an abstraction with one caller: the reader stops,
remembers what it holds, and puts it back together at the use. A function used twice is still below
the Rule of 3: write it out at both uses, or restructure so it's needed once.

```ts
// Avoid: `seen` only renames `input.colors`, and `colors` is passed on once
const seen = input.colors;
const colors = seen.map((value) => {
  const color = parseColor(value);
  if (!color) throw new Error(`Can't read the color "${value}".`);
  return { hex: formatHex(color), color, share: 1 / seen.length };
});
return formatSuggestion({ label: 'the colors you read from the image', colors });

// Prefer: the expression where it's used; nothing to remember on the way down
return formatSuggestion({
  label: 'the colors you read from the image',
  colors: input.colors.map((value, _, all) => {
    const color = parseColor(value);
    if (!color) throw new Error(`Can't read the color "${value}".`);
    return { hex: formatHex(color), color, share: 1 / all.length };
  }),
});
```

The reason a value is what it is goes in a comment at the use, not in a name.

Keep a name only when:

- it's used three or more times, a function calls itself, or it's part of a public API, or
- inlining would change what the code does: work repeated on every pass of a loop or callback,
  evaluation order (a timer started before the work it measures, a value read before it's
  changed), or TypeScript's narrowing. Say which in a comment. Write it as
  `// style-check keep: <reason>` on the line above, so `pnpm lint:style` reads it too.

Before you commit, check every new name, top-level and local: if it has one use (or it only
renames something), inline it.

**Related reads**

- https://kentcdodds.com/blog/aha-programming
- https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction

Changes to this file since that review:

```
---new_hunk---  (lines added or changed: 1-135)  (changed since the last review: 36-40, 48-50, 80, 90, 92-96, 107-123)
1: import assert from 'node:assert/strict';
2: import { readdirSync, readFileSync } from 'node:fs';
3: import { dirname, join } from 'node:path';
4: import { test } from 'node:test';
5: import { fileURLToPath } from 'node:url';
6: 
7: import { attributeRenames } from './codemods/renames.mjs';
8: 
9: // .design-sync/conventions.md is the README of the Claude Design artifact: the first thing the
10: // design agent reads. A deprecated name there ends up in hand-off code that breaks in rc.1.
11: function findDeprecatedUses({ conventions, apiReport, sources }) {
12:   // style-check keep: built once; inlined, the map would be rebuilt for every line.
13:   const notes = new Map(
14:     [
15:       ...sources.matchAll(
16:         /@deprecated ([^\n]+)\n(?:[^\n]*\n){0,4}?export (?:const|type|function|interface) (\w+)/g,
17:       ),
18:     ].map(([, note, name]) => [name, note.trim()]),
19:   );
20:   // style-check keep: built once; inlined, the list would be rebuilt for every line.
21:   const deprecatedExports = [
22:     ...apiReport.matchAll(
23:       /\/\/ @\w+ @deprecated[^\n]*\n(?:\/\/[^\n]*\n)*export (?:declare )?(?:const|type|function|interface|class) (\w+)/g,
24:     ),
25:   ].map(([, name]) => name);
26:   return conventions.split('\n').flatMap((line, index) => [
27:     ...deprecatedExports
28:       .filter((name) => new RegExp(`\\b${name}\\b`).test(line))
29:       .map(
30:         (name) =>
31:           `conventions.md:${index + 1}: ${name} is deprecated. ${notes.get(name) ?? 'See api/react.api.md.'}`,
32:       ),
33:     // Merged into one object so a rename shared by several components is reported once.
34:     ...Object.entries(Object.assign({}, ...Object.values(attributeRenames)))
35:       // A camelCase prop (borderRadius, asContents) can't be an English word in the prose, and
36:       // asContents takes no value, but a style object key (`borderRadius: …`) is CSS, not the prop.
37:       // `visual` can be prose, so it counts only before `=`.
38:       .filter(([old]) =>
39:         new RegExp(`\\b${old}${/[A-Z]/.test(old) ? '\\b(?!\\s*:)' : '\\s*='}`).test(line),
40:       )
41:       .map(
42:         ([old, replacement]) =>
43:           `conventions.md:${index + 1}: the ${old} prop is deprecated. Use ${replacement}.`,
44:       ),
45:     // The API report lists deprecated exports but not deprecated prop values, so the device words
46:     // are written out here. MAV-288 removes them, and this list, in rc.1.
47:     ...Object.entries({ mobile: 'base', tablet: 'md', desktop: 'lg', largeDesktop: 'xl' })
48:       // A quoted value (`below="desktop"`) or a key in a responsive object (`{ base: 1, tablet: 2 }`);
49:       // a device word in the prose is neither.
50:       .filter(([word]) => new RegExp(`["']${word}["']|[{,]\\s*${word}\\s*:`).test(line))
51:       .map(
52:         ([word, breakpoint]) =>
53:           `conventions.md:${index + 1}: the breakpoint "${word}" is deprecated. Use "${breakpoint}".`,
54:       ),
55:   ]);
56: }
57: 
58: // style-check keep: the repo root, joined in four paths below.
59: const root = join(dirname(fileURLToPath(import.meta.url)), '..');
60: // style-check keep: the real files, read once for the passing case and reused as the fixtures'
61: // API report and sources so each failing case changes only the text it tests.
62: const repo = {
63:   conventions: readFileSync(join(root, '.design-sync', 'conventions.md'), 'utf8'),
64:   apiReport: readFileSync(join(root, 'api', 'react.api.md'), 'utf8'),
65:   sources: readdirSync(join(root, 'packages', 'react', 'src'), { recursive: true })
66:     .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\./.test(file))
67:     .map((file) => readFileSync(join(root, 'packages', 'react', 'src', file), 'utf8'))
68:     .join('\n'),
69: };
70: 
71: test('conventions.md names no deprecated export, prop or breakpoint', () => {
72:   assert.deepEqual(findDeprecatedUses(repo), []);
73: });
74: 
75: test('a deprecated prop prints its line and its replacement', () => {
76:   assert.deepEqual(
77:     findDeprecatedUses({
78:       ...repo,
79:       conventions:
80:         'Intro\n`Button visual = "primary"`, `<Hide asContents>` and `Tag borderRadius="md"`',
81:     }),
82:     [
83:       'conventions.md:2: the visual prop is deprecated. Use variant.',
84:       'conventions.md:2: the borderRadius prop is deprecated. Use radius.',
85:       'conventions.md:2: the asContents prop is deprecated. Use contents.',
86:     ],
87:   );
88: });
89: 
90: test('the word "visual" in prose and a borderRadius style key are not props', () => {
91:   assert.deepEqual(
92:     findDeprecatedUses({
93:       ...repo,
94:       conventions:
95:         "A visual design, made visually.\n`style={{ borderRadius: 'var(--beckui--radii-md)' }}`",
96:     }),
97:     [],
98:   );
99: });
100: 
101: test('a deprecated export prints the note from its JSDoc', () => {
102:   assert.deepEqual(findDeprecatedUses({ ...repo, conventions: '`Field` + `FieldControl`' }), [
103:     'conventions.md:1: FieldControl is deprecated. Use `FieldInput`. Removed in 1.0.',
104:   ]);
105: });
106: 
107: test('a device-word breakpoint, quoted or as a responsive key, prints the token breakpoint to use', () => {
108:   assert.deepEqual(
109:     findDeprecatedUses({
110:       ...repo,
111:       conventions: [
112:         '`Hide below="desktop"`',
113:         "`Hide from='tablet'`",
114:         '`SimpleGrid columns={{ base: 1, largeDesktop: 4 }}`',
115:         'On a tablet: two columns. On mobile, one.',
116:       ].join('\n'),
117:     }),
118:     [
119:       'conventions.md:1: the breakpoint "desktop" is deprecated. Use "lg".',
120:       'conventions.md:2: the breakpoint "tablet" is deprecated. Use "md".',
121:       'conventions.md:3: the breakpoint "largeDesktop" is deprecated. Use "xl".',
122:     ],
123
```

Current code, lines 1-40:

```
1: import assert from 'node:assert/strict';
2: import { readdirSync, readFileSync } from 'node:fs';
3: import { dirname, join } from 'node:path';
4: import { test } from 'node:test';
5: import { fileURLToPath } from 'node:url';
6: 
7: import { attributeRenames } from './codemods/renames.mjs';
8: 
9: // .design-sync/conventions.md is the README of the Claude Design artifact: the first thing the
10: // design agent reads. A deprecated name there ends up in hand-off code that breaks in rc.1.
11: function findDeprecatedUses({ conventions, apiReport, sources }) {
12:   // style-check keep: built once; inlined, the map would be rebuilt for every line.
13:   const notes = new Map(
14:     [
15:       ...sources.matchAll(
16:         /@deprecated ([^\n]+)\n(?:[^\n]*\n){0,4}?export (?:const|type|function|interface) (\w+)/g,
17:       ),
18:     ].map(([, note, name]) => [name, note.trim()]),
19:   );
20:   // style-check keep: built once; inlined, the list would be rebuilt for every line.
21:   const deprecatedExports = [
22:     ...apiReport.matchAll(
23:       /\/\/ @\w+ @deprecated[^\n]*\n(?:\/\/[^\n]*\n)*export (?:declare )?(?:const|type|function|interface|class) (\w+)/g,
24:     ),
25:   ].map(([, name]) => name);
26:   return conventions.split('\n').flatMap((line, index) => [
27:     ...deprecatedExports
28:       .filter((name) => new RegExp(`\\b${name}\\b`).test(line))
29:       .map(
30:         (name) =>
31:           `conventions.md:${index + 1}: ${name} is deprecated. ${notes.get(name) ?? 'See api/react.api.md.'}`,
32:       ),
33:     // Merged into one object so a rename shared by several components is reported once.
34:     ...Object.entries(Object.assign({}, ...Object.values(attributeRenames)))
35:       // A camelCase prop (borderRadius, asContents) can't be an English word in the prose, and
36:       // asContents takes no value, but a style object key (`borderRadius: …`) is CSS, not the prop.
37:       // `visual` can be prose, so it counts only before `=`.
38:       .filter(([old]) =>
39:         new RegExp(`\\b${old}${/[A-Z]/.test(old) ? '\\b(?!\\s*:)' : '\\s*='}`).test(line),
40:       )
```
