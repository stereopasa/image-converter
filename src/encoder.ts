import type { Format, Preset } from "./formats.ts";

export interface EncodeRequest {
  inputPath: string;
  outputPath: string;
  format: Format;
  preset: Preset;
  keepMetadata: boolean;
  scale?: number;
}

export interface ImageEncoder {
  readonly id: string;
  supports(format: Format): boolean;
  encode(request: EncodeRequest): Promise<void>;
}
