"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const workerThreads = require("node:worker_threads");

// libsquoosh fetch()es wasm by filesystem path. Node's fetch rejects that.
// Workers also ignore a process.execArgv push made after startup, so Worker
// itself is wrapped to load this file before any libsquoosh worker script.
const fetchMarker = Symbol.for("imgconv.squooshFetch");
if (!globalThis[fetchMarker]) {
  globalThis[fetchMarker] = true;
  const native = globalThis.fetch.bind(globalThis);

  function localPath(input) {
    if (typeof input === "string") {
      if (input.startsWith("file:")) return fileURLToPath(input);
      if (input.startsWith("/") || /^[A-Za-z]:[\\/]/.test(input)) return input;
      return undefined;
    }
    if (input instanceof URL && input.protocol === "file:") return fileURLToPath(input);
    return undefined;
  }

  globalThis.fetch = async (input, init) => {
    const file = localPath(input);
    if (file !== undefined) {
      const body = fs.readFileSync(file);
      return new Response(body, { status: 200, headers: { "content-type": "application/wasm" } });
    }
    return native(input, init);
  };
}

if (!workerThreads.Worker[fetchMarker]) {
  const Original = workerThreads.Worker;
  const entry = path.join(__dirname, "squoosh-worker-entry.cjs");

  function patchedWorker(filename, options) {
    const file = workerFilename(filename);
    if (!file.includes(`${path.sep}@frostoven${path.sep}libsquoosh${path.sep}`)) {
      return new Original(filename, options);
    }
    return new Original(entry, {
      ...options,
      workerData: { imgconvSquooshWorker: file },
    });
  }

  patchedWorker[fetchMarker] = true;
  workerThreads.Worker = patchedWorker;
}

function workerFilename(filename) {
  if (filename instanceof URL) return fileURLToPath(filename);
  if (typeof filename === "string" && filename.startsWith("file:")) return fileURLToPath(filename);
  return String(filename);
}
