import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import type { Format, Preset } from "../formats.ts";
import type { SquooshParams } from "../user-config.ts";

const require = createRequire(import.meta.url);

const jpegQuality = { smaller: 70, balanced: 80, best: 88 } satisfies Record<Preset, number>;
const webpQuality = { smaller: 68, balanced: 78, best: 86 } satisfies Record<Preset, number>;
const avifCq = { smaller: 40, balanced: 33, best: 24 } satisfies Record<Preset, number>;
const avifSpeed = { smaller: 8, balanced: 6, best: 4 } satisfies Record<Preset, number>;

interface EncodedImage {
  binary: Uint8Array;
}

interface SquooshImage {
  encode(options: Record<string, unknown>): Promise<void>;
  encodedWith: Partial<Record<string, Promise<EncodedImage>>>;
}

interface SquooshPool {
  ingestImage(data: Uint8Array): SquooshImage;
  close(): Promise<void>;
}

interface LibSquoosh {
  ImagePool: new (threads: number) => SquooshPool;
}

let patchInstalled = false;

function installWorkerPatch(): void {
  if (patchInstalled) return;
  require(fileURLToPath(new URL("./squoosh-worker.cjs", import.meta.url)));
  patchInstalled = true;
}

function squooshCodec(format: Format): string {
  if (format === "jpeg") return "mozjpeg";
  if (format === "png") return "oxipng";
  return format;
}

function squooshOptions(format: Format, preset: Preset, params?: SquooshParams): Record<string, number> {
  const override = params?.[format]?.[preset] ?? {};
  if (format === "jpeg") return { quality: jpegQuality[preset], ...override };
  if (format === "webp") return { quality: webpQuality[preset], method: 6, ...override };
  if (format === "png") return { level: 2, ...override };
  return { cqLevel: avifCq[preset], speed: avifSpeed[preset], subsample: 1, ...override };
}

export function describeSquooshPreset(format: Format, preset: Preset): string {
  const codec = squooshCodec(format);
  const pairs = Object.entries(squooshOptions(format, preset))
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
  if (format === "png") return `libsquoosh ${codec} ${pairs} (lossless, same pixels at every preset)`;
  return `libsquoosh ${codec} ${pairs}`;
}

export function createSquooshEncoder(params?: SquooshParams): ImageEncoder {
  installWorkerPatch();
  const { ImagePool } = require("@frostoven/libsquoosh") as LibSquoosh;
  return {
    id: "squoosh",
    supports(_format: Format): boolean {
      return true;
    },
    async encode(request: EncodeRequest): Promise<void> {
      if (request.keepMetadata) {
        throw new Error("squoosh cannot keep metadata");
      }
      const codec = squooshCodec(request.format);
      const pool = new ImagePool(1);
      try {
        const bytes = await readFile(request.inputPath);
        const image = pool.ingestImage(bytes);
        await image.encode({ [codec]: squooshOptions(request.format, request.preset, params) });
        const encoded = await image.encodedWith[codec];
        if (!encoded) throw new Error(`squoosh did not encode ${request.format}`);
        await writeFile(request.outputPath, encoded.binary);
      } finally {
        await pool.close();
      }
    },
  };
}
