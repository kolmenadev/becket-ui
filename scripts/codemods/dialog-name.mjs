export const parser = 'tsx';

// The AST is only read. The attribute goes into the source text at the line and column where the
// element's name ends, which hold under any line ending, and recast would reprint the element.
// style-check keep: jscodeshift calls every transform as (file, api, options)
export default function transformer(file, api, options = {}) {
  const j = api.jscodeshift;
  const root = j(file.source);
  // Local JSX name → the Becket export it was imported as, so `import { Dialog as D }` still matches.
  const imported = new Map();
  root
    .find(j.ImportDeclaration)
    // --relative also matches relative imports, so Becket's own stories and tests can be migrated.
    .filter(
      ({ node }) =>
        String(node.source.value) === '@becket-ui/react' ||
        (Boolean(options.relative) && String(node.source.value).startsWith('.')),
    )
    .forEach(({ node }) => {
      for (const specifier of node.specifiers ?? []) {
        if (specifier.type === 'ImportSpecifier') {
          imported.set(specifier.local.name, specifier.imported.name);
        }
      }
    });

  const insertions = [];
  root.find(j.JSXElement).forEach((path) => {
    const opening = path.node.openingElement;
    if (opening.name.type !== 'JSXIdentifier') return;
    const component = imported.get(opening.name.name);
    if (component !== 'Dialog' && component !== 'Drawer') return;
    if (
      opening.attributes.some(
        (attribute) =>
          attribute.type === 'JSXAttribute' &&
          ['title', 'aria-label', 'aria-labelledby', 'titleFromChild'].includes(
            String(attribute.name.name),
          ),
      )
    ) {
      return;
    }
    const { line, column } = opening.name.loc.end;
    // Spread props may carry the name, so the type check, not the codemod, decides.
    if (opening.attributes.some((attribute) => attribute.type === 'JSXSpreadAttribute')) {
      api.report(
        `line ${line}: <${opening.name.name}> spreads its props; check that they pass title, aria-label or aria-labelledby.`,
      );
      return;
    }
    if (
      j(path)
        .find(j.JSXOpeningElement)
        .some((title) => {
          if (
            title.node.name.type !== 'JSXIdentifier' ||
            imported.get(title.node.name.name) !== `${component}Title`
          ) {
            return false;
          }
          // A title inside a nested Dialog or Drawer names that one, not this one.
          let ancestor = title.parent.parent;
          while (
            !['Dialog', 'Drawer'].includes(
              imported.get(ancestor.node.openingElement?.name?.name) ?? '',
            )
          ) {
            ancestor = ancestor.parent;
          }
          return ancestor === path;
        })
    ) {
      insertions.push({ line, column });
      return;
    }
    api.report(
      `line ${line}: <${opening.name.name}> has no accessible name. Pass title, aria-label or aria-labelledby, or render a ${component}Title.`,
    );
  });

  if (insertions.length === 0) return file.source;
  // split('\n') keeps a CRLF file's '\r' at the end of each line, so columns and line endings hold.
  return insertions
    .toSorted((first, second) => second.line - first.line || second.column - first.column)
    .reduce((lines, { line, column }) => {
      const text = lines[line - 1];
      return lines.with(line - 1, `${text.slice(0, column)} titleFromChild${text.slice(column)}`);
    }, file.source.split('\n'))
    .join('\n');
}
