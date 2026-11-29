import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

const sharedRules = {
  "no-multiple-empty-lines": ["error", { max: 1, maxEOF: 0, maxBOF: 0 }],
  "prefer-template": "error",
  // Classic global scripts (module: None) — keep noise down; only enforce the two project rules above strongly.
  "no-unused-vars": "off",
  "@typescript-eslint/no-unused-vars": "off",
  "@typescript-eslint/no-explicit-any": "off",
  "@typescript-eslint/no-this-alias": "off",
  "no-undef": "off",
  "no-redeclare": "off",
  "@typescript-eslint/no-redeclare": "off",
  "no-empty": "off",
  "no-constant-condition": "off",
  "prefer-const": "off",
  "no-var": "off",
  "@typescript-eslint/no-unused-expressions": "off",
  "@typescript-eslint/ban-ts-comment": "off",
  "@typescript-eslint/no-require-imports": "off"
};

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
  Image: "readonly"
};

export default tseslint.config(
  {
    ignores: ["out/**", "out-tests/**", "node_modules/**", "coverage/**", "scripts/**"]
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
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
    rules: sharedRules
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
        NodeJS: "readonly",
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
    rules: sharedRules
  }
);
