import assert from "node:assert/strict";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { root, run, tempDir, writeJpeg } from "./helpers.ts";

describe("macos quick action", () => {
  it("ships a Finder Quick Action that calls the installed script", async () => {
    const workflow = await readFile(path.join(root, "macos/convert-images.workflow/Contents/document.wflow"), "utf8");
    assert.match(workflow, /convert-images\.sh/);
    assert.match(workflow, /com\.apple\.Automator\.workflowType\.QuickAction/);
    assert.match(workflow, /com\.apple\.finder/);
    assert.match(workflow, /<integer>1<\/integer>/);
  });

  it("converts a selection when the format is provided", async () => {
    const dir = await tempDir("imgconv-mac-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input);
    const wrapper = path.join(dir, "imgconv");
    await writeFile(wrapper, `#!/bin/bash\nexec "${process.execPath}" "${path.join(root, "src/cli.ts")}" "$@"\n`);
    await chmod(wrapper, 0o755);
    const result = await run("bash", [path.join(root, "macos/convert-images.sh"), input], {
      env: { IMGCONV: wrapper, IMGCONV_FORMAT: "png", HOME: dir },
    });
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /photo\.png/);
    assert.match(result.stdout, /Converted 1 file/);
  });

  it("installs a wrapper that runs on this Node", async () => {
    const home = await tempDir("imgconv-home-");
    await mkdir(path.join(home, ".local/bin"), { recursive: true });
    const result = await run("bash", [path.join(root, "macos/install.sh")], {
      env: {
        HOME: home,
        PATH: `${path.dirname(process.execPath)}:${process.env.PATH ?? ""}`,
      },
    });
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /v24/);
    const help = await run(path.join(home, ".local/bin/imgconv"), ["--version"], { env: { HOME: home } });
    assert.equal(help.stdout.trim(), "0.1.0");
    const script = await readFile(path.join(home, ".local/share/imgconv/convert-images.sh"), "utf8");
    assert.match(script, /IMGCONV_FORMAT/);
  });
});
