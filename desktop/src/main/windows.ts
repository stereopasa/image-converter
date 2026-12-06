import { app, BrowserWindow } from "electron";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ComparePair } from "../shared/types.ts";
import { channels } from "../shared/channels.ts";

let main: BrowserWindow | null = null;
let compare: BrowserWindow | null = null;
let pair: ComparePair | null = null;

const windowOptions = {
  show: false,
  backgroundColor: "#121212",
  autoHideMenuBar: true,
  webPreferences: {
    preload: join(__dirname, "../preload/index.mjs"),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,
  },
} as const;

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    ...windowOptions,
    width: 400,
    height: 600,
    minWidth: 360,
    minHeight: 480,
    title: "imgconv",
  });
  main = win;
  win.on("ready-to-show", () => win.show());
  win.on("closed", () => {
    main = null;
    if (compare && !compare.isDestroyed()) compare.close();
  });
  load(win, "index.html");
  return win;
}

export function openCompare(next: ComparePair): void {
  pair = next;
  if (compare && !compare.isDestroyed()) {
    compare.webContents.send(channels.compare, next);
    compare.focus();
    return;
  }
  const win = new BrowserWindow({
    ...windowOptions,
    width: 960,
    height: 640,
    minWidth: 720,
    minHeight: 480,
    title: "Compare",
  });
  compare = win;
  win.on("ready-to-show", () => win.show());
  win.on("closed", () => {
    compare = null;
  });
  load(win, "compare.html");
}

export function currentCompare(): ComparePair | null {
  return pair;
}

export function mainWindow(): BrowserWindow | null {
  return main;
}

export function squooshRoot(): string | undefined {
  const candidates = [
    join(process.resourcesPath, "squoosh"),
    join(app.getAppPath(), "..", "src", "engines"),
    join(app.getAppPath(), "..", "..", "src", "engines"),
  ];
  return candidates.find((candidate) => existsSync(join(candidate, "squoosh-pthread.cjs")));
}

function load(win: BrowserWindow, page: string): void {
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (devUrl) {
    void win.loadURL(`${devUrl.replace(/\/$/, "")}/${page}`);
    return;
  }
  void win.loadFile(join(__dirname, "../renderer", page));
}
