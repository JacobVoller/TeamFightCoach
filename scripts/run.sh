#!/usr/bin/env bash
# Build the coach and serve it locally.
# The page lives in out/ and loads sprites from ../assets/, so the server root
# is the repo (not out/). Open http://127.0.0.1:$PORT/out/
# Works in Git Bash / WSL on Windows and in Unix shells.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${PORT:-4173}"
HOST="127.0.0.1"
URL="http://${HOST}:${PORT}/out/"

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

if ! command -v npm >/dev/null 2>&1; then
  echo "npm not found — install Node.js, then re-run ./scripts/run.sh" >&2
  exit 1
fi

NODE_BIN="$(resolve_node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  echo "node not found — install Node.js, then re-run ./scripts/run.sh" >&2
  exit 1
fi

if [[ ! -x node_modules/.bin/tsc && ! -f node_modules/.bin/tsc.cmd ]]; then
  echo "Installing npm dependencies…"
  npm install --no-fund --no-audit
fi

echo "Building src/ → out/ …"
npm run build:compile
npm run build:minify

if [[ ! -f out/index.html ]]; then
  echo "Build did not produce out/index.html" >&2
  exit 1
fi
if [[ ! -f assets/units.png ]]; then
  echo "assets/units.png is missing — portraits will not load" >&2
  exit 1
fi

open_url() {
  local url="$1"
  if [[ "${NO_OPEN:-}" == "1" ]]; then
    return 0
  fi
  if command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe //c start "" "$url" >/dev/null 2>&1 || cmd.exe /c start "" "$url" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$url" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 || true
  fi
}

echo "Serving repo root at ${URL}"
echo "Assets load from /assets/ (the page requests ../assets/)."
echo "Ctrl+C to stop."

"$NODE_BIN" - "$PORT" "$HOST" <<'NODE' &
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.argv[2]);
const host = process.argv[3];
const root = process.cwd();

const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8"
};

function safeFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const rel = decoded.replace(/^\/+/, "");
  const full = path.resolve(root, rel);
  const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
  if (full !== root && !full.startsWith(rootWithSep)) return null;
  return full;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/" || urlPath === "") {
    res.statusCode = 302;
    res.setHeader("Location", "/out/");
    res.end();
    return;
  }
  let file = safeFile(urlPath);
  if (!file) {
    res.statusCode = 403;
    res.end();
    return;
  }
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, "index.html");
    fs.readFile(file, (readErr, body) => {
      if (readErr) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      res.setHeader("content-type", types[path.extname(file).toLowerCase()] || "application/octet-stream");
      res.end(body);
    });
  });
});

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error("Port " + port + " is already in use. Set PORT to another value.");
  } else {
    console.error(err && err.message ? err.message : err);
  }
  process.exit(1);
});

server.listen(port, host, () => {
  console.log("Listening on http://" + host + ":" + port + "/out/");
});
NODE

SERVER_PID=$!
trap 'kill "$SERVER_PID" >/dev/null 2>&1 || true' EXIT INT TERM

ready=0
for _ in $(seq 1 40); do
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    wait "$SERVER_PID" || true
    echo "Local server failed to start." >&2
    exit 1
  fi
  if "$NODE_BIN" -e "require('http').get(process.argv[1], (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))" "$URL"; then
    ready=1
    break
  fi
  sleep 0.25
done

if [[ "$ready" -ne 1 ]]; then
  echo "Local server did not become ready at ${URL}" >&2
  exit 1
fi

open_url "$URL"
wait "$SERVER_PID"
