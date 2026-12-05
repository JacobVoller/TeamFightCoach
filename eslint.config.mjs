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
  // if (cond) continue;  →  if (cond)\n  continue;\n\n
  "local/if-continue-own-line": "error",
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
      "@typescript-eslint/no-unused-vars": unusedVars,
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off"
    }
  }
);
