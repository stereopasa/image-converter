import { useEffect, useState } from "react";
import type { AppState, ConvertControls, FieldDescription, ParamValue } from "../shared/types.ts";
import { engineIds, formats, presets } from "../shared/types.ts";

interface Props {
  initial: AppState;
  onCancel: () => void;
  onSaved: (state: AppState) => void;
}

export function ParamsForm({ initial, onCancel, onSaved }: Props) {
  const [settings, setSettings] = useState(initial.settings);
  const [fields, setFields] = useState<FieldDescription[]>(initial.fields);
  const [values, setValues] = useState<Record<string, ParamValue | undefined>>(() => valuesFrom(initial.fields));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void window.imgconv
      .describe(settings)
      .then((next) => {
        if (cancelled) return;
        setFields(next);
        setValues(valuesFrom(next));
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(text(reason));
      });
    return () => {
      cancelled = true;
    };
  }, [settings.engine, settings.format, settings.preset]);

  function patch(partial: Partial<ConvertControls>) {
    setSettings((current) => ({ ...current, ...partial }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      onSaved(await window.imgconv.save({ settings, values }));
    } catch (reason) {
      setError(text(reason));
      setSaving(false);
    }
  }

  return (
    <div className="app">
      <header className="bar">
        <strong>Params</strong>
        <button type="button" className="btn" onClick={onCancel}>
          Back
        </button>
      </header>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label>
          Format
          <select value={settings.format} onChange={(event) => patch({ format: event.target.value as ConvertControls["format"] })}>
            {formats.map((format) => (
              <option key={format} value={format}>
                {format}
              </option>
            ))}
          </select>
        </label>
        <label>
          Preset
          <select value={settings.preset} onChange={(event) => patch({ preset: event.target.value as ConvertControls["preset"] })}>
            {presets.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </label>
        <label>
          Engine
          <select value={settings.engine} onChange={(event) => patch({ engine: event.target.value as ConvertControls["engine"] })}>
            {engineIds.map((engine) => (
              <option key={engine} value={engine}>
                {engine}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.overwrite}
            onChange={(event) => patch({ overwrite: event.target.checked })}
          />
          Overwrite existing results
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.keepMetadata}
            onChange={(event) => patch({ keepMetadata: event.target.checked })}
          />
          Keep metadata, including GPS
        </label>
        {settings.engine === "squoosh" && settings.keepMetadata ? (
          <p className="error">Squoosh cannot keep metadata. Those files will fail.</p>
        ) : null}
        <label>
          Output folder
          <span className="inline">
            <input
              value={settings.outDir}
              placeholder="Beside each source"
              onChange={(event) => patch({ outDir: event.target.value })}
            />
            <button type="button" className="btn" onClick={() => void pickOutput(patch)}>
              Browse
            </button>
          </span>
        </label>
        <p className="muted">A folder keeps subfolders. Several folders land under their own names.</p>
        {settings.engine === "external" ? (
          <label>
            Engines file
            <span className="inline">
              <input
                value={settings.enginesPath}
                placeholder={initial.enginesFile}
                onChange={(event) => patch({ enginesPath: event.target.value })}
              />
              <button type="button" className="btn" onClick={() => void pickEngines(patch)}>
                Browse
              </button>
            </span>
          </label>
        ) : (
          fields.map((field) => <FieldEditor key={field.name} field={field} value={values[field.name]} onChange={setValue} />)
        )}
        <p className="muted">
          Preset, engine, and these numbers are saved to <span className="path">{initial.configPath}</span>
        </p>
        {error ? <p className="error">{error}</p> : null}
        <div className="row-actions">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button type="button" className="btn" onClick={() => void window.imgconv.showConfigFolder()}>
            Show folder
          </button>
        </div>
      </form>
    </div>
  );

  function setValue(name: string, value: ParamValue | undefined) {
    setValues((current) => ({ ...current, [name]: value }));
  }
}

function FieldEditor({
  field,
  value,
  onChange,
}: {
  field: FieldDescription;
  value: ParamValue | undefined;
  onChange: (name: string, value: ParamValue | undefined) => void;
}) {
  const label = field.name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  if (field.kind === "boolean") {
    const checked = typeof value === "boolean" ? value : field.builtin === true;
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(field.name, event.target.checked)}
        />
        {label}
      </label>
    );
  }
  if (field.kind === "chroma") {
    return (
      <label>
        {label}
        <select value={typeof value === "string" ? value : ""} onChange={(event) => onChange(field.name, event.target.value || undefined)}>
          <option value="">default{field.builtin ? ` (${field.builtin})` : ""}</option>
          <option value="4:2:0">4:2:0</option>
          <option value="4:4:4">4:4:4</option>
        </select>
      </label>
    );
  }
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        value={value === undefined ? "" : String(value)}
        placeholder={field.builtin === undefined ? "default" : String(field.builtin)}
        onChange={(event) => {
          const raw = event.target.value;
          onChange(field.name, raw.trim() === "" ? undefined : Number(raw));
        }}
      />
    </label>
  );
}

async function pickOutput(patch: (partial: Partial<ConvertControls>) => void) {
  const folder = await window.imgconv.browseOutputDir();
  if (folder) patch({ outDir: folder });
}

async function pickEngines(patch: (partial: Partial<ConvertControls>) => void) {
  const file = await window.imgconv.browseEnginesFile();
  if (file) patch({ enginesPath: file });
}

function valuesFrom(fields: readonly FieldDescription[]): Record<string, ParamValue | undefined> {
  const values: Record<string, ParamValue | undefined> = {};
  for (const field of fields) values[field.name] = field.value;
  return values;
}

function text(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  return String(reason);
}
