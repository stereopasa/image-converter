import Panzoom from "@panzoom/panzoom";
import pixelmatch from "pixelmatch";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "../../../src/format-bytes.ts";
import type { ComparePair, ImagePayload } from "../shared/types.ts";

type Mode = "wipe" | "flicker" | "diff";

export function CompareApp() {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const beforeRef = useRef<HTMLImageElement>(null);
  const afterRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pair, setPair] = useState<ComparePair | null>(null);
  const [sources, setSources] = useState<{ before: string; after: string } | null>(null);
  const [mode, setMode] = useState<Mode>("wipe");
  const [wipe, setWipe] = useState(50);
  const [showingAfter, setShowingAfter] = useState(false);
  const [auto, setAuto] = useState(true);
  const [threshold, setThreshold] = useState(0.1);
  const [fit, setFit] = useState({ w: 320, h: 240 });
  const [sizeNote, setSizeNote] = useState("");
  const [diffNote, setDiffNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    const load = (next: ComparePair) => {
      setPair(next);
      setError(null);
      void Promise.all([window.imgconv.readImage(next.inputPath), window.imgconv.readImage(next.outputPath)])
        .then(([before, after]) => {
          if (cancelled) return;
          const urls = { before: objectUrl(before), after: objectUrl(after) };
          created.push(urls.before, urls.after);
          setSources((current) => {
            if (current) {
              URL.revokeObjectURL(current.before);
              URL.revokeObjectURL(current.after);
            }
            return urls;
          });
        })
        .catch((reason: unknown) => {
          if (!cancelled) setError(text(reason));
        });
    };
    void window.imgconv.getComparePair().then((current) => {
      if (current && !cancelled) load(current);
    });
    const off = window.imgconv.onComparePair(load);
    return () => {
      cancelled = true;
      off();
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    const node = frameRef.current;
    const stage = stageRef.current;
    if (!node || !stage || !sources) return;
    const panzoom = Panzoom(node, { maxScale: 8, cursor: "grab", excludeClass: "no-pan" });
    const onWheel = (event: WheelEvent) => panzoom.zoomWithWheel(event);
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      panzoom.destroy();
    };
  }, [sources]);

  useEffect(() => {
    if (mode !== "flicker" || !auto) return;
    const timer = window.setInterval(() => setShowingAfter((current) => !current), 700);
    return () => window.clearInterval(timer);
  }, [mode, auto]);

  useEffect(() => {
    if (mode !== "diff") return;
    const before = beforeRef.current;
    const after = afterRef.current;
    const canvas = canvasRef.current;
    if (!before || !after || !canvas || !before.complete || !after.complete) return;
    if (before.naturalWidth !== after.naturalWidth || before.naturalHeight !== after.naturalHeight) {
      setDiffNote("Dimensions differ, so a pixel diff is not available.");
      return;
    }
    const width = before.naturalWidth;
    const height = before.naturalHeight;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(before, 0, 0);
    const beforeData = context.getImageData(0, 0, width, height);
    context.drawImage(after, 0, 0);
    const afterData = context.getImageData(0, 0, width, height);
    const diff = context.createImageData(width, height);
    const count = pixelmatch(beforeData.data, afterData.data, diff.data, width, height, { threshold });
    context.putImageData(diff, 0, 0);
    const total = width * height;
    setDiffNote(`${count.toLocaleString()} different pixels (${((count / total) * 100).toFixed(2)}%)`);
  }, [mode, threshold, sources]);

  function measure() {
    const before = beforeRef.current;
    const after = afterRef.current;
    const stage = stageRef.current;
    if (!before || !after || !stage || !before.naturalWidth || !after.naturalWidth) return;
    const box = fitBox(before.naturalWidth, before.naturalHeight, stage.clientWidth - 24, stage.clientHeight - 24);
    setFit(box);
    const same = before.naturalWidth === after.naturalWidth && before.naturalHeight === after.naturalHeight;
    setSizeNote(
      same
        ? `${before.naturalWidth}×${before.naturalHeight}`
        : `${before.naturalWidth}×${before.naturalHeight} vs ${after.naturalWidth}×${after.naturalHeight}`,
    );
  }

  function onDividerDown(event: React.PointerEvent) {
    event.stopPropagation();
    event.preventDefault();
    const move = (next: PointerEvent) => {
      const frame = frameRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      if (rect.width <= 0) return;
      setWipe(Math.min(100, Math.max(0, ((next.clientX - rect.left) / rect.width) * 100)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div className="compare">
      <header className="bar">
        <div className="modes" role="group" aria-label="Comparison">
          {(["wipe", "flicker", "diff"] as const).map((item) => (
            <button key={item} type="button" aria-pressed={mode === item} onClick={() => setMode(item)}>
              {item === "diff" ? "Difference" : item[0]?.toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
        {mode === "flicker" ? (
          <label className="check">
            <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} />
            Auto
          </label>
        ) : null}
        {mode === "diff" ? (
          <label className="threshold">
            Threshold
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={threshold}
              aria-label="Difference threshold"
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
          </label>
        ) : null}
      </header>
      {error ? <p className="error">{error}</p> : null}
      <div className="stage" ref={stageRef}>
        {sources ? (
          <div className="frame" ref={frameRef} style={{ width: fit.w, height: fit.h }} data-mode={mode}>
            <img
              ref={afterRef}
              className="shot"
              alt=""
              src={sources.after}
              draggable={false}
              hidden={mode === "diff" || (mode === "flicker" && !showingAfter)}
              onLoad={measure}
            />
            <img
              ref={beforeRef}
              className={mode === "wipe" ? "shot clip-img" : "shot"}
              alt=""
              src={sources.before}
              draggable={false}
              hidden={mode === "diff" || (mode === "flicker" && showingAfter) || mode === "wipe"}
              onLoad={measure}
              style={mode === "wipe" ? undefined : undefined}
            />
            {mode === "wipe" ? (
              <div className="clip" style={{ width: `${wipe}%` }}>
                <img className="shot" alt="" src={sources.before} draggable={false} style={{ width: fit.w, height: fit.h }} />
              </div>
            ) : null}
            <canvas ref={canvasRef} className="shot" hidden={mode !== "diff"} />
            {mode === "wipe" ? (
              <div
                className="divider no-pan"
                role="slider"
                aria-label="Wipe"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(wipe)}
                tabIndex={0}
                style={{ left: `${wipe}%` }}
                onPointerDown={onDividerDown}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft") setWipe((value) => Math.max(0, value - 2));
                  if (event.key === "ArrowRight") setWipe((value) => Math.min(100, value + 2));
                }}
              />
            ) : null}
          </div>
        ) : (
          <p className="muted">{error ? "" : "Loading…"}</p>
        )}
      </div>
      <footer className="bar compare-meta">
        <span>Source {pair?.inputBytes === undefined ? "" : formatBytes(pair.inputBytes)}</span>
        <span>{sizeNote}</span>
        <span>
          {mode === "diff" ? diffNote : `Result ${pair?.outputBytes === undefined ? "" : formatBytes(pair.outputBytes)}`}
        </span>
      </footer>
      {mode === "flicker" ? (
        <button
          type="button"
          className="hold"
          onPointerDown={() => setShowingAfter(true)}
          onPointerUp={() => setShowingAfter(false)}
          onPointerLeave={() => setShowingAfter(false)}
        >
          Hold for result
        </button>
      ) : null}
    </div>
  );
}

function objectUrl(image: ImagePayload): string {
  const binary = atob(image.base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return URL.createObjectURL(new Blob([bytes], { type: image.mime }));
}

function fitBox(width: number, height: number, maxWidth: number, maxHeight: number): { w: number; h: number } {
  const scale = Math.min(maxWidth / width, maxHeight / height, 1);
  return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
}

function text(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  return String(reason);
}
