"use strict";

require("./squoosh-worker.cjs");
const { workerData } = require("node:worker_threads");
require(workerData.imgconvSquooshWorker);
