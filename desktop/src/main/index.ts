import { app, BrowserWindow, shell } from "electron";
import { join } from "node:path";
import { setSquooshCodecRoot } from "../../../src/engines/squoosh-engine.ts";
import { registerIpc } from "./ipc.ts";
import { createMainWindow, squooshRoot } from "./windows.ts";

app.setPath("userData", join(app.getPath("appData"), "imgconv-desktop"));
app.setName("imgconv");

app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url);
    return { action: "deny" };
  });
});

void app.whenReady().then(() => {
  const codecs = squooshRoot();
  if (codecs) setSquooshCodecRoot(codecs);
  registerIpc();
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
