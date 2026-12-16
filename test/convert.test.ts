import assert from "node:assert/strict";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";
import { convertPaths, summaryLine } from "../src/convert.ts";
import type { ImageEncoder } from "../src/encoder.ts";
import { createExternalEncoder } from "../src/engines/external-engine.ts";
import { createImageMagickEncoder, findMagick } from "../src/engines/imagemagick-engine.ts";
import { createSharpEncoder } from "../src/engines/sharp-engine.ts";
import { createSquooshEncoder } from "../src/engines/squoosh-engine.ts";
import { jpegOptions } from "../src/presets.ts";
import { tempDir, writeJpeg, writePng } from "./helpers.ts";

const encoder = createSharpEncoder();

describe("convert", () => {
  it("encodes jpeg into png, webp, avif, and an .opt jpeg", async () => {
    const dir = await tempDir("imgconv-encode-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 48, 48);

    for (const format of ["png", "webp", "avif", "jpeg"] as const) {
      const results = await convertPaths({
        inputs: [input],
        format,
        preset: "balanced",
        encoder,
        overwrite: false,
        keepMetadata: false,
      });
      assert.equal(results.length, 1);
      const result = results[0];
      assert.ok(result);
      assert.equal(result.status, "converted");
      assert.ok(result.outputPath);
      const bytes = await readFile(result.outputPath);
      assert.ok(bytes.length > 8);
      assert.equal(isFormat(bytes, format), true, format);
    }

    const second = await convertPaths({
      inputs: [input],
      format: "webp",
      preset: "balanced",
      encoder,
      overwrite: false,
      keepMetadata: false,
    });
    assert.equal(second[0]?.status, "skipped");
    assert.match(summaryLine(second), /Converted 0 files, skipped 1/);
  });

  it("reports each file as it finishes", async () => {
    const dir = await tempDir("imgconv-progress-");
    const first = path.join(dir, "a.jpg");
    const second = path.join(dir, "b.jpg");
    await writeJpeg(first, 8, 8);
    await writeJpeg(second, 8, 8);
    const seen: string[] = [];
    const results = await convertPaths({
      inputs: [dir],
      format: "webp",
      preset: "balanced",
      encoder,
      overwrite: false,
      keepMetadata: false,
      onResult: (result) => {
        seen.push(result.inputPath);
      },
    });
    assert.deepEqual(
      seen.toSorted(),
      results.map((result) => result.inputPath).toSorted(),
    );
    assert.equal(seen.length, 2);
    assert.equal(results.every((result) => result.status === "converted"), true);
  });

  it("names a png-to-png result with .opt and can replace it", async () => {
    const dir = await tempDir("imgconv-opt-");
    const input = path.join(dir, "icon.png");
    await writePng(input);
    const first = await convertPaths({
      inputs: [input],
      format: "png",
      preset: "best",
      encoder,
      overwrite: false,
      keepMetadata: false,
    });
    assert.equal(first[0]?.outputPath, path.join(dir, "icon.opt.png"));
    const replaced = await convertPaths({
      inputs: [input],
      format: "png",
      preset: "smaller",
      encoder,
      overwrite: true,
      keepMetadata: false,
    });
    assert.equal(replaced[0]?.status, "converted");
  });

  it("runs an external command from a config file", async () => {
    const dir = await tempDir("imgconv-external-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input);
    const script = path.join(dir, "copy.mjs");
    await writeFile(
      script,
      `import { copyFileSync, writeFileSync } from "node:fs";
writeFileSync(process.argv[4] + ".quality", process.argv[2]);
copyFileSync(process.argv[3], process.argv[4]);
`,
    );
    const config = path.join(dir, "engines.json");
    await writeFile(
      config,
      JSON.stringify({
        webp: {
          command: process.execPath,
          args: [script, "{quality}", "{input}", "{output}"],
          values: { balanced: { quality: "78" } },
        },
      }),
    );
    const external = await createExternalEncoder(config);
    const results = await convertPaths({
      inputs: [input],
      format: "webp",
      preset: "balanced",
      encoder: external,
      overwrite: false,
      keepMetadata: false,
    });
    assert.equal(results[0]?.status, "converted");
    const qualityFile = (await readdir(dir)).find((name) => name.endsWith(".quality"));
    assert.ok(qualityFile);
    assert.equal(await readFile(path.join(dir, qualityFile), "utf8"), "78");
    await assert.rejects(() =>
      convertPaths({
        inputs: [input],
        format: "avif",
        preset: "balanced",
        encoder: external,
        overwrite: false,
        keepMetadata: false,
      }),
    );
  });

  it("encodes jpeg with squoosh into webp, avif, jpeg, and png", async () => {
    const dir = await tempDir("imgconv-squoosh-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 48, 48);
    const squoosh = createSquooshEncoder();

    for (const format of ["webp", "avif", "jpeg", "png"] as const) {
      const results = await convertPaths({
        inputs: [input],
        format,
        preset: "balanced",
        encoder: squoosh,
        overwrite: false,
        keepMetadata: false,
      });
      const result = results[0];
      assert.equal(result?.status, "converted", result?.message);
      assert.ok(result?.outputPath);
      const bytes = await readFile(result.outputPath);
      assert.equal(isFormat(bytes, format), true, format);
    }
  });

  it("bakes exif orientation into a squoosh encode", async () => {
    const dir = await tempDir("imgconv-squoosh-orient-");
    const input = path.join(dir, "wide.jpg");
    await sharp({
      create: { width: 32, height: 16, channels: 3, background: { r: 20, g: 120, b: 200 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(input);
    const results = await convertPaths({
      inputs: [input],
      format: "png",
      preset: "balanced",
      encoder: createSquooshEncoder(),
      overwrite: false,
      keepMetadata: false,
    });
    assert.equal(results[0]?.status, "converted", results[0]?.message);
    const meta = await sharp(results[0]?.outputPath).metadata();
    assert.equal(meta.width, 16);
    assert.equal(meta.height, 32);
  });

  it("downscales a square image with sharp and squoosh", async () => {
    const dir = await tempDir("imgconv-scale-square-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 32, 32);
    for (const encoder of [createSharpEncoder(), createSquooshEncoder()]) {
      const results = await convertPaths({
        inputs: [input],
        format: "png",
        preset: "balanced",
        encoder,
        overwrite: true,
        keepMetadata: false,
        scale: 0.5,
      });
      assert.equal(results[0]?.status, "converted", `${encoder.id}: ${results[0]?.message}`);
      assert.equal(results[0]?.outputPath, path.join(dir, "photo@0.5x.png"));
      const meta = await sharp(results[0]?.outputPath).metadata();
      assert.equal(meta.width, 16, encoder.id);
      assert.equal(meta.height, 16, encoder.id);
    }
  });

  it("writes two scales side by side", async () => {
    const dir = await tempDir("imgconv-scale-names-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 40, 20);
    for (const scale of [0.5, 0.25]) {
      const results = await convertPaths({
        inputs: [input],
        format: "png",
        preset: "balanced",
        encoder,
        overwrite: false,
        keepMetadata: false,
        scale,
      });
      assert.equal(results[0]?.status, "converted", results[0]?.message);
    }
    const half = await sharp(path.join(dir, "photo@0.5x.png")).metadata();
    const quarter = await sharp(path.join(dir, "photo@0.25x.png")).metadata();
    assert.equal(half.width, 20);
    assert.equal(half.height, 10);
    assert.equal(quarter.width, 10);
    assert.equal(quarter.height, 5);
  });

  it("orients a photo before downscaling", async () => {
    const dir = await tempDir("imgconv-scale-orient-");
    const input = path.join(dir, "wide.jpg");
    await sharp({
      create: { width: 32, height: 16, channels: 3, background: { r: 20, g: 120, b: 200 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(input);
    for (const encoder of [createSharpEncoder(), createSquooshEncoder()]) {
      const results = await convertPaths({
        inputs: [input],
        format: "png",
        preset: "balanced",
        encoder,
        overwrite: true,
        keepMetadata: false,
        scale: 0.5,
      });
      assert.equal(results[0]?.status, "converted", `${encoder.id}: ${results[0]?.message}`);
      const meta = await sharp(results[0]?.outputPath).metadata();
      assert.equal(meta.width, 8, encoder.id);
      assert.equal(meta.height, 16, encoder.id);
    }
  });

  it("rounds each side when downscaling", async () => {
    const dir = await tempDir("imgconv-scale-round-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 100, 50);
    const results = await convertPaths({
      inputs: [input],
      format: "png",
      preset: "balanced",
      encoder,
      overwrite: false,
      keepMetadata: false,
      scale: 0.33,
    });
    assert.equal(results[0]?.status, "converted", results[0]?.message);
    const meta = await sharp(results[0]?.outputPath).metadata();
    assert.equal(meta.width, 33);
    assert.equal(meta.height, 17);
  });

  it("fails an external encode that asks for a scale", async () => {
    const dir = await tempDir("imgconv-external-scale-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input);
    const config = path.join(dir, "engines.json");
    await writeFile(
      config,
      JSON.stringify({
        webp: { command: process.execPath, args: ["-e", "process.exit(0)"] },
      }),
    );
    const external = await createExternalEncoder(config);
    const results = await convertPaths({
      inputs: [input],
      format: "webp",
      preset: "balanced",
      encoder: external,
      overwrite: false,
      keepMetadata: false,
      scale: 0.5,
    });
    assert.equal(results[0]?.status, "failed");
    assert.match(results[0]?.message ?? "", /external engine cannot downscale/);
  });

  it("fails a squoosh encode that asks to keep metadata", async () => {
    const dir = await tempDir("imgconv-squoosh-meta-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 16, 16);
    const results = await convertPaths({
      inputs: [input],
      format: "webp",
      preset: "balanced",
      encoder: createSquooshEncoder(),
      overwrite: false,
      keepMetadata: true,
    });
    assert.equal(results[0]?.status, "failed");
    assert.match(results[0]?.message ?? "", /squoosh cannot keep metadata/);
  });

  it("merges a sharp preset override onto the built-in options", () => {
    const options = jpegOptions("balanced", { balanced: { quality: 82 } });
    assert.equal(options.quality, 82);
    assert.equal(options.mozjpeg, true);
    assert.equal(options.progressive, true);
    assert.equal(options.trellisQuantisation, true);
  });

  it("applies a sharp quality override", async () => {
    const dir = await tempDir("imgconv-sharp-q-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 64, 64);
    const low = await encodedBytes(createSharpEncoder({ jpeg: { balanced: { quality: 1 } } }), input, path.join(dir, "low"));
    const high = await encodedBytes(createSharpEncoder({ jpeg: { balanced: { quality: 95 } } }), input, path.join(dir, "high"));
    assert.ok(high > low, `high ${high} low ${low}`);
  });

  it("applies a squoosh quality override", async () => {
    const dir = await tempDir("imgconv-squoosh-q-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 64, 64);
    const low = await encodedBytes(createSquooshEncoder({ jpeg: { balanced: { quality: 1 } } }), input, path.join(dir, "low"));
    const high = await encodedBytes(createSquooshEncoder({ jpeg: { balanced: { quality: 95 } } }), input, path.join(dir, "high"));
    assert.ok(high > low, `high ${high} low ${low}`);
  });

  it("encodes with imagemagick and applies a quality override", async (t) => {
    if (!(await findMagick())) {
      t.skip("ImageMagick is not installed");
      return;
    }
    const dir = await tempDir("imgconv-magick-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 64, 64);
    const lowEncoder = await createImageMagickEncoder({ jpeg: { balanced: { quality: 1 } } });
    if (!lowEncoder.supports("jpeg")) {
      t.skip("ImageMagick cannot write jpeg");
      return;
    }
    const highEncoder = await createImageMagickEncoder({ jpeg: { balanced: { quality: 95 } } });
    const low = await encodedBytes(lowEncoder, input, path.join(dir, "low"));
    const high = await encodedBytes(highEncoder, input, path.join(dir, "high"));
    assert.ok(high > low, `high ${high} low ${low}`);
  });

  it("keeps subfolders when writing into an output directory", async () => {
    const dir = await tempDir("imgconv-mirror-");
    const album = path.join(dir, "Album");
    await mkdir(path.join(album, "2024"), { recursive: true });
    await mkdir(path.join(album, "2025"));
    await writeJpeg(path.join(album, "2024", "shot.jpg"));
    await writeJpeg(path.join(album, "2025", "shot.jpg"));
    const outDir = path.join(dir, "out");
    const results = await convertPaths({
      inputs: [album],
      format: "avif",
      preset: "smaller",
      encoder,
      overwrite: false,
      keepMetadata: false,
      outDir,
    });
    assert.deepEqual(
      results.map((result) => result.outputPath),
      [path.join(outDir, "2024", "shot.avif"), path.join(outDir, "2025", "shot.avif")],
    );
    assert.deepEqual(
      results.map((result) => result.status),
      ["converted", "converted"],
    );
  });

  it("places several folders under their own names", async () => {
    const dir = await tempDir("imgconv-roots-");
    const vacation = path.join(dir, "Vacation");
    const scans = path.join(dir, "Scans");
    await mkdir(vacation);
    await mkdir(scans);
    await writeJpeg(path.join(vacation, "IMG_0001.jpg"));
    await writeJpeg(path.join(scans, "IMG_0001.jpg"));
    const outDir = path.join(dir, "out");
    const results = await convertPaths({
      inputs: [vacation, scans],
      format: "avif",
      preset: "smaller",
      encoder,
      overwrite: false,
      keepMetadata: false,
      outDir,
    });
    assert.deepEqual(
      results.map((result) => result.outputPath),
      [path.join(outDir, "Scans", "IMG_0001.avif"), path.join(outDir, "Vacation", "IMG_0001.avif")],
    );
    assert.deepEqual(
      results.map((result) => result.status),
      ["converted", "converted"],
    );
  });

  it("fails the second file when two roots share a folder name", async () => {
    const dir = await tempDir("imgconv-clash-");
    const left = path.join(dir, "left", "photos");
    const right = path.join(dir, "right", "photos");
    await mkdir(left, { recursive: true });
    await mkdir(right, { recursive: true });
    await writeJpeg(path.join(left, "photo.jpg"));
    await writeJpeg(path.join(right, "photo.jpg"));
    const results = await convertPaths({
      inputs: [left, right],
      format: "avif",
      preset: "smaller",
      encoder,
      overwrite: false,
      keepMetadata: false,
      outDir: path.join(dir, "out"),
    });
    const statuses = results.map((result) => result.status).sort();
    assert.deepEqual(statuses, ["converted", "failed"]);
  });

  it("fails the second file when output names differ only by case", async () => {
    const dir = await tempDir("imgconv-case-");
    await writeJpeg(path.join(dir, "Photo.jpg"));
    await writePng(path.join(dir, "photo.png"));
    const seen: string[] = [];
    const results = await convertPaths({
      inputs: [dir],
      format: "webp",
      preset: "balanced",
      encoder,
      overwrite: false,
      keepMetadata: false,
      outDir: path.join(dir, "out"),
      onResult: (result) => {
        seen.push(result.status);
      },
    });
    const statuses = results.map((result) => result.status).sort();
    assert.deepEqual(statuses, ["converted", "failed"]);
    assert.deepEqual(seen.toSorted(), ["converted", "failed"]);
    const failed = results.find((result) => result.status === "failed");
    assert.match(failed?.message ?? "", /Another input already writes this file/);
  });
});

async function encodedBytes(encoder: ImageEncoder, input: string, outDir: string): Promise<number> {
  const results = await convertPaths({
    inputs: [input],
    format: "jpeg",
    preset: "balanced",
    encoder,
    overwrite: false,
    keepMetadata: false,
    outDir,
  });
  assert.equal(results[0]?.status, "converted", results[0]?.message);
  const bytes = results[0]?.outputBytes;
  assert.ok(bytes);
  return bytes;
}

function isFormat(bytes: Buffer, format: "png" | "jpeg" | "webp" | "avif"): boolean {
  if (format === "jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (format === "png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (format === "webp") return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  const head = bytes.subarray(0, 32).toString("ascii");
  return head.includes("ftypavif") || head.includes("ftypavis") || head.includes("ftypmif1");
}
