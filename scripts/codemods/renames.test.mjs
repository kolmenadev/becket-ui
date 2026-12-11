import assert from 'node:assert/strict';
import { test } from 'node:test';

import jscodeshift from 'jscodeshift';

import transformer from './renames.mjs';

function transform(source, options) {
  return transformer(
    { path: 'fixture.tsx', source },
    { jscodeshift: jscodeshift.withParser('tsx') },
    options,
  );
}

for (const pair of [
  {
    name: 'visual and borderRadius on Button, Tag and Badge',
    before: `import { Badge, Button, Tag } from '@becket-ui/react';
export const A = () => (
  <>
    <Button visual="primary" borderRadius="full">Save</Button>
    <Tag visual="success" borderRadius="sm">Active</Tag>
    <Badge visual={tone}>New</Badge>
  </>
);
`,
    after: `import { Badge, Button, Tag } from '@becket-ui/react';
export const A = () => (
  <>
    <Button variant="primary" radius="full">Save</Button>
    <Tag variant="success" radius="sm">Active</Tag>
    <Badge variant={tone}>New</Badge>
  </>
);
`,
  },
  {
    name: 'visual on Card and Link, and borderRadius left alone where it is not renamed',
    before: `import { Box, Card, Link } from '@becket-ui/react';
export const A = () => (
  <Card visual="elevated">
    <Link visual="muted" href="/">Home</Link>
    <Box borderRadius="md" />
  </Card>
);
`,
    after: `import { Box, Card, Link } from '@becket-ui/react';
export const A = () => (
  <Card variant="elevated">
    <Link variant="muted" href="/">Home</Link>
    <Box borderRadius="md" />
  </Card>
);
`,
  },
  {
    name: 'an aliased import',
    before: `import { Button as B } from '@becket-ui/react';
export const A = () => <B visual="secondary">Go</B>;
`,
    after: `import { Button as B } from '@becket-ui/react';
export const A = () => <B variant="secondary">Go</B>;
`,
  },
  {
    name: 'Icon and glyph label to aria-label',
    before: `import { Icon, SearchIcon } from '@becket-ui/react';
export const A = () => (
  <>
    <Icon label="Favorite"><svg /></Icon>
    <SearchIcon label="Search" />
  </>
);
`,
    after: `import { Icon, SearchIcon } from '@becket-ui/react';
export const A = () => (
  <>
    <Icon aria-label="Favorite"><svg /></Icon>
    <SearchIcon aria-label="Search" />
  </>
);
`,
  },
  {
    name: 'Hide asContents to contents',
    before: `import { Hide } from '@becket-ui/react';
export const A = () => <Hide below="lg" asContents={false}>Menu</Hide>;
`,
    after: `import { Hide } from '@becket-ui/react';
export const A = () => <Hide below="lg" contents={false}>Menu</Hide>;
`,
  },
  {
    name: 'FieldControl to FieldInput in the import and the JSX',
    before: `import { Field, FieldControl, FieldLabel } from '@becket-ui/react';
export const A = () => (
  <Field>
    <FieldLabel>Name</FieldLabel>
    <FieldControl placeholder="Ada"></FieldControl>
  </Field>
);
`,
    after: `import { Field, FieldInput, FieldLabel } from '@becket-ui/react';
export const A = () => (
  <Field>
    <FieldLabel>Name</FieldLabel>
    <FieldInput placeholder="Ada"></FieldInput>
  </Field>
);
`,
  },
  {
    name: 'an aliased FieldControl keeps its local name',
    before: `import { FieldControl as Input } from '@becket-ui/react';
export const A = () => <Input />;
`,
    after: `import { FieldInput as Input } from '@becket-ui/react';
export const A = () => <Input />;
`,
  },
  {
    name: 'every non-JSX reference to an unaliased FieldControl',
    before: `import type { ComponentProps } from 'react';
import { FieldControl } from '@becket-ui/react';
type Props = ComponentProps<typeof FieldControl>;
type Same = typeof FieldControl;
const Control = FieldControl;
const parts = { FieldControl, Other: FieldControl };
export { FieldControl };
export { FieldControl as Input };
`,
    after: `import type { ComponentProps } from 'react';
import { FieldInput } from '@becket-ui/react';
type Props = ComponentProps<typeof FieldInput>;
type Same = typeof FieldInput;
const Control = FieldInput;
const parts = { FieldControl: FieldInput, Other: FieldInput };
export { FieldInput as FieldControl };
export { FieldInput as Input };
`,
  },
  {
    name: 'a FieldControl name that is not the import stays',
    before: `import { FieldControl } from '@becket-ui/react';
const labels = { FieldControl: 'x' };
labels.FieldControl;
function render(FieldControl) {
  return <FieldControl>{FieldControl}</FieldControl>;
}
export const A = () => <FieldControl />;
`,
    after: `import { FieldInput } from '@becket-ui/react';
const labels = { FieldControl: 'x' };
labels.FieldControl;
function render(FieldControl) {
  return <FieldControl>{FieldControl}</FieldControl>;
}
export const A = () => <FieldInput />;
`,
  },
  {
    name: 'FieldControl in a JSX member or attribute name stays',
    before: `import { FieldControl } from '@becket-ui/react';
export const A = () => (
  <Form.FieldControl FieldControl="x">
    <FieldControl />
  </Form.FieldControl>
);
`,
    after: `import { FieldInput } from '@becket-ui/react';
export const A = () => (
  <Form.FieldControl FieldControl="x">
    <FieldInput />
  </Form.FieldControl>
);
`,
  },
  {
    name: 'FieldControl as a method, signature, qualified or exported name stays',
    before: `import { FieldControl } from '@becket-ui/react';
import { Other } from './other';
const api = { FieldControl() {} };
class Store {
  FieldControl() {}
}
interface Shape {
  FieldControl(): void;
}
type Qualified = typeof Form.FieldControl;
export { Other as FieldControl };
const Control = FieldControl;
`,
    after: `import { FieldInput } from '@becket-ui/react';
import { Other } from './other';
const api = { FieldControl() {} };
class Store {
  FieldControl() {}
}
interface Shape {
  FieldControl(): void;
}
type Qualified = typeof Form.FieldControl;
export { Other as FieldControl };
const Control = FieldInput;
`,
  },
  {
    name: 'FieldControl is dropped from an import that already has FieldInput',
    before: `import { FieldControl, FieldInput } from '@becket-ui/react';
import { Field, FieldControl as Old } from '@becket-ui/react';
export const A = () => <FieldControl />;
`,
    after: `import { FieldInput } from '@becket-ui/react';
import { Field, FieldInput as Old } from '@becket-ui/react';
export const A = () => <FieldInput />;
`,
  },
  {
    name: 'the old name is dropped when the new one is already set',
    before: `import { Button } from '@becket-ui/react';
export const A = () => <Button variant="primary" visual="outline">Go</Button>;
`,
    after: `import { Button } from '@becket-ui/react';
export const A = () => <Button variant="primary">Go</Button>;
`,
  },
  {
    name: 'withGradient on Button, Tag, Badge and Heading',
    before: `import { Badge, Button, Heading, Tag } from '@becket-ui/react';
export const A = () => (
  <>
    <Button withGradient>Save</Button>
    <Tag withGradient={isNew}>New</Tag>
    <Badge withGradient gradient>Beta</Badge>
    <Heading withGradient>Title</Heading>
  </>
);
`,
    after: `import { Badge, Button, Heading, Tag } from '@becket-ui/react';
export const A = () => (
  <>
    <Button gradient>Save</Button>
    <Tag gradient={isNew}>New</Tag>
    <Badge gradient>Beta</Badge>
    <Heading gradient>Title</Heading>
  </>
);
`,
  },
  {
    name: 'components from other libraries',
    before: `import { Button } from 'other-ui';
export const A = () => <Button visual="primary" />;
`,
    after: `import { Button } from 'other-ui';
export const A = () => <Button visual="primary" />;
`,
  },
]) {
  test(pair.name, () => {
    assert.equal(transform(pair.before), pair.after);
  });
}

test('relative imports change only with --relative', () => {
  const source = `import { Button } from './Button';
export const A = () => <Button visual="primary" />;
`;
  assert.equal(transform(source), source);
  assert.equal(
    transform(source, { relative: true }),
    `import { Button } from './Button';
export const A = () => <Button variant="primary" />;
`,
  );
});

test('preserves mixed line endings while editing JSX after CRLF', () => {
  assert.equal(
    transform(
      'import { Button } from "@becket-ui/react";\r\n\nconst save = <Button visual="primary" />;\r\n',
    ),
    'import { Button } from "@becket-ui/react";\r\n\nconst save = <Button variant="primary" />;\r\n',
  );
});
