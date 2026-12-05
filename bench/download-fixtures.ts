import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface Fixture {
  file: string;
  description: string;
  squooshName: string;
  bytes: string;
  raster: boolean;
  url: string;
}

export function fixturesDirectory(): string {
  return fileURLToPath(new URL("./fixtures/", import.meta.url));
}

export async function loadFixtures(): Promise<Fixture[]> {
  const manifest = fileURLToPath(new URL("./fixtures.json", import.meta.url));
  const parsed = JSON.parse(await readFile(manifest, "utf8")) as { images: Fixture[] };
  return parsed.images;
}

export async function ensureFixtures(): Promise<Fixture[]> {
  const fixtures = await loadFixtures();
  const directory = fixturesDirectory();
  await mkdir(directory, { recursive: true });
  for (const fixture of fixtures) {
    const destination = path.join(directory, fixture.file);
    const existing = await stat(destination).catch(() => undefined);
    if (existing && existing.size > 0) continue;
    const response = await fetch(fixture.url);
    if (!response.ok) throw new Error(`Could not download ${fixture.url}: ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0) throw new Error(`Empty download: ${fixture.url}`);
    await writeFile(destination, bytes);
    console.error(`downloaded ${fixture.file} (${bytes.length} bytes)`);
  }
  return fixtures;
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await ensureFixtures();
}
