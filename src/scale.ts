export const scalePresets = [
  { factor: 0.25, label: "25%" },
  { factor: 0.33, label: "33%" },
  { factor: 0.5, label: "50%" },
  { factor: 0.66, label: "66%" },
  { factor: 0.75, label: "75%" },
  { factor: 0.8, label: "80%" },
] as const;

export function scalePresetList(): string {
  return scalePresets.map((item) => String(item.factor)).join(", ");
}

export function parseScalePreset(value: string): number | undefined {
  return scalePresets.find((item) => String(item.factor) === value)?.factor;
}

export function isScalePreset(value: number): boolean {
  return scalePresets.some((item) => item.factor === value);
}

export function isScaleFactor(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value < 1;
}

export function parseCustomScale(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !isScaleFactor(value)) {
    throw new Error("Scale must be greater than 0 and less than 1.");
  }
  return value;
}

export function scalePercentToken(factor: number): string {
  const percent = Math.round(factor * 10000) / 100;
  return String(percent);
}

export function scaledSize(width: number, height: number, factor: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}
