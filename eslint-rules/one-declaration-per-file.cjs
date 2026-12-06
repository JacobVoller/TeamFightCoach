/**
 * At most one top-level class / interface / enum per file.
 * Type aliases are excluded — they live together in `src/types/type-aliases.d.ts`.
 * Functions, consts, and vars may share the file with that single declaration.
 */
"use strict";

const DECL_TYPES = new Set([
  "ClassDeclaration",
  "TSInterfaceDeclaration",
  "TSEnumDeclaration"
]);

/** @param {import("estree").Node | undefined} node */
function unwrapExport(node) {
  if (!node)
    return null;

  if (node.type === "ExportNamedDeclaration" || node.type === "ExportDefaultDeclaration")
    return node.declaration || null;

  return node;
}

/** @param {import("estree").Node} node */
function declName(node) {
  if (node.type === "TSInterfaceDeclaration" || node.type === "TSEnumDeclaration")
    return node.id && node.id.name
      ? node.id.name
      : node.type;

  if (node.type === "ClassDeclaration")
    return node.id && node.id.name
      ? node.id.name
      : "anonymous class";

  return node.type;
}

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Allow at most one top-level class, interface, or enum per file (type aliases excluded)"
    },
    schema: [],
    messages: {
      multiple:
        "Only one top-level class/interface/enum per file; also found {{names}}."
    }
  },
  create(context) {
    return {
      Program(program) {
        const found = [];
        for (const stmt of program.body) {
          const decl = unwrapExport(stmt);
          if (!decl || !DECL_TYPES.has(decl.type))
            continue;

          found.push(decl);
        }
        if (found.length <= 1)
          return;

        const extra = found.slice(1);
        const names = extra.map(declName).join(", ");
        for (const node of extra) {
          context.report({
            node: node,
            messageId: "multiple",
            data: { names: names }
          });
        }
      }
    };
  }
};
