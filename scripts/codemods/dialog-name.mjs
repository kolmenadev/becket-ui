export const parser = 'tsx';

// The AST is only read. The attribute goes into the source text on the line where the element's
// name ends, because recast would reprint the element.
// style-check keep: jscodeshift calls every transform as (file, api, options)
export default function transformer(file, api, options = {}) {
  const j = api.jscodeshift;
  const root = j(file.source);
  // Local JSX name → the Becket export it was imported as, so `import { Dialog as D }` still matches.
  const imported = new Map();
  // `import * as B`: `<B.Dialog>` is Becket's Dialog.
  const namespaces = new Set();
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
        if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name);
      }
    });
  // style-check keep: inlined, it would be looked up again for every JSX element.
  const programScope = root.find(j.Program).paths()[0].scope;
  // style-check keep: used for the element, its title parts and the nesting check. Returns the Becket
  // export a JSX name refers to, or undefined for another component or a local that shadows the import.
  const resolve = (path, name) => {
    const local = name?.type === 'JSXMemberExpression' ? name.object.name : name?.name;
    if (typeof local !== 'string' || path.scope?.lookup(local) !== programScope) return undefined;
    if (name.type === 'JSXIdentifier') return imported.get(local);
    if (name.type === 'JSXMemberExpression' && namespaces.has(local)) return name.property.name;
    return undefined;
  };

  const insertions = [];
  root.find(j.JSXElement).forEach((path) => {
    const opening = path.node.openingElement;
    const component = resolve(path, opening.name);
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
        `line ${line}: <${j(opening.name).toSource()}> spreads its props; check that they pass title, aria-label or aria-labelledby.`,
      );
      return;
    }
    if (
      j(path)
        .find(j.JSXOpeningElement)
        .some((title) => {
          if (resolve(title, title.node.name) !== `${component}Title`) return false;
          // A title inside a nested Dialog or Drawer names that one, not this one.
          let ancestor = title.parent.parent;
          while (
            !['Dialog', 'Drawer'].includes(
              resolve(ancestor, ancestor.node.openingElement?.name) ?? '',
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
      `line ${line}: <${j(opening.name).toSource()}> has no accessible name. Pass title, aria-label or aria-labelledby, or render a ${component}Title.`,
    );
  });

  if (insertions.length === 0) return file.source;
  // split('\n') keeps a CRLF file's '\r' at the end of each line, so line endings hold.
  return insertions
    .toSorted((first, second) => second.line - first.line || second.column - first.column)
    .reduce((lines, { line, column }) => {
      const text = lines[line - 1];
      // recast parses a copy whose leading indentation has tabs expanded to 4-column stops (a tab
      // later in the line stays one column), so its column is walked back to an index in the line.
      // style-check keep: inlined, the indentation would be matched again for every character.
      const indent = text.match(/^[ \t]*/)[0].length;
      let index = 0;
      for (let expanded = 0; expanded < column && index < text.length; index++) {
        expanded =
          index < indent && text[index] === '\t'
            ? (Math.floor(expanded / 4) + 1) * 4
            : expanded + 1;
      }
      return lines.with(line - 1, `${text.slice(0, index)} titleFromChild${text.slice(index)}`);
    }, file.source.split('\n'))
    .join('\n');
}
