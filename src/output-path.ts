import path from "node:path";
import { extensionFor, type Format } from "./formats.ts";

export function outputPathFor(inputPath: string, format: Format, outDir?: string): string {
  const parsed = path.parse(inputPath);
  const directory = outDir ?? parsed.dir;
  const extension = extensionFor(format);
  const candidate = path.join(directory, `${parsed.name}${extension}`);
  if (samePath(candidate, inputPath)) {
    return path.join(directory, `${parsed.name}.opt${extension}`);
  }
  return candidate;
}

function samePath(left: string, right: string): boolean {
  return path.resolve(left).toLocaleLowerCase() === path.resolve(right).toLocaleLowerCase();
}
