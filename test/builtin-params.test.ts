import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { builtinParams } from "../src/builtin-params.ts";

describe("builtin params", () => {
  it("matches the preset starting points", () => {
    assert.equal(builtinParams("sharp", "jpeg", "balanced").quality, 80);
    assert.equal(builtinParams("sharp", "jpeg", "balanced").mozjpeg, true);
    assert.equal(builtinParams("sharp", "avif", "best").effort, 8);
    assert.equal(builtinParams("sharp", "avif", "smaller").chromaSubsampling, "4:2:0");
    assert.equal(builtinParams("squoosh", "avif", "smaller").quality, 37);
    assert.equal(builtinParams("squoosh", "webp", "balanced").method, 6);
    assert.equal(builtinParams("imagemagick", "png", "best").compressionLevel, 9);
    assert.equal(builtinParams("imagemagick", "jpeg", "best").quality, 88);
    assert.deepEqual(builtinParams("external", "webp", "balanced"), {});
  });
});
