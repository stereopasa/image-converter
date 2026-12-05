import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { outputPathFor } from "../src/output-path.ts";

describe("output paths", () => {
  it("replaces the extension for a different format", () => {
    const result = outputPathFor("/photos/shot.jpeg", "avif");
    assert.equal(result, path.join("/photos", "shot.avif"));
  });

  it("uses .jpg when the jpeg extension would change", () => {
    const result = outputPathFor("/photos/shot.jpeg", "jpeg");
    assert.equal(result, path.join("/photos", "shot.jpg"));
  });

  it("inserts .opt when the result would replace the source", () => {
    assert.equal(outputPathFor("/photos/shot.jpg", "jpeg"), path.join("/photos", "shot.opt.jpg"));
    assert.equal(outputPathFor("/photos/shot.JPG", "jpeg"), path.join("/photos", "shot.opt.jpg"));
    assert.equal(outputPathFor("/photos/shot.png", "png"), path.join("/photos", "shot.opt.png"));
  });

  it("writes into an output directory", () => {
    const result = outputPathFor("/photos/shot.png", "webp", "/out");
    assert.equal(result, path.join("/out", "shot.webp"));
  });
});
