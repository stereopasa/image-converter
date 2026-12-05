import { constants } from "node:fs";
import { access, copyFile, mkdtemp, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createSharpEncoder } from "../src/engines/sharp-engine.ts";
import { extensionFor, presets, type Format, type Preset } from "../src/formats.ts";
import { describeSharpPreset } from "../src/presets.ts";
import { captureCommand, runCommand } from "../src/run-command.ts";

const sharpEncoder = createSharpEncoder();
const jpegQuality = { smaller: 70, balanced: 80, best: 88 } satisfies Record<Preset, number>;
const webpQuality = { smaller: 68, balanced: 78, best: 86 } satisfies Record<Preset, number>;
const avifQuality = { smaller: 50, balanced: 60, best: 70 } satisfies Record<Preset, number>;
const avifSpeed = { smaller: 8, balanced: 6, best: 4 } satisfies Record<Preset, number>;
const squooshCq = { smaller: 40, balanced: 33, best: 24 } satisfies Record<Preset, number>;

export interface BenchJob {
  converter: string;
  format: Format;
  preset: Preset;
  settings: string;
  accepts(extension: string): boolean;
  encode(input: string, output: string): Promise<void>;
}

export async function commandExists(command: string): Promise<boolean> {
  for (const directory of (process.env.PATH ?? "").split(path.delimiter)) {
    if (!directory) continue;
    try {
      await access(path.join(directory, command), constants.X_OK);
      return true;
    } catch {
      // Try the next PATH entry.
    }
  }
  return false;
}

export async function toolVersion(command: string, args: readonly string[]): Promise<string | undefined> {
  if (!(await commandExists(command))) return undefined;
  try {
    const result = await captureCommand(command, args);
    const line = `${result.stdout}\n${result.stderr}`
      .split("\n")
      .map((item) => item.trim())
      .find((item) => item.length > 0);
    return line;
  } catch {
    return "unavailable";
  }
}

export async function buildJobs(): Promise<BenchJob[]> {
  const jobs: BenchJob[] = [];
  for (const format of ["avif", "webp", "jpeg", "png"] as const) {
    for (const preset of presets) {
      jobs.push({
        converter: "sharp",
        format,
        preset,
        settings: describeSharpPreset(format, preset),
        accepts: imageExtension,
        encode: (input, output) =>
          sharpEncoder.encode({ inputPath: input, outputPath: output, format, preset, keepMetadata: false }),
      });
    }
  }

  if (await commandExists("avifenc")) {
    for (const preset of presets) {
      const quality = avifQuality[preset];
      const speed = avifSpeed[preset];
      jobs.push({
        converter: "avifenc",
        format: "avif",
        preset,
        settings: `avifenc -c aom -y 420 -q ${quality} -s ${speed} --jobs all`,
        accepts: jpegOrPng,
        encode: (input, output) =>
          runCommand("avifenc", [
            "--jobs",
            "all",
            "-c",
            "aom",
            "-y",
            "420",
            "--ignore-exif",
            "-q",
            String(quality),
            "-s",
            String(speed),
            input,
            output,
          ]),
      });
    }
  }

  if (await commandExists("cwebp")) {
    for (const preset of presets) {
      const quality = webpQuality[preset];
      jobs.push({
        converter: "cwebp",
        format: "webp",
        preset,
        settings: `cwebp -q ${quality} -m 6 -sharp_yuv`,
        accepts: jpegOrPng,
        encode: (input, output) =>
          runCommand("cwebp", ["-q", String(quality), "-m", "6", "-metadata", "icc", "-sharp_yuv", input, "-o", output]),
      });
    }
  }

  if ((await commandExists("cjpeg")) && (await commandExists("convert"))) {
    for (const preset of presets) {
      const quality = jpegQuality[preset];
      jobs.push({
        converter: "cjpeg",
        format: "jpeg",
        preset,
        settings: `libjpeg-turbo cjpeg -quality ${quality} -optimize -progressive, decoded through ImageMagick PPM`,
        accepts: jpegOrPng,
        encode: (input, output) => encodeCjpeg(input, output, quality),
      });
    }
  }

  if (await commandExists("jpegoptim")) {
    for (const preset of presets) {
      const quality = jpegQuality[preset];
      jobs.push({
        converter: "jpegoptim",
        format: "jpeg",
        preset,
        settings: `jpegoptim --max=${quality} --strip-all`,
        accepts: (extension) => extension === ".jpg" || extension === ".jpeg",
        encode: (input, output) => encodeJpegoptim(input, output, quality),
      });
    }
  }

  if (await commandExists("oxipng")) {
    jobs.push({
      converter: "oxipng",
      format: "png",
      preset: "balanced",
      settings: "oxipng -o 4 --strip safe (lossless, same pixels at every effort)",
      accepts: (extension) => extension === ".png",
      encode: (input, output) => runCommand("oxipng", ["-o", "4", "--strip", "safe", "--out", output, input]),
    });
  }

  const magick = (await commandExists("magick")) ? "magick" : (await commandExists("convert")) ? "convert" : undefined;
  if (magick) {
    const formats = await imageMagickFormats(magick);
    for (const format of ["avif", "webp", "jpeg", "png"] as const) {
      if (!formats.has(format)) continue;
      const usablePresets = format === "png" ? (["balanced"] as const) : presets;
      for (const preset of usablePresets) {
        const quality = format === "png" ? undefined : qualityFor(format, preset);
        jobs.push({
          converter: "imagemagick",
          format,
          preset,
          settings:
            format === "png"
              ? `${magick} png:compression-level=9`
              : `${magick} -quality ${quality}`,
          accepts: jpegOrPng,
          encode: (input, output) => encodeMagick(magick, input, output, format, quality),
        });
      }
    }
  }

  if (await commandExists("squoosh-cli")) {
    for (const format of ["avif", "webp", "jpeg", "png"] as const) {
      jobs.push(squooshJob(format, "balanced"));
    }
  }

  return jobs;
}

function squooshJob(format: Format, preset: Preset): BenchJob {
  const flag = squooshFlag(format);
  const config = squooshConfig(format, preset);
  return {
    converter: "squoosh",
    format,
    preset,
    settings: `squoosh-cli --${flag} ${JSON.stringify(config)}`,
    accepts: jpegOrPng,
    encode: (input, output) => encodeSquoosh(flag, config, input, output, format),
  };
}

function squooshFlag(format: Format): string {
  if (format === "jpeg") return "mozjpeg";
  if (format === "png") return "oxipng";
  return format;
}

function squooshConfig(format: Format, preset: Preset): Record<string, number> {
  if (format === "jpeg") return { quality: jpegQuality[preset] };
  if (format === "webp") return { quality: webpQuality[preset], method: 6 };
  if (format === "png") return { level: 2 };
  return { cqLevel: squooshCq[preset], speed: avifSpeed[preset], subsample: 1 };
}

async function encodeSquoosh(
  flag: string,
  config: Record<string, number>,
  input: string,
  output: string,
  format: Format,
): Promise<void> {
  const directory = await mkdtemp(path.join(tmpdir(), "imgconv-squoosh-"));
  try {
    await runCommand("squoosh-cli", ["--output-dir", directory, `--${flag}`, JSON.stringify(config), input]);
    const produced = path.join(directory, `${path.parse(input).name}${extensionFor(format)}`);
    await rename(produced, output);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function encodeJpegoptim(input: string, output: string, quality: number): Promise<void> {
  const directory = await mkdtemp(path.join(tmpdir(), "imgconv-jpegoptim-"));
  try {
    await runCommand("jpegoptim", ["--dest", directory, `--max=${quality}`, "--strip-all", input]);
    const produced = path.join(directory, path.basename(input));
    try {
      await rename(produced, output);
    } catch (error) {
      const missing = error && typeof error === "object" && "code" in error && error.code === "ENOENT";
      if (!missing) throw error;
      await copyFile(input, output);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function encodeCjpeg(input: string, output: string, quality: number): Promise<void> {
  const ppm = `${output}.ppm`;
  try {
    await runCommand("convert", [input, "-auto-orient", `pnm:${ppm}`]);
    await runCommand("cjpeg", ["-quality", String(quality), "-optimize", "-progressive", "-outfile", output, ppm]);
  } finally {
    await rm(ppm, { force: true });
  }
}

async function encodeMagick(
  command: string,
  input: string,
  output: string,
  format: Format,
  quality: number | undefined,
): Promise<void> {
  const args = [input, "-auto-orient", "-strip"];
  if (format === "png") args.push("-define", "png:compression-level=9");
  else if (quality !== undefined) args.push("-quality", String(quality));
  args.push(output);
  await runCommand(command, args);
}

async function imageMagickFormats(command: string): Promise<Set<Format>> {
  const result = await captureCommand(command, ["-list", "format"]);
  const names: Record<string, Format> = { AVIF: "avif", WEBP: "webp", JPEG: "jpeg", PNG: "png" };
  const found = new Set<Format>();
  for (const line of `${result.stdout}\n${result.stderr}`.split("\n")) {
    const tokens = line.trim().split(/\s+/);
    const formatName = tokens[0]?.replace("*", "");
    if (!formatName) continue;
    const format = names[formatName];
    if (!format) continue;
    const mode = tokens.find((token) => /^[r-][w-][+.-]$/.test(token));
    if (mode?.includes("w")) found.add(format);
  }
  return found;
}

function qualityFor(format: Format, preset: Preset): number {
  if (format === "webp") return webpQuality[preset];
  if (format === "avif") return avifQuality[preset];
  return jpegQuality[preset];
}

function imageExtension(extension: string): boolean {
  return [".png", ".jpg", ".jpeg", ".webp", ".avif"].includes(extension);
}

function jpegOrPng(extension: string): boolean {
  return extension === ".jpg" || extension === ".jpeg" || extension === ".png";
}
