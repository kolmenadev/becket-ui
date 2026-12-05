// Names used once, aliases, and helpers below the Rule of 3.
export default {
  id: 'hasty-abstraction',
  guide: 'CODING-STYLE § Avoid hasty abstraction',
  // The same function copied into three files is the guide's third copy: report it once as a
  // helper to extract, instead of "used once; inline it" in every file.
  finishAll({ copies }) {
    for (const entries of copies?.values() ?? []) {
      const files = [...new Set(entries.map((entry) => entry.file))].toSorted();
      if (files.length < 3) {
        for (const { report, node, message } of entries)
          if (message) report({ node, level: 'must', message });
        continue;
      }
      const [first] = entries.toSorted((a, b) => a.file.localeCompare(b.file));
      first.report({
        node: first.node,
        level: 'must',
        message: `${first.name}: the same function is defined in ${files.length} files (${files.slice(0, 3).join(', ')}${files.length > 3 ? `, and ${files.length - 3} more` : ''}); that is the third copy the guide extracts, so keep one in a shared place and import it`,
      });
    }
  },
  check: ({ ts, checker, source, file, inScope, lineOf, isStorybook, shared, report }) => {
    // Every function in scope by its text, whatever its uses, so copies in other files add up.
    shared.copies ??= new Map();
    // Every named declaration in scope that the guide counts as an abstraction, with its uses.
    const declarations = [];
    const references = new Map();
    return {
      visit(node) {
        if (
          ((ts.isVariableDeclaration(node) &&
            ts.isIdentifier(node.name) &&
            // Loop and catch variables aren't abstractions.
            !ts.isCatchClause(node.parent) &&
            !ts.isForOfStatement(node.parent.parent) &&
            !ts.isForInStatement(node.parent.parent) &&
            !ts.isForStatement(node.parent.parent)) ||
            (ts.isFunctionDeclaration(node) && node.name) ||
            ts.isTypeAliasDeclaration(node) ||
            ts.isInterfaceDeclaration(node) ||
            (ts.isClassDeclaration(node) && node.name)) &&
          inScope(node) &&
          !(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export) &&
          // A `declare` only types something that exists at runtime; there's no value to inline.
          !(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Ambient) &&
          !(
            ts.isVariableDeclaration(node) &&
            node.parent.parent.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword)
          )
        )
          declarations.push(node);

        if (ts.isIdentifier(node)) {
          const symbol = ts.isShorthandPropertyAssignment(node.parent)
            ? checker.getShorthandAssignmentValueSymbol(node.parent)
            : checker.getSymbolAtLocation(node);
          // `{ color }` both names a property and uses the variable.
          if (
            symbol &&
            !(node.parent.name === node && !ts.isShorthandPropertyAssignment(node.parent))
          )
            references.set(symbol, [...(references.get(symbol) ?? []), node]);
        }
      },

      finish() {
        for (const declaration of declarations) {
          const symbol = checker.getSymbolAtLocation(declaration.name);
          const uses = (references.get(symbol) ?? []).filter(
            (use) => !(use.pos >= declaration.pos && use.end <= declaration.end),
          );
          // Recursion and `export { name }` are reasons to keep a name.
          if ((references.get(symbol) ?? []).length > uses.length) continue;
          if (uses.some((use) => ts.isExportSpecifier(use.parent))) continue;
          const name = declaration.name.text;
          const initializer = declaration.initializer;
          if (uses.length === 0) {
            report({ node: declaration, level: 'must', message: `${name}: declared, never used` });
            continue;
          }
          // CSF: Storybook's own convention names the default export `meta` and the story type `Story`.
          if (isStorybook && /\.stories\.[cm]?[jt]sx?$/.test(file) && ['meta', 'Story'].includes(name))
            continue;
          if (
            initializer &&
            (ts.isIdentifier(initializer) ||
              (ts.isPropertyAccessExpression(initializer) &&
                /^[\w$.?]+$/.test(initializer.getText(source)))) &&
            uses.length <= 2
          ) {
            report({
              node: declaration,
              level: 'must',
              message: `${name}: alias of \`${initializer.getText(source)}\`, used ${uses.length}×; write \`${initializer.getText(source)}\` where it's used`,
            });
            continue;
          }
          const isFunction =
            ts.isFunctionDeclaration(declaration) ||
            (initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)));
          let message;
          if (
            uses.length === 2 &&
            (isFunction ||
              ts.isTypeAliasDeclaration(declaration) ||
              ts.isInterfaceDeclaration(declaration) ||
              ts.isClassDeclaration(declaration))
          )
            message = `${name}: helper used 2× (lines ${uses.map(lineOf).join(', ')}); the guide abstracts at the third copy, so write it out at each use or restructure so it's needed once`;
          else if (uses.length === 1) {
            // Inlining into a loop or callback re-runs the work; flag it so the fix checks for that.
            // A loop's header runs once; only its body (and a callback's body) repeats.
            let [child, node] = [uses[0], uses[0].parent];
            let crossesBoundary = false;
            while (node && !(declaration.pos >= node.pos && declaration.end <= node.end)) {
              if (
                ts.isFunctionLike(node) ||
                (ts.isIterationStatement(node, false) && child === node.statement)
              )
                crossesBoundary = true;
              [child, node] = [node, node.parent];
            }
            message = `${name}: used once (line ${lineOf(uses[0])}); inline it${crossesBoundary ? ' (the use is inside a loop or callback: keep it only if inlining would repeat real work, and say so in a comment)' : ''}`;
          }
          if (!isFunction) {
            if (message) report({ node: declaration, level: 'must', message });
            continue;
          }
          const body = declaration.getText(source).replace(/\s+/g, ' ');
          shared.copies.set(body, [
            ...(shared.copies.get(body) ?? []),
            { file, name, node: declaration, report, message },
          ]);
        }
      },
    };
  },
};
