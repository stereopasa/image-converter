import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blockFromDraft, withPresetBlock } from "../desktop/src/shared/params.ts";

describe("param drafts", () => {
  it("drops values that match the builtin", () => {
    const block = blockFromDraft(
      [
        { name: "quality", builtin: 80 },
        { name: "effort", builtin: 6 },
      ],
      { quality: 82, effort: 6 },
    );
    assert.deepEqual(block, { quality: 82 });
  });

  it("replaces one preset block and keeps the rest", () => {
    const next = withPresetBlock(
      { sharp: { jpeg: { balanced: { quality: 80 }, smaller: { quality: 70 } } }, squoosh: { webp: { best: { quality: 90 } } } },
      "sharp",
      "jpeg",
      "balanced",
      { quality: 82 },
    );
    assert.deepEqual(next.sharp?.jpeg?.balanced, { quality: 82 });
    assert.deepEqual(next.sharp?.jpeg?.smaller, { quality: 70 });
    assert.deepEqual(next.squoosh?.webp?.best, { quality: 90 });
  });

  it("removes an empty preset block", () => {
    const next = withPresetBlock({ sharp: { jpeg: { balanced: { quality: 82 } } } }, "sharp", "jpeg", "balanced", undefined);
    assert.equal(next.sharp, undefined);
  });
});
