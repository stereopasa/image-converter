import { parseFormat, parsePreset } from "../../../src/formats.ts";
import { parseCustomScale } from "../../../src/scale.ts";
import { parseEngine } from "../../../src/user-config.ts";
import type { ConvertControls } from "./types.ts";

export function parseControls(input: ConvertControls): ConvertControls {
  const format = parseFormat(input.format);
  const preset = parsePreset(input.preset);
  const engine = parseEngine(input.engine);
  if (!format) throw new Error(`Unknown format "${input.format}".`);
  if (!preset) throw new Error(`Unknown preset "${input.preset}".`);
  if (!engine) throw new Error(`Unknown engine "${input.engine}".`);
  return {
    format,
    preset,
    engine,
    overwrite: input.overwrite === true,
    keepMetadata: input.keepMetadata === true,
    outDir: typeof input.outDir === "string" ? input.outDir : "",
    enginesPath: typeof input.enginesPath === "string" ? input.enginesPath : "",
    scale: parseCustomScale(input.scale),
  };
}
