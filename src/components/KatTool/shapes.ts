// Three kinds of shape, all fitting in -1..1:
// - an outline: flat, symmetric around x = 0, extruded into 3D by the
//   renderer. For every height y it spans inner(y) <= |x| <= outer(y).
// - facets: a solid cut out by planes, for gem-like shapes.
// - puff: an inflated shape, thickest in the middle and thin at the rim.
// Every shape must look the same after half a turn; the exports loop on it.
// To add a preset, describe it here and list it in SHAPES.

const SAMPLES = 512;

export interface Outline {
  outer: Float32Array;
  inner: Float32Array;
}

/** Squared thickness (0–1) over the -1..1 square, 0 outside the shape. */
export type Puff = Float32Array;

const PUFF_SIZE = 193;

export function puffIndex(x: number, y: number) {
  if (x < -1 || x > 1 || y < -1 || y > 1) return -1;
  const column = Math.round(((x + 1) / 2) * (PUFF_SIZE - 1));
  const row = Math.round(((y + 1) / 2) * (PUFF_SIZE - 1));
  return row * PUFF_SIZE + column;
}

/** A plane with unit normal (x, y, z); the solid lies at n · p <= d. */
export interface Facet {
  x: number;
  y: number;
  z: number;
  d: number;
}

type ShapeId = "heart" | "star" | "sparkle" | "diamond";

export interface Shape {
  id: ShapeId;
  label: string;
  outline?: Outline;
  facets?: Facet[];
  /** Built on first use; the result is kept. */
  puff?: () => Puff;
}

/** Table position of a height in -1..1. */
export function tableIndex(y: number) {
  return Math.round(((y + 1) / 2) * (SAMPLES - 1));
}

function emptyOutline(): Outline {
  // outer < inner marks a height the shape doesn't reach.
  return { outer: new Float32Array(SAMPLES).fill(-1), inner: new Float32Array(SAMPLES) };
}

function heart(): Outline {
  const outline = emptyOutline();
  // Right half of the classic heart curve, from the notch (t = 0) over the
  // lobe down to the tip (t = PI).
  const points: [number, number][] = [];
  for (let i = 0; i <= 4000; i++) {
    const t = (i / 4000) * Math.PI;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    points.push([x / 16, (y + 2.5) / 16]);
  }
  const top = points.reduce((best, p, i) => (p[1] > points[best][1] ? i : best), 0);
  points.forEach(([x, y], i) => {
    const row = tableIndex(y);
    if (i <= top) outline.inner[row] = x;
    else outline.outer[row] = Math.max(outline.outer[row], x);
  });
  return outline;
}

/** Outline from the right-hand corner points, listed top to bottom. The
 *  points after `bottom` run back up along the inner edge. */
function fromCorners(corners: [number, number][], bottom: number): Outline {
  const outline = emptyOutline();
  for (let c = 0; c < corners.length - 1; c++) {
    const [x1, y1] = corners[c];
    const [x2, y2] = corners[c + 1];
    const table = c < bottom ? outline.outer : outline.inner;
    for (let i = 0; i <= SAMPLES * 2; i++) {
      const t = i / (SAMPLES * 2);
      const row = tableIndex(y1 + (y2 - y1) * t);
      table[row] = Math.max(table[row], x1 + (x2 - x1) * t);
    }
  }
  return outline;
}

function star(): Outline {
  // Five points; the inner corners sit a little further out than in a
  // geometric star, which reads better in few pixels.
  const point = (degrees: number, radius: number): [number, number] => [
    Math.cos((degrees * Math.PI) / 180) * radius * 1.05,
    Math.sin((degrees * Math.PI) / 180) * radius * 1.05 - 0.1,
  ];
  const inner = 0.46;
  const corners = [
    point(90, 1),
    point(54, inner),
    point(18, 1),
    point(-18, inner),
    point(-54, 1),
    point(-90, inner),
  ];
  return fromCorners(corners, 4);
}

/**
 * Inflates a silhouette like a balloon: solves for a membrane held down at
 * the rim, which is smooth and thickest in the middle. A small minimum keeps
 * thin tips from vanishing between the renderer's steps.
 */
function inflate(covers: (x: number, y: number) => boolean): Puff {
  const n = PUFF_SIZE;
  const height = new Float32Array(n * n);
  const inside: number[] = [];
  for (let row = 1; row < n - 1; row++) {
    for (let column = 1; column < n - 1; column++) {
      if (covers((column / (n - 1)) * 2 - 1, (row / (n - 1)) * 2 - 1)) inside.push(row * n + column);
    }
  }
  for (let pass = 0; pass < 250; pass++) {
    for (const i of inside) {
      const target = (height[i - 1] + height[i + 1] + height[i - n] + height[i + n] + 1) / 4;
      height[i] += 1.93 * (target - height[i]);
    }
  }
  const top = inside.reduce((max, i) => Math.max(max, height[i]), 0);
  for (const i of inside) height[i] = 0.02 + (0.98 * height[i]) / top;
  return height;
}

function once<T>(build: () => T) {
  let value: T | undefined;
  return () => (value ??= build());
}

/** A four-pointed star with hollow sides, taller than it is wide. */
const sparkle = once(() =>
  // An exponent below 1 is what curves the sides inwards.
  inflate((x, y) => Math.abs(x / 0.76) ** 0.7 + Math.abs(y) ** 0.7 <= 1)
);

/** Two six-sided pyramids, base to base. */
function diamond(): Facet[] {
  const apothem = 0.52 * Math.cos(Math.PI / 6);
  const facets: Facet[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const x = Math.cos(angle) / apothem;
    const z = Math.sin(angle) / apothem;
    const length = Math.hypot(x, 1, z);
    for (const y of [1, -1]) {
      facets.push({ x: x / length, y: y / length, z: z / length, d: 1 / length });
    }
  }
  return facets;
}

export const SHAPES: Shape[] = [
  { id: "heart", label: "heart", outline: heart() },
  { id: "star", label: "star", outline: star() },
  { id: "sparkle", label: "sparkle", puff: sparkle },
  { id: "diamond", label: "diamond", facets: diamond() },
];

export type { ShapeId };
