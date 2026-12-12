import tsx from 'jscodeshift/parser/tsx.js';

export const parser = 'tsx';

// The AST is only read. The attribute goes into the source text at the offset where the element's
// name ends, because recast would reprint the element.
// style-check keep: jscodeshift calls every transform as (file, api, options)
export default function transformer(file, api, options = {}) {
  const j = api.jscodeshift;
  // Babel directly, not `j(file.source)`: recast parses a copy with indentation tabs expanded and
  // line endings normalized, so its offsets and columns don't point into the file as written.
  const root = j(tsx().parse(file.source));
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
    const { line } = opening.name.loc.end;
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
      insertions.push(opening.name.end);
      return;
    }
    api.report(
      `line ${line}: <${j(opening.name).toSource()}> has no accessible name. Pass title, aria-label or aria-labelledby, or render a ${component}Title.`,
    );
  });

  // Last offset first, so the earlier offsets still point at the same characters.
  return insertions
    .toSorted((first, second) => second - first)
    .reduce(
      (source, offset) => `${source.slice(0, offset)} titleFromChild${source.slice(offset)}`,
      file.source,
    );
}
