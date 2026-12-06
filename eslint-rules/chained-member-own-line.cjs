/**
 * Member / call chains of depth ≥ 2 must break before each continuing `.`:
 *
 *   String(stage)
 *     .split("-")
 *     .map((x) => parseInt(x, 10));
 */
"use strict";

/**
 * Walk to the root of a MemberExpression / CallExpression chain and collect
 * every `.` token that continues the chain (depth ≥ 1 beyond the root).
 * @param {import("estree").Node} node
 * @param {import("eslint").SourceCode} sourceCode
 */
function chainDotTokens(node, sourceCode) {
  /** @type {import("eslint").AST.Token[]} */
  const dots = [];
  let cur = node;
  while (cur) {
    if (cur.type === "CallExpression") {
      cur = cur.callee;
      continue;
    }
    if (cur.type === "MemberExpression" && !cur.computed) {
      const dot = sourceCode.getTokenBefore(cur.property, (t) => t.value === ".");
      if (dot)
        dots.push(dot);
      cur = cur.object;
      continue;
    }
    break;
  }
  return dots.reverse();
}

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require each continuing `.` in a member/call chain (depth ≥ 2) on its own indented line"
    },
    fixable: "whitespace",
    schema: [],
    messages: {
      ownLine: "Put each continuing `.` in a chain on its own indented line."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();
    const reported = new WeakSet();

    function check(node) {
      const dots = chainDotTokens(node, sourceCode);
      if (dots.length < 2)
        return;

      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        if (reported.has(dot))
          continue;

        const prevEnd = i === 0
          ? (function () {
            // Root expression ends just before the first `.`
            const before = sourceCode.getTokenBefore(dot);
            return before
              ? before.loc.end.line
              : dot.loc.start.line;
          })()
          : dots[i - 1].loc.start.line;

        // Also compare to end of previous link when first dot shares the root line.
        const prevToken = sourceCode.getTokenBefore(dot);
        const prevLine = prevToken
          ? prevToken.loc.end.line
          : prevEnd;

        if (dot.loc.start.line === prevLine) {
          reported.add(dot);
          const indentNode = node;
          const lineStart = sourceCode.getIndexFromLoc({
            line: indentNode.loc.start.line,
            column: 0
          });
          const prefix = sourceCode.text.slice(lineStart, indentNode.range[0]);
          const m = /^[ \t]*/.exec(prefix);
          const baseIndent = m
            ? m[0]
            : "";
          const insert = `\n${baseIndent}  `;
          context.report({
            node: dot,
            messageId: "ownLine",
            fix(fixer) {
              return fixer.insertTextBefore(dot, insert);
            }
          });
        }
      }
    }

    return {
      CallExpression(node) {
        if (node.parent && (node.parent.type === "MemberExpression" || node.parent.type === "CallExpression"))
          return;

        check(node);
      },
      MemberExpression(node) {
        if (node.parent && (node.parent.type === "MemberExpression" || (node.parent.type === "CallExpression" && node.parent.callee === node)))
          return;

        check(node);
      }
    };
  }
};
