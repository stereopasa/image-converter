import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

export const root = fileURLToPath(new URL("../", import.meta.url));

export async function tempDir(prefix: string): Promise<string> {
  return mkdtemp(path.join(tmpdir(), prefix));
}

export async function writeJpeg(file: string, width = 32, height = 32): Promise<void> {
  const data = Buffer.alloc(width * height * 3);
  for (let index = 0; index < data.length; index += 3) {
    data[index] = index % 256;
    data[index + 1] = (index * 3) % 256;
    data[index + 2] = (index * 7) % 256;
  }
  await sharp(data, { raw: { width, height, channels: 3 } }).jpeg({ quality: 90 }).toFile(file);
}

export async function writePng(file: string): Promise<void> {
  await sharp({
    create: { width: 24, height: 24, channels: 4, background: { r: 10, g: 120, b: 200, alpha: 0.5 } },
  })
    .png()
    .toFile(file);
}

export function run(command: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd ?? root,
      env: {
        ...process.env,
        IMGCONV_CONFIG: path.join(tmpdir(), "imgconv-missing-config.json"),
        ...options.env,
      },
    });
    const stdout: Uint8Array[] = [];
    const stderr: Uint8Array[] = [];
    child.stdout.on("data", (chunk: Uint8Array) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Uint8Array) => stderr.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({
        code,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      });
    });
  });
}
