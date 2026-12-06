import type { Format } from "./formats.ts";
import type {
  ImageMagickParams,
  ImageMagickPngParams,
  ImageMagickQualityParams,
  SharpAvifParams,
  SharpJpegParams,
  SharpParams,
  SharpPngParams,
  SharpWebpParams,
  SquooshAvifParams,
  SquooshJpegParams,
  SquooshParams,
  SquooshPngParams,
  SquooshWebpParams,
} from "./user-config.ts";

export type FieldKind = "number" | "boolean" | "chroma";

export interface ParamField {
  name: string;
  kind: FieldKind;
}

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

export const paramFieldKinds = {
  sharp: {
    jpeg: sharpJpegFields,
    webp: sharpWebpFields,
    avif: sharpAvifFields,
    png: sharpPngFields,
  },
  squoosh: {
    jpeg: squooshJpegFields,
    webp: squooshWebpFields,
    avif: squooshAvifFields,
    png: squooshPngFields,
  },
  imagemagick: {
    jpeg: imagemagickQualityFields,
    webp: imagemagickQualityFields,
    avif: imagemagickQualityFields,
    png: imagemagickPngFields,
  },
} as const satisfies Record<"sharp" | "squoosh" | "imagemagick", Record<Format, Readonly<Record<string, FieldKind>>>> & {
  sharp: Record<keyof SharpParams, Readonly<Record<string, FieldKind>>>;
  squoosh: Record<keyof SquooshParams, Readonly<Record<string, FieldKind>>>;
  imagemagick: Record<keyof ImageMagickParams, Readonly<Record<string, FieldKind>>>;
};

export function fieldsFor(engine: keyof typeof paramFieldKinds, format: Format): ParamField[] {
  return Object.entries(paramFieldKinds[engine][format]).map(([name, kind]) => ({ name, kind }));
}
