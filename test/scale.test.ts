import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseControls } from "../desktop/src/shared/controls.ts";
import type { ConvertControls } from "../desktop/src/shared/types.ts";
import { isScalePreset, parseCustomScale, parseScalePreset, scaledSize, scalePresetList, scaleResolutionSuffix } from "../src/scale.ts";

const controls: ConvertControls = {
  format: "webp",
  preset: "balanced",
  engine: "sharp",
  overwrite: false,
  keepMetadata: false,
  outDir: "",
  enginesPath: "",
  scale: null,
};

describe("scale", () => {
  it("lists the preset factors", () => {
    assert.equal(scalePresetList(), "0.25, 0.33, 0.5, 0.66, 0.75, 0.8");
    assert.equal(parseScalePreset("0.25"), 0.25);
    assert.equal(parseScalePreset("0.5"), 0.5);
    assert.equal(parseScalePreset("0.8"), 0.8);
    assert.equal(parseScalePreset("0.24"), undefined);
    assert.equal(parseScalePreset("0.50"), undefined);
    assert.equal(parseScalePreset("1"), undefined);
    assert.equal(isScalePreset(0.33), true);
    assert.equal(isScalePreset(0.42), false);
  });

  it("rounds each side and keeps at least one pixel", () => {
    assert.deepEqual(scaledSize(100, 50, 0.33), { width: 33, height: 17 });
    assert.deepEqual(scaledSize(32, 32, 0.5), { width: 16, height: 16 });
    assert.deepEqual(scaledSize(1, 1, 0.25), { width: 1, height: 1 });
    assert.equal(scaleResolutionSuffix(0.5), "@0.5x");
    assert.equal(scaleResolutionSuffix(0.25), "@0.25x");
    assert.equal(scaleResolutionSuffix(0.33), "@0.33x");
    assert.equal(scaleResolutionSuffix(0.8), "@0.8x");
    assert.equal(scaleResolutionSuffix(0.125), "@0.125x");
  });

  it("accepts a custom app factor and rejects 1", () => {
    assert.equal(parseCustomScale(0.42), 0.42);
    assert.equal(parseCustomScale(null), null);
    assert.equal(parseControls({ ...controls, scale: 0.42 }).scale, 0.42);
    assert.equal(parseControls({ ...controls, scale: null }).scale, null);
    assert.throws(() => parseCustomScale(1), /greater than 0 and less than 1/);
    assert.throws(() => parseControls({ ...controls, scale: 1 }), /greater than 0 and less than 1/);
    assert.throws(() => parseControls({ ...controls, scale: 0 }), /greater than 0 and less than 1/);
  });
});
