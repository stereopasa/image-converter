import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { parsePreset, type Preset } from "./formats.ts";

export interface UserConfig {
  preset?: Preset;
  engine?: string;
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
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${filePath} must be a JSON object`);
  }
  const record = parsed as Record<string, unknown>;
  const config: UserConfig = {};
  if (record.preset !== undefined) {
    if (typeof record.preset !== "string") throw new Error(`${filePath}: "preset" must be a string`);
    const preset = parsePreset(record.preset);
    if (!preset) throw new Error(`${filePath}: unknown preset "${record.preset}"`);
    config.preset = preset;
  }
  if (record.engine !== undefined) {
    if (typeof record.engine !== "string" || record.engine.length === 0) {
      throw new Error(`${filePath}: "engine" must be a string`);
    }
    config.engine = record.engine;
  }
  return config;
}
