import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { parseCanonicalFormat, parsePreset, type Format, type Preset } from "./formats.ts";

export const engineIds = ["sharp", "squoosh", "imagemagick", "external"] as const;
export type EngineId = (typeof engineIds)[number];

export type ChromaSubsampling = "4:2:0" | "4:4:4";

export interface SharpJpegParams {
  quality?: number;
  mozjpeg?: boolean;
  progressive?: boolean;
  trellisQuantisation?: boolean;
  overshootDeringing?: boolean;
  optimiseScans?: boolean;
}

export interface SharpWebpParams {
  quality?: number;
  effort?: number;
  smartSubsample?: boolean;
}

export interface SharpAvifParams {
  quality?: number;
  effort?: number;
  chromaSubsampling?: ChromaSubsampling;
}

export interface SharpPngParams {
  palette?: boolean;
  quality?: number;
  effort?: number;
  compressionLevel?: number;
  adaptiveFiltering?: boolean;
}

export interface SharpParams {
  jpeg?: Partial<Record<Preset, SharpJpegParams>>;
  webp?: Partial<Record<Preset, SharpWebpParams>>;
  avif?: Partial<Record<Preset, SharpAvifParams>>;
  png?: Partial<Record<Preset, SharpPngParams>>;
}

export interface SquooshJpegParams {
  quality?: number;
}

export interface SquooshWebpParams {
  quality?: number;
  method?: number;
}

export interface SquooshPngParams {
  level?: number;
}

export interface SquooshAvifParams {
  quality?: number;
  speed?: number;
  subsample?: number;
}

export interface SquooshParams {
  jpeg?: Partial<Record<Preset, SquooshJpegParams>>;
  webp?: Partial<Record<Preset, SquooshWebpParams>>;
  avif?: Partial<Record<Preset, SquooshAvifParams>>;
  png?: Partial<Record<Preset, SquooshPngParams>>;
}

export interface ImageMagickQualityParams {
  quality?: number;
}

export interface ImageMagickPngParams {
  compressionLevel?: number;
}

export interface ImageMagickParams {
  jpeg?: Partial<Record<Preset, ImageMagickQualityParams>>;
  webp?: Partial<Record<Preset, ImageMagickQualityParams>>;
  avif?: Partial<Record<Preset, ImageMagickQualityParams>>;
  png?: Partial<Record<Preset, ImageMagickPngParams>>;
}

export interface EngineParams {
  sharp?: SharpParams;
  squoosh?: SquooshParams;
  imagemagick?: ImageMagickParams;
}

export interface UserConfig {
  preset?: Preset;
  engine?: EngineId;
  params?: EngineParams;
}

type FieldKind = "number" | "boolean" | "chroma";

const sharpJpegFields = {
  quality: "number",
  mozjpeg: "boolean",
  progressive: "boolean",
  trellisQuantisation: "boolean",
  overshootDeringing: "boolean",
  optimiseScans: "boolean",
} as const satisfies Record<keyof SharpJpegParams, FieldKind>;

const sharpWebpFields = {
  quality: "number",
  effort: "number",
  smartSubsample: "boolean",
} as const satisfies Record<keyof SharpWebpParams, FieldKind>;

const sharpAvifFields = {
  quality: "number",
  effort: "number",
  chromaSubsampling: "chroma",
} as const satisfies Record<keyof SharpAvifParams, FieldKind>;

const sharpPngFields = {
  palette: "boolean",
  quality: "number",
  effort: "number",
  compressionLevel: "number",
  adaptiveFiltering: "boolean",
} as const satisfies Record<keyof SharpPngParams, FieldKind>;

const squooshJpegFields = {
  quality: "number",
} as const satisfies Record<keyof SquooshJpegParams, FieldKind>;

const squooshWebpFields = {
  quality: "number",
  method: "number",
} as const satisfies Record<keyof SquooshWebpParams, FieldKind>;

const squooshAvifFields = {
  quality: "number",
  speed: "number",
  subsample: "number",
} as const satisfies Record<keyof SquooshAvifParams, FieldKind>;

const squooshPngFields = {
  level: "number",
} as const satisfies Record<keyof SquooshPngParams, FieldKind>;

const imagemagickQualityFields = {
  quality: "number",
} as const satisfies Record<keyof ImageMagickQualityParams, FieldKind>;

const imagemagickPngFields = {
  compressionLevel: "number",
} as const satisfies Record<keyof ImageMagickPngParams, FieldKind>;

const sharpFormatFields = {
  jpeg: sharpJpegFields,
  webp: sharpWebpFields,
  avif: sharpAvifFields,
  png: sharpPngFields,
} as const satisfies Record<Format, Readonly<Record<string, FieldKind>>>;

const squooshFormatFields = {
  jpeg: squooshJpegFields,
  webp: squooshWebpFields,
  avif: squooshAvifFields,
  png: squooshPngFields,
} as const satisfies Record<Format, Readonly<Record<string, FieldKind>>>;

const imagemagickFormatFields = {
  jpeg: imagemagickQualityFields,
  webp: imagemagickQualityFields,
  avif: imagemagickQualityFields,
  png: imagemagickPngFields,
} as const satisfies Record<Format, Readonly<Record<string, FieldKind>>>;

export function engineChoice(): string {
  return `${engineIds.slice(0, -1).join(", ")}, or ${engineIds[engineIds.length - 1]}`;
}

export function parseEngine(value: string): EngineId | undefined {
  for (const id of engineIds) {
    if (id === value) return id;
  }
  return undefined;
}

export function defaultConfigPath(): string {
  return process.env.IMGCONV_CONFIG ?? path.join(homedir(), ".config", "imgconv", "config.json");
}

export async function readUserConfig(filePath = defaultConfigPath()): Promise<UserConfig> {
  let text: string;
  try {
    text = await readFile(filePath, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return {};
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not parse ${filePath}: ${message}`);
  }
  return parseUserConfig(parsed, filePath);
}

function parseUserConfig(value: unknown, filePath: string): UserConfig {
  const record = asRecord(value, `${filePath} must be a JSON object`);
  const config: UserConfig = {};
  for (const [key, item] of Object.entries(record)) {
    if (key === "preset") {
      config.preset = parseConfigPreset(item, filePath);
      continue;
    }
    if (key === "engine") {
      config.engine = parseConfigEngine(item, filePath);
      continue;
    }
    if (key === "params") {
      config.params = parseParams(item, filePath);
      continue;
    }
    throw new Error(`${filePath}: unknown field "${key}"`);
  }
  return config;
}

function parseConfigPreset(value: unknown, filePath: string): Preset {
  if (typeof value !== "string") throw new Error(`${filePath}: "preset" must be a string`);
  const preset = parsePreset(value);
  if (!preset) throw new Error(`${filePath}: unknown preset "${value}"`);
  return preset;
}

function parseConfigEngine(value: unknown, filePath: string): EngineId {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${filePath}: "engine" must be a string`);
  const engine = parseEngine(value);
  if (!engine) throw new Error(`${filePath}: unknown engine "${value}". Use ${engineChoice()}.`);
  return engine;
}

function parseParams(value: unknown, filePath: string): EngineParams {
  const record = asRecord(value, `${filePath}: "params" must be an object`);
  const params: EngineParams = {};
  for (const [key, item] of Object.entries(record)) {
    if (key === "sharp") {
      params.sharp = parseEngineParams<SharpParams>(item, sharpFormatFields, filePath, "params.sharp");
      continue;
    }
    if (key === "squoosh") {
      params.squoosh = parseEngineParams<SquooshParams>(item, squooshFormatFields, filePath, "params.squoosh");
      continue;
    }
    if (key === "imagemagick") {
      params.imagemagick = parseEngineParams<ImageMagickParams>(item, imagemagickFormatFields, filePath, "params.imagemagick");
      continue;
    }
    throw new Error(`${filePath}: unknown engine "${key}" in "params"`);
  }
  return params;
}

function parseEngineParams<T extends Partial<Record<Format, unknown>>>(
  value: unknown,
  fields: Readonly<Record<Format, Readonly<Record<string, FieldKind>>>>,
  filePath: string,
  location: string,
): T {
  const record = asRecord(value, `${filePath}: "${location}" must be an object`);
  const params: Partial<Record<Format, Partial<Record<Preset, object>>>> = {};
  for (const [key, item] of Object.entries(record)) {
    const format = parseCanonicalFormat(key);
    if (!format) throw new Error(`${filePath}: unknown format "${key}" in "${location}"`);
    const formatFields = fields[format];
    params[format] = parsePresetBlock(item, formatFields, filePath, `${location}.${format}`);
  }
  return params as T;
}

function parsePresetBlock(
  value: unknown,
  fields: Readonly<Record<string, FieldKind>>,
  filePath: string,
  location: string,
): Partial<Record<Preset, object>> {
  const record = asRecord(value, `${filePath}: "${location}" must be an object`);
  const parsed: Partial<Record<Preset, object>> = {};
  for (const [key, item] of Object.entries(record)) {
    const preset = parsePreset(key);
    if (!preset) throw new Error(`${filePath}: unknown preset "${key}" in "${location}"`);
    parsed[preset] = parseFields(item, fields, filePath, `${location}.${preset}`);
  }
  return parsed;
}

function parseFields(
  value: unknown,
  fields: Readonly<Record<string, FieldKind>>,
  filePath: string,
  location: string,
): object {
  const record = asRecord(value, `${filePath}: "${location}" must be an object`);
  const parsed: Record<string, number | boolean | ChromaSubsampling> = {};
  for (const [key, item] of Object.entries(record)) {
    const kind = fields[key];
    if (kind === undefined) throw new Error(`${filePath}: unknown field "${location}.${key}"`);
    parsed[key] = parseField(item, kind, filePath, `${location}.${key}`);
  }
  return parsed;
}

function parseField(value: unknown, kind: FieldKind, filePath: string, location: string): number | boolean | ChromaSubsampling {
  if (kind === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`${filePath}: "${location}" must be a number`);
    }
    return value;
  }
  if (kind === "boolean") {
    if (typeof value !== "boolean") throw new Error(`${filePath}: "${location}" must be a boolean`);
    return value;
  }
  if (value !== "4:2:0" && value !== "4:4:4") {
    throw new Error(`${filePath}: "${location}" must be "4:2:0" or "4:4:4"`);
  }
  return value;
}

function asRecord(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(message);
  return value as Record<string, unknown>;
}
