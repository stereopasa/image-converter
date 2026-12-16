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

  it("keeps each scale in the file name", () => {
    assert.equal(outputPathFor("/photos/shot.jpg", "webp", undefined, undefined, 0.5), path.join("/photos", "shot@0.5x.webp"));
    assert.equal(outputPathFor("/photos/shot.jpg", "jpeg", undefined, undefined, 0.25), path.join("/photos", "shot@0.25x.jpg"));
    assert.equal(outputPathFor("/photos/shot.jpg", "avif", undefined, undefined, 0.8), path.join("/photos", "shot@0.8x.avif"));
    assert.equal(outputPathFor("/photos/shot.jpg", "png", undefined, undefined, 0.33), path.join("/photos", "shot@0.33x.png"));
    assert.equal(outputPathFor("/photos/shot.jpg", "webp", undefined, undefined, 0.125), path.join("/photos", "shot@0.125x.webp"));
  });

  it("inserts .opt when the result would replace the source", () => {
    assert.equal(outputPathFor("/photos/shot.jpg", "jpeg"), path.join("/photos", "shot.opt.jpg"));
    assert.equal(outputPathFor("/photos/shot.JPG", "jpeg"), path.join("/photos", "shot.opt.jpg"));
    assert.equal(outputPathFor("/photos/shot.png", "png"), path.join("/photos", "shot.opt.png"));
  });

  it("writes a single file into an output directory", () => {
    const result = outputPathFor("/photos/shot.png", "webp", "/out");
    assert.equal(result, path.join("/out", "shot.webp"));
  });

  it("mirrors a folder inside the output directory", () => {
    const result = outputPathFor("/Album/2024/shot.jpg", "webp", "/out", {
      root: "/Album",
      prefixRoot: false,
    });
    assert.equal(result, path.join("/out", "2024", "shot.webp"));
  });

  it("prefixes the root name when several roots are converted", () => {
    const result = outputPathFor("/Vacation/IMG_0001.jpg", "webp", "/out", {
      root: "/Vacation",
      prefixRoot: true,
    });
    assert.equal(result, path.join("/out", "Vacation", "IMG_0001.webp"));
  });

  it("inserts .opt when the output folder is the source folder", () => {
    const result = outputPathFor("/photos/shot.jpg", "jpeg", "/photos", {
      root: "/photos",
      prefixRoot: false,
    });
    assert.equal(result, path.join("/photos", "shot.opt.jpg"));
  });

  it("uses the file name when the relative path would leave the root", () => {
    const result = outputPathFor("/other/shot.png", "webp", "/out", {
      root: "/Album",
      prefixRoot: false,
    });
    assert.equal(result, path.join("/out", "shot.webp"));
  });
});
