import type { ParamValue } from "./types.ts";

export interface DraftField {
  name: string;
  builtin?: ParamValue;
}

export interface ParamsTree {
  sharp?: FormatTree;
  squoosh?: FormatTree;
  imagemagick?: FormatTree;
}

type FormatTree = Partial<Record<string, Partial<Record<string, Record<string, ParamValue>>>>>;
type EngineKey = "sharp" | "squoosh" | "imagemagick";

export function blockFromDraft(
  fields: readonly DraftField[],
  draft: Record<string, ParamValue | undefined>,
): Record<string, ParamValue> | undefined {
  const block: Record<string, ParamValue> = {};
  for (const field of fields) {
    const value = draft[field.name];
    if (value === undefined) continue;
    if (typeof value === "number" && !Number.isFinite(value)) continue;
    if (Object.is(value, field.builtin)) continue;
    block[field.name] = value;
  }
  return Object.keys(block).length > 0 ? block : undefined;
}

export function withPresetBlock(
  params: ParamsTree | undefined,
  engine: EngineKey,
  format: string,
  preset: string,
  block: Record<string, ParamValue> | undefined,
): ParamsTree {
  const next: ParamsTree = structuredClone(params ?? {});
  const formats: FormatTree = { ...(next[engine] ?? {}) };
  const presets = { ...(formats[format] ?? {}) };
  if (block) presets[preset] = block;
  else delete presets[preset];
  if (Object.keys(presets).length === 0) delete formats[format];
  else formats[format] = presets;
  if (Object.keys(formats).length === 0) delete next[engine];
  else next[engine] = formats;
  return next;
}
