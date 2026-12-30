"use client";

import { useEffect, useRef, type RefObject } from "react";
import { inflate } from "pako";

// Custom lightweight sprite-grid animation format — NOT Lottie, NOT video.
// A JSON manifest plus gzip-compressed, base64-encoded per-cell brightness
// bytes, rendered frame-by-frame onto a <canvas>. Originally built just for
// the homepage Hero's heart animation; generalized here so any section can
// play its own JSON file (e.g. a per-project background animation uploaded
// through Sanity) through the same renderer.
interface GridAnimationData {
  cols: number;
  rows: number;
  fps: number;
  frameCount: number;
  aspect: number; // intended width / height of the rendered grid
  frames: string; // base64-encoded, gzip-compressed Uint8Array of per-cell brightness
}

const CELL_SIZE = 12;
const CELL_PADDING = 2;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace("#", "");
  const full =
    clean.length === 3
      ? clean.split("").map((ch) => ch + ch).join("")
      : clean;
  const int = parseInt(full, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

/** Averages frames down to a coarser grid with fewer, larger cells. */
function coarsen(
  source: Uint8Array,
  from: { cols: number; rows: number },
  to: { cols: number; rows: number },
  frameCount: number
) {
  const result = new Uint8Array(to.cols * to.rows * frameCount);
  const spanX = from.cols / to.cols;
  const spanY = from.rows / to.rows;
  let out = 0;
  for (let frame = 0; frame < frameCount; frame++) {
    const base = frame * from.cols * from.rows;
    for (let row = 0; row < to.rows; row++) {
      for (let col = 0; col < to.cols; col++) {
        let sum = 0;
        let area = 0;
        // Source cells on the border count by how much of them is covered.
        for (let y = Math.floor(row * spanY); y < Math.min(from.rows, (row + 1) * spanY); y++) {
          const h = Math.min(y + 1, (row + 1) * spanY) - Math.max(y, row * spanY);
          for (let x = Math.floor(col * spanX); x < Math.min(from.cols, (col + 1) * spanX); x++) {
            const w = Math.min(x + 1, (col + 1) * spanX) - Math.max(x, col * spanX);
            sum += source[base + y * from.cols + x] * w * h;
            area += w * h;
          }
        }
        result[out++] = area ? sum / area : 0;
      }
    }
  }
  return result;
}

export interface GridAnimationProps {
  /** URL of the animation's JSON manifest. */
  src: string;
  /** Fill color for lit cells. Defaults to the brand pink used everywhere
   *  this animation currently appears. */
  color?: string;
  /** Multiplies every cell's brightness. The files top out around 80%, so
   *  1.4 makes the lit cells fully opaque and shows the exact color. */
  gain?: number;
  /** Redraws the animation on a coarser grid this many cells wide. */
  columns?: number;
  /** The wrapper div's own aspect-ratio is set from the JSON's "aspect"
   *  field once loaded — give it a ref if a consumer needs to animate the
   *  wrapper directly (as Hero.tsx does for its scroll-scrubbed heart). */
  wrapperRef: RefObject<HTMLDivElement | null>;
  className?: string;
}

export default function GridAnimation({
  src,
  color = "#f7a9c5",
  gain = 1,
  columns,
  wrapperRef,
  className,
}: GridAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    // Draw only while on screen: several of these can share one page.
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (canvasRef.current) observer.observe(canvasRef.current);

    (async () => {
      const res = await fetch(src);
      const data: GridAnimationData = await res.json();
      if (cancelled) return;

      const binary = atob(data.frames);
      const compressed = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        compressed[i] = binary.charCodeAt(i);
      }
      let pixels = inflate(compressed);

      const wrapper = wrapperRef.current;
      const canvas = canvasRef.current;
      if (!wrapper || !canvas || cancelled) return;

      const { frameCount, fps, aspect } = data;
      let { cols, rows } = data;
      if (columns && columns < cols) {
        const coarse = { cols: columns, rows: Math.round((rows * columns) / cols) };
        pixels = coarsen(pixels, { cols, rows }, coarse, frameCount);
        ({ cols, rows } = coarse);
      }
      if (aspect) wrapper.style.aspectRatio = String(aspect);
      canvas.width = cols * CELL_SIZE;
      canvas.height = rows * CELL_SIZE;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const [r, g, b] = hexToRgb(color);

      const cellsPerFrame = cols * rows;
      const interval = 1000 / fps;
      let frameIndex = 0;
      let last = 0;

      const drawFrame = (index: number) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const base = index * cellsPerFrame;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const value = pixels[base + row * cols + col];
            if (!value) continue;
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, (value / 255) * gain)})`;
            ctx.fillRect(
              col * CELL_SIZE + CELL_PADDING,
              row * CELL_SIZE + CELL_PADDING,
              CELL_SIZE - CELL_PADDING * 2,
              CELL_SIZE - CELL_PADDING * 2
            );
          }
        }
      };

      const tick = (now: number) => {
        if (cancelled) return;
        if (visible && now - last >= interval) {
          last = now;
          drawFrame(frameIndex);
          frameIndex = (frameIndex + 1) % frameCount;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    })();

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [src, color, gain, columns, wrapperRef]);

  return (
    <div className={className} ref={wrapperRef} aria-hidden="true">
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
}
