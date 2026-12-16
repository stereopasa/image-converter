import { dialog, ipcMain, shell, type BrowserWindow, type WebContents } from "electron";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { convertPaths, summaryLine } from "../../../src/convert.ts";
import { createEncoder } from "../../../src/create-encoder.ts";
import { discoverImages } from "../../../src/discover.ts";
import { defaultConfigPath, readUserConfig } from "../../../src/user-config.ts";
import { channels } from "../shared/channels.ts";
import type { ComparePair, ConvertControls, SaveDraft } from "../shared/types.ts";
import { allowRead, readImage } from "./images.ts";
import { describe, getState, parseControls, saveDraft, updateControls } from "./state.ts";
import { currentCompare, mainWindow, openCompare } from "./windows.ts";

let converting = false;

export function registerIpc(): void {
  ipcMain.handle("state:get", () => getState());
  ipcMain.handle("state:describe", async (_event, settings: ConvertControls) => {
    const parsed = parseControls(settings);
    const config = await readUserConfig();
    return describe(parsed, config.params);
  });
  ipcMain.handle("state:update", (_event, settings: ConvertControls) => updateControls(settings));
  ipcMain.handle("state:save", (_event, draft: SaveDraft) => saveDraft(draft));
  ipcMain.handle("paths:add", (_event, inputs: unknown) => discover(inputs));
  ipcMain.handle("paths:files", () => pickFiles());
  ipcMain.handle("paths:folder", () => pickFolder());
  ipcMain.handle("paths:output", () => pickOutput());
  ipcMain.handle("paths:engines", () => pickEngines());
  ipcMain.handle("convert:start", (event, inputs: unknown) => runConvert(event.sender, inputs));
  ipcMain.handle("compare:open", async (_event, pair: ComparePair) => {
    if (!pair || typeof pair.inputPath !== "string" || typeof pair.outputPath !== "string") {
      throw new Error("Choose a converted image first.");
    }
    allowRead(pair.inputPath);
    allowRead(pair.outputPath);
    const inputBytes = await fileSize(pair.inputPath);
    const outputBytes = await fileSize(pair.outputPath);
    openCompare({
      ...pair,
      ...(inputBytes === undefined ? {} : { inputBytes }),
      ...(outputBytes === undefined ? {} : { outputBytes }),
    });
  });
  ipcMain.handle("compare:get", () => currentCompare());
  ipcMain.handle("image:read", (_event, filePath: unknown) => {
    if (typeof filePath !== "string") throw new Error("Missing image path.");
    return readImage(filePath);
  });
  ipcMain.handle("config:show", async () => {
    const file = defaultConfigPath();
    await mkdir(path.dirname(file), { recursive: true });
    const error = await shell.openPath(path.dirname(file));
    if (error) throw new Error(error);
  });
}

async function discover(inputs: unknown): Promise<string[]> {
  if (!Array.isArray(inputs) || inputs.some((item) => typeof item !== "string")) return [];
  const found = await discoverImages(inputs);
  for (const file of found) allowRead(file);
  return found;
}

async function pickFiles(): Promise<string[]> {
  const result = await dialog.showOpenDialog(host(), {
    title: "Add images",
    properties: ["openFile", "multiSelections"],
    filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "avif"] }],
  });
  if (result.canceled) return [];
  return discover(result.filePaths);
}

async function pickFolder(): Promise<string[]> {
  const result = await dialog.showOpenDialog(host(), {
    title: "Add folder",
    properties: ["openDirectory"],
  });
  if (result.canceled) return [];
  return discover(result.filePaths);
}

async function pickOutput(): Promise<string | null> {
  const result = await dialog.showOpenDialog(host(), {
    title: "Output folder",
    properties: ["openDirectory", "createDirectory"],
  });
  if (result.canceled) return null;
  return result.filePaths[0] ?? null;
}

async function pickEngines(): Promise<string | null> {
  const result = await dialog.showOpenDialog(host(), {
    title: "Engines file",
    properties: ["openFile"],
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (result.canceled) return null;
  return result.filePaths[0] ?? null;
}

async function fileSize(filePath: string): Promise<number | undefined> {
  try {
    return (await stat(filePath)).size;
  } catch {
    return undefined;
  }
}

function host(): BrowserWindow {
  const win = mainWindow();
  if (!win) throw new Error("The window is closed.");
  return win;
}

async function runConvert(sender: WebContents, inputs: unknown): Promise<{ summary: string }> {
  if (converting) throw new Error("A conversion is already running.");
  if (!Array.isArray(inputs) || inputs.length === 0 || inputs.some((item) => typeof item !== "string")) {
    throw new Error("Add an image or a folder first.");
  }
  converting = true;
  try {
    const state = await getState();
    const { settings } = state;
    const config = await readUserConfig();
    const encoder = await createEncoder(settings.engine, {
      ...(config.params === undefined ? {} : { params: config.params }),
      ...(settings.enginesPath === "" ? {} : { enginesPath: settings.enginesPath }),
    });
    const results = await convertPaths({
      inputs,
      format: settings.format,
      preset: settings.preset,
      encoder,
      overwrite: settings.overwrite,
      keepMetadata: settings.keepMetadata,
      ...(settings.outDir === "" ? {} : { outDir: settings.outDir }),
      ...(settings.scale === null ? {} : { scale: settings.scale }),
      onResult: (result) => {
        allowRead(result.inputPath);
        if (result.outputPath) allowRead(result.outputPath);
        sender.send(channels.result, result);
      },
    });
    return { summary: summaryLine(results) };
  } finally {
    converting = false;
  }
}
