// Every comment is read on every pass through the file, so one that only documents costs each
// reader. JSDoc on a published package's exported API and prop types ships in the .d.ts, and a
// block of only type tags (`@type`, `@typedef`…) types JS; `@example` and other tags still document.
export default {
  id: 'no-documentation-comments',
  guide: 'CODING-STYLE § Avoid documentation comments',
  check: ({ ts, source, isPublicAPI, comments, report }) => ({
    finish() {
      for (const { comment, line, pos, end } of comments)
        if (
          comment.startsWith('/**') &&
          !(
            /^\/\*\*[\s*]*@/.test(comment) &&
            comment
              .replace(/^\/\*\*|\*\/$/g, '')
              .split('\n')
              .map((text) => text.replace(/^\s*\*?\s*/, '').trim())
              .filter(Boolean)
              .every((text) =>
                /^@(type|typedef|satisfies|template|import|callback|param|returns?|property|this|enum|overload)\b/.test(
                  text,
                ),
              )
          ) &&
          !(
            isPublicAPI &&
            [
              source.statements.find((statement) => statement.pos <= pos && end <= statement.end),
            ].some(
              (statement) =>
                statement &&
                (ts.isTypeAliasDeclaration(statement) ||
                  ts.isInterfaceDeclaration(statement) ||
                  statement.modifiers?.some(
                    (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
                  )),
            )
          )
        )
          report({
            line,
            level: 'prefer',
            message: 'documentation comment; delete it, or keep only the why the code can’t say',
          });
    },
  }),
};
