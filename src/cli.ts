#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { convertPaths, renderReport } from "./convert.ts";
import { createEncoder } from "./create-encoder.ts";
import { formats, parseFormat, parsePreset, type Preset } from "./formats.ts";
import { parseScalePreset, scalePresetList } from "./scale.ts";
import { readUserConfig } from "./user-config.ts";

const formatList = formats.join(", ");
const formatChoice = `${formats.slice(0, -1).join(", ")}, or ${formats[formats.length - 1]}`;

const help = `imgconv convert images and folders.

Usage
  imgconv convert --to <format> [options] <file-or-directory>...

Formats
  ${formatList}

Options
  --to <format>          Output format. jpeg and jpg are the same.
  --preset <name>        smaller, balanced, or best. Default: balanced, or config.
  --engine <id>          sharp (default), squoosh, imagemagick, or external.
  --engines <file>       External command file. Default: ~/.config/imgconv/engines.json.
  --out-dir <dir>        Write results here, keeping subfolders, instead of beside each source.
  --scale <factor>       Downscale both sides. One of ${scalePresetList()}.
  --overwrite            Replace an existing result.
  --keep-metadata        Keep EXIF and other metadata. GPS stays in the file.
  -h, --help             Show this help.
  -v, --version          Show the version.

The original file is never overwritten. A same-format result is named photo.opt.jpg.
A scaled result uses an AssetPack resolution suffix, such as photo@0.5x.webp.
An output folder keeps subfolders. Several folders land under their own names.
sharp keeps ICC profiles and drops other metadata unless --keep-metadata is set.
squoosh applies EXIF orientation and cannot keep metadata, so --keep-metadata fails the file.
imagemagick strips metadata unless --keep-metadata is set.
--scale is applied after orientation. The external engine cannot downscale.

Config
  ~/.config/imgconv/config.json sets "preset", "engine", and "params".
  ~/.config/imgconv/engines.json is the command file for --engine external.
  config.example.json and engines.example.json are the starting points.
  IMGCONV_CONFIG and IMGCONV_ENGINES override those paths.
`;

interface Parsed {
  help: boolean;
  version: boolean;
  to?: string;
  preset?: string;
  engine?: string;
  engines?: string;
  outDir?: string;
  scale?: string;
  overwrite: boolean;
  keepMetadata: boolean;
  positionals: string[];
}

async function main(): Promise<void> {
  const parsed = parseArguments(process.argv.slice(2));
  if (parsed.help) {
    console.log(help);
    return;
  }
  if (parsed.version) {
    console.log(await version());
    return;
  }
  const command = parsed.positionals[0];
  if (command !== "convert") {
    console.error(help);
    process.exitCode = 2;
    return;
  }
  const inputs = parsed.positionals.slice(1);
  if (inputs.length === 0) {
    console.error("Pass at least one image or directory.");
    process.exitCode = 2;
    return;
  }
  if (!parsed.to) {
    console.error(`Pass --to ${formatChoice}.`);
    process.exitCode = 2;
    return;
  }
  const format = parseFormat(parsed.to);
  if (!format) {
    console.error(`Unknown format "${parsed.to}". Use ${formatChoice}.`);
    process.exitCode = 2;
    return;
  }

  const config = await readUserConfig();
  const preset = resolvePreset(parsed.preset, config.preset);
  const scale = resolveScale(parsed.scale);
  const engineId = parsed.engine ?? config.engine ?? "sharp";
  const encoder = await createEncoder(engineId, {
    ...(parsed.engines === undefined ? {} : { enginesPath: parsed.engines }),
    ...(config.params === undefined ? {} : { params: config.params }),
  });
  const results = await convertPaths({
    inputs,
    format,
    preset,
    encoder,
    overwrite: parsed.overwrite,
    keepMetadata: parsed.keepMetadata,
    ...(parsed.outDir === undefined ? {} : { outDir: parsed.outDir }),
    ...(scale === undefined ? {} : { scale }),
  });
  console.log(renderReport(results));
  if (results.some((result) => result.status === "failed")) process.exitCode = 1;
}

function parseArguments(args: string[]): Parsed {
  try {
    return parse(args);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exit(2);
  }
}

function parse(args: string[]): Parsed {
  const parsed = parseArgs({
    args,
    allowPositionals: true,
    strict: true,
    options: {
      to: { type: "string" },
      preset: { type: "string" },
      engine: { type: "string" },
      engines: { type: "string" },
      "out-dir": { type: "string" },
      scale: { type: "string" },
      overwrite: { type: "boolean", default: false },
      "keep-metadata": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
    },
  });
  const values = parsed.values;
  return {
    help: values.help === true,
    version: values.version === true,
    overwrite: values.overwrite === true,
    keepMetadata: values["keep-metadata"] === true,
    positionals: parsed.positionals,
    ...(typeof values.to === "string" ? { to: values.to } : {}),
    ...(typeof values.preset === "string" ? { preset: values.preset } : {}),
    ...(typeof values.engine === "string" ? { engine: values.engine } : {}),
    ...(typeof values.engines === "string" ? { engines: values.engines } : {}),
    ...(typeof values["out-dir"] === "string" ? { outDir: values["out-dir"] } : {}),
    ...(typeof values.scale === "string" ? { scale: values.scale } : {}),
  };
}

function resolveScale(flag: string | undefined): number | undefined {
  if (flag === undefined) return undefined;
  const scale = parseScalePreset(flag);
  if (scale === undefined) {
    console.error(`Unknown scale "${flag}". Use ${scalePresetList()}.`);
    process.exit(2);
  }
  return scale;
}

function resolvePreset(flag: string | undefined, configured: Preset | undefined): Preset {
  if (flag !== undefined) {
    const preset = parsePreset(flag);
    if (!preset) {
      console.error(`Unknown preset "${flag}". Use smaller, balanced, or best.`);
      process.exit(2);
    }
    return preset;
  }
  return configured ?? "balanced";
}

async function version(): Promise<string> {
  const packagePath = fileURLToPath(new URL("../package.json", import.meta.url));
  const parsed = JSON.parse(await readFile(packagePath, "utf8")) as { version?: string };
  return parsed.version ?? "0.0.0";
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
