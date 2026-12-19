// Rows written by hand are markup: an array of objects that exists only to be looped over in JSX
// hides them from the reader.
export default {
  id: 'static-rows',
  guide: 'CODING-STYLE § Prefer to write static rows out',
  check: ({ ts, checker, source, inScope, report }) => {
    // `(x)`, `x as T`, `x satisfies T` and `x!` hold the same value as `x`.
    const unwrap = (node) => {
      let inner = node;
      while (
        ts.isParenthesizedExpression(inner) ||
        ts.isAsExpression(inner) ||
        ts.isSatisfiesExpression(inner) ||
        ts.isNonNullExpression(inner)
      )
        inner = inner.expression;
      return inner;
    };
    const isJSX = (expression) => {
      const node = unwrap(expression);
      if (ts.isConditionalExpression(node)) return isJSX(node.whenTrue) || isJSX(node.whenFalse);
      if (ts.isBinaryExpression(node)) return isJSX(node.left) || isJSX(node.right);
      return ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node);
    };
    // A `return` inside a nested function isn't the callback's own.
    const returnsJSX = (node) =>
      ts.isReturnStatement(node)
        ? node.expression !== undefined && isJSX(node.expression)
        : !ts.isFunctionLike(node) && (ts.forEachChild(node, returnsJSX) ?? false);
    return {
      visit(node) {
        // Scoped by the method's line, like no-mutation: the annotation and keep marker sit there.
        if (
          !ts.isCallExpression(node) ||
          !ts.isPropertyAccessExpression(node.expression) ||
          node.expression.name.text !== 'map' ||
          !inScope(node.expression.name)
        )
          return;
        const [callback] = node.arguments;
        if (
          !callback ||
          !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) ||
          !(ts.isBlock(callback.body) ? returnsJSX(callback.body) : isJSX(callback.body))
        )
          return;
        let rows = unwrap(node.expression.expression);
        if (ts.isIdentifier(rows)) {
          const symbol = checker.getSymbolAtLocation(rows);
          const declaration = symbol?.valueDeclaration;
          if (
            !declaration?.initializer ||
            !ts.isVariableDeclaration(declaration) ||
            !(ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.Const) ||
            ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Export
          )
            return;
          // A list other code reads or exports is data. `typeof rows` in a type isn't a read, and a
          // read inside this loop (`index < rows.length - 1`) goes away with the loop.
          const isReadElsewhere = (child) => {
            if (child === node || ts.isTypeNode(child)) return false;
            if (ts.isIdentifier(child) && child !== declaration.name && child.text === symbol.name)
              return (
                (ts.isShorthandPropertyAssignment(child.parent)
                  ? checker.getShorthandAssignmentValueSymbol(child.parent)
                  : ts.isExportSpecifier(child.parent)
                    ? checker.getExportSpecifierLocalTargetSymbol(child.parent)
                    : checker.getSymbolAtLocation(child)) === symbol
              );
            return ts.forEachChild(child, isReadElsewhere) ?? false;
          };
          if (isReadElsewhere(source)) return;
          rows = unwrap(declaration.initializer);
        }
        if (
          ts.isArrayLiteralExpression(rows) &&
          rows.elements.length > 0 &&
          rows.elements.every((row) => ts.isObjectLiteralExpression(unwrap(row)))
        )
          report({
            node: node.expression.name,
            level: 'prefer',
            message:
              '.map() over a hand-written array of objects; write each row out, and extract a component at the third copy',
          });
      },
    };
  },
};
