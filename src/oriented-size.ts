import sharp from "sharp";
import { scaledSize } from "./scale.ts";

export async function orientedDimensions(inputPath: string): Promise<{ width: number; height: number }> {
  const meta = await sharp(inputPath, { failOn: "none" }).metadata();
  if (!meta.width || !meta.height) throw new Error("Could not read the image size");
  const orientation = meta.orientation ?? 1;
  if (orientation >= 5 && orientation <= 8) return { width: meta.height, height: meta.width };
  return { width: meta.width, height: meta.height };
}

export async function scaledOrientedSize(
  inputPath: string,
  factor: number,
): Promise<{ width: number; height: number }> {
  const oriented = await orientedDimensions(inputPath);
  return scaledSize(oriented.width, oriented.height, factor);
}
