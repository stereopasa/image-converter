import { useCallback, useEffect, useState } from "react";
import { formatBytes } from "../../../src/format-bytes.ts";
import type { AppState, ConversionResult, ConvertControls } from "../shared/types.ts";
import { engineIds, formats, presets } from "../shared/types.ts";
import { ParamsForm } from "./ParamsForm.tsx";

interface Row {
  inputPath: string;
  outputPath?: string;
  status: "ready" | ConversionResult["status"];
  inputBytes?: number;
  outputBytes?: number;
  message?: string;
}

export default function App() {
  const [view, setView] = useState<"list" | "params">("list");
  const [state, setState] = useState<AppState | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(0);
  const [over, setOver] = useState(false);

  useEffect(() => {
    void window.imgconv.getState().then(setState).catch((reason: unknown) => setError(text(reason)));
    return window.imgconv.onResult((result) => {
      setRows((current) => current.map((row) => (row.inputPath === result.inputPath ? { ...row, ...result } : row)));
      setFinished((count) => count + 1);
    });
  }, []);

  const add = useCallback(async (paths: string[]) => {
    if (paths.length === 0) return;
    setError(null);
    try {
      const found = await window.imgconv.addPaths(paths);
      if (found.length === 0) {
        setError("No images in that selection.");
        return;
      }
      setRows((current) => {
        const known = new Set(current.map((row) => row.inputPath));
        const added: Row[] = found
          .filter((file) => !known.has(file))
          .map((inputPath) => ({ inputPath, status: "ready" }));
        return added.length === 0 ? current : [...current, ...added];
      });
    } catch (reason) {
      setError(text(reason));
    }
  }, []);

  async function patch(partial: Partial<ConvertControls>) {
    if (!state) return;
    const settings = { ...state.settings, ...partial };
    setState({ ...state, settings });
    try {
      setState(await window.imgconv.updateControls(settings));
    } catch (reason) {
      setError(text(reason));
    }
  }

  async function convert() {
    if (!state || rows.length === 0) return;
    setBusy(true);
    setError(null);
    setSummary(null);
    setFinished(0);
    try {
      await window.imgconv.updateControls(state.settings);
      const done = await window.imgconv.convert(rows.map((row) => row.inputPath));
      setSummary(done.summary);
    } catch (reason) {
      setError(text(reason));
    } finally {
      setBusy(false);
    }
  }

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setOver(false);
    const paths = [...event.dataTransfer.files].flatMap((file) => {
      try {
        const filePath = window.imgconv.getPathForFile(file);
        return filePath ? [filePath] : [];
      } catch {
        return [];
      }
    });
    void add(paths);
  }

  if (!state) {
    return <div className="app">{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</div>;
  }

  if (view === "params") {
    return (
      <ParamsForm
        initial={state}
        onCancel={() => setView("list")}
        onSaved={(next) => {
          setState(next);
          setView("list");
        }}
      />
    );
  }

  const total = rows.length;

  return (
    <div
      className="app"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <header className="bar">
        <strong>imgconv</strong>
        <button type="button" className="btn" onClick={() => setView("params")}>
          Params
        </button>
      </header>

      <div className={over ? "drop over" : "drop"}>
        <p>Drop images or a folder</p>
        <div className="row-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => void addFrom(window.imgconv.browseFiles)}>
            Add files
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => void addFrom(window.imgconv.browseFolder)}>
            Add folder
          </button>
        </div>
      </div>

      {error ? <p className="error">{error}</p> : null}

      <ul className="list">
        {rows.length === 0 ? <li className="empty">Nothing queued.</li> : null}
        {rows.map((row) => {
          const comparable = row.outputPath !== undefined && (row.status === "converted" || row.status === "skipped");
          return (
            <li key={row.inputPath}>
              <button
                type="button"
                className="item"
                disabled={!comparable}
                title={row.inputPath}
                onClick={() => {
                  if (!row.outputPath) return;
                  void window.imgconv.openCompare({
                    inputPath: row.inputPath,
                    outputPath: row.outputPath,
                    ...(row.inputBytes === undefined ? {} : { inputBytes: row.inputBytes }),
                    ...(row.outputBytes === undefined ? {} : { outputBytes: row.outputBytes }),
                  });
                }}
              >
                <span className="name">{baseName(row.inputPath)}</span>
                <span className={`meta status-${row.status}`}>{detail(row)}</span>
              </button>
              <button
                type="button"
                className="icon"
                aria-label={`Remove ${baseName(row.inputPath)}`}
                disabled={busy}
                onClick={() => setRows((current) => current.filter((item) => item.inputPath !== row.inputPath))}
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>

      <footer className="dock">
        {summary ? <p className="summary">{summary}</p> : null}
        {state.settings.outDir ? <p className="muted clip">{state.settings.outDir}</p> : null}
        <label>
          Format
          <select
            value={state.settings.format}
            disabled={busy}
            onChange={(event) => void patch({ format: event.target.value as ConvertControls["format"] })}
          >
            {formats.map((format) => (
              <option key={format} value={format}>
                {format}
              </option>
            ))}
          </select>
        </label>
        <label>
          Preset
          <select
            value={state.settings.preset}
            disabled={busy}
            onChange={(event) => void patch({ preset: event.target.value as ConvertControls["preset"] })}
          >
            {presets.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </label>
        <label>
          Engine
          <select
            value={state.settings.engine}
            disabled={busy}
            onChange={(event) => void patch({ engine: event.target.value as ConvertControls["engine"] })}
          >
            {engineIds.map((engine) => (
              <option key={engine} value={engine}>
                {engine}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn primary" disabled={busy || total === 0} onClick={() => void convert()}>
          {busy ? `Converting ${finished}/${total}` : `Convert ${total}`}
        </button>
      </footer>
    </div>
  );

  async function addFrom(browse: () => Promise<string[]>) {
    try {
      await add(await browse());
    } catch (reason) {
      setError(text(reason));
    }
  }
}

function detail(row: Row): string {
  if (row.status === "converted" && row.inputBytes !== undefined && row.outputBytes !== undefined) {
    return `${formatBytes(row.inputBytes)} → ${formatBytes(row.outputBytes)}`;
  }
  if (row.status === "ready") return "ready";
  return row.message ?? row.status;
}

function baseName(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] ?? filePath;
}

function text(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  return String(reason);
}
