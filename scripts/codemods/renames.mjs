// style-check keep: inlined, the table would be rebuilt for every JSX element
const attributeRenames = {
  Button: { visual: 'variant', borderRadius: 'radius' },
  Tag: { visual: 'variant', borderRadius: 'radius' },
  Badge: { visual: 'variant', borderRadius: 'radius' },
  Card: { visual: 'variant' },
  Link: { visual: 'variant' },
  Hide: { asContents: 'contents' },
};

export const parser = 'tsx';

// The AST is only read. Edits go into the source text by offset, because recast reprints a whole
// JSX element whose attribute value changed and reflows its text children.
// style-check keep: jscodeshift calls every transform as (file, api, options)
export default function transformer(file, api, options = {}) {
  const j = api.jscodeshift;
  const root = j(file.source);
  // Local JSX name → the Becket export it was imported as, so `import { Button as B }` still matches.
  const imported = new Map();
  const edits = [];

  root
    .find(j.ImportDeclaration)
    // --relative also matches relative imports, so Becket's own stories and tests can be migrated.
    .filter(
      ({ node }) =>
        String(node.source.value) === '@becket-ui/react' ||
        (Boolean(options.relative) && String(node.source.value).startsWith('.')),
    )
    .forEach(({ node }) => {
      const specifiers = node.specifiers ?? [];
      specifiers.forEach((specifier, index) => {
        if (specifier.type !== 'ImportSpecifier') return;
        imported.set(specifier.local.name, specifier.imported.name);
        if (specifier.imported.name !== 'FieldControl') return;
        const isAliased = specifier.local.name !== 'FieldControl';
        imported.set(specifier.local.name, isAliased ? 'FieldInput' : 'FieldControl');
        if (
          isAliased ||
          !specifiers.some(
            (other) => other.type === 'ImportSpecifier' && other.imported.name === 'FieldInput',
          )
        ) {
          edits.push({
            start: specifier.imported.start,
            end: specifier.imported.end,
            text: 'FieldInput',
          });
          return;
        }
        // The import already has FieldInput, so this specifier and its comma go.
        edits.push(
          index < specifiers.length - 1
            ? { start: specifier.start, end: specifiers[index + 1].start, text: '' }
            : { start: specifiers[index - 1].end, end: specifier.end, text: '' },
        );
      });
    });

  if (imported.get('FieldControl') === 'FieldControl') {
    // style-check keep: inlined, it would be looked up again for every identifier
    const programScope = root.find(j.Program).paths()[0].scope;
    root.find(j.JSXIdentifier, { name: 'FieldControl' }).forEach((path) => {
      // A parameter or local of the same name in an inner scope is not the import.
      if (path.scope?.lookup('FieldControl') !== programScope) return;
      edits.push({ start: path.node.start, end: path.node.end, text: 'FieldInput' });
    });
    // Every other reference bound to the import: `typeof`, aliases, object values, re-exports.
    // Shorthand nodes share one range for key and value, so each range is edited once.
    const editedStarts = new Set();
    root.find(j.Identifier, { name: 'FieldControl' }).forEach((path) => {
      const { node, parent } = path;
      // ast-types counts JSXIdentifier as an Identifier; those are renamed above.
      if (node.type !== 'Identifier' || editedStarts.has(node.start)) return;
      if (parent.node.type === 'ImportSpecifier') return;
      if (path.scope?.lookup('FieldControl') !== programScope) return;
      // A non-shorthand property key is a name, not a reference to the import.
      if (
        ['ObjectProperty', 'Property', 'ClassProperty', 'TSPropertySignature'].includes(
          parent.node.type,
        ) &&
        parent.node.key === node &&
        !parent.node.computed &&
        !parent.node.shorthand
      ) {
        return;
      }
      if (
        ['MemberExpression', 'OptionalMemberExpression'].includes(parent.node.type) &&
        parent.node.property === node &&
        !parent.node.computed
      ) {
        return;
      }
      editedStarts.add(node.start);
      // A shorthand property or re-export keeps its public name and points it at FieldInput.
      if (
        parent.node.shorthand ||
        (parent.node.type === 'ExportSpecifier' && parent.node.exported.start === node.start)
      ) {
        edits.push({
          start: node.start,
          end: node.end,
          text:
            parent.node.type === 'ExportSpecifier'
              ? 'FieldInput as FieldControl'
              : 'FieldControl: FieldInput',
        });
        return;
      }
      edits.push({ start: node.start, end: node.end, text: 'FieldInput' });
    });
  }

  root.find(j.JSXOpeningElement).forEach(({ node }) => {
    if (node.name.type !== 'JSXIdentifier') return;
    const name = imported.get(node.name.name);
    if (!name) return;
    // Icon and every glyph (`SearchIcon`, `CloseIcon`…) take IconProps.
    const renames = name.endsWith('Icon') ? { label: 'aria-label' } : attributeRenames[name];
    if (!renames) return;
    // style-check keep: inlined, it would be recomputed for every attribute
    const attributeNames = new Set(
      node.attributes.flatMap((attribute) =>
        attribute.type === 'JSXAttribute' ? [String(attribute.name.name)] : [],
      ),
    );
    node.attributes.forEach((attribute, index) => {
      if (attribute.type !== 'JSXAttribute') return;
      const next = renames[String(attribute.name.name)];
      if (!next) return;
      // The new name already wins at runtime, so the old attribute is dead code and goes, with the
      // space before it.
      edits.push(
        attributeNames.has(next)
          ? {
              start: index > 0 ? node.attributes[index - 1].end : node.name.end,
              end: attribute.end,
              text: '',
            }
          : { start: attribute.name.start, end: attribute.name.end, text: next },
      );
    });
  });

  return edits
    .toSorted((first, second) => second.start - first.start)
    .reduce(
      (source, edit) => source.slice(0, edit.start) + edit.text + source.slice(edit.end),
      file.source,
    );
}
