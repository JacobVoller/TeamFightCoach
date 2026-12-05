/**
 * Keep if / loop / ternary tests and nested loops clear and simple.
 *
 * 1. Control-flow tests (if / else-if / while / do-while / for / ternary)
 *    may use at most `maxLogicalOps` of `&&` / `||` (default 2).
 * 2. Those tests must not embed arrow/function callbacks (e.g. `.some(() => …)`).
 * 3. A for/while body must not be another for/while (no `for (…) for (…)`).
 *
 * Extract named booleans or split into separate checks instead of packing
 * more ops onto one condition.
 */
"use strict";

const DEFAULT_MAX_LOGICAL = 2;

/** @param {import("estree").Node | null | undefined} node */
function countLogicalOps(node) {
  if (!node || typeof node !== "object") return 0;
  let n = node.type === "LogicalExpression" ? 1 : 0;
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "range" || key === "loc") continue;
    const v = node[key];
    if (!v || typeof v !== "object") continue;
    if (Array.isArray(v)) {
      for (const child of v) n += countLogicalOps(child);
    } else if (v.type) {
      n += countLogicalOps(v);
    }
  }
  return n;
}

/** @param {import("estree").Node | null | undefined} node */
function findCallbackInCall(node) {
  if (!node || typeof node !== "object") return null;
  if (node.type === "CallExpression" || node.type === "NewExpression") {
    for (const arg of node.arguments || []) {
      if (
        arg &&
        (arg.type === "ArrowFunctionExpression" ||
          arg.type === "FunctionExpression")
      ) {
        return arg;
      }
    }
  }
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "range" || key === "loc") continue;
    const v = node[key];
    if (!v || typeof v !== "object") continue;
    if (Array.isArray(v)) {
      for (const child of v) {
        const found = findCallbackInCall(child);
        if (found) return found;
      }
    } else if (v.type) {
      const found = findCallbackInCall(v);
      if (found) return found;
    }
  }
  return null;
}

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Limit &&/|| density and callbacks in control-flow tests; forbid nested loop statements as direct bodies"
    },
    fixable: "code",
    schema: [
      {
        type: "object",
        properties: {
          maxLogicalOps: { type: "integer", minimum: 0 }
        },
        additionalProperties: false
      }
    ],
    messages: {
      tooManyLogical:
        "Condition uses {{count}} `&&`/`||` ops (max {{max}}). Split into named booleans or separate checks.",
      callbackInTest:
        "Do not put arrow/function callbacks inside if/loop/ternary tests. Extract a named boolean first.",
      nestedLoop:
        "Do not nest for/while as a direct body. Use a braced outer loop with the inner loop on its own lines."
    }
  },
  create(context) {
    const sourceCode = context.sourceCode || context.getSourceCode();
    const option = (context.options && context.options[0]) || {};
    const maxLogical =
      typeof option.maxLogicalOps === "number"
        ? option.maxLogicalOps
        : DEFAULT_MAX_LOGICAL;

    /** @param {import("estree").Expression} test */
    function checkTest(test) {
      if (!test) return;

      const cb = findCallbackInCall(test);
      if (cb) {
        context.report({ node: cb, messageId: "callbackInTest" });
      }

      const count = countLogicalOps(test);
      if (count > maxLogical) {
        context.report({
          node: test,
          messageId: "tooManyLogical",
          data: { count: String(count), max: String(maxLogical) }
        });
      }
    }

    /**
     * @param {import("estree").ForStatement | import("estree").WhileStatement | import("estree").DoWhileStatement} node
     */
    function checkNestedLoop(node) {
      const body = node.body;
      if (
        !body ||
        (body.type !== "ForStatement" &&
          body.type !== "WhileStatement" &&
          body.type !== "DoWhileStatement" &&
          body.type !== "ForInStatement" &&
          body.type !== "ForOfStatement")
      ) {
        return;
      }

      context.report({
        node: body,
        messageId: "nestedLoop",
        fix(fixer) {
          const indent = (() => {
            const lineStart = sourceCode.getIndexFromLoc({
              line: node.loc.start.line,
              column: 0
            });
            const m = /^[ \t]*/.exec(
              sourceCode.text.slice(lineStart, node.range[0])
            );
            return m ? m[0] : "";
          })();
          const innerIndent = `${indent}  `;
          const outerHead = sourceCode.text
            .slice(node.range[0], body.range[0])
            .replace(/\s+$/g, "");
          let innerText = sourceCode.getText(body);
          // Re-indent a braced inner loop body one step under the outer brace.
          if (body.body && body.body.type === "BlockStatement") {
            const open = sourceCode.getFirstToken(body.body);
            const close = sourceCode.getLastToken(body.body);
            if (open && close && open.value === "{" && close.value === "}") {
              const between = sourceCode.text.slice(open.range[1], close.range[0]);
              const lines = between.split(/\r?\n/);
              const shifted = lines
                .map((ln, i) => {
                  if (i === 0) return ln;
                  if (!ln.trim()) return ln;
                  return `${innerIndent}  ${ln.replace(/^[ \t]*/, "")}`;
                })
                .join("\n");
              const head = sourceCode.text.slice(body.range[0], open.range[1]);
              innerText = `${head}${shifted}\n${innerIndent}}`;
            }
          }
          // for (…) for (…) …  →  for (…) {\n  for (…) …\n}
          return fixer.replaceText(
            node,
            `${outerHead} {\n${innerIndent}${innerText}\n${indent}}`
          );
        }
      });
    }

    return {
      IfStatement(node) {
        checkTest(node.test);
      },
      WhileStatement(node) {
        checkTest(node.test);
        checkNestedLoop(node);
      },
      DoWhileStatement(node) {
        checkTest(node.test);
        checkNestedLoop(node);
      },
      ForStatement(node) {
        if (node.test) checkTest(node.test);
        checkNestedLoop(node);
      },
      ForInStatement(node) {
        checkNestedLoop(node);
      },
      ForOfStatement(node) {
        checkNestedLoop(node);
      },
      ConditionalExpression(node) {
        checkTest(node.test);
      }
    };
  }
};
