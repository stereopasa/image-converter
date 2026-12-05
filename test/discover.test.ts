import assert from "node:assert/strict";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { discoverImages } from "../src/discover.ts";
import { tempDir } from "./helpers.ts";

describe("discover", () => {
  it("walks directories, skips hidden files and non-images, and keeps an explicit hidden image", async () => {
    const dir = await tempDir("imgconv-discover-");
    await mkdir(path.join(dir, "nested"));
    await mkdir(path.join(dir, "linked"));
    await writeFile(path.join(dir, "visible.jpg"), "jpeg");
    await writeFile(path.join(dir, "notes.txt"), "nope");
    await writeFile(path.join(dir, ".secret.jpg"), "hidden");
    await writeFile(path.join(dir, "nested", "inside.png"), "png");
    await writeFile(path.join(dir, "linked", "loop.jpg"), "loop");
    await symlink(dir, path.join(dir, "nested", "back"), "dir");

    const fromDirectory = await discoverImages([dir]);
    assert.deepEqual(fromDirectory, [
      path.resolve(dir, "linked", "loop.jpg"),
      path.resolve(dir, "nested", "inside.png"),
      path.resolve(dir, "visible.jpg"),
    ]);
    assert.equal(fromDirectory.some((file) => file.includes(`${path.sep}back${path.sep}`)), false);

    const explicit = await discoverImages([path.join(dir, ".secret.jpg"), path.join(dir, "notes.txt")]);
    assert.deepEqual(explicit, [path.resolve(dir, ".secret.jpg")]);
  });

  it("reports a missing path", async () => {
    await assert.rejects(() => discoverImages(["/tmp/imgconv-does-not-exist.jpg"]), /No such file or directory/);
  });
});
