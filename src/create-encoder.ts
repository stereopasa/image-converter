import { homedir } from "node:os";
import path from "node:path";
import type { ImageEncoder } from "./encoder.ts";
import { createExternalEncoder } from "./engines/external-engine.ts";
import { createImageMagickEncoder } from "./engines/imagemagick-engine.ts";
import { createSharpEncoder } from "./engines/sharp-engine.ts";
import { createSquooshEncoder } from "./engines/squoosh-engine.ts";
import { engineChoice, type EngineParams } from "./user-config.ts";

export function defaultEnginesPath(): string {
  return process.env.IMGCONV_ENGINES ?? path.join(homedir(), ".config", "imgconv", "engines.json");
}

export interface CreateEncoderOptions {
  enginesPath?: string;
  params?: EngineParams;
}

export async function createEncoder(id: string, options: CreateEncoderOptions = {}): Promise<ImageEncoder> {
  const enginesPath = options.enginesPath ?? defaultEnginesPath();
  if (id === "sharp") return createSharpEncoder(options.params?.sharp);
  if (id === "squoosh") return createSquooshEncoder(options.params?.squoosh);
  if (id === "imagemagick") return createImageMagickEncoder(options.params?.imagemagick);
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
  throw new Error(`Unknown engine "${id}". Use ${engineChoice()}.`);
}
