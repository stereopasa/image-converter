export const formats = ["webp", "avif", "jpeg", "png"] as const;
export type Format = (typeof formats)[number];

export const presets = ["smaller", "balanced", "best"] as const;
export type Preset = (typeof presets)[number];

export const engineIds = ["sharp", "squoosh", "imagemagick", "external"] as const;
export type EngineId = (typeof engineIds)[number];

export type ParamValue = number | boolean | string;
export type FieldKind = "number" | "boolean" | "chroma";

export interface FieldDescription {
  name: string;
  kind: FieldKind;
  builtin?: ParamValue;
  value?: ParamValue;
}

export interface ConvertControls {
  format: Format;
  preset: Preset;
  engine: EngineId;
  overwrite: boolean;
  keepMetadata: boolean;
  outDir: string;
  enginesPath: string;
  scale: number | null;
}

export interface AppState {
  settings: ConvertControls;
  configPath: string;
  enginesFile: string;
  fields: FieldDescription[];
}

export interface ConversionResult {
  inputPath: string;
  outputPath?: string;
  status: "converted" | "skipped" | "failed";
  inputBytes?: number;
  outputBytes?: number;
  message?: string;
}

export interface ComparePair {
  inputPath: string;
  outputPath: string;
  inputBytes?: number;
  outputBytes?: number;
}

export interface SaveDraft {
  settings: ConvertControls;
  values: Record<string, ParamValue | undefined>;
}

export interface ConvertDone {
  summary: string;
}

export interface ImagePayload {
  base64: string;
  mime: string;
}

export interface ImgconvApi {
  getState: () => Promise<AppState>;
  describe: (settings: ConvertControls) => Promise<FieldDescription[]>;
  updateControls: (settings: ConvertControls) => Promise<AppState>;
  save: (draft: SaveDraft) => Promise<AppState>;
  addPaths: (paths: string[]) => Promise<string[]>;
  browseFiles: () => Promise<string[]>;
  browseFolder: () => Promise<string[]>;
  browseOutputDir: () => Promise<string | null>;
  browseEnginesFile: () => Promise<string | null>;
  convert: (inputs: string[]) => Promise<ConvertDone>;
  onResult: (cb: (result: ConversionResult) => void) => () => void;
  openCompare: (pair: ComparePair) => Promise<void>;
  getComparePair: () => Promise<ComparePair | null>;
  onComparePair: (cb: (pair: ComparePair) => void) => () => void;
  readImage: (filePath: string) => Promise<ImagePayload>;
  showConfigFolder: () => Promise<void>;
  getPathForFile: (file: File) => string;
}

declare global {
  interface Window {
    imgconv: ImgconvApi;
  }
}
