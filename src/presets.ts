import type { AvifOptions, JpegOptions, PngOptions, WebpOptions } from "sharp";
import type { Format, Preset } from "./formats.ts";
import type { SharpAvifParams, SharpJpegParams, SharpPngParams, SharpWebpParams } from "./user-config.ts";

const jpegQuality = { smaller: 70, balanced: 80, best: 88 } satisfies Record<Preset, number>;
const webpQuality = { smaller: 68, balanced: 78, best: 86 } satisfies Record<Preset, number>;
const avifQuality = { smaller: 50, balanced: 60, best: 70 } satisfies Record<Preset, number>;
const avifEffort = { smaller: 4, balanced: 6, best: 8 } satisfies Record<Preset, number>;

export function jpegOptions(preset: Preset, overrides?: Partial<Record<Preset, SharpJpegParams>>): JpegOptions {
  return {
    quality: jpegQuality[preset],
    mozjpeg: true,
    progressive: true,
    trellisQuantisation: true,
    overshootDeringing: true,
    optimiseScans: true,
    ...overrides?.[preset],
  };
}

export function webpOptions(preset: Preset, overrides?: Partial<Record<Preset, SharpWebpParams>>): WebpOptions {
  return {
    quality: webpQuality[preset],
    effort: 6,
    smartSubsample: true,
    ...overrides?.[preset],
  };
}

export function avifOptions(preset: Preset, overrides?: Partial<Record<Preset, SharpAvifParams>>): AvifOptions {
  return {
    quality: avifQuality[preset],
    effort: avifEffort[preset],
    chromaSubsampling: "4:2:0",
    ...overrides?.[preset],
  };
}

export function pngOptions(preset: Preset, overrides?: Partial<Record<Preset, SharpPngParams>>): PngOptions {
  const base: PngOptions =
    preset === "smaller"
      ? {
          palette: true,
          quality: 75,
          effort: 7,
          compressionLevel: 9,
        }
      : {
          compressionLevel: 9,
          adaptiveFiltering: true,
          palette: false,
        };
  return { ...base, ...overrides?.[preset] };
}

export function describeSharpPreset(format: Format, preset: Preset): string {
  switch (format) {
    case "jpeg": {
      const options = jpegOptions(preset);
      return `mozjpeg q=${options.quality} progressive trellis optimiseScans`;
    }
    case "webp": {
      const options = webpOptions(preset);
      return `webp q=${options.quality} effort=${options.effort} smartSubsample`;
    }
    case "avif": {
      const options = avifOptions(preset);
      return `avif q=${options.quality} effort=${options.effort} 4:2:0`;
    }
    case "png": {
      if (preset === "smaller") return "png palette q=75 effort=7 (lossy)";
      return "png lossless compressionLevel=9 adaptiveFiltering";
    }
    default: {
      const never: never = format;
      return never;
    }
  }
}
