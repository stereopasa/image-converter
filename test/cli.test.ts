import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";
import { readEnginesFile } from "../src/engines/external-engine.ts";
import { formats } from "../src/formats.ts";
import { root, run, tempDir, writeJpeg } from "./helpers.ts";

describe("cli", () => {
  it("converts a directory and prints a summary", async () => {
    const dir = await tempDir("imgconv-cli-");
    await writeJpeg(path.join(dir, "photo.jpg"));
    const result = await run(process.execPath, [path.join(root, "src/cli.ts"), "convert", "--to", "webp", dir]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /photo\.webp/);
    assert.match(result.stdout, /Converted 1 file/);
  });

  it("rejects an unknown format", async () => {
    const result = await run(process.execPath, [path.join(root, "src/cli.ts"), "convert", "--to", "gif", "photo.jpg"]);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /Unknown format/);
  });

  it("prints help and version", async () => {
    const help = await run(process.execPath, [path.join(root, "src/cli.ts"), "--help"]);
    assert.equal(help.code, 0);
    assert.match(help.stdout, /imgconv convert/);
    assert.match(help.stdout, /webp, avif, jpeg, png/);
    assert.match(help.stdout, /sharp \(default\), squoosh, imagemagick, or external/);
    assert.match(help.stdout, /"preset", "engine", and "params"/);
    assert.match(help.stdout, /engines\.json is the command file for --engine external/);
    assert.match(help.stdout, /squoosh applies EXIF orientation and cannot keep metadata/);
    assert.match(help.stdout, /--scale <factor>/);
    assert.match(help.stdout, /0\.25, 0\.33, 0\.5, 0\.66, 0\.75, 0\.8/);
    assert.match(help.stdout, /external engine cannot downscale/);
    assert.equal(formats[0], "webp");
    const version = await run(process.execPath, [path.join(root, "src/cli.ts"), "--version"]);
    assert.equal(version.stdout.trim(), "0.1.0");
  });

  it("rejects unknown engines file keys", async () => {
    const dir = await tempDir("imgconv-engines-");
    const file = path.join(dir, "engines.json");
    await writeFile(file, JSON.stringify({ webpp: { command: "cwebp", args: [] } }));
    await assert.rejects(() => readEnginesFile(file), /unknown format "webpp"/);
    await writeFile(file, JSON.stringify({ jpg: { command: "cjpeg", args: [] } }));
    await assert.rejects(() => readEnginesFile(file), /unknown format "jpg"/);
    await writeFile(file, JSON.stringify({ webp: { command: "cwebp", args: [], note: "extra" } }));
    await assert.rejects(() => readEnginesFile(file), /unknown field "webp\.note"/);
    await writeFile(
      file,
      JSON.stringify({ webp: { command: "cwebp", args: [], values: { blanaced: { quality: "78" } } } }),
    );
    await assert.rejects(() => readEnginesFile(file), /unknown preset "blanaced"/);
  });

  it("reads the example engines file", async () => {
    const engines = await readEnginesFile(path.join(root, "engines.example.json"));
    assert.equal(engines.jpeg?.command, "cjpeg");
    assert.equal(engines.png?.command, "oxipng");
    assert.equal(engines.webp?.command, "cwebp");
    assert.equal(engines.avif?.command, "avifenc");
    assert.equal(engines.avif?.values?.balanced?.quality, "60");
  });

  it("converts with the squoosh engine", async () => {
    const dir = await tempDir("imgconv-cli-squoosh-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 32, 32);
    const result = await run(process.execPath, [
      path.join(root, "src/cli.ts"),
      "convert",
      "--engine",
      "squoosh",
      "--to",
      "webp",
      input,
    ]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /photo\.webp/);
  });

  it("uses the engine from config when --engine is omitted", async () => {
    const dir = await tempDir("imgconv-cli-config-engine-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 32, 32);
    const config = path.join(dir, "config.json");
    await writeFile(config, JSON.stringify({ engine: "squoosh" }));
    const env = { IMGCONV_CONFIG: config };
    const result = await run(process.execPath, [path.join(root, "src/cli.ts"), "convert", "--to", "webp", input], { env });
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /photo\.webp/);
    const kept = await run(
      process.execPath,
      [path.join(root, "src/cli.ts"), "convert", "--to", "avif", "--keep-metadata", input],
      { env },
    );
    assert.equal(kept.code, 1);
    assert.match(kept.stdout, /squoosh cannot keep metadata/);
  });

  it("downscales by a preset factor and rejects other factors", async () => {
    const dir = await tempDir("imgconv-cli-scale-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 32, 32);
    const result = await run(process.execPath, [
      path.join(root, "src/cli.ts"),
      "convert",
      "--to",
      "png",
      "--scale",
      "0.5",
      input,
    ]);
    assert.equal(result.code, 0, result.stderr);
    const meta = await sharp(path.join(dir, "photo@0.5x.png")).metadata();
    assert.equal(meta.width, 16);
    assert.equal(meta.height, 16);
    const rejected = await run(process.execPath, [
      path.join(root, "src/cli.ts"),
      "convert",
      "--to",
      "png",
      "--scale",
      "0.24",
      input,
    ]);
    assert.equal(rejected.code, 2);
    assert.match(rejected.stderr, /Unknown scale "0\.24"/);
    assert.match(rejected.stderr, /0\.25, 0\.33, 0\.5, 0\.66, 0\.75, 0\.8/);
  });

  it("rejects squoosh when metadata would be kept", async () => {
    const dir = await tempDir("imgconv-cli-squoosh-meta-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 16, 16);
    const result = await run(process.execPath, [
      path.join(root, "src/cli.ts"),
      "convert",
      "--engine",
      "squoosh",
      "--to",
      "webp",
      "--keep-metadata",
      input,
    ]);
    assert.equal(result.code, 1);
    assert.match(result.stdout, /squoosh cannot keep metadata/);
  });
});
