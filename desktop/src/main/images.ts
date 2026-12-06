import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ImagePayload } from "../shared/types.ts";

const allowed = new Set<string>();

export function allowRead(filePath: string): void {
  allowed.add(path.resolve(filePath));
}

export async function readImage(filePath: string): Promise<ImagePayload> {
  const resolved = path.resolve(filePath);
  if (!allowed.has(resolved)) throw new Error("That file is not open in this window.");
  const bytes = await readFile(resolved);
  return { base64: bytes.toString("base64"), mime: mimeFor(resolved) };
}

function mimeFor(filePath: string): string {
  switch (path.extname(filePath).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".avif":
      return "image/avif";
    case ".gif":
      return "image/gif";
    default:
      return "application/octet-stream";
  }
}
