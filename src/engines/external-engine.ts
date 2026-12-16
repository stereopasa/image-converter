import { readFile } from "node:fs/promises";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import { parseCanonicalFormat, type Format, type Preset } from "../formats.ts";
import { runCommand } from "../run-command.ts";

interface FormatCommand {
  command: string;
  args: string[];
  values?: Partial<Record<Preset, Record<string, string>>>;
}

export interface EnginesFile {
  png?: FormatCommand;
  jpeg?: FormatCommand;
  webp?: FormatCommand;
  avif?: FormatCommand;
}

export async function readEnginesFile(filePath: string): Promise<EnginesFile> {
  const text = await readFile(filePath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not parse engines file ${filePath}: ${message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Engines file ${filePath} must be a JSON object`);
  }
  const record = parsed as Record<string, unknown>;
  const file: EnginesFile = {};
  for (const [key, value] of Object.entries(record)) {
    const format = parseCanonicalFormat(key);
    if (!format) throw new Error(`Engines file ${filePath}: unknown format "${key}"`);
    file[format] = parseFormatCommand(format, value, filePath);
  }
  return file;
}

export async function createExternalEncoder(filePath: string): Promise<ImageEncoder> {
  const commands = await readEnginesFile(filePath);
  return {
    id: "external",
    supports(format: Format): boolean {
      return commands[format] !== undefined;
    },
    async encode(request: EncodeRequest): Promise<void> {
      if (request.scale !== undefined) {
        throw new Error("The external engine cannot downscale. Choose sharp, squoosh, or imagemagick.");
      }
      const spec = commands[request.format];
      if (!spec) {
        throw new Error(`The external engine has no ${request.format} command in ${filePath}`);
      }
      const args = spec.args.map((arg) => fillPlaceholders(arg, request, spec));
      await runCommand(spec.command, args);
    },
  };
}

function parseFormatCommand(format: Format, value: unknown, filePath: string): FormatCommand {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Engines file ${filePath}: "${format}" must be an object`);
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key !== "command" && key !== "args" && key !== "values") {
      throw new Error(`Engines file ${filePath}: unknown field "${format}.${key}"`);
    }
  }
  if (typeof record.command !== "string" || record.command.length === 0) {
    throw new Error(`Engines file ${filePath}: "${format}.command" must be a string`);
  }
  if (!Array.isArray(record.args) || record.args.some((arg) => typeof arg !== "string")) {
    throw new Error(`Engines file ${filePath}: "${format}.args" must be an array of strings`);
  }
  return {
    command: record.command,
    args: record.args,
    ...(record.values === undefined ? {} : { values: parseValues(format, record.values, filePath) }),
  };
}

function parseValues(format: Format, value: unknown, filePath: string): Partial<Record<Preset, Record<string, string>>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Engines file ${filePath}: "${format}.values" must be an object`);
  }
  const parsed: Partial<Record<Preset, Record<string, string>>> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (key !== "smaller" && key !== "balanced" && key !== "best") {
      throw new Error(`Engines file ${filePath}: unknown preset "${key}" in "${format}.values"`);
    }
    const preset = key;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`Engines file ${filePath}: "${format}.values.${preset}" must be an object`);
    }
    const values: Record<string, string> = {};
    for (const [key, item] of Object.entries(entry)) {
      if (typeof item === "string" || typeof item === "number") values[key] = String(item);
      else throw new Error(`Engines file ${filePath}: "${format}.values.${preset}.${key}" must be a string or number`);
    }
    parsed[preset] = values;
  }
  return parsed;
}

function fillPlaceholders(template: string, request: EncodeRequest, spec: FormatCommand): string {
  const presetValues = spec.values?.[request.preset] ?? {};
  const values: Record<string, string> = {
    ...presetValues,
    input: request.inputPath,
    output: request.outputPath,
    preset: request.preset,
  };
  return template.replace(/\{([A-Za-z0-9_-]+)\}/g, (match, key: string) => {
    const value = values[key];
    if (value === undefined) {
      throw new Error(`Missing {${key}} for the ${request.preset} ${request.format} command`);
    }
    return value;
  });
}
