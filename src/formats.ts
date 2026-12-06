export const formats = ["webp", "avif", "jpeg", "png"] as const;
export type Format = (typeof formats)[number];

export const presets = ["smaller", "balanced", "best"] as const;
export type Preset = (typeof presets)[number];

const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);

export function isImageExtension(extension: string): boolean {
  return imageExtensions.has(extension.toLowerCase());
}

export function parseFormat(value: string): Format | undefined {
  const normalized = value.toLowerCase();
  if (normalized === "jpg" || normalized === "jpeg") return "jpeg";
  if (normalized === "png" || normalized === "webp" || normalized === "avif") return normalized;
  return undefined;
}

export function parseCanonicalFormat(value: string): Format | undefined {
  for (const format of formats) {
    if (format === value) return format;
  }
  return undefined;
}

export function parsePreset(value: string): Preset | undefined {
  const normalized = value.toLowerCase();
  if (normalized === "smaller" || normalized === "balanced" || normalized === "best") return normalized;
  return undefined;
}

export function extensionFor(format: Format): string {
  if (format === "jpeg") return ".jpg";
  return `.${format}`;
}
