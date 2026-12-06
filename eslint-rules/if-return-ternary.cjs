/**
 * Rewrite:
 *
 *   if (cond)
 *     return A;
 *   return B;
 *
 * into:
 *
 *   return (cond)
 *     ? A
 *     : B;
 *
 * Also handles if/else where both branches are a single return.
 */
"use strict";

/** @param {import("estree").Node | null | undefined} node */
function unwrapBlockReturn(node) {
  if (!node)
    return null;

  if (node.type === "ReturnStatement")
    return node;

  if (node.type === "BlockStatement" && node.body.length === 1 && node.body[0].type === "ReturnStatement")
    return node.body[0];

  return null;
}

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer `return (cond) ? a : b` over consecutive if/return + return pairs"
    },
    fixable: "code",
    schema: [],
    messages: {
      preferTernary:
        "Use `return (cond) ? … : …` instead of consecutive if/return returns."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();

    return {
      IfStatement(node) {
        const consequentReturn = unwrapBlockReturn(node.consequent);
        if (!consequentReturn || !consequentReturn.argument)
          return;

        let alternateReturn = null;
        let replaceNode = node;

        if (node.alternate) {
          alternateReturn = unwrapBlockReturn(node.alternate);
          if (!alternateReturn || !alternateReturn.argument)
            return;
        } else {
          // if (cond) return A;  followed by return B;
          const parent = node.parent;
          if (!parent || parent.type !== "BlockStatement")
            return;

          const idx = parent.body.indexOf(node);
          if (idx < 0 || idx >= parent.body.length - 1)
            return;

          const next = parent.body[idx + 1];
          if (!next || next.type !== "ReturnStatement" || !next.argument)
            return;

          alternateReturn = next;
          replaceNode = {
            range: [node.range[0], next.range[1]],
            loc: { start: node.loc.start, end: next.loc.end }
          };
        }

        const testText = sourceCode.getText(node.test);
        const needsParen = node.test.type !== "Identifier"
          && node.test.type !== "Literal"
          && node.test.type !== "MemberExpression"
          && node.test.type !== "CallExpression";
        // Always paren per project style preference from the plan.
        const testOut = `(${testText})`;
        const a = sourceCode.getText(consequentReturn.argument);
        const b = sourceCode.getText(alternateReturn.argument);
        const lineStart = sourceCode.getIndexFromLoc({
          line: node.loc.start.line,
          column: 0
        });
        const prefix = sourceCode.text.slice(lineStart, node.range[0]);
        const m = /^[ \t]*/.exec(prefix);
        const indent = m
          ? m[0]
          : "";
        const replacement = `return ${needsParen || true
          ? testOut
          : testText}\n${indent}  ? ${a}\n${indent}  : ${b};`;

        context.report({
          node: node,
          messageId: "preferTernary",
          fix(fixer) {
            if (node.alternate)
              return fixer.replaceText(node, replacement);

            return fixer.replaceTextRange(replaceNode.range, replacement);
          }
        });
      }
    };
  }
};
