import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";

export interface CommandResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

export async function commandExists(command: string, searchPath = process.env.PATH ?? ""): Promise<boolean> {
  for (const directory of searchPath.split(path.delimiter)) {
    if (!directory) continue;
    try {
      await access(path.join(directory, command), constants.X_OK);
      return true;
    } catch {
      // Try the next PATH entry.
    }
  }
  return false;
}

export function captureCommand(command: string, args: readonly string[]): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    const stdout: Uint8Array[] = [];
    const stderr: Uint8Array[] = [];
    child.stdout.on("data", (chunk: Uint8Array) => {
      stdout.push(chunk);
    });
    child.stderr.on("data", (chunk: Uint8Array) => {
      stderr.push(chunk);
    });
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

export async function runCommand(command: string, args: readonly string[]): Promise<void> {
  let result: CommandResult;
  try {
    result = await captureCommand(command, args);
  } catch (error) {
    throw new Error(commandFailure(command, error));
  }
  if (result.code !== 0) {
    throw new Error(exitFailure(command, result));
  }
}

function commandFailure(command: string, error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (code === "ENOENT") return `Command not found: ${command}`;
  return error instanceof Error ? error.message : String(error);
}

function exitFailure(command: string, result: CommandResult): string {
  const detail = (result.stderr || result.stdout).trim();
  return `${command} exited with ${result.code}${detail ? `: ${detail}` : ""}`;
}
