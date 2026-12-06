import type { Preset } from "./formats.ts";

export const jpegQuality = { smaller: 70, balanced: 80, best: 88 } satisfies Record<Preset, number>;
export const webpQuality = { smaller: 68, balanced: 78, best: 86 } satisfies Record<Preset, number>;
export const avifQuality = { smaller: 50, balanced: 60, best: 70 } satisfies Record<Preset, number>;
export const avifEffort = { smaller: 4, balanced: 6, best: 8 } satisfies Record<Preset, number>;

// libavif quality is 0-100, 100 lossless. ((100 - quality) * 63 + 50) / 100
// is the quantizer, so 37 / 48 / 62 sit on the old cqLevel presets 40 / 33 / 24.
export const squooshAvifQuality = { smaller: 37, balanced: 48, best: 62 } satisfies Record<Preset, number>;
export const squooshAvifSpeed = { smaller: 8, balanced: 6, best: 4 } satisfies Record<Preset, number>;
