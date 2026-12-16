import sharp from "sharp";
import type { EncodeRequest, ImageEncoder } from "../encoder.ts";
import type { Format } from "../formats.ts";
import { scaledOrientedSize } from "../oriented-size.ts";
import { avifOptions, jpegOptions, pngOptions, webpOptions } from "../presets.ts";
import type { SharpParams } from "../user-config.ts";

export function createSharpEncoder(params?: SharpParams): ImageEncoder {
  return {
    id: "sharp",
    supports(_format: Format): boolean {
      return true;
    },
    async encode(request: EncodeRequest): Promise<void> {
      let pipeline = sharp(request.inputPath, { failOn: "none", autoOrient: true });
      if (request.scale !== undefined) {
        const size = await scaledOrientedSize(request.inputPath, request.scale);
        pipeline = pipeline.resize(size.width, size.height, { fit: "fill" });
      }
      pipeline = request.keepMetadata ? pipeline.withMetadata() : pipeline.keepIccProfile();
      switch (request.format) {
        case "jpeg":
          pipeline = pipeline.jpeg(jpegOptions(request.preset, params?.jpeg));
          break;
        case "png":
          pipeline = pipeline.png(pngOptions(request.preset, params?.png));
          break;
        case "webp":
          pipeline = pipeline.webp(webpOptions(request.preset, params?.webp));
          break;
        case "avif":
          pipeline = pipeline.avif(avifOptions(request.preset, params?.avif));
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
