import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import localPlugin from "./eslint-rules/index.cjs";

/**
 * Standard TypeScript linting:
 *   eslint:recommended + typescript-eslint:recommended
 *
 * src/ is classic global scripts (tsc module: None). Per-file unused-vars cannot
 * see cross-file global uses, so that one rule is off for src only. tests/ are
 * real modules and keep full unused-vars.
 */
const browserGlobals = {
  window: "readonly",
  document: "readonly",
  console: "readonly",
  localStorage: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  URLSearchParams: "readonly",
  HTMLElement: "readonly",
  SVGSVGElement: "readonly",
  Element: "readonly",
  Node: "readonly",
  Event: "readonly",
  MouseEvent: "readonly",
  PointerEvent: "readonly",
  KeyboardEvent: "readonly",
  TouchEvent: "readonly",
  DragEvent: "readonly",
  FocusEvent: "readonly",
  CustomEvent: "readonly",
  DOMParser: "readonly",
  Image: "readonly",
  navigator: "readonly",
  NodeJS: "readonly"
};

const projectRules = {
  "no-multiple-empty-lines": ["error", { max: 1, maxEOF: 0, maxBOF: 0 }],
  "prefer-template": "error",
  // if (cond) stmt;  →  if (cond)\n  stmt;\n\n  (any braceless body)
  "local/if-continue-own-line": "error",
  // cond ? a : b  →  cond\n  ? a\n  : b
  "local/ternary-question-colon-own-line": "error",
  // braced if / else-if / else chain padded with a blank line above and below
  "local/if-block-blank-lines": "error",
  // if/loop/ternary tests: max 2 &&/||, no inline callbacks; no for-for nesting
  // max 3 &&/|| in a control-flow test; no inline .some(()=>) callbacks; no for-for
  "local/simple-control-flow": ["error", { maxLogicalOps: 3 }],
  // Named consts for domain numbers (src only — tests stay exempt below).
  "no-magic-numbers": "off",
  "@typescript-eslint/no-magic-numbers": [
    "error",
    {
      ignore: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      ignoreArrayIndexes: true,
      ignoreDefaultValues: true,
      ignoreEnums: true,
      ignoreNumericLiteralTypes: true,
      ignoreReadonlyClassProperties: true,
      ignoreClassFieldInitialValues: true,
      enforceConst: true
    }
  ],
  // Classic concatenated scripts redeclare helpers / ambient .d.ts symbols.
  "no-redeclare": "off",
  "@typescript-eslint/no-redeclare": "off",
  "no-undef": "off"
};

const unusedVars = [
  "error",
  {
    argsIgnorePattern: "^_",
    varsIgnorePattern: "^_",
    caughtErrorsIgnorePattern: "^_"
  }
];

export default tseslint.config(
  {
    ignores: [
      "out/**",
      "out-tests/**",
      "node_modules/**",
      "coverage/**",
      "scripts/**",
      "eslint-rules/**",
      "_site/**",
      ".tmp/**",
      "src/types/**/*.d.ts"
    ]
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts", "tests/**/*.ts"],
    plugins: {
      local: localPlugin
    }
  },
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: "script"
      },
      globals: browserGlobals
    },
    rules: {
      ...projectRules,
      // Cross-file classic globals look "unused" when linting one file at a time.
      "@typescript-eslint/no-unused-vars": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-this-alias": "off"
    }
  },
  {
    // Canonical home for named numeric literals — the rule would flag the definitions.
    // Classic script globals use `var` so they attach to the shared window scope.
    files: ["src/logic/constants.ts"],
    rules: {
      "@typescript-eslint/no-magic-numbers": "off",
      "no-var": "off"
    }
  },
  {
    // Measured glyph advances + layout px — named at file top; map literals stay numeric.
    files: ["src/ui/view.ts"],
    rules: {
      "@typescript-eslint/no-magic-numbers": [
        "error",
        {
          ignore: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreClassFieldInitialValues: true,
          enforceConst: true,
          detectObjects: false
        }
      ]
    }
  },
  {
    files: ["tests/**/*.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module"
      },
      globals: {
        ...browserGlobals,
        module: "readonly",
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
        Buffer: "readonly",
        global: "readonly",
        describe: "readonly",
        it: "readonly",
        test: "readonly",
        before: "readonly",
        after: "readonly",
        beforeEach: "readonly",
        afterEach: "readonly"
      }
    },
    rules: {
      ...projectRules,
      // Fixtures / assertions are inherently numeric.
      "@typescript-eslint/no-magic-numbers": "off",
      "@typescript-eslint/no-unused-vars": unusedVars,
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off"
    }
  }
);
