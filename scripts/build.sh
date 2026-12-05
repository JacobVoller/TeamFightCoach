#!/usr/bin/env bash
# Regenerate /out from /src, lint, run tests, print coverage (and failing test names on failure).
# Works in Git Bash / WSL on Windows and in Unix shells.
set -euo pipefail
cd "$(dirname "$0")/.."

# Resolve node for Windows (node.exe) and Unix (node).
resolve_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
  elif command -v node.exe >/dev/null 2>&1; then
    command -v node.exe
  else
    local npx_path npx_dir
    npx_path="$(command -v npx 2>/dev/null || true)"
    if [[ -n "$npx_path" ]]; then
      npx_dir="$(dirname "$npx_path")"
      if [[ -x "$npx_dir/node.exe" ]]; then
        echo "$npx_dir/node.exe"
        return 0
      fi
      if [[ -x "$npx_dir/node" ]]; then
        echo "$npx_dir/node"
        return 0
      fi
    fi
    return 1
  fi
}

if ! command -v npx >/dev/null 2>&1; then
  echo "npx not found — install Node.js, then re-run ./scripts/build.sh" >&2
  exit 1
fi

NODE_BIN="$(resolve_node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  echo "node not found — install Node.js, then re-run ./scripts/build.sh" >&2
  exit 1
fi

# Install local deps once if tsc or c8 is missing.
if [[ ! -x node_modules/.bin/tsc && ! -f node_modules/.bin/tsc.cmd ]]; then
  echo "Installing npm dependencies…"
  npm install --no-fund --no-audit
elif [[ ! -x node_modules/.bin/c8 && ! -f node_modules/.bin/c8.cmd ]]; then
  echo "Installing npm dependencies…"
  npm install --no-fund --no-audit
fi

echo "Compiling src/ → out/ …"
npx tsc -p .
echo "Compiling data/*.yaml → out/data/ …"
"$NODE_BIN" scripts/compile-data.js
"$NODE_BIN" scripts/copy-static.js
echo "Minifying out/**/*.js …"
"$NODE_BIN" scripts/minify-out.js
echo "Compiling tests/ → out-tests/ …"
npx tsc -p tsconfig.tests.json
echo "Successfully built TeamFightCoach."
echo ""

echo "Linting src/ and tests/ …"
npm run lint
echo "Lint passed."
echo ""

mkdir -p coverage

# Capture full TAP+coverage for parsing; still print to the console afterward.
TAP_LOG="coverage/last-test.tap"
echo "Running tests with coverage…"
set +e
# c8 config lives in package.json ("c8" key). Exit code follows the test runner.
npx c8 npm run test:node >"$TAP_LOG" 2>&1
TEST_EXIT=$?
set -e

# Show the captured run (tests + c8 summary/table).
cat "$TAP_LOG"
echo ""

if [[ "$TEST_EXIT" -ne 0 ]]; then
  "$NODE_BIN" scripts/print-failing-tests.js "$TAP_LOG" || true
  echo "Build finished with TEST FAILURES (exit $TEST_EXIT)." >&2
  exit "$TEST_EXIT"
fi

echo "All tests passed."
echo "Build + lint + tests + coverage complete."
