import { gzip } from "pako";
import {
  canvasSize,
  drawFrame,
  loopPart,
  palette,
  renderFrame,
  rowsFor,
  type Settings,
} from "./engine";

const FPS = 20;

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportPng(
  s: Settings,
  phase: number,
  inverted: boolean,
  transparent: boolean
) {
  const canvas = document.createElement("canvas");
  const colors = palette(inverted);
  drawFrame(canvas, renderFrame(s, phase), s, {
    object: colors.object,
    background: transparent ? null : colors.background,
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create the image.");
  download(blob, `kat-${s.shape}.png`);
}

/**
 * The format GridAnimation plays: the hero, the footer and the "Quote
 * Background Animation" field in Sanity.
 */
export async function buildAnimation(s: Settings, onProgress: (done: number) => void) {
  const cols = s.columns;
  const rows = rowsFor(cols);
  const frameCount = Math.max(1, Math.round(s.loop * loopPart(s) * FPS));
  const bytes = new Uint8Array(cols * rows * frameCount);
  for (let i = 0; i < frameCount; i++) {
    const frame = renderFrame(s, (i / frameCount) * loopPart(s));
    for (let p = 0; p < frame.length; p++) frame[p] = Math.round((frame[p] * s.opacity) / 100);
    bytes.set(frame, i * cols * rows);
    if (i % 8 === 0) {
      onProgress(i / frameCount);
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  const packed = gzip(bytes);
  let binary = "";
  for (let i = 0; i < packed.length; i += 0x8000) {
    binary += String.fromCharCode(...packed.subarray(i, i + 0x8000));
  }
  const { width, height } = canvasSize(cols);
  return {
    v: 1,
    cols,
    rows,
    fps: FPS,
    frameCount,
    aspect: width / height,
    encoding: "gzip",
    frames: btoa(binary),
  };
}

export async function exportJson(s: Settings, onProgress: (done: number) => void) {
  const json = JSON.stringify(await buildAnimation(s, onProgress));
  download(new Blob([json], { type: "application/json" }), `kat-${s.shape}.json`);
}

/** Records one seamless loop. MP4 where the browser can, WebM otherwise. */
export async function exportVideo(
  s: Settings,
  inverted: boolean,
  onProgress: (done: number) => void
) {
  const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(
    (candidate) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(candidate)
  );
  if (!type) throw new Error("This browser can’t record video.");

  const canvas = document.createElement("canvas");
  const colors = palette(inverted);
  drawFrame(canvas, renderFrame(s, 0), s, colors);

  const recorder = new MediaRecorder(canvas.captureStream(30), {
    mimeType: type,
    videoBitsPerSecond: 12_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("Recording failed."));
  });

  const duration = s.loop * loopPart(s) * 1000;
  recorder.start();
  const start = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= duration) return resolve();
      drawFrame(canvas, renderFrame(s, (elapsed / duration) * loopPart(s)), s, colors);
      onProgress(elapsed / duration);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  recorder.stop();
  await stopped;

  const extension = type.startsWith("video/mp4") ? "mp4" : "webm";
  download(new Blob(chunks, { type }), `kat-${s.shape}.${extension}`);
}
