import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { readUserConfig, writeUserConfig } from "../src/user-config.ts";
import { root, tempDir } from "./helpers.ts";

describe("user config", () => {
  it("reads the example config", async () => {
    const config = await readUserConfig(path.join(root, "config.example.json"));
    assert.equal(config.engine, "sharp");
    assert.equal(config.preset, "balanced");
    assert.equal(config.params?.sharp?.jpeg?.balanced?.quality, 80);
    assert.equal(config.params?.sharp?.jpeg?.balanced?.mozjpeg, true);
    assert.equal(config.params?.sharp?.avif?.best?.effort, 8);
    assert.equal(config.params?.sharp?.avif?.best?.chromaSubsampling, "4:2:0");
    assert.equal(config.params?.squoosh?.avif?.smaller?.quality, 37);
    assert.equal(config.params?.squoosh?.webp?.balanced?.method, 6);
    assert.equal(config.params?.imagemagick?.png?.balanced?.compressionLevel, 9);
    assert.equal(config.params?.imagemagick?.jpeg?.best?.quality, 88);
  });

  it("keeps omitted preset fields out of a partial override", async () => {
    const file = await writeConfig({
      params: { sharp: { jpeg: { balanced: { quality: 82 } } } },
    });
    const config = await readUserConfig(file);
    assert.equal(config.params?.sharp?.jpeg?.balanced?.quality, 82);
    assert.equal(config.params?.sharp?.jpeg?.balanced?.mozjpeg, undefined);
    assert.equal(config.params?.sharp?.jpeg?.smaller, undefined);
    assert.equal(config.params?.squoosh, undefined);
  });

  it("rejects an unknown preset field", async () => {
    const file = await writeConfig({
      params: { sharp: { jpeg: { balanced: { q: 1 } } } },
    });
    await assert.rejects(() => readUserConfig(file), /unknown field "params\.sharp\.jpeg\.balanced\.q"/);
  });

  it("rejects a preset value with the wrong type", async () => {
    const file = await writeConfig({
      params: { squoosh: { avif: { smaller: { quality: "45" } } } },
    });
    await assert.rejects(() => readUserConfig(file), /must be a number/);
  });

  it("rejects a jpg format key", async () => {
    const file = await writeConfig({
      params: { sharp: { jpg: { balanced: { quality: 80 } } } },
    });
    await assert.rejects(() => readUserConfig(file), /unknown format "jpg"/);
  });

  it("rejects an unknown engine", async () => {
    const file = await writeConfig({ engine: "vips" });
    await assert.rejects(() => readUserConfig(file), /unknown engine "vips"/);
  });

  it("writes a config the reader accepts", async () => {
    const dir = await tempDir("imgconv-config-write-");
    const file = path.join(dir, "nested", "config.json");
    await writeUserConfig(
      {
        engine: "squoosh",
        preset: "smaller",
        params: { squoosh: { avif: { smaller: { quality: 30, speed: 8 } } } },
      },
      file,
    );
    const config = await readUserConfig(file);
    assert.equal(config.engine, "squoosh");
    assert.equal(config.preset, "smaller");
    assert.equal(config.params?.squoosh?.avif?.smaller?.quality, 30);
    assert.equal(config.params?.squoosh?.avif?.smaller?.speed, 8);
  });
});

async function writeConfig(value: unknown): Promise<string> {
  const dir = await tempDir("imgconv-config-");
  const file = path.join(dir, "config.json");
  await writeFile(file, JSON.stringify(value));
  return file;
}
