import { imageMagickPresetValues } from "./engines/imagemagick-engine.ts";
import { squooshOptions } from "./engines/squoosh-engine.ts";
import type { Format, Preset } from "./formats.ts";
import { avifOptions, jpegOptions, pngOptions, webpOptions } from "./presets.ts";
import type { EngineId } from "./user-config.ts";

export function builtinParams(
  engine: EngineId,
  format: Format,
  preset: Preset,
): Record<string, number | boolean | string> {
  if (engine === "external") return {};
  if (engine === "sharp") return plain(sharpBuiltin(format, preset));
  if (engine === "squoosh") return plain(squooshOptions(format, preset));
  return imageMagickPresetValues(format, preset);
}

function sharpBuiltin(format: Format, preset: Preset): object {
  if (format === "jpeg") return jpegOptions(preset);
  if (format === "webp") return webpOptions(preset);
  if (format === "avif") return avifOptions(preset);
  return pngOptions(preset);
}

function plain(value: object): Record<string, number | boolean | string> {
  const out: Record<string, number | boolean | string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "number" || typeof item === "boolean" || typeof item === "string") out[key] = item;
  }
  return out;
}
