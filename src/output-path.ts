import path from "node:path";
import { extensionFor, type Format } from "./formats.ts";

export interface OutputPlacement {
  root: string;
  prefixRoot: boolean;
}

export function outputPathFor(
  inputPath: string,
  format: Format,
  outDir?: string,
  placement?: OutputPlacement,
): string {
  const parsed = path.parse(inputPath);
  const directory = outDir === undefined ? parsed.dir : placedDirectory(inputPath, outDir, placement);
  const extension = extensionFor(format);
  const candidate = path.join(directory, `${parsed.name}${extension}`);
  if (samePath(candidate, inputPath)) {
    return path.join(directory, `${parsed.name}.opt${extension}`);
  }
  return candidate;
}

function placedDirectory(inputPath: string, outDir: string, placement: OutputPlacement | undefined): string {
  const root = placement?.root ?? path.dirname(inputPath);
  const relative = relativeInside(root, inputPath);
  const nested = path.dirname(relative);
  const prefix = placement?.prefixRoot ? path.basename(root) : "";
  return path.join(outDir, prefix, nested);
}

function relativeInside(root: string, inputPath: string): string {
  const relative = path.relative(root, inputPath);
  if (relative === "" || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    return path.basename(inputPath);
  }
  return relative;
}

export function pathKey(filePath: string): string {
  return path.resolve(filePath).toLowerCase();
}

function samePath(left: string, right: string): boolean {
  return pathKey(left) === pathKey(right);
}
