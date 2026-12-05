"use strict";

const { parentPort, workerData } = require("node:worker_threads");
const { readFileSync } = require("node:fs");
const { fileURLToPath } = require("node:url");

// The codec glue decides it is a pthread when WorkerGlobalScope exists and
// global name is em-pthread. Node workers have neither, so both are set here
// before the codec module evaluates.
globalThis.name = workerData.name;
globalThis.WorkerGlobalScope = function WorkerGlobalScope() {};
globalThis.self = globalThis;
globalThis.postMessage = (data, transfer) => parentPort.postMessage(data, transfer);

const queue = [];
let handler;
Object.defineProperty(globalThis, "onmessage", {
  configurable: true,
  get() {
    return handler;
  },
  set(fn) {
    handler = fn;
    while (queue.length > 0) fn(queue.shift());
  },
});
parentPort.on("message", (data) => {
  const event = { data };
  if (handler) handler(event);
  else queue.push(event);
});

installFileFetch();

import(workerData.href).catch((error) => {
  console.error(error);
  process.exit(1);
});

function installFileFetch() {
  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const file = localPath(input);
    if (file !== undefined) {
      const body = readFileSync(file);
      return new Response(body, { status: 200, headers: { "content-type": "application/wasm" } });
    }
    return nativeFetch(input, init);
  };

  globalThis.XMLHttpRequest = class {
    open(_method, url) {
      this.url = url;
    }
    send() {
      const file = localPath(this.url);
      if (file === undefined) throw new Error(`xhr ${this.url}`);
      const bytes = readFileSync(file);
    this.response = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
}

function localPath(input) {
  if (typeof input === "string") {
    if (input.startsWith("file:")) return fileURLToPath(input);
    if (input.startsWith("/")) return input;
  }
  if (input instanceof URL && input.protocol === "file:") return fileURLToPath(input);
  return undefined;
}
