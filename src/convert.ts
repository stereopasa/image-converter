import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { discoverPlacedImages } from "./discover.ts";
import type { ImageEncoder } from "./encoder.ts";
import { formatBytes } from "./format-bytes.ts";
import type { Format, Preset } from "./formats.ts";
import { mapLimit } from "./map-limit.ts";
import { outputPathFor, pathKey } from "./output-path.ts";

export interface ConvertOptions {
  inputs: readonly string[];
  format: Format;
  preset: Preset;
  encoder: ImageEncoder;
  overwrite: boolean;
  outDir?: string;
  keepMetadata: boolean;
  scale?: number;
  concurrency?: number;
  onResult?: (result: FileResult) => void;
}

export interface FileResult {
  inputPath: string;
  outputPath?: string;
  status: "converted" | "skipped" | "failed";
  inputBytes?: number;
  outputBytes?: number;
  message?: string;
}

interface Job {
  inputPath: string;
  outputPath: string;
}

export async function convertPaths(options: ConvertOptions): Promise<FileResult[]> {
  if (!options.encoder.supports(options.format)) {
    throw new Error(`Engine "${options.encoder.id}" does not support ${options.format}`);
  }
  const outDir = options.outDir === undefined ? undefined : path.resolve(options.outDir);
  if (outDir) await mkdir(outDir, { recursive: true });

  const images = await discoverPlacedImages(options.inputs);
  const prefixRoot = new Set(images.map((item) => pathKey(item.root))).size > 1;
  const claimed = new Set<string>();
  const jobs: Job[] = [];
  const early: FileResult[] = [];

  for (const { inputPath, root } of images) {
    const outputPath = outputPathFor(
      inputPath,
      options.format,
      outDir,
      outDir === undefined ? undefined : { root, prefixRoot },
      options.scale,
    );
    const claim = pathKey(outputPath);
    if (claimed.has(claim)) {
      early.push(
        report(
          {
            inputPath,
            outputPath,
            status: "failed",
            message: "Another input already writes this file",
          },
          options.onResult,
        ),
      );
      continue;
    }
    claimed.add(claim);
    jobs.push({ inputPath, outputPath });
  }

  const converted = await mapLimit(jobs, options.concurrency ?? 2, async (job) =>
    report(await convertOne(job, options), options.onResult),
  );
  return [...early, ...converted];
}

function report(result: FileResult, onResult: ConvertOptions["onResult"]): FileResult {
  onResult?.(result);
  return result;
}

async function convertOne(job: Job, options: ConvertOptions): Promise<FileResult> {
  const temporary = `${job.outputPath}.${process.pid}.imgconv-tmp`;
  try {
    const existing = await stat(job.outputPath).then(
      () => true,
      () => false,
    );
    if (existing && !options.overwrite) {
      return {
        inputPath: job.inputPath,
        outputPath: job.outputPath,
        status: "skipped",
        message: "already exists",
      };
    }
    await mkdir(path.dirname(job.outputPath), { recursive: true });
    const inputStat = await stat(job.inputPath);
    await options.encoder.encode({
      inputPath: job.inputPath,
      outputPath: temporary,
      format: options.format,
      preset: options.preset,
      keepMetadata: options.keepMetadata,
      ...(options.scale === undefined ? {} : { scale: options.scale }),
    });
    await rename(temporary, job.outputPath);
    const outputStat = await stat(job.outputPath);
    return {
      inputPath: job.inputPath,
      outputPath: job.outputPath,
      status: "converted",
      inputBytes: inputStat.size,
      outputBytes: outputStat.size,
    };
  } catch (error) {
    await rm(temporary, { force: true });
    return {
      inputPath: job.inputPath,
      outputPath: job.outputPath,
      status: "failed",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export function renderReport(results: readonly FileResult[]): string {
  const lines: string[] = [];
  for (const result of results) {
    const input = displayPath(result.inputPath);
    const output = result.outputPath === undefined ? "" : displayPath(result.outputPath);
    if (result.status === "converted" && result.inputBytes !== undefined && result.outputBytes !== undefined) {
      lines.push(`${input} -> ${output}  ${formatBytes(result.inputBytes)} -> ${formatBytes(result.outputBytes)}`);
      continue;
    }
    if (result.status === "skipped") {
      lines.push(`${input} skipped (${result.message ?? "skipped"})${output ? `: ${output}` : ""}`);
      continue;
    }
    lines.push(`${input} failed${result.message ? `: ${result.message}` : ""}`);
  }
  lines.push(summaryLine(results));
  return lines.join("\n");
}

export function summaryLine(results: readonly FileResult[]): string {
  if (results.length === 0) return "No images found.";
  const converted = results.filter((result) => result.status === "converted");
  const skipped = results.filter((result) => result.status === "skipped").length;
  const failed = results.filter((result) => result.status === "failed").length;
  const parts = [`Converted ${converted.length} ${converted.length === 1 ? "file" : "files"}`];
  if (skipped > 0) parts.push(`skipped ${skipped}`);
  if (failed > 0) parts.push(`failed ${failed}`);
  if (converted.length > 0) {
    const saved = converted.reduce((sum, result) => sum + (result.inputBytes ?? 0) - (result.outputBytes ?? 0), 0);
    parts.push(saved >= 0 ? `saved ${formatBytes(saved)}` : `output is ${formatBytes(-saved)} larger`);
  }
  return `${parts.join(", ")}.`;
}

export function displayPath(filePath: string): string {
  const relative = path.relative(process.cwd(), filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return filePath;
  return relative.length === 0 ? "." : relative;
}
