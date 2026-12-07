import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// TypeScript 7's package doesn't expose the compiler API; this one does (same fallback as packages/cli).
import ts from '@typescript/typescript6';

const statuses = ['beta', 'stable', 'deprecated'];
const runtimes = ['none', 'optional', 'enhanced', 'required'];

// style-check keep: calls itself, to see through `as`, `satisfies` and parentheses.
function unwrap(node) {
  return ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)
    ? unwrap(node.expression)
    : node;
}

// style-check keep: calls itself, to visit every node below the one it is given.
function callsClientHook(node) {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    ['useState', 'useEffect', 'useLayoutEffect', 'useContext', 'useReducer'].includes(node.expression.text)
  )
    return true;
  return ts.forEachChild(node, callsClientHook) ?? false;
}

export function checkStoryTags(dir) {
  const problems = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.stories.tsx')).toSorted()) {
    const stories = ts.createSourceFile(file, readFileSync(join(dir, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    // The meta is what the file exports as default, directly or through `const meta`. Only its own `tags` count:
    // story-level tags and `args.tags` are other properties, and comments are not nodes.
    const exported = unwrap(stories.statements.find(ts.isExportAssignment)?.expression ?? stories);
    const meta = unwrap(
      ts.isIdentifier(exported)
        ? (stories.statements
            .filter(ts.isVariableStatement)
            .flatMap((statement) => [...statement.declarationList.declarations])
            .find((declaration) => declaration.name.getText(stories) === exported.text)?.initializer ?? exported)
        : exported,
    );
    const tagsProperty = ts.isObjectLiteralExpression(meta)
      ? meta.properties.find((property) => ts.isPropertyAssignment(property) && property.name.getText(stories) === 'tags')
      : undefined;
    const [status, runtime] = ['status:', 'runtime:'].map((prefix) =>
      (tagsProperty && ts.isArrayLiteralExpression(unwrap(tagsProperty.initializer))
        ? unwrap(tagsProperty.initializer).elements.filter(ts.isStringLiteralLike).map((element) => element.text)
        : []
      ).filter((tag) => tag.startsWith(prefix)),
    );
    if (status.length !== 1) problems.push(`${file}: needs exactly one status: tag, found ${status.length}`);
    else if (!statuses.includes(status[0].slice(7))) problems.push(`${file}: unknown tag ${status[0]} (use ${statuses.join(', ')})`);
    if (runtime.length !== 1) problems.push(`${file}: needs exactly one runtime: tag, found ${runtime.length}`);
    else if (!runtimes.includes(runtime[0].slice(8))) problems.push(`${file}: unknown tag ${runtime[0]} (use ${runtimes.join(', ')})`);
    const source = join(dir, file.replace('.stories.tsx', '.tsx'));
    if (runtime.length !== 1 || !existsSync(source)) continue;
    const component = ts.createSourceFile(source, readFileSync(source, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    // Either quote style: the directive is a string-literal statement, not text.
    const hasClientCode =
      component.statements.some(
        (statement) => ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression) && statement.expression.text === 'use client',
      ) || callsClientHook(component);
    // none means it renders and works with no JS at all; every other tier ships client code.
    if (runtime[0] === 'runtime:none' && hasClientCode)
      problems.push(`${file}: runtime:none, but ${file.replace('.stories.tsx', '.tsx')} has 'use client' or a client hook`);
    if (runtime[0] !== 'runtime:none' && !hasClientCode)
      problems.push(`${file}: ${runtime[0]}, but ${file.replace('.stories.tsx', '.tsx')} ships no client code; use runtime:none`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkStoryTags(join(import.meta.dirname, '../packages/react/src/components'));
  if (process.argv.includes('--json')) console.log(JSON.stringify({ problems }, null, 2));
  else for (const problem of problems) console.error(problem);
  process.exit(problems.length ? 1 : 0);
}
