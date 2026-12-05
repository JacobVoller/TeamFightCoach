/**
 * Ternaries must break before `?` and before `:`:
 *
 *   cond
 *     ? a
 *     : b
 *
 * Single-line `cond ? a : b` is an error. Consequent may share the `?` line;
 * alternate may share the `:` line.
 */
"use strict";

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require ternary `?` and `:` on their own indented lines after the test / consequent"
    },
    fixable: "whitespace",
    schema: [],
    messages: {
      ownLines: "Put ternary `?` and `:` on their own indented lines."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();

    /** Leading whitespace of the line where `node` starts (not code before the node). */
    function lineIndent(node) {
      const lineStart = sourceCode.getIndexFromLoc({
        line: node.loc.start.line,
        column: 0
      });
      const prefix = sourceCode.text.slice(lineStart, node.range[0]);
      const m = /^[ \t]*/.exec(prefix);
      return m ? m[0] : "";
    }

    return {
      ConditionalExpression(node) {
        const q = sourceCode.getTokenAfter(node.test, (t) => t.value === "?");
        const c = sourceCode.getTokenAfter(node.consequent, (t) => t.value === ":");
        if (!q || !c) return;

        const qBad = q.loc.start.line === node.test.loc.end.line;
        const cBad = c.loc.start.line === node.consequent.loc.end.line;
        if (!qBad && !cBad) return;

        const indent = lineIndent(node);
        context.report({
          node,
          messageId: "ownLines",
          fix(fixer) {
            // Rewrite only this ternary's tokens so nested/parent fixes do not fight.
            // Child ConditionalExpressions keep their own text (may still be single-line;
            // a later pass / nested report fixes them).
            const testText = sourceCode.getText(node.test);
            const consText = sourceCode.getText(node.consequent);
            const altText = sourceCode.getText(node.alternate);
            const shaped =
              `${testText}\n${indent}  ? ${consText}\n${indent}  : ${altText}`;
            return fixer.replaceText(node, shaped);
          }
        });
      }
    };
  }
};
