import { constants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import type { Format, Preset } from "../formats.ts";
import { captureCommand, runCommand } from "../run-command.ts";
import type { ImageMagickParams } from "../user-config.ts";

const jpegQuality = { smaller: 70, balanced: 80, best: 88 } satisfies Record<Preset, number>;
const webpQuality = { smaller: 68, balanced: 78, best: 86 } satisfies Record<Preset, number>;
const avifQuality = { smaller: 50, balanced: 60, best: 70 } satisfies Record<Preset, number>;

export async function findMagick(searchPath = process.env.PATH ?? ""): Promise<string | undefined> {
  if (await commandExists("magick", searchPath)) return "magick";
  if (await commandExists("convert", searchPath)) return "convert";
  return undefined;
}

export async function createImageMagickEncoder(params?: ImageMagickParams): Promise<ImageEncoder> {
  const command = await findMagick();
  if (!command) {
    throw new Error("ImageMagick was not found. Install magick or convert, or choose another engine.");
  }
  const writable = await imageMagickFormats(command);
  return {
    id: "imagemagick",
    supports(format: Format): boolean {
      return writable.has(format);
    },
    async encode(request: EncodeRequest): Promise<void> {
      if (!writable.has(request.format)) {
        throw new Error(`ImageMagick cannot write ${request.format}`);
      }
      await runCommand(command, magickArgs(request, params));
    },
  };
}

function magickArgs(request: EncodeRequest, params: ImageMagickParams | undefined): string[] {
  const args = [request.inputPath, "-auto-orient"];
  if (!request.keepMetadata) args.push("-strip");
  if (request.format === "png") {
    const level = params?.png?.[request.preset]?.compressionLevel ?? 9;
    args.push("-define", `png:compression-level=${level}`);
  } else {
    args.push("-quality", String(qualityFor(request.format, request.preset, params)));
  }
  args.push(request.outputPath);
  return args;
}

export function imageMagickPresetValues(format: Format, preset: Preset): Record<string, number> {
  if (format === "png") return { compressionLevel: 9 };
  if (format === "webp") return { quality: webpQuality[preset] };
  if (format === "avif") return { quality: avifQuality[preset] };
  return { quality: jpegQuality[preset] };
}

function qualityFor(format: Format, preset: Preset, params: ImageMagickParams | undefined): number {
  if (format === "webp") return params?.webp?.[preset]?.quality ?? webpQuality[preset];
  if (format === "avif") return params?.avif?.[preset]?.quality ?? avifQuality[preset];
  if (format === "jpeg") return params?.jpeg?.[preset]?.quality ?? jpegQuality[preset];
  throw new Error(`ImageMagick has no quality setting for ${format}`);
}

async function imageMagickFormats(command: string): Promise<Set<Format>> {
  let result;
  try {
    result = await captureCommand(command, ["-list", "format"]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not run ${command}: ${message}`);
  }
  if (result.code !== 0) {
    const detail = (result.stderr || result.stdout).trim();
    throw new Error(`${command} -list format exited with ${result.code}${detail ? `: ${detail}` : ""}`);
  }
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

async function commandExists(command: string, searchPath: string): Promise<boolean> {
  for (const directory of searchPath.split(path.delimiter)) {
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
