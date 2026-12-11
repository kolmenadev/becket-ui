import { EOL } from 'node:os';

// style-check keep: inlined, the table would be rebuilt for every JSX element; exported so
// scripts/check-conventions.test.mjs checks the Claude Design guide against the same renames.
export const attributeRenames = {
  Button: { visual: 'variant', borderRadius: 'radius', withGradient: 'gradient' },
  Tag: { visual: 'variant', borderRadius: 'radius', withGradient: 'gradient' },
  Badge: { visual: 'variant', borderRadius: 'radius', withGradient: 'gradient' },
  Heading: { withGradient: 'gradient' },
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
    // Shorthand nodes share one range for key and value, so each range is edited once.
    const editedStarts = new Set();
    // ast-types counts JSXIdentifier as an Identifier, so JSX tags and every other reference bound
    // to the import (`typeof`, aliases, object values, re-exports) go through one check.
    root.find(j.Identifier, { name: 'FieldControl' }).forEach((path) => {
      const { node, parent } = path;
      if (editedStarts.has(node.start) || parent.node.type === 'ImportSpecifier') return;
      // A parameter or local of the same name in an inner scope is not the import.
      if (path.scope?.lookup('FieldControl') !== programScope) return;
      // Name positions, which never refer to a binding: any non-computed `key` (properties,
      // methods, signatures), any non-computed `property` (JS and JSX members), the right of a
      // qualified type name, an attribute name, a label, and a re-export's outer name.
      if (
        (parent.node.key === node && !parent.node.computed && !parent.node.shorthand) ||
        (parent.node.property === node && !parent.node.computed) ||
        (parent.node.type === 'TSQualifiedName' && parent.node.right === node) ||
        (parent.node.type === 'JSXAttribute' && parent.node.name === node) ||
        parent.node.label === node ||
        (parent.node.type === 'ExportSpecifier' &&
          parent.node.exported === node &&
          parent.node.local.start !== node.start)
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

  // Recast parses using the host's line endings. Preserve the original text when splicing.
  let adjustment = 0;
  // style-check keep: inlining would scan the whole source again for every edit boundary.
  const lineStarts = [...file.source.matchAll(/\r?\n/g)].map((match) => {
    adjustment += match[0].length - EOL.length;
    return { offset: match.index + match[0].length - adjustment, adjustment };
  });
  return edits
    .toSorted((first, second) => second.start - first.start)
    .reduce((source, edit) => {
      const [start, end] = [edit.start, edit.end].map(
        (offset) =>
          offset + (lineStarts.findLast((line) => line.offset <= offset)?.adjustment ?? 0),
      );
      return source.slice(0, start) + edit.text + source.slice(end);
    }, file.source);
}
