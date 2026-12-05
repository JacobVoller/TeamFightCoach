/**
 * Braced `if` / `else if` / `else` chains must be separated by a blank line
 * from the statements above and below:
 *
 *   prev;
 *
 *   if (cond) {
 *     ...
 *   } else if (other) {
 *     ...
 *   }
 *
 *   next;
 *
 * Braceless `if (cond) stmt;` is ignored. Else-if arms are not padded
 * individually — only the whole chain is.
 */
"use strict";

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require a blank line above and below braced if / else-if / else chains"
    },
    fixable: "whitespace",
    schema: [],
    messages: {
      blankAbove: "Expected a blank line above this braced `if`.",
      blankBelow: "Expected a blank line below this braced `if` / `else` chain."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();

    function isElseIf(node) {
      return (
        node.parent
        && node.parent.type === "IfStatement"
        && node.parent.alternate === node
      );
    }

    function hasBracedConsequent(node) {
      return node.consequent && node.consequent.type === "BlockStatement";
    }

    /** True when there is at least one blank line in `text`. */
    function hasBlankLine(text) {
      return /\n[ \t]*\r?\n/.test(text);
    }

    /**
     * Collapse leading/trailing whitespace between two token edges to exactly
     * one blank line (two newlines), keeping the indentation of the following line.
     */
    function blankGap(beforeEnd, afterStart, afterIndent) {
      return `\n\n${afterIndent}`;
    }

    function indentOfToken(token) {
      const lineStart = sourceCode.getIndexFromLoc({
        line: token.loc.start.line,
        column: 0
      });
      const prefix = sourceCode.text.slice(lineStart, token.range[0]);
      const m = /^[ \t]*/.exec(prefix);
      return m ? m[0] : "";
    }

    return {
      IfStatement(node) {
        if (isElseIf(node)) return;
        if (!hasBracedConsequent(node)) return;

        const first = sourceCode.getFirstToken(node);
        const last = sourceCode.getLastToken(node);
        if (!first || !last) return;

        const prev = sourceCode.getTokenBefore(first, { includeComments: true });
        const next = sourceCode.getTokenAfter(last, { includeComments: true });

        if (prev) {
          const between = sourceCode.text.slice(prev.range[1], first.range[0]);
          if (!hasBlankLine(between)) {
            context.report({
              node: first,
              messageId: "blankAbove",
              fix(fixer) {
                return fixer.replaceTextRange(
                  [prev.range[1], first.range[0]],
                  blankGap(prev.range[1], first.range[0], indentOfToken(first))
                );
              }
            });
          }
        }

        if (next) {
          const between = sourceCode.text.slice(last.range[1], next.range[0]);
          if (!hasBlankLine(between)) {
            context.report({
              node: last,
              messageId: "blankBelow",
              fix(fixer) {
                return fixer.replaceTextRange(
                  [last.range[1], next.range[0]],
                  blankGap(last.range[1], next.range[0], indentOfToken(next))
                );
              }
            });
          }
        }
      }
    };
  }
};
