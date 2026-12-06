import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseImageMagickFormats } from "../src/engines/imagemagick-engine.ts";

const listing = `
   Format  Module    Mode  Description
-------------------------------------------------------------------------------
      AVIF  HEIF      rw+   AV1 Image File Format
      GIF* GIF       rw+   CompuServe graphics interchange format
     HEIC  HEIF      r--   High Efficiency Image Format
     JPEG* JPEG      rw-   Joint Photographic Experts Group JFIF format
      PNG* PNG       rw-   Portable Network Graphics
     WEBP* WEBP      rw+   WebP Image Format
      BMP* BMP       rw+   Microsoft Windows bitmap image
`;

describe("imagemagick formats", () => {
  it("keeps writable avif, jpeg, png, and webp", () => {
    const formats = parseImageMagickFormats(listing);
    assert.deepEqual([...formats].sort(), ["avif", "jpeg", "png", "webp"]);
  });

  it("skips a format imageMagick cannot write", () => {
    const formats = parseImageMagickFormats("     JPEG* JPEG      r--   read only\n");
    assert.equal(formats.has("jpeg"), false);
  });
});
