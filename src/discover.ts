import { lstat, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { isImageExtension } from "./formats.ts";

export function isImageFile(filePath: string): boolean {
  return isImageExtension(path.extname(filePath));
}

export interface PlacedImage {
  inputPath: string;
  root: string;
}

export async function discoverImages(inputs: readonly string[]): Promise<string[]> {
  const placed = await discoverPlacedImages(inputs);
  return placed.map((item) => item.inputPath);
}

export async function discoverPlacedImages(inputs: readonly string[]): Promise<PlacedImage[]> {
  const found = new Map<string, string>();
  for (const input of inputs) {
    await walk(input, true, found);
  }
  return [...found.entries()]
    .map(([inputPath, root]) => ({ inputPath, root }))
    .sort((left, right) => left.inputPath.localeCompare(right.inputPath));
}

async function walk(
  target: string,
  explicit: boolean,
  found: Map<string, string>,
  root?: string,
): Promise<void> {
  const info = await readLink(target);
  if (info.isSymbolicLink()) {
    const followed = await readStat(target);
    if (followed.isDirectory()) return;
    if (followed.isFile() && shouldInclude(target, explicit)) {
      const inputPath = path.resolve(target);
      remember(found, inputPath, root ?? path.dirname(inputPath));
    }
    return;
  }
  if (info.isDirectory()) {
    const directoryRoot = root ?? path.resolve(target);
    const entries = await readdir(target, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      await walk(path.join(target, entry.name), false, found, directoryRoot);
    }
    return;
  }
  if (info.isFile() && shouldInclude(target, explicit)) {
    const inputPath = path.resolve(target);
    remember(found, inputPath, root ?? path.dirname(inputPath));
  }
}

function remember(found: Map<string, string>, inputPath: string, root: string): void {
  if (!found.has(inputPath)) found.set(inputPath, root);
}

function shouldInclude(target: string, explicit: boolean): boolean {
  if (!explicit && path.basename(target).startsWith(".")) return false;
  return isImageFile(target);
}

async function readLink(target: string) {
  try {
    return await lstat(target);
  } catch (error) {
    throw missingOrRethrow(target, error);
  }
}

async function readStat(target: string) {
  try {
    return await stat(target);
  } catch (error) {
    throw missingOrRethrow(target, error);
  }
}

function missingOrRethrow(target: string, error: unknown): Error {
  if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
    return new Error(`No such file or directory: ${target}`);
  }
  return error instanceof Error ? error : new Error(String(error));
}
