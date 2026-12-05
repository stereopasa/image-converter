import { lstat, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { isImageExtension } from "./formats.ts";

export function isImageFile(filePath: string): boolean {
  return isImageExtension(path.extname(filePath));
}

export async function discoverImages(inputs: readonly string[]): Promise<string[]> {
  const found: string[] = [];
  for (const input of inputs) {
    await walk(input, true, found);
  }
  found.sort((left, right) => left.localeCompare(right));
  return found;
}

async function walk(target: string, explicit: boolean, found: string[]): Promise<void> {
  const info = await readLink(target);
  if (info.isSymbolicLink()) {
    const followed = await readStat(target);
    if (followed.isDirectory()) return;
    if (followed.isFile() && shouldInclude(target, explicit)) found.push(path.resolve(target));
    return;
  }
  if (info.isDirectory()) {
    const entries = await readdir(target, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      await walk(path.join(target, entry.name), false, found);
    }
    return;
  }
  if (info.isFile() && shouldInclude(target, explicit)) found.push(path.resolve(target));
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
