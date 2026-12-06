import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { arch, cpus, platform, totalmem } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { formatBytes } from "../src/format-bytes.ts";
import { extensionFor } from "../src/formats.ts";
import { commandExists } from "../src/run-command.ts";
import { buildJobs, toolVersion, type BenchJob } from "./converters.ts";
import { ensureFixtures, fixturesDirectory, type Fixture } from "./download-fixtures.ts";

interface Row {
  image: string;
  converter: string;
  format: string;
  preset: string;
  settings: string;
  inputBytes: number;
  outputBytes?: number;
  seconds?: number;
  error?: string;
}

const resultsPath = fileURLToPath(new URL("./results.md", import.meta.url));
const outputRoot = fileURLToPath(new URL("./out/", import.meta.url));

await mkdir(outputRoot, { recursive: true });
const fixtures = await ensureFixtures();
const jobs = await buildJobs();
await sharp({
  create: { width: 8, height: 8, channels: 3, background: { r: 0, g: 0, b: 0 } },
}).avif().toFile(path.join(outputRoot, ".warmup.avif"));
await rm(path.join(outputRoot, ".warmup.avif"), { force: true });

const rows: Row[] = [];
for (const fixture of fixtures) {
  if (!fixture.raster) continue;
  const input = path.join(fixturesDirectory(), fixture.file);
  const extension = path.extname(fixture.file).toLowerCase();
  const inputBytes = (await stat(input)).size;
  for (const job of jobs) {
    if (!job.accepts(extension)) continue;
    rows.push(await runJob(fixture, input, inputBytes, job));
  }
}

const markdown = await render(fixtures, rows, jobs);
await writeFile(resultsPath, markdown);
console.error(`wrote ${resultsPath}`);

async function runJob(fixture: Fixture, input: string, inputBytes: number, job: BenchJob): Promise<Row> {
  const directory = path.join(outputRoot, fixture.file, job.converter);
  await mkdir(directory, { recursive: true });
  const output = path.join(directory, `${job.preset}${extensionFor(job.format)}`);
  await rm(output, { force: true });
  const started = performance.now();
  try {
    await job.encode(input, output);
    const seconds = (performance.now() - started) / 1000;
    const outputBytes = (await stat(output)).size;
    const row: Row = {
      image: fixture.file,
      converter: job.converter,
      format: job.format,
      preset: job.preset,
      settings: job.settings,
      inputBytes,
      outputBytes,
      seconds,
    };
    console.error(`${fixture.file} ${job.converter} ${job.format} ${job.preset} ${formatBytes(outputBytes)} ${seconds.toFixed(2)}s`);
    return row;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`${fixture.file} ${job.converter} ${job.format} ${job.preset} failed: ${message}`);
    return {
      image: fixture.file,
      converter: job.converter,
      format: job.format,
      preset: job.preset,
      settings: job.settings,
      inputBytes,
      error: message.replace(/\s+/g, " ").slice(0, 180),
    };
  }
}

async function render(images: Fixture[], measured: Row[], usedJobs: BenchJob[]): Promise<string> {
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());
  const versions = await versionLines();
  const converters = [...new Set(usedJobs.map((job) => job.converter))];
  const lines: string[] = [
    "# Encoder benchmark",
    "",
    `Generated ${when} (Europe/Sofia) by \`npm run bench\`.`,
    "",
    "The raster files are the demos linked from [squoosh.app](https://squoosh.app): large photo, artwork, and device screen, from the [Squoosh repository](https://github.com/GoogleChromeLabs/squoosh/tree/dev/src/shared/prerendered-app/Intro/imgs/demos). The fourth demo is an SVG icon. This converter does not take SVG, so that file is downloaded and then skipped.",
    "",
    "Each row is one encode. Quality knobs are the preset for that tool. They are not matched to the same visual score, so a smaller file is not by itself a better picture. `sharp` is the default `imgconv` encoder. `squoosh` is available with `--engine squoosh`.",
    "",
    "Squoosh rows come from the codecs in `vendor/squoosh` (see `src/engines/squoosh-codecs/SQUOOSH_PIN`). AVIF `quality` runs from 0 (lowest) to 100 (lossless), the same direction as sharp's quality number.",
    "",
    "## Machine",
    "",
    `- ${platform()} ${arch()}, ${cpus().length} cores, ${formatBytes(totalmem())} RAM`,
    `- Node ${process.version}`,
    ...versions.map((line) => `- ${line}`),
    `- Converters in this run: ${converters.join(", ")}`,
    "",
    "## Images",
    "",
  ];

  for (const fixture of images) {
    const file = path.join(fixturesDirectory(), fixture.file);
    if (!fixture.raster) {
      lines.push(`- \`${fixture.file}\` (${fixture.description}, Squoosh calls it ${fixture.squooshName}, ${fixture.bytes}) — skipped, SVG`);
      continue;
    }
    const metadata = await sharp(file).metadata();
    const size = (await stat(file)).size;
    lines.push(
      `- \`${fixture.file}\` (${fixture.description}, Squoosh calls it ${fixture.squooshName}) — ${metadata.width}×${metadata.height}, ${formatBytes(size)}`,
    );
  }

  lines.push("", "## Smallest file at these settings", "");
  lines.push("This only compares the files produced above. It is not a quality ranking.", "");
  lines.push("| Image | Format | Preset | Smallest | Output | Next |");
  lines.push("| --- | --- | --- | --- | --- | --- |");
  for (const winner of winners(measured)) {
    lines.push(
      `| ${winner.image} | ${winner.format} | ${winner.preset} | ${winner.converter} | ${winner.output} | ${winner.next} |`,
    );
  }

  lines.push("", "## Results", "");
  lines.push("| Image | Converter | Format | Preset | Output | Ratio | Seconds | Settings |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const row of measured) {
    const output = row.outputBytes === undefined ? "failed" : formatBytes(row.outputBytes);
    const ratio = row.outputBytes === undefined ? "" : `${((row.outputBytes / row.inputBytes) * 100).toFixed(1)}%`;
    const seconds = row.seconds === undefined ? "" : row.seconds.toFixed(2);
    const settings = (row.error ? `${row.settings}. ${row.error}` : row.settings).replaceAll("|", "/");
    lines.push(`| ${row.image} | ${row.converter} | ${row.format} | ${row.preset} | ${output} | ${ratio} | ${seconds} | ${settings} |`);
  }
  lines.push("");
  return lines.join("\n");
}

function winners(measured: Row[]): { image: string; format: string; preset: string; converter: string; output: string; next: string }[] {
  const groups = new Map<string, Row[]>();
  for (const row of measured) {
    if (row.outputBytes === undefined) continue;
    const key = `${row.image}\0${row.format}\0${row.preset}`;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const ranked = [...groups.values()].map((group) => group.sort((left, right) => (left.outputBytes ?? 0) - (right.outputBytes ?? 0)));
  ranked.sort((left, right) => {
    const a = left[0];
    const b = right[0];
    return `${a?.image}${a?.format}${a?.preset}`.localeCompare(`${b?.image}${b?.format}${b?.preset}`);
  });
  return ranked.flatMap((group) => {
    const best = group[0];
    const next = group[1];
    if (!best || best.outputBytes === undefined) return [];
    return [
      {
        image: best.image,
        format: best.format,
        preset: best.preset,
        converter: best.converter,
        output: formatBytes(best.outputBytes),
        next: next?.outputBytes === undefined ? "" : `${next.converter} ${formatBytes(next.outputBytes)}`,
      },
    ];
  });
}

async function versionLines(): Promise<string[]> {
  const lines = [
    `sharp ${sharp.versions.sharp}, libvips ${sharp.versions.vips}, mozjpeg ${sharp.versions.mozjpeg ?? "n/a"}, heif ${sharp.versions.heif ?? "n/a"}`,
    `squoosh ${await squooshPin()} (MozJPEG 4.1.5, libwebp 1.6.0, libavif 1.4.2, libaom 3.15.0, oxipng 10.2)`,
  ];
  const probes: [string, string[]][] = [
    ["avifenc", ["--version"]],
    ["cwebp", ["-version"]],
    ["cjpeg", ["-version"]],
    ["jpegoptim", ["--version"]],
    ["oxipng", ["--version"]],
    ["convert", ["-version"]],
  ];
  for (const [command, args] of probes) {
    if (!(await commandExists(command))) {
      lines.push(`${command}: not installed`);
      continue;
    }
    const version = await toolVersion(command, args);
    lines.push(version ? `${command}: ${version}` : `${command} installed`);
  }
  return lines;
}

async function squooshPin(): Promise<string> {
  const pinPath = fileURLToPath(new URL("../src/engines/squoosh-codecs/SQUOOSH_PIN", import.meta.url));
  const pin = (await readFile(pinPath, "utf8")).trim();
  return pin.slice(0, 12) || "unknown";
}
