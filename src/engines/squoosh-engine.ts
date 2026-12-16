import { readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { Worker as NodeWorker } from "node:worker_threads";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import type { Format, Preset } from "../formats.ts";
import { scaledOrientedSize } from "../oriented-size.ts";
import { jpegQuality, squooshAvifQuality, squooshAvifSpeed, webpQuality } from "../preset-numbers.ts";
import type { SquooshParams } from "../user-config.ts";

const mozjpegDefaults = {
  baseline: false,
  progressive: true,
  optimize_coding: true,
  smoothing: 0,
  color_space: 3,
  quant_table: 3,
  trellis_quant: true,
  trellis_quant_dc: true,
  trellis_multipass: false,
  trellis_opt_zero: false,
  trellis_opt_table: false,
  trellis_loops: 1,
  auto_subsample: true,
  chroma_subsample: 2,
  separate_chroma_quality: false,
  overshoot_deringing: true,
};

const webpDefaults = {
  sns_strength: 50,
  filter_strength: 60,
  filter_sharpness: 0,
  filter_type: 1,
  partitions: 0,
  segments: 4,
  pass: 1,
  preprocessing: 0,
  autofilter: 0,
  alpha_compression: 1,
  alpha_filtering: 1,
  alpha_quality: 100,
  lossless: 0,
  exact: 0,
  image_hint: 0,
  thread_level: 1,
  near_lossless: 100,
  use_sharp_yuv: 0,
};

const avifDefaults = {
  qualityAlpha: -1,
  denoiseLevel: 0,
  aqMode: 0,
  enableSharpYUV: false,
  tune: 0,
  channelDepth: 8,
  premultiplyAlpha: false,
  progressive: false,
  progressiveQuality: 25,
  scalingMode: 1,
  blur: 0,
  postBlur: 0,
  previewProgressiveFrame: false,
  independentMainLayer: false,
  tiling: 0,
};

interface EncodeModule {
  encode(data: Uint8Array, width: number, height: number, options: object): Uint8Array | null;
}

interface OxiModule {
  default(options: { module_or_path: Uint8Array }): Promise<unknown>;
  optimise(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    level: number,
    interlace: boolean,
    preserveAlpha: boolean,
  ): Uint8Array;
}

type ModuleFactory = (options?: object) => Promise<EncodeModule>;

const workers: NodeWorker[] = [];
let hostInstalled = false;
let mozjpegModule: Promise<EncodeModule> | undefined;
let webpModule: Promise<EncodeModule> | undefined;
let avifModule: Promise<EncodeModule> | undefined;
let oxipngModule: Promise<OxiModule> | undefined;

let codecRoot: URL | undefined;

export function setSquooshCodecRoot(directory: string): void {
  const href = pathToFileURL(directory).href;
  codecRoot = new URL(href.endsWith("/") ? href : `${href}/`);
}

function codecUrl(name: string): URL {
  if (codecRoot) return new URL(`squoosh-codecs/${name}`, codecRoot);
  return new URL(`./squoosh-codecs/${name}`, import.meta.url);
}

function pthreadEntry(): URL {
  if (codecRoot) return new URL("squoosh-pthread.cjs", codecRoot);
  return new URL("./squoosh-pthread.cjs", import.meta.url);
}

function localPath(input: unknown): string | undefined {
  if (typeof input === "string") {
    if (input.startsWith("file:")) return fileURLToPath(input);
    if (input.startsWith("/") || /^[A-Za-z]:[\\/]/.test(input)) return input;
  }
  if (input instanceof URL && input.protocol === "file:") return fileURLToPath(input);
  return undefined;
}

function installHost(): void {
  if (hostInstalled) return;
  hostInstalled = true;
  const host = globalThis as typeof globalThis & {
    WorkerGlobalScope?: unknown;
    self?: typeof globalThis;
    addEventListener?: (...args: unknown[]) => void;
    removeEventListener?: (...args: unknown[]) => void;
  };
  host.WorkerGlobalScope = host.WorkerGlobalScope ?? function WorkerGlobalScope() {};
  host.self = host.self ?? globalThis;
  if (typeof host.addEventListener !== "function") {
    host.addEventListener = () => {};
    host.removeEventListener = () => {};
  }

  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const file = localPath(input);
    if (file !== undefined) {
      const body = readFileSync(file);
      return new Response(body, { status: 200, headers: { "content-type": "application/wasm" } });
    }
    return nativeFetch(input as RequestInfo, init);
  }) as typeof fetch;

  const xhr = class {
    url = "";
    response: ArrayBuffer = new ArrayBuffer(0);
    open(_method: string, url: string): void {
      this.url = url;
    }
    send(): void {
      const file = localPath(this.url);
      if (file === undefined) throw new Error(`xhr ${this.url}`);
      const bytes = readFileSync(file);
      this.response = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
  (globalThis as { XMLHttpRequest?: unknown }).XMLHttpRequest = xhr;

  globalThis.Worker = class Worker {
    node: NodeWorker;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: ((error: unknown) => void) | null = null;
    constructor(url: URL | string, options: { name?: string } = {}) {
      const href = url instanceof URL ? url.href : String(url);
      this.node = new NodeWorker(pthreadEntry(), { workerData: { href, name: options.name ?? "" } });
      workers.push(this.node);
      this.node.on("message", (data) => this.onmessage?.({ data }));
      this.node.on("error", (error) => this.onerror?.(error));
    }
    postMessage(data: unknown, transfer?: unknown): void {
      this.node.postMessage(data, Array.isArray(transfer) ? transfer : []);
    }
    terminate(): Promise<number> {
      return this.node.terminate();
    }
  } as unknown as typeof globalThis.Worker;
}

async function loadEmscripten(name: string): Promise<EncodeModule> {
  installHost();
  const started = workers.length;
  const factory = ((await import(codecUrl(name).href)) as { default: ModuleFactory }).default;
  const module = await factory();
  for (const worker of workers.slice(started)) worker.unref();
  return module;
}

function loadMozjpeg(): Promise<EncodeModule> {
  mozjpegModule ??= loadEmscripten("mozjpeg_enc.js");
  return mozjpegModule;
}

function loadWebp(): Promise<EncodeModule> {
  webpModule ??= loadEmscripten("webp_enc.js");
  return webpModule;
}

function loadAvif(): Promise<EncodeModule> {
  avifModule ??= loadEmscripten("avif_enc_mt.js");
  return avifModule;
}

function loadOxipng(): Promise<OxiModule> {
  oxipngModule ??= (async () => {
    installHost();
    const imported = (await import(codecUrl("squoosh_oxipng.js").href)) as OxiModule;
    const wasm = await readFile(codecUrl("squoosh_oxipng_bg.wasm"));
    await imported.default({ module_or_path: wasm });
    return imported;
  })();
  return oxipngModule;
}

function squooshCodec(format: Format): string {
  if (format === "jpeg") return "mozjpeg";
  if (format === "png") return "oxipng";
  return format;
}

export function squooshOptions(format: Format, preset: Preset, params?: SquooshParams): Record<string, number> {
  const override = params?.[format]?.[preset] ?? {};
  switch (format) {
    case "jpeg":
      return { quality: jpegQuality[preset], ...override };
    case "webp":
      return { quality: webpQuality[preset], method: 6, ...override };
    case "png":
      return { level: 2, ...override };
    case "avif":
      return { quality: squooshAvifQuality[preset], speed: squooshAvifSpeed[preset], subsample: 1, ...override };
    default: {
      const never: never = format;
      return never;
    }
  }
}

function copyBytes(bytes: Uint8Array | null, format: Format): Uint8Array {
  if (!bytes || bytes.length === 0) throw new Error(`squoosh did not encode ${format}`);
  return new Uint8Array(bytes);
}

export function describeSquooshPreset(format: Format, preset: Preset): string {
  const codec = squooshCodec(format);
  const pairs = Object.entries(squooshOptions(format, preset))
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
  if (format === "png") return `squoosh ${codec} ${pairs} (lossless, same pixels at every preset)`;
  return `squoosh ${codec} ${pairs}`;
}

export function createSquooshEncoder(params?: SquooshParams): ImageEncoder {
  return {
    id: "squoosh",
    supports(_format: Format): boolean {
      return true;
    },
    async encode(request: EncodeRequest): Promise<void> {
      if (request.keepMetadata) {
        throw new Error("squoosh cannot keep metadata");
      }
      let pipeline = sharp(request.inputPath, { failOn: "none" }).rotate().ensureAlpha();
      if (request.scale !== undefined) {
        const size = await scaledOrientedSize(request.inputPath, request.scale);
        pipeline = pipeline.resize(size.width, size.height, { fit: "fill" });
      }
      const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
      if (!info.width || !info.height) throw new Error("squoosh could not read the image");
      const rgba = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
      const knobs = squooshOptions(request.format, request.preset, params);
      let encoded: Uint8Array;
      switch (request.format) {
        case "jpeg": {
          const quality = knobs.quality ?? jpegQuality[request.preset];
          const module = await loadMozjpeg();
          encoded = copyBytes(
            module.encode(rgba, info.width, info.height, { ...mozjpegDefaults, ...knobs, quality, chroma_quality: quality }),
            request.format,
          );
          break;
        }
        case "webp": {
          const module = await loadWebp();
          encoded = copyBytes(module.encode(rgba, info.width, info.height, { ...webpDefaults, ...knobs }), request.format);
          break;
        }
        case "avif": {
          const module = await loadAvif();
          encoded = copyBytes(module.encode(rgba, info.width, info.height, { ...avifDefaults, ...knobs }), request.format);
          break;
        }
        case "png": {
          const oxipng = await loadOxipng();
          const pixels = new Uint8ClampedArray(rgba);
          encoded = copyBytes(
            oxipng.optimise(pixels, info.width, info.height, knobs.level ?? 2, false, false),
            request.format,
          );
          break;
        }
        default: {
          const never: never = request.format;
          throw new Error(`Unsupported format ${never}`);
        }
      }
      await writeFile(request.outputPath, encoded);
    },
  };
}
