import { homedir } from "node:os";
import path from "node:path";
import type { ImageEncoder } from "./encoder.ts";
import { createExternalEncoder } from "./engines/external-engine.ts";
import { createSharpEncoder } from "./engines/sharp-engine.ts";
import { createSquooshEncoder } from "./engines/squoosh-engine.ts";

export function defaultEnginesPath(): string {
  return process.env.IMGCONV_ENGINES ?? path.join(homedir(), ".config", "imgconv", "engines.json");
}

export async function createEncoder(id: string, enginesPath = defaultEnginesPath()): Promise<ImageEncoder> {
  if (id === "sharp") return createSharpEncoder();
  if (id === "squoosh") return createSquooshEncoder();
  if (id === "external") {
    try {
      return await createExternalEncoder(enginesPath);
    } catch (error) {
      const missing = error && typeof error === "object" && "code" in error && error.code === "ENOENT";
      if (missing) {
        throw new Error(`No engines file at ${enginesPath}. Copy engines.example.json there, or pass --engines.`);
      }
      throw error;
    }
  }
  throw new Error(`Unknown engine "${id}". Use "sharp", "squoosh", or "external".`);
}
