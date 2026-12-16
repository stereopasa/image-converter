import { useCallback, useEffect, useState } from "react";
import { formatBytes } from "../../../src/format-bytes.ts";
import { isScaleFactor, isScalePreset, scalePresets } from "../../../src/scale.ts";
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
  const [scaleUi, setScaleUi] = useState<{ open: boolean; text: string } | null>(null);

  useEffect(() => {
    void window.imgconv.getState().then(setState).catch((reason: unknown) => setError(text(reason)));
    return window.imgconv.onResult((result) => {
      setRows((current) => current.map((row) => (row.inputPath === result.inputPath ? { ...row, ...result } : row)));
      setFinished((count) => count + 1);
    });
  }, []);

  useEffect(() => {
    if (!state || scaleUi) return;
    const scale = state.settings.scale;
    if (scale !== null && !isScalePreset(scale)) setScaleUi({ open: true, text: String(scale) });
    else setScaleUi({ open: false, text: "" });
  }, [state, scaleUi]);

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

  function onScaleSelect(value: string) {
    if (value === "custom") {
      setScaleUi((current) => ({ open: true, text: current?.text ?? "" }));
      return;
    }
    setScaleUi({ open: false, text: "" });
    void patch({ scale: value === "original" ? null : Number(value) });
  }

  function onCustomText(text: string) {
    setScaleUi({ open: true, text });
    const factor = Number(text);
    if (text.trim() !== "" && isScaleFactor(factor)) void patch({ scale: factor });
  }

  async function convert() {
    if (!state || rows.length === 0) return;
    const customFactor = scaleUi?.open ? Number(scaleUi.text) : null;
    if (scaleUi?.open && (scaleUi.text.trim() === "" || !isScaleFactor(customFactor ?? Number.NaN))) return;
    const settings = { ...state.settings, scale: scaleUi?.open ? customFactor : state.settings.scale };
    setBusy(true);
    setError(null);
    setSummary(null);
    setFinished(0);
    try {
      await window.imgconv.updateControls(settings);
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
  const customInvalid = scaleUi?.open === true && (scaleUi.text.trim() === "" || !isScaleFactor(Number(scaleUi.text)));
  const scaleChoice = scaleUi?.open
    ? "custom"
    : state.settings.scale === null
      ? "original"
      : isScalePreset(state.settings.scale)
        ? String(state.settings.scale)
        : "custom";
  const activeScale = scaleUi?.open
    ? isScaleFactor(Number(scaleUi.text))
      ? Number(scaleUi.text)
      : null
    : state.settings.scale;
  const customText =
    scaleUi?.open === true
      ? scaleUi.text
      : state.settings.scale !== null && !isScalePreset(state.settings.scale)
        ? String(state.settings.scale)
        : (scaleUi?.text ?? "");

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
        <label>
          Scale
          <select value={scaleChoice} disabled={busy} onChange={(event) => onScaleSelect(event.target.value)}>
            <option value="original">Original</option>
            {scalePresets.map((item) => (
              <option key={item.factor} value={String(item.factor)}>
                {item.label}
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
        </label>
        {scaleChoice === "custom" ? (
          <label>
            Factor
            <input
              type="number"
              inputMode="decimal"
              min={0.01}
              max={0.99}
              step={0.01}
              value={customText}
              disabled={busy}
              onChange={(event) => onCustomText(event.target.value)}
            />
          </label>
        ) : null}
        {customInvalid ? <p className="error">Enter a factor greater than 0 and less than 1.</p> : null}
        {state.settings.engine === "external" && activeScale !== null ? (
          <p className="error">The external engine cannot downscale.</p>
        ) : null}
        <button type="button" className="btn primary" disabled={busy || total === 0 || customInvalid} onClick={() => void convert()}>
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
