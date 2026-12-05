/**
 * One-line `if (cond) continue;` (no else) must be:
 *
 *   if (cond)
 *     continue;
 *
 *   <blank line>
 */
"use strict";

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require `continue` in an else-less one-statement `if` to sit on its own indented line, with a blank line after"
    },
    fixable: "whitespace",
    schema: [],
    messages: {
      ownLine:
        "Put `continue` on the next indented line after `if` (no else), with a blank line after."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();

    function lineIndent(node) {
      const lineStart = sourceCode.getIndexFromLoc({
        line: node.loc.start.line,
        column: 0
      });
      return sourceCode.text.slice(lineStart, node.range[0]);
    }

    function hasBlankLineAfter(node) {
      const after = sourceCode.text.slice(node.range[1]);
      return /^\r?\n[ \t]*\r?\n/.test(after);
    }

    return {
      IfStatement(node) {
        if (node.alternate) return;
        if (node.consequent.type !== "ContinueStatement") return;

        const ifTok = sourceCode.getFirstToken(node);
        const contTok = sourceCode.getFirstToken(node.consequent);
        if (!ifTok || !contTok) return;

        const sameLine = ifTok.loc.start.line === contTok.loc.start.line;
        const blankOk = hasBlankLineAfter(node.consequent);
        if (!sameLine && blankOk) return;

        context.report({
          node: node.consequent,
          messageId: "ownLine",
          fix(fixer) {
            const indent = lineIndent(node);
            const bodyIndent = `${indent}  `;
            const testText = sourceCode.getText(node.test);
            const contText = sourceCode.getText(node.consequent);
            const shaped = `if (${testText})\n${bodyIndent}${contText}`;

            // Ensure exactly one blank line after the continue statement.
            const afterStart = node.range[1];
            let afterEnd = afterStart;
            const after = sourceCode.text.slice(afterStart);
            const m = /^([ \t]*\r?\n)*/.exec(after);
            if (m) afterEnd = afterStart + m[0].length;

            return fixer.replaceTextRange(
              [node.range[0], afterEnd],
              `${shaped}\n\n`
            );
          }
        });
      }
    };
  }
};
