/**
 * Braceless `if` / `else` bodies must sit on their own indented line:
 *
 *   if (cond)
 *     stmt;
 *
 *   <blank line>
 *
 * Also splits a same-line prefix so the `if` starts its own line (except
 * `else if`, which keeps `else` ahead of `if`):
 *
 *   let x = i; if (x < 0) x = 0;   →
 *   let x = i;
 *   if (x < 0)
 *     x = 0;
 *
 *   for (…) if (cond) return;   →
 *   for (…)
 *     if (cond)
 *       return;
 *
 * No blank line before `}` or `else`.
 */
"use strict";

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require braceless `if` / `else` bodies (and the `if` keyword) on their own indented lines"
    },
    fixable: "whitespace",
    schema: [],
    messages: {
      ownLine:
        "Put braceless `if` / `else` on its own line with the body on the next indented line."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();

    /** Indent of the source line containing `index` (leading whitespace). */
    function lineIndentAt(index) {
      const loc = sourceCode.getLocFromIndex(index);
      const lineStart = sourceCode.getIndexFromLoc({ line: loc.line, column: 0 });
      const m = /^[ \t]*/.exec(sourceCode.text.slice(lineStart));
      return m ? m[0] : "";
    }

    function lineStartAt(index) {
      const loc = sourceCode.getLocFromIndex(index);
      return sourceCode.getIndexFromLoc({ line: loc.line, column: 0 });
    }

    function hasBlankLineAfter(node) {
      return /^\r?\n[ \t]*\r?\n/.test(sourceCode.text.slice(node.range[1]));
    }

    function isBraceless(stmt) {
      return !!stmt && stmt.type !== "BlockStatement";
    }

    function firstTok(node) {
      return sourceCode.getFirstToken(node);
    }

    function chainTip(node) {
      let cur = node;
      while (cur.type === "IfStatement" && cur.alternate) {
        if (cur.alternate.type === "IfStatement") {
          cur = cur.alternate;
          continue;
        }
        return cur.alternate;
      }
      return cur.consequent;
    }

    /**
     * @param {import("eslint").AST.Token} kwTok `if` or `else` token
     * @param {import("estree").Node} body braceless body
     * @param {string} headText `if (test)` or `else`
     * @param {boolean} isChainTip whether blank-after applies here
     */
    function check(kwTok, body, headText, isChainTip) {
      const bodyTok = firstTok(body);
      if (!kwTok || !bodyTok) return;

      const lineStart = lineStartAt(kwTok.range[0]);
      const lineIndent = lineIndentAt(kwTok.range[0]);
      const beforeKw = sourceCode.text.slice(lineStart, kwTok.range[0]);
      const elsePrefix = /^([ \t]*)else[ \t]*$/.exec(beforeKw);
      const onlyWsPrefix = /^[ \t]*$/.test(beforeKw);
      // `else if` keeps else on the same line; any other same-line code must move.
      const ifNeedsOwnLine = !onlyWsPrefix && !elsePrefix;
      const bodyNeedsOwnLine = kwTok.loc.start.line === bodyTok.loc.start.line;

      const nextAfterBody = sourceCode.getTokenAfter(body);
      const beforeElse = nextAfterBody && nextAfterBody.value === "else";
      const nextAfterTip = isChainTip ? sourceCode.getTokenAfter(body) : null;
      const beforeCloseBrace = nextAfterTip && nextAfterTip.value === "}";
      const blankOk = !isChainTip || beforeElse || beforeCloseBrace || hasBlankLineAfter(body);

      if (!ifNeedsOwnLine && !bodyNeedsOwnLine && blankOk) return;

      let ifIndent = lineIndent;
      const priorTrim = beforeKw.replace(/[ \t]+$/g, "");
      // Sibling after `;` keeps line indent; body of `for` / `{` / etc. steps in.
      if (ifNeedsOwnLine) {
        ifIndent = /;$/.test(priorTrim)
          ? lineIndent
          : `${lineIndent}  `;
      } else if (elsePrefix) {
        ifIndent = elsePrefix[1];
      }

      const bodyIndent = `${ifIndent}  `;
      const opensOneLineBlock = ifNeedsOwnLine && /\{$/.test(priorTrim);

      context.report({
        node: body,
        messageId: "ownLine",
        fix(fixer) {
          const bodyText = sourceCode.getText(body);
          let shaped;
          let rangeStart;

          if (ifNeedsOwnLine) {
            shaped =
              `${priorTrim}\n${ifIndent}${headText}\n${bodyIndent}${bodyText}`;
            rangeStart = lineStart;
          } else if (elsePrefix && headText.startsWith("if")) {
            shaped =
              `${elsePrefix[1]}else ${headText}\n${bodyIndent}${bodyText}`;
            rangeStart = lineStart;
          } else {
            shaped = `${headText}\n${bodyIndent}${bodyText}`;
            rangeStart = kwTok.range[0];
          }

          let rangeEnd = body.range[1];
          const afterBody = sourceCode.text.slice(body.range[1]);

          // One-liner `… { if (c) stmt; }` — re-indent the closing brace.
          if (opensOneLineBlock) {
            const close = /^[ \t]*\}/.exec(afterBody);
            if (close) {
              rangeEnd = body.range[1] + close[0].length;
              shaped = `${shaped}\n${lineIndent}}`;
              return fixer.replaceTextRange([rangeStart, rangeEnd], shaped);
            }
          }

          if (beforeElse) {
            const m = /^[ \t]*\r?\n/.exec(afterBody);
            if (m) rangeEnd = body.range[1] + m[0].length;
            return fixer.replaceTextRange([rangeStart, rangeEnd], `${shaped}\n`);
          }

          if (isChainTip) {
            const m = /^([ \t]*\r?\n)*/.exec(afterBody);
            if (m) rangeEnd = body.range[1] + m[0].length;
            const suffix = beforeCloseBrace ? "\n" : "\n\n";
            return fixer.replaceTextRange([rangeStart, rangeEnd], `${shaped}${suffix}`);
          }

          return fixer.replaceTextRange([rangeStart, body.range[1]], shaped);
        }
      });
    }

    return {
      IfStatement(node) {
        if (isBraceless(node.consequent)) {
          const ifTok = firstTok(node);
          const testText = sourceCode.getText(node.test);
          const tip = chainTip(node);
          check(ifTok, node.consequent, `if (${testText})`, node.consequent === tip);
        }

        if (
          isBraceless(node.alternate) &&
          node.alternate.type !== "IfStatement"
        ) {
          const elseTok = sourceCode.getTokenBefore(node.alternate);
          if (!elseTok || elseTok.value !== "else") return;

          check(elseTok, node.alternate, "else", true);
        }
      }
    };
  }
};
