import { builtinParams } from "../../../src/builtin-params.ts";
import { defaultEnginesPath } from "../../../src/create-encoder.ts";
import type { Format, Preset } from "../../../src/formats.ts";
import { parseFormat, parsePreset } from "../../../src/formats.ts";
import { fieldsFor } from "../../../src/param-fields.ts";
import type { EngineId, EngineParams, UserConfig } from "../../../src/user-config.ts";
import { defaultConfigPath, parseEngine, readUserConfig, writeUserConfig } from "../../../src/user-config.ts";
import { blockFromDraft, withPresetBlock, type ParamsTree } from "../shared/params.ts";
import type { AppState, ConvertControls, FieldDescription, ParamValue, SaveDraft } from "../shared/types.ts";
import { readSession, writeSession } from "./session.ts";

export async function getState(): Promise<AppState> {
  const config = await readUserConfig();
  const session = readSession();
  const settings = controlsFrom(config, session);
  return {
    settings,
    configPath: defaultConfigPath(),
    enginesFile: settings.enginesPath || defaultEnginesPath(),
    fields: describe(settings, config.params),
  };
}

export async function updateControls(input: ConvertControls): Promise<AppState> {
  const settings = parseControls(input);
  writeSession(settings);
  const config = await readUserConfig();
  await writeUserConfig({
    engine: settings.engine,
    preset: settings.preset,
    ...(config.params === undefined ? {} : { params: config.params }),
  });
  return getState();
}

export async function saveDraft(draft: SaveDraft): Promise<AppState> {
  const settings = parseControls(draft.settings);
  writeSession(settings);
  const config = await readUserConfig();
  const described = describe(settings, config.params);
  let params = (config.params ?? {}) as ParamsTree;
  if (settings.engine !== "external") {
    params = withPresetBlock(
      params,
      settings.engine,
      settings.format,
      settings.preset,
      blockFromDraft(described, draft.values),
    );
  }
  const next: UserConfig = { engine: settings.engine, preset: settings.preset };
  if (Object.keys(params).length > 0) next.params = params as EngineParams;
  await writeUserConfig(next);
  return getState();
}

export function describe(settings: ConvertControls, params: EngineParams | undefined): FieldDescription[] {
  if (settings.engine === "external") return [];
  const builtins = builtinParams(settings.engine, settings.format, settings.preset);
  return fieldsFor(settings.engine, settings.format).map((field) => {
    const builtin = builtins[field.name];
    const value = readOverride(params, settings.engine, settings.format, settings.preset, field.name);
    const described: FieldDescription = { name: field.name, kind: field.kind };
    if (builtin !== undefined) described.builtin = builtin;
    if (value !== undefined) described.value = value;
    return described;
  });
}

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
  };
}

function controlsFrom(config: UserConfig, session: ReturnType<typeof readSession>): ConvertControls {
  return {
    format: session.format,
    preset: config.preset ?? "balanced",
    engine: config.engine ?? "sharp",
    overwrite: session.overwrite,
    keepMetadata: session.keepMetadata,
    outDir: session.outDir,
    enginesPath: session.enginesPath,
  };
}

function readOverride(
  params: EngineParams | undefined,
  engine: EngineId,
  format: Format,
  preset: Preset,
  name: string,
): ParamValue | undefined {
  if (engine === "external" || params === undefined) return undefined;
  const engineParams = params[engine];
  if (!engineParams) return undefined;
  const formatParams = engineParams[format] as Partial<Record<Preset, Record<string, unknown>>> | undefined;
  const block = formatParams?.[preset];
  const value = block?.[name];
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "string") return value;
  return undefined;
}
