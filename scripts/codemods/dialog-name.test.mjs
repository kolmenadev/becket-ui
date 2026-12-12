import assert from 'node:assert/strict';
import { test } from 'node:test';

import jscodeshift from 'jscodeshift';

import transformer from './dialog-name.mjs';

function transform(source, options) {
  const reports = [];
  return {
    output: transformer(
      { path: 'fixture.tsx', source },
      { jscodeshift: jscodeshift.withParser('tsx'), report: (message) => reports.push(message) },
      options,
    ),
    reports,
  };
}

for (const pair of [
  {
    name: 'a Dialog and a Drawer named by their title part',
    before: `import { Dialog, DialogTitle, Drawer, DrawerHeader, DrawerTitle } from '@becket-ui/react';
export const A = () => (
  <>
    <Dialog open>
      <DialogTitle>Delete</DialogTitle>
    </Dialog>
    <Drawer
      open
      placement="start"
    >
      <DrawerHeader>
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerHeader>
    </Drawer>
  </>
);
`,
    after: `import { Dialog, DialogTitle, Drawer, DrawerHeader, DrawerTitle } from '@becket-ui/react';
export const A = () => (
  <>
    <Dialog titleFromChild open>
      <DialogTitle>Delete</DialogTitle>
    </Dialog>
    <Drawer titleFromChild
      open
      placement="start"
    >
      <DrawerHeader>
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerHeader>
    </Drawer>
  </>
);
`,
  },
  {
    name: 'aliased imports',
    before: `import { Dialog as D, DialogTitle as T } from '@becket-ui/react';
export const A = () => <D open><T>Delete</T></D>;
`,
    after: `import { Dialog as D, DialogTitle as T } from '@becket-ui/react';
export const A = () => <D titleFromChild open><T>Delete</T></D>;
`,
  },
  {
    name: 'two dialogs on one line',
    before: `import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = () => <><Dialog><DialogTitle>A</DialogTitle></Dialog><Dialog><DialogTitle>B</DialogTitle></Dialog></>;
`,
    after: `import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = () => <><Dialog titleFromChild><DialogTitle>A</DialogTitle></Dialog><Dialog titleFromChild><DialogTitle>B</DialogTitle></Dialog></>;
`,
  },
  {
    name: 'dialogs that already have a name',
    before: `import { Dialog, DialogTitle, Drawer } from '@becket-ui/react';
export const A = () => (
  <>
    <Dialog title="Delete">Body</Dialog>
    <Dialog aria-label="Delete">Body</Dialog>
    <Drawer aria-labelledby="heading">Body</Drawer>
    <Dialog titleFromChild><DialogTitle>Delete</DialogTitle></Dialog>
  </>
);
`,
    after: `import { Dialog, DialogTitle, Drawer } from '@becket-ui/react';
export const A = () => (
  <>
    <Dialog title="Delete">Body</Dialog>
    <Dialog aria-label="Delete">Body</Dialog>
    <Drawer aria-labelledby="heading">Body</Drawer>
    <Dialog titleFromChild><DialogTitle>Delete</DialogTitle></Dialog>
  </>
);
`,
  },
  {
    name: 'a Dialog from another library',
    before: `import { Dialog, DialogTitle } from 'other-ui';
export const A = () => <Dialog><DialogTitle>Delete</DialogTitle></Dialog>;
`,
    after: `import { Dialog, DialogTitle } from 'other-ui';
export const A = () => <Dialog><DialogTitle>Delete</DialogTitle></Dialog>;
`,
  },
]) {
  test(pair.name, () => {
    const { output, reports } = transform(pair.before);
    assert.equal(output, pair.after);
    assert.deepEqual(reports, []);
  });
}

test('a dialog with no name source is reported, not changed', () => {
  const source = `import { Dialog, DrawerTitle, Drawer } from '@becket-ui/react';
export const A = () => (
  <>
    <Dialog open>Body</Dialog>
    <Drawer open>
      <p>Body</p>
    </Drawer>
  </>
);
`;
  const { output, reports } = transform(source);
  assert.equal(output, source);
  assert.deepEqual(reports, [
    'line 4: <Dialog> has no accessible name. Pass title, aria-label or aria-labelledby, or render a DialogTitle.',
    'line 5: <Drawer> has no accessible name. Pass title, aria-label or aria-labelledby, or render a DrawerTitle.',
  ]);
});

test('a DrawerTitle does not name a Dialog', () => {
  const source = `import { Dialog, DrawerTitle } from '@becket-ui/react';
export const A = () => <Dialog><DrawerTitle>Wrong part</DrawerTitle></Dialog>;
`;
  const { output, reports } = transform(source);
  assert.equal(output, source);
  assert.equal(reports.length, 1);
});

test('a title inside a nested Dialog names only that one', () => {
  const { output, reports } = transform(`import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = () => (
  <Dialog>
    <Dialog><DialogTitle>Inner</DialogTitle></Dialog>
  </Dialog>
);
`);
  assert.equal(
    output,
    `import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = () => (
  <Dialog>
    <Dialog titleFromChild><DialogTitle>Inner</DialogTitle></Dialog>
  </Dialog>
);
`,
  );
  assert.deepEqual(reports, [
    'line 3: <Dialog> has no accessible name. Pass title, aria-label or aria-labelledby, or render a DialogTitle.',
  ]);
});

test('spread props are reported, not changed', () => {
  const source = `import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = (props) => <Dialog {...props}><DialogTitle>Delete</DialogTitle></Dialog>;
`;
  const { output, reports } = transform(source);
  assert.equal(output, source);
  assert.deepEqual(reports, [
    'line 2: <Dialog> spreads its props; check that they pass title, aria-label or aria-labelledby.',
  ]);
});

test('relative imports only with --relative', () => {
  const source = `import { Dialog, DialogTitle } from './Dialog';
export const A = () => <Dialog><DialogTitle>Delete</DialogTitle></Dialog>;
`;
  assert.equal(transform(source).output, source);
  assert.equal(
    transform(source, { relative: true }).output,
    `import { Dialog, DialogTitle } from './Dialog';
export const A = () => <Dialog titleFromChild><DialogTitle>Delete</DialogTitle></Dialog>;
`,
  );
});

test('CRLF line endings are kept', () => {
  const { output } = transform(
    "import { Dialog, DialogTitle } from '@becket-ui/react';\r\nexport const A = () => (\r\n  <Dialog>\r\n    <DialogTitle>Delete</DialogTitle>\r\n  </Dialog>\r\n);\r\n",
  );
  assert.equal(
    output,
    "import { Dialog, DialogTitle } from '@becket-ui/react';\r\nexport const A = () => (\r\n  <Dialog titleFromChild>\r\n    <DialogTitle>Delete</DialogTitle>\r\n  </Dialog>\r\n);\r\n",
  );
});

test('tab-indented source gets the prop after the name, not inside it', () => {
  const { output } = transform(
    "import { Dialog as D, DialogTitle } from '@becket-ui/react';\nexport const A = () => (\n\t\t<D open>\n\t\t\t<DialogTitle>Delete</DialogTitle>\n\t\t</D>\n);\n",
  );
  assert.equal(
    output,
    "import { Dialog as D, DialogTitle } from '@becket-ui/react';\nexport const A = () => (\n\t\t<D titleFromChild open>\n\t\t\t<DialogTitle>Delete</DialogTitle>\n\t\t</D>\n);\n",
  );
});

test('tabs and CRLF together', () => {
  const { output } = transform(
    "import { Dialog, DialogTitle } from '@becket-ui/react';\r\nexport const A = () => (\r\n\t<Dialog>\r\n\t\t<DialogTitle>Delete</DialogTitle>\r\n\t</Dialog>\r\n);\r\n",
  );
  assert.equal(
    output,
    "import { Dialog, DialogTitle } from '@becket-ui/react';\r\nexport const A = () => (\r\n\t<Dialog titleFromChild>\r\n\t\t<DialogTitle>Delete</DialogTitle>\r\n\t</Dialog>\r\n);\r\n",
  );
});

test('a namespace import gets the prop, or a report when it has no name', () => {
  const { output, reports } = transform(`import * as B from '@becket-ui/react';
export const A = () => (
  <>
    <B.Dialog open>
      <B.DialogTitle>Delete</B.DialogTitle>
    </B.Dialog>
    <B.Drawer open>Body</B.Drawer>
  </>
);
`);
  assert.equal(
    output,
    `import * as B from '@becket-ui/react';
export const A = () => (
  <>
    <B.Dialog titleFromChild open>
      <B.DialogTitle>Delete</B.DialogTitle>
    </B.Dialog>
    <B.Drawer open>Body</B.Drawer>
  </>
);
`,
  );
  assert.deepEqual(reports, [
    'line 7: <B.Drawer> has no accessible name. Pass title, aria-label or aria-labelledby, or render a DrawerTitle.',
  ]);
});

test('a local that shadows the import is not Becket', () => {
  const source = `import { Dialog, DialogTitle } from '@becket-ui/react';
export const A = ({ Dialog }) => <Dialog open>Body</Dialog>;
export const B = ({ DialogTitle }) => (
  <Dialog open>
    <DialogTitle>Not Becket's title</DialogTitle>
  </Dialog>
);
`;
  const { output, reports } = transform(source);
  assert.equal(output, source);
  assert.deepEqual(reports, [
    'line 4: <Dialog> has no accessible name. Pass title, aria-label or aria-labelledby, or render a DialogTitle.',
  ]);
});

test('a tab inside the line counts as one column, only leading tabs expand', () => {
  for (const [before, after] of [
    ['const A = () => \t<Dialog>', 'const A = () => \t<Dialog titleFromChild>'],
    ['\tconst A = () => \t<Dialog>', '\tconst A = () => \t<Dialog titleFromChild>'],
    ['const A=\t()=>\t\t<Dialog>', 'const A=\t()=>\t\t<Dialog titleFromChild>'],
  ]) {
    const { output } = transform(
      `import { Dialog, DialogTitle } from '@becket-ui/react';\n${before}<DialogTitle>T</DialogTitle></Dialog>;\n`,
    );
    assert.equal(
      output,
      `import { Dialog, DialogTitle } from '@becket-ui/react';\n${after}<DialogTitle>T</DialogTitle></Dialog>;\n`,
    );
  }
});

for (const [name, before, after] of [
  ['a space then a tab', ' \t<Dialog>', ' \t<Dialog titleFromChild>'],
  ['a no-break space then a tab', '\u00a0\t<Dialog>', '\u00a0\t<Dialog titleFromChild>'],
  ['a tab, a space and a tab', '\t \t<Dialog>', '\t \t<Dialog titleFromChild>'],
  [
    'an inline no-break space',
    'const A = () =>\u00a0<Dialog>',
    'const A = () =>\u00a0<Dialog titleFromChild>',
  ],
]) {
  test(`${name} before the element keeps the prop after its name`, () => {
    const { output } = transform(
      `import { Dialog, DialogTitle } from '@becket-ui/react';\n${before}<DialogTitle>T</DialogTitle></Dialog>;\n`,
    );
    assert.equal(
      output,
      `import { Dialog, DialogTitle } from '@becket-ui/react';\n${after}<DialogTitle>T</DialogTitle></Dialog>;\n`,
    );
  });
}
