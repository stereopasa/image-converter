import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";
import { root, run, tempDir, writeJpeg } from "./helpers.ts";

describe("macos quick action", () => {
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

  it("passes a preset scale through to imgconv", async () => {
    const dir = await tempDir("imgconv-mac-scale-");
    const input = path.join(dir, "photo.jpg");
    await writeJpeg(input, 32, 32);
    const wrapper = path.join(dir, "imgconv");
    await writeFile(wrapper, `#!/bin/bash\nexec "${process.execPath}" "${path.join(root, "src/cli.ts")}" "$@"\n`);
    await chmod(wrapper, 0o755);
    const result = await run("bash", [path.join(root, "macos/convert-images.sh"), input], {
      env: { IMGCONV: wrapper, IMGCONV_FORMAT: "png", IMGCONV_SCALE: "0.5", HOME: dir },
    });
    assert.equal(result.code, 0, result.stderr);
    const meta = await sharp(path.join(dir, "photo@0.5x.png")).metadata();
    assert.equal(meta.width, 16);
    assert.equal(meta.height, 16);
    const rejected = await run("bash", [path.join(root, "macos/convert-images.sh"), input], {
      env: { IMGCONV: wrapper, IMGCONV_FORMAT: "png", IMGCONV_SCALE: "0.24", HOME: dir },
    });
    assert.equal(rejected.code, 1);
    assert.match(rejected.stderr, /Unknown scale: 0\.24/);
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
    assert.match(result.stdout, new RegExp(`Using v${process.versions.node}`));
    const help = await run(path.join(home, ".local/bin/imgconv"), ["--version"], {
      env: { HOME: home, PATH: "/usr/bin:/bin:/usr/sbin:/sbin" },
    });
    assert.equal(help.code, 0, help.stderr);
    assert.equal(help.stdout.trim(), "0.1.0");
    const wrapper = await readFile(path.join(home, ".local/bin/imgconv"), "utf8");
    assert.match(wrapper, /resolve-node\.sh/);
    assert.equal(wrapper.includes(process.execPath), false);
    const hint = await readFile(path.join(home, ".local/share/imgconv/node-hint"), "utf8");
    assert.equal(hint.trim(), process.execPath);
    const installedResolver = await readFile(path.join(home, ".local/share/imgconv/resolve-node.sh"), "utf8");
    const sourceResolver = await readFile(path.join(root, "macos/resolve-node.sh"), "utf8");
    assert.equal(installedResolver, sourceResolver);
    const script = await readFile(path.join(home, ".local/share/imgconv/convert-images.sh"), "utf8");
    assert.match(script, /IMGCONV_FORMAT/);
    assert.match(script, /IMGCONV_SCALE/);
    assert.match(script, /default items \{"WebP"\}/);
    assert.match(script, /default items \{"Original"\}/);
    const source = await readFile(path.join(root, "macos/convert-images.sh"), "utf8");
    assert.match(source, /set formats to \{"WebP", "AVIF", "JPEG", "PNG"\}/);
    assert.match(source, /set scales to \{"Original", "25%", "33%", "50%", "66%", "75%", "80%"\}/);
    assert.match(source, /default items \{"WebP"\}/);
    assert.match(source, /default items \{"Original"\}/);
  });

  it("runs a Homebrew node@24 keg when the saved Node path is gone", async () => {
    const home = await tempDir("imgconv-home-");
    await mkdir(path.join(home, ".local/bin"), { recursive: true });
    const installed = await run("bash", [path.join(root, "macos/install.sh")], {
      env: {
        HOME: home,
        PATH: `${path.dirname(process.execPath)}:${process.env.PATH ?? ""}`,
      },
    });
    assert.equal(installed.code, 0, installed.stderr);
    await writeFile(path.join(home, ".local/share/imgconv/node-hint"), "/opt/homebrew/bin/node\n");
    const brew = path.join(home, "brew");
    const keg = path.join(brew, "opt/node@24/bin/node");
    await mkdir(path.dirname(keg), { recursive: true });
    await symlink(process.execPath, keg);
    const help = await run(path.join(home, ".local/bin/imgconv"), ["--version"], {
      env: isolated(home, { IMGCONV_BREW_PREFIXES: brew }),
    });
    assert.equal(help.code, 0, help.stderr);
    assert.equal(help.stdout.trim(), "0.1.0");
    const chosen = await readFile(path.join(home, ".local/share/imgconv/node-path"), "utf8");
    assert.equal(chosen.trim(), keg);
  });
});

function isolated(home: string, extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    HOME: home,
    PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    IMGCONV_NODE: "",
    IMGCONV_NODE_HINT: "",
    IMGCONV_BREW_PREFIXES: path.join(home, "brew-none"),
    XDG_DATA_HOME: path.join(home, ".local/share"),
    VP_HOME: path.join(home, "vp-home-none"),
    VP_DATA_DIR: path.join(home, "vp-data-none"),
    NVM_DIR: path.join(home, "nvm-none"),
    FNM_DIR: path.join(home, "fnm-none"),
    VOLTA_HOME: path.join(home, "volta-none"),
    MISE_DATA_DIR: path.join(home, "mise-none"),
    ASDF_DATA_DIR: path.join(home, "asdf-none"),
    NODENV_ROOT: path.join(home, "nodenv-none"),
    N_PREFIX: path.join(home, "n-none"),
    PROTO_HOME: path.join(home, "proto-none"),
    ...extra,
  };
}

function installEnv(home: string, extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    HOME: home,
    PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    IMGCONV_NODE: "",
    IMGCONV_NODE_HINT: "",
    IMGCONV_NODE_TARBALL: "",
    IMGCONV_NODE_SHA256: "",
    ...extra,
  };
}

async function writeDelegatingNode(file: string, version: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const body = [
    "#!/bin/bash",
    'if [[ "${1:-}" == "-p" && "${2:-}" == "process.versions.node" ]]; then',
    `  printf '%s\\n' ${JSON.stringify(version)}`,
    "  exit 0",
    "fi",
    'if [[ "${1:-}" == "-v" || "${1:-}" == "--version" ]]; then',
    `  printf 'v%s\\n' ${JSON.stringify(version)}`,
    "  exit 0",
    "fi",
    `exec ${JSON.stringify(process.execPath)} "$@"`,
    "",
  ].join("\n");
  await writeFile(file, body);
  await chmod(file, 0o755);
}

async function pinnedNodeTarball(version: string): Promise<{ tarball: string; sha256: string }> {
  const dir = await tempDir("imgconv-node-tar-");
  const top = `node-v${version}-darwin-arm64`;
  await writeDelegatingNode(path.join(dir, top, "bin/node"), version);
  const tarball = path.join(dir, "node.tar.gz");
  const packed = await run("tar", ["-czf", tarball, "-C", dir, top]);
  assert.equal(packed.code, 0, packed.stderr);
  const sha256 = createHash("sha256").update(await readFile(tarball)).digest("hex");
  return { tarball, sha256 };
}

async function writeFakeNode(file: string, version: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const body = [
    "#!/bin/bash",
    'if [[ "${1:-}" == "-p" ]]; then',
    `  printf '%s\\n' ${JSON.stringify(version)}`,
    "  exit 0",
    "fi",
    `printf '%s\\n' ${JSON.stringify(`v${version}`)}`,
    "",
  ].join("\n");
  await writeFile(file, body);
  await chmod(file, 0o755);
}

function resolveNode(home: string, extra: NodeJS.ProcessEnv = {}) {
  return run("bash", [path.join(root, "macos/resolve-node.sh")], { env: isolated(home, extra) });
}

describe("node lookup for quick actions", () => {
  it("uses the newest Homebrew keg when the linked node is missing or too old", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    await writeFakeNode(path.join(brew, "bin/node"), "22.14.0");
    await writeFakeNode(path.join(brew, "opt/node@22/bin/node"), "22.21.0");
    await writeFakeNode(path.join(brew, "opt/node@24/bin/node"), "24.1.0");
    const newest = path.join(brew, "opt/node@25/bin/node");
    await writeFakeNode(newest, "25.2.0");
    const result = await resolveNode(home, {
      IMGCONV_NODE_HINT: "/opt/homebrew/bin/node",
      IMGCONV_BREW_PREFIXES: brew,
    });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), newest);
  });

  it("uses a Homebrew Cellar node when the opt symlink is gone", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    const cellar = path.join(brew, "Cellar/node@24/24.8.0/bin/node");
    await writeFakeNode(cellar, "24.8.0");
    const result = await resolveNode(home, { IMGCONV_BREW_PREFIXES: brew });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), cellar);
  });

  it("prefers Homebrew over a newer Vite+ runtime", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    const linked = path.join(brew, "bin/node");
    await writeFakeNode(linked, "24.3.0");
    await writeFakeNode(path.join(home, ".vite-plus/js_runtime/node/26.1.0/bin/node"), "26.1.0");
    const result = await resolveNode(home, { IMGCONV_BREW_PREFIXES: brew });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), linked);
  });

  it("uses Vite+ when Homebrew has no Node 24", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    await writeFakeNode(path.join(brew, "bin/node"), "22.0.0");
    await writeFakeNode(path.join(home, ".vite-plus/js_runtime/node/22.9.0/bin/node"), "22.9.0");
    const split = path.join(home, ".local/share/vite-plus/js_runtime/node/24.11.0/bin/node");
    await writeFakeNode(split, "24.11.0");
    await writeFakeNode(path.join(home, ".vite-plus/js_runtime/node/26.0.0/bin/node"), "26.0.0");
    const result = await resolveNode(home, { IMGCONV_BREW_PREFIXES: brew });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), path.join(home, ".vite-plus/js_runtime/node/26.0.0/bin/node"));
  });

  const layouts: Array<{ name: string; place: (home: string) => string }> = [
    { name: "vite-plus", place: (home) => path.join(home, ".vite-plus/js_runtime/node/24.11.0/bin/node") },
    {
      name: "vite-plus data dir",
      place: (home) => path.join(home, ".local/share/vite-plus/js_runtime/node/24.11.0/bin/node"),
    },
    {
      name: "fnm",
      place: (home) => path.join(home, "Library/Application Support/fnm/node-versions/v24.11.0/installation/bin/node"),
    },
    { name: "volta", place: (home) => path.join(home, ".volta/tools/image/node/24.11.0/bin/node") },
    { name: "mise", place: (home) => path.join(home, ".local/share/mise/installs/node/24.11.0/bin/node") },
    { name: "asdf", place: (home) => path.join(home, ".asdf/installs/nodejs/24.11.0/bin/node") },
    { name: "nvm", place: (home) => path.join(home, ".nvm/versions/node/v24.11.0/bin/node") },
    { name: "nodenv", place: (home) => path.join(home, ".nodenv/versions/24.11.0/bin/node") },
    { name: "n", place: (home) => path.join(home, "n/versions/node/24.11.0/bin/node") },
    { name: "proto", place: (home) => path.join(home, ".proto/tools/node/24.11.0/bin/node") },
  ];

  for (const layout of layouts) {
    it(`finds Node installed with ${layout.name}`, async () => {
      const home = await tempDir("imgconv-node-");
      const node = layout.place(home);
      await writeFakeNode(node, "24.11.0");
      const result = await resolveNode(home);
      assert.equal(result.code, 0, result.stderr);
      assert.equal(result.stdout.trim(), node);
    });
  }

  it("keeps the install-time Node when it still runs", async () => {
    const home = await tempDir("imgconv-node-");
    const hint = path.join(home, "saved/node");
    await writeFakeNode(hint, "24.0.1");
    await writeFakeNode(path.join(home, ".vite-plus/js_runtime/node/26.1.0/bin/node"), "26.1.0");
    const result = await resolveNode(home, { IMGCONV_NODE_HINT: hint });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), hint);
  });

  it("follows an nvm default alias", async () => {
    const home = await tempDir("imgconv-node-");
    const nvm = path.join(home, ".nvm");
    await writeFakeNode(path.join(nvm, "versions/node/v24.2.0/bin/node"), "24.2.0");
    await writeFakeNode(path.join(nvm, "versions/node/v26.1.0/bin/node"), "26.1.0");
    await mkdir(path.join(nvm, "alias/lts"), { recursive: true });
    await writeFile(path.join(nvm, "alias/default"), "lts/*\n");
    await writeFile(path.join(nvm, "alias/lts/*"), "lts/jod\n");
    await writeFile(path.join(nvm, "alias/lts/jod"), "v24.2.0\n");
    const preferred = await resolveNode(home, { NVM_DIR: nvm });
    assert.equal(preferred.code, 0, preferred.stderr);
    assert.equal(preferred.stdout.trim(), path.join(nvm, "versions/node/v24.2.0/bin/node"));
  });

  it("skips an nvm default older than Node 24", async () => {
    const home = await tempDir("imgconv-node-");
    const nvm = path.join(home, ".nvm");
    await writeFakeNode(path.join(nvm, "versions/node/v22.0.0/bin/node"), "22.0.0");
    await writeFakeNode(path.join(nvm, "versions/node/v24.2.0/bin/node"), "24.2.0");
    await writeFakeNode(path.join(nvm, "versions/node/v26.1.0/bin/node"), "26.1.0");
    await mkdir(path.join(nvm, "alias"), { recursive: true });
    await writeFile(path.join(nvm, "alias/default"), "v22.0.0\n");
    const fallback = await resolveNode(home, { NVM_DIR: nvm });
    assert.equal(fallback.code, 0, fallback.stderr);
    assert.equal(fallback.stdout.trim(), path.join(nvm, "versions/node/v26.1.0/bin/node"));
  });

  it("uses an fnm default alias ahead of a newer install", async () => {
    const home = await tempDir("imgconv-node-");
    const fnm = path.join(home, "Library/Application Support/fnm");
    await writeFakeNode(path.join(fnm, "node-versions/v24.4.0/installation/bin/node"), "24.4.0");
    await writeFakeNode(path.join(fnm, "node-versions/v26.0.0/installation/bin/node"), "26.0.0");
    await mkdir(path.join(fnm, "aliases"), { recursive: true });
    await symlink(path.join(fnm, "node-versions/v24.4.0"), path.join(fnm, "aliases/default"));
    const result = await resolveNode(home);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), path.join(fnm, "aliases/default/installation/bin/node"));
  });

  it("ignores Node 22 on PATH", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    const keg = path.join(brew, "opt/node@24/bin/node");
    await writeFakeNode(keg, "24.6.0");
    const pathNode = path.join(home, "bin/node");
    await writeFakeNode(pathNode, "22.17.0");
    const result = await resolveNode(home, {
      PATH: `${path.dirname(pathNode)}:/usr/bin:/bin`,
      IMGCONV_BREW_PREFIXES: brew,
    });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), keg);
  });

  it("reports a forced Node that is too old", async () => {
    const home = await tempDir("imgconv-node-");
    const forced = path.join(home, "node");
    await writeFakeNode(forced, "22.0.0");
    await writeFakeNode(path.join(home, ".vite-plus/js_runtime/node/24.0.0/bin/node"), "24.0.0");
    const result = await resolveNode(home, { IMGCONV_NODE: forced });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /IMGCONV_NODE/);
    assert.match(result.stderr, /Node\.js 24/);
  });

  it("explains when no Node 24 exists", async () => {
    const home = await tempDir("imgconv-node-");
    await writeFakeNode(path.join(home, ".nvm/versions/node/v22.1.0/bin/node"), "22.1.0");
    const result = await resolveNode(home);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /could not find Node\.js 24/);
    assert.match(result.stderr, /Vite\+/);
    assert.match(result.stderr, /--bundle-node/);
  });

  it("uses a private Node when nothing else is installed", async () => {
    const home = await tempDir("imgconv-node-");
    const bundled = path.join(home, ".local/share/imgconv/node/bin/node");
    await writeFakeNode(bundled, "24.9.0");
    const result = await resolveNode(home);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), bundled);
  });

  it("prefers Homebrew over the private Node", async () => {
    const home = await tempDir("imgconv-node-");
    const brew = path.join(home, "brew");
    const linked = path.join(brew, "bin/node");
    await writeFakeNode(linked, "24.3.0");
    await writeFakeNode(path.join(home, ".local/share/imgconv/node/bin/node"), "24.23.0");
    const result = await resolveNode(home, { IMGCONV_BREW_PREFIXES: brew });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim(), linked);
  });
});

describe("bundled node", () => {
  it("keeps the system Node when --bundle-node is not set", async () => {
    const home = await tempDir("imgconv-home-");
    await writeFakeNode(path.join(home, ".local/share/imgconv/node/bin/node"), "24.0.0");
    const result = await run("bash", [path.join(root, "macos/install.sh")], {
      env: installEnv(home, { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin` }),
    });
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, new RegExp(`Using v${process.versions.node}`));
    assert.equal(result.stdout.includes("private Node under"), false);
    const hint = await readFile(path.join(home, ".local/share/imgconv/node-hint"), "utf8");
    assert.equal(hint.trim(), process.execPath);
  });

  it("reuses a private Node when nothing on PATH is new enough", async () => {
    const home = await tempDir("imgconv-home-");
    const bundled = path.join(home, ".local/share/imgconv/node/bin/node");
    await writeDelegatingNode(bundled, "24.5.0");
    const result = await run("bash", [path.join(root, "macos/install.sh")], {
      env: installEnv(home),
    });
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /Using v24\.5\.0/);
    assert.match(result.stdout, /private Node under/);
    const hint = await readFile(path.join(home, ".local/share/imgconv/node-hint"), "utf8");
    assert.equal(hint.trim(), bundled);
    const help = await run(path.join(home, ".local/bin/imgconv"), ["--version"], {
      env: installEnv(home),
    });
    assert.equal(help.code, 0, help.stderr);
    assert.equal(help.stdout.trim(), "0.1.0");
  });

  it("names --bundle-node when Node 24 is missing", async () => {
    const home = await tempDir("imgconv-home-");
    const result = await run("bash", [path.join(root, "macos/install.sh")], {
      env: installEnv(home),
    });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /Node\.js 24 or newer is required/);
    assert.match(result.stderr, /--bundle-node/);
  });

  it("refuses --bundle-node off macOS", async (t) => {
    if (process.platform === "darwin") {
      t.skip("the download is supported on macOS");
      return;
    }
    const home = await tempDir("imgconv-home-");
    const result = await run("bash", [path.join(root, "macos/install.sh"), "--bundle-node"], {
      env: installEnv(home, { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin` }),
    });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /macOS build of Node\.js/);
  });

  it("unpacks a pinned Node and skips a second download", async () => {
    const home = await tempDir("imgconv-home-");
    const release = JSON.parse(await readFile(path.join(root, "macos/node-release.json"), "utf8")) as { version: string };
    const packed = await pinnedNodeTarball(release.version);
    const env = installEnv(home, {
      IMGCONV_NODE_TARBALL: packed.tarball,
      IMGCONV_NODE_SHA256: packed.sha256,
    });
    const first = await run("bash", [path.join(root, "macos/install.sh"), "--bundle-node"], { env });
    assert.equal(first.code, 0, first.stderr);
    assert.match(first.stdout, new RegExp(`Unpacking Node\\.js v${release.version}`));
    assert.match(first.stdout, /private Node under/);
    assert.equal(first.stdout.includes("Installing imgconv dependencies"), false);
    const bundled = path.join(home, ".local/share/imgconv/node/bin/node");
    const hint = await readFile(path.join(home, ".local/share/imgconv/node-hint"), "utf8");
    assert.equal(hint.trim(), bundled);
    const wrapper = await readFile(path.join(home, ".local/bin/imgconv"), "utf8");
    assert.match(wrapper, /resolve-node\.sh/);
    const help = await run(path.join(home, ".local/bin/imgconv"), ["--version"], {
      env: { ...isolated(home), IMGCONV_NODE_HINT: "/missing/node" },
    });
    assert.equal(help.code, 0, help.stderr);
    assert.equal(help.stdout.trim(), "0.1.0");

    const second = await run("bash", [path.join(root, "macos/install.sh"), "--bundle-node"], {
      env: installEnv(home, { IMGCONV_NODE_TARBALL: path.join(home, "missing.tar.gz") }),
    });
    assert.equal(second.code, 0, second.stderr);
    assert.equal(second.stdout.includes("Unpacking"), false);
    assert.equal(second.stdout.includes("Downloading"), false);
  });

  it("rejects a Node tarball whose checksum does not match", async () => {
    const home = await tempDir("imgconv-home-");
    const release = JSON.parse(await readFile(path.join(root, "macos/node-release.json"), "utf8")) as { version: string };
    const packed = await pinnedNodeTarball(release.version);
    const result = await run("bash", [path.join(root, "macos/install.sh"), "--bundle-node"], {
      env: installEnv(home, {
        IMGCONV_NODE_TARBALL: packed.tarball,
        IMGCONV_NODE_SHA256: "0".repeat(64),
      }),
    });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /checksum does not match/);
    await assert.rejects(readFile(path.join(home, ".local/share/imgconv/node/bin/node")));
  });
});
