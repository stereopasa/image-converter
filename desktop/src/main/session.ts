import Store from "electron-store";
import type { Format } from "../../../src/formats.ts";
import { parseFormat } from "../../../src/formats.ts";

interface SessionSettings {
  format: Format;
  overwrite: boolean;
  keepMetadata: boolean;
  outDir: string;
  enginesPath: string;
}

let store: Store<SessionSettings> | undefined;

function sessionStore(): Store<SessionSettings> {
  store ??= new Store<SessionSettings>({
    name: "session",
    defaults: {
      format: "webp",
      overwrite: false,
      keepMetadata: false,
      outDir: "",
      enginesPath: "",
    },
  });
  return store;
}

export function readSession(): SessionSettings {
  const current = sessionStore();
  const format = parseFormat(String(current.get("format"))) ?? "webp";
  return {
    format,
    overwrite: current.get("overwrite") === true,
    keepMetadata: current.get("keepMetadata") === true,
    outDir: typeof current.get("outDir") === "string" ? current.get("outDir") : "",
    enginesPath: typeof current.get("enginesPath") === "string" ? current.get("enginesPath") : "",
  };
}

export function writeSession(next: SessionSettings): void {
  const current = sessionStore();
  current.set("format", next.format);
  current.set("overwrite", next.overwrite);
  current.set("keepMetadata", next.keepMetadata);
  current.set("outDir", next.outDir);
  current.set("enginesPath", next.enginesPath);
}
