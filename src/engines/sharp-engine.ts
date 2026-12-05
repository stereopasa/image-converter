import sharp from "sharp";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import type { Format } from "../formats.ts";
import { avifOptions, jpegOptions, pngOptions, webpOptions } from "../presets.ts";

export function createSharpEncoder(): ImageEncoder {
  return {
    id: "sharp",
    supports(_format: Format): boolean {
      return true;
    },
    async encode(request: EncodeRequest): Promise<void> {
      let pipeline = sharp(request.inputPath, { failOn: "none", autoOrient: true });
      pipeline = request.keepMetadata ? pipeline.withMetadata() : pipeline.keepIccProfile();
      switch (request.format) {
        case "jpeg":
          pipeline = pipeline.jpeg(jpegOptions(request.preset));
          break;
        case "png":
          pipeline = pipeline.png(pngOptions(request.preset));
          break;
        case "webp":
          pipeline = pipeline.webp(webpOptions(request.preset));
          break;
        case "avif":
          pipeline = pipeline.avif(avifOptions(request.preset));
          break;
        default: {
          const never: never = request.format;
          throw new Error(`Unsupported format ${never}`);
        }
      }
      await pipeline.toFile(request.outputPath);
    },
  };
}
