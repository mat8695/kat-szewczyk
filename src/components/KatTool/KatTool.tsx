"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { TransitionLink } from "@/components/Transition/TransitionLink";
import { DEFAULTS, drawFrame, palette, renderFrame, type Settings } from "./engine";
import { exportJson, exportPng, exportVideo } from "./export";
import { SHAPES } from "./shapes";
import styles from "./KatTool.module.css";

// Same frame rate as the site's heart animation; it is part of the look.
const FRAME_MS = 1000 / 20;

// Degrees turned per pixel dragged.
const DRAG_SPEED = 0.5;

const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

type NumericKey = Exclude<keyof Settings, "shape">;

interface Slider {
  key: NumericKey;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

const GROUPS: { title: string; sliders: Slider[] }[] = [
  {
    title: "form",
    sliders: [
      { key: "size", label: "size", min: 20, max: 85, unit: "%" },
      { key: "depth", label: "depth", min: 5, max: 80, unit: "%" },
    ],
  },
  {
    title: "pixels",
    sliders: [
      { key: "columns", label: "density", min: 30, max: 180, step: 2 },
      { key: "gap", label: "gap", min: 0, max: 70, unit: "%" },
      { key: "opacity", label: "opacity", min: 10, max: 100, unit: "%" },
    ],
  },
  {
    title: "light",
    sliders: [
      { key: "light", label: "direction", min: -90, max: 90, unit: "°" },
      { key: "shadow", label: "shadow", min: 0, max: 100, unit: "%" },
      { key: "stripes", label: "stripes", min: 0, max: 100, unit: "%" },
    ],
  },
  {
    title: "motion",
    sliders: [
      { key: "loop", label: "loop", min: 2, max: 20, step: 0.5, unit: " s" },
      { key: "horizontal", label: "horizontal turns", min: 0, max: 3 },
      { key: "vertical", label: "vertical turns", min: 0, max: 3 },
      { key: "angle", label: "angle", min: 0, max: 360, unit: "°" },
      { key: "tilt", label: "tilt", min: -180, max: 180, unit: "°" },
    ],
  },
];

export default function KatTool() {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [inverted, setInverted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Position within the loop, 0–1. Kept outside React: it changes every frame.
  const phaseRef = useRef(0);
  const dragRef = useRef({ x: 0, y: 0, angle: 0, tilt: 0, side: 1 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const colors = palette(inverted);
    const draw = () => drawFrame(canvas, renderFrame(settings, phaseRef.current), settings, colors);

    draw();
    if (!playing || busy || dragging) return;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const elapsed = now - last;
      if (elapsed < FRAME_MS) return;
      last = now;
      // Capped, so a tab left in the background doesn't jump ahead.
      phaseRef.current = (phaseRef.current + Math.min(elapsed, 200) / 1000 / settings.loop) % 1;
      draw();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [settings, inverted, playing, busy, dragging]);

  // Depth only applies to flat shapes; solids have their own.
  const isSolid = SHAPES.some((shape) => shape.id === settings.shape && shape.facets);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  // Dragging the shape sets the same angle and tilt as the sliders. The
  // animation holds meanwhile and carries on from there afterwards.
  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (busy || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pitch = settings.tilt + phaseRef.current * settings.vertical * 360;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      angle: settings.angle,
      tilt: settings.tilt,
      // Upside down, the shape's own axis turns the other way.
      side: Math.cos((pitch * Math.PI) / 180) < 0 ? -1 : 1,
    };
    setDragging(true);
  };

  const moveDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const { x, y, angle, tilt, side } = dragRef.current;
    update({
      angle: Math.round(wrap(angle + (e.clientX - x) * DRAG_SPEED * side)),
      tilt: Math.round(wrap(tilt + (e.clientY - y) * DRAG_SPEED + 180)) - 180,
    });
  };

  const reset = () => {
    setSettings((prev) => ({ ...DEFAULTS, shape: prev.shape }));
    phaseRef.current = 0;
  };

  const run = async (label: string, task: (onProgress: (done: number) => void) => Promise<void>) => {
    setBusy(true);
    setStatus(`${label}…`);
    try {
      await task((done) => setStatus(`${label}… ${Math.round(done * 100)}%`));
      setStatus("saved to your downloads");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.page} data-inverted={inverted}>
      <aside className={styles.panel} aria-label="Settings">
        <header className={styles.header}>
          <TransitionLink href="/">kat.szewczyk</TransitionLink>
          <h1>kat_tool</h1>
        </header>

        <fieldset className={styles.group}>
          <legend>shape</legend>
          <div className={`${styles.buttons} ${styles.shapes}`}>
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                type="button"
                aria-pressed={settings.shape === shape.id}
                onClick={() => update({ shape: shape.id })}
              >
                {shape.label}
              </button>
            ))}
          </div>
        </fieldset>

        {GROUPS.map((group) => (
          <fieldset key={group.title} className={styles.group}>
            <legend>{group.title}</legend>
            {group.sliders
              .filter(({ key }) => !(isSolid && key === "depth"))
              .map(({ key, label, min, max, step = 1, unit = "" }) => (
              <label key={key} className={styles.slider}>
                <span>{label}</span>
                <output>
                  {settings[key]}
                  {unit}
                </output>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={settings[key]}
                  onChange={(e) => update({ [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </fieldset>
        ))}

        <div className={styles.buttons}>
          <button type="button" onClick={() => setPlaying((v) => !v)}>
            {playing ? "pause" : "play"}
          </button>
          <button type="button" onClick={reset}>
            reset
          </button>
        </div>

        <fieldset className={styles.group}>
          <legend>export</legend>
          <div className={styles.buttons}>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run("saving", () => exportPng(settings, phaseRef.current, inverted, transparent))
              }
            >
              png
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run("recording", (progress) => exportVideo(settings, inverted, progress))}
            >
              video
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run("rendering", (progress) => exportJson(settings, progress))}
            >
              json
            </button>
          </div>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
            />
            <span>png without background</span>
          </label>
          <p className={styles.status} role="status">
            {status}
          </p>
        </fieldset>
      </aside>

      <div
        className={styles.stage}
        data-dragging={dragging}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={settings.shape} />
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={inverted}
        className={styles.switch}
        onClick={() => setInverted((v) => !v)}
      >
        <span>invert</span>
        <span className={styles.track} aria-hidden="true" />
      </button>
    </main>
  );
}
