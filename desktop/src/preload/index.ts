import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from "electron";
import { channels } from "../shared/channels.ts";
import type {
  AppState,
  ComparePair,
  ConversionResult,
  ConvertControls,
  ConvertDone,
  FieldDescription,
  ImagePayload,
  ImgconvApi,
  SaveDraft,
} from "../shared/types.ts";

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T) => {
    cb(payload);
  };
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

const api: ImgconvApi = {
  getState: () => ipcRenderer.invoke("state:get") as Promise<AppState>,
  describe: (settings: ConvertControls) => ipcRenderer.invoke("state:describe", settings) as Promise<FieldDescription[]>,
  updateControls: (settings: ConvertControls) => ipcRenderer.invoke("state:update", settings) as Promise<AppState>,
  save: (draft: SaveDraft) => ipcRenderer.invoke("state:save", draft) as Promise<AppState>,
  addPaths: (paths: string[]) => ipcRenderer.invoke("paths:add", paths) as Promise<string[]>,
  browseFiles: () => ipcRenderer.invoke("paths:files") as Promise<string[]>,
  browseFolder: () => ipcRenderer.invoke("paths:folder") as Promise<string[]>,
  browseOutputDir: () => ipcRenderer.invoke("paths:output") as Promise<string | null>,
  browseEnginesFile: () => ipcRenderer.invoke("paths:engines") as Promise<string | null>,
  convert: (inputs: string[]) => ipcRenderer.invoke("convert:start", inputs) as Promise<ConvertDone>,
  onResult: (cb) => subscribe<ConversionResult>(channels.result, cb),
  openCompare: (pair: ComparePair) => ipcRenderer.invoke("compare:open", pair) as Promise<void>,
  getComparePair: () => ipcRenderer.invoke("compare:get") as Promise<ComparePair | null>,
  onComparePair: (cb) => subscribe<ComparePair>(channels.compare, cb),
  readImage: (filePath: string) => ipcRenderer.invoke("image:read", filePath) as Promise<ImagePayload>,
  showConfigFolder: () => ipcRenderer.invoke("config:show") as Promise<void>,
  getPathForFile: (file: File) => webUtils.getPathForFile(file),
};

contextBridge.exposeInMainWorld("imgconv", api);
