import { SHAPES, puffIndex, tableIndex, type Facet, type Outline, type ShapeId } from "./shapes";

export interface Settings {
  shape: ShapeId;
  /** All percentages are 0–100. */
  size: number;
  depth: number;
  /** Degrees. */
  angle: number;
  tilt: number;
  light: number;
  shadow: number;
  stripes: number;
  opacity: number;
  columns: number;
  gap: number;
  /** Seconds per loop, and whole turns made in it around each axis. */
  loop: number;
  horizontal: number;
  vertical: number;
}

export const DEFAULTS: Settings = {
  shape: "heart",
  size: 70,
  depth: 21,
  angle: 0,
  tilt: 0,
  light: 20,
  shadow: 75,
  stripes: 60,
  opacity: 100,
  columns: 110,
  gap: 33,
  loop: 8,
  horizontal: 1,
  vertical: 1,
};

export const DARK = "#1e1e1e";
export const PINK_OBJECT = "#f7a9c5";
export const PINK_BACKGROUND = "#ffcce0";

export function palette(inverted: boolean) {
  return inverted
    ? { background: PINK_BACKGROUND, object: DARK }
    : { background: DARK, object: PINK_OBJECT };
}

/** Width / height of one cell, as in the site's heart animation. */
const CELL_ASPECT = 0.6;
const MARCH_STEPS = 50;
const REFINE_STEPS = 5;
const RAD = Math.PI / 180;

export function rowsFor(columns: number) {
  return Math.round(columns * CELL_ASPECT);
}

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function contains(o: Outline, x: number, y: number) {
  if (y < -1 || y > 1) return false;
  const i = tableIndex(y);
  const ax = Math.abs(x);
  return ax <= o.outer[i] && ax >= o.inner[i];
}

/**
 * Where a ray first meets a solid. The ray runs along `direction` with z
 * falling, so the entry point is the largest z that satisfies every plane.
 */
function enterFacets(
  facets: Facet[],
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number
) {
  let entry = Infinity;
  let exit = -Infinity;
  let facet: Facet | undefined;
  for (const f of facets) {
    const along = f.x * dx + f.y * dy + f.z * dz;
    const room = f.d - (f.x * ox + f.y * oy + f.z * oz);
    if (Math.abs(along) < 1e-9) {
      if (room < 0) return undefined;
    } else if (along > 0) {
      if (room / along < entry) {
        entry = room / along;
        facet = f;
      }
    } else {
      exit = Math.max(exit, room / along);
    }
  }
  return facet && entry >= exit ? { facet, z: entry } : undefined;
}

/** Outline slope dx/dy, measured over a few samples to stay smooth. */
function slope(table: Float32Array, y: number) {
  const i = tableIndex(y);
  let a = Math.max(0, i - 6);
  let b = Math.min(table.length - 1, i + 6);
  // Stay on the outline near its top and bottom ends.
  while (a < i && table[a] < 0) a++;
  while (b > i && table[b] < 0) b--;
  if (a === b) return 0;
  return ((table[b] - table[a]) / (b - a)) * ((table.length - 1) / 2);
}

/**
 * Renders one frame as a brightness (0–255) per cell, row by row.
 * `phase` is the position within the loop, 0–1.
 */
export function renderFrame(s: Settings, phase: number): Uint8Array {
  const cols = s.columns;
  const rows = rowsFor(cols);
  const frame = new Uint8Array(cols * rows);
  const shape = SHAPES.find(({ id }) => id === s.shape) ?? SHAPES[0];
  const { outline, facets } = shape;
  const puff = shape.puff?.();

  const yaw = s.angle * RAD + phase * s.horizontal * Math.PI * 2;
  const pitch = s.tilt * RAD + phase * s.vertical * Math.PI * 2;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sinT = Math.sin(pitch);
  const cosT = Math.cos(pitch);
  // Solids have a depth of their own.
  // Puffed shapes thin out to nothing, so they get more to look as deep.
  const half = facets ? 0.55 : (s.depth / 100) * (puff ? 1.6 : 1);
  const scale = 1 / (s.size / 100);

  const lightX = Math.sin(s.light * RAD) * 0.92;
  const lightZ = Math.cos(s.light * RAD) * 0.92;
  const lightY = 0.39;

  // Rays run front to back through a box that holds the shape at any angle.
  const reach = 1.2 * Math.hypot(1, half);
  const step = (reach * 2) / MARCH_STEPS;

  const trace = (u: number, v: number): number => {
    // Undo tilt, then turn: position = origin + z * direction.
    const oy = v * cosT;
    const oz = -v * sinT;
    const ox = u * cosY - oz * sinY;
    const ozz = u * sinY + oz * cosY;
    const dx = -cosT * sinY;
    const dy = sinT;
    const dz = cosT * cosY;
    const inside = (z: number) => {
      const x = ox + z * dx;
      const y = oy + z * dy;
      const depth = ozz + z * dz;
      if (puff) {
        const i = puffIndex(x, y);
        return i >= 0 && puff[i] > 0 && (depth / half) ** 2 <= puff[i];
      }
      return Math.abs(depth) <= half && outline !== undefined && contains(outline, x, y);
    };

    let z = reach;
    let near = z;
    let facet: Facet | undefined;
    if (facets) {
      const entry = enterFacets(facets, ox, oy, ozz, dx, dy, dz);
      if (!entry) return 0;
      z = entry.z;
      facet = entry.facet;
    } else {
      let hit = false;
      for (let i = 0; i <= MARCH_STEPS; i++, z -= step) {
        if (inside(z)) {
          hit = true;
          break;
        }
      }
      if (!hit) return 0;

      near = z + step;
      for (let i = 0; i < REFINE_STEPS; i++) {
        const mid = (near + z) / 2;
        if (inside(mid)) z = mid;
        else near = mid;
      }
    }

    const px = ox + z * dx;
    const py = oy + z * dy;
    const pz = ozz + z * dz;

    // Surface normal: the facet that was hit, or for outlines the flat face
    // if the ray came in through it, else the side wall along the outline.
    let nx = 0;
    let ny = 0;
    let nz = 0;
    if (facet) {
      nx = facet.x;
      ny = facet.y;
      nz = facet.z;
    } else if (puff) {
      const e = 0.03;
      const at = (x: number, y: number) => puff[puffIndex(x, y)] ?? 0;
      nx = (at(px - e, py) - at(px + e, py)) / (2 * e);
      ny = (at(px, py - e) - at(px, py + e)) / (2 * e);
      nz = (2 * pz) / (half * half);
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length;
      ny /= length;
      nz /= length;
    } else if (Math.abs(ozz + near * dz) > half) {
      nz = Math.sign(pz) || 1;
    } else if (outline) {
      const i = tableIndex(py);
      const ax = Math.abs(px);
      const onInner = outline.inner[i] > 0 && ax - outline.inner[i] < outline.outer[i] - ax;
      const table = onInner ? outline.inner : outline.outer;
      const side = onInner ? -1 : 1;
      const k = slope(table, py);
      const length = Math.hypot(1, k);
      nx = ((Math.sign(px) || 1) * side) / length;
      ny = (-k * side) / length;
    }

    // Back to view space for lighting.
    const vx = nx * cosY + nz * sinY;
    const rz = -nx * sinY + nz * cosY;
    const vy = ny * cosT - rz * sinT;
    const vz = ny * sinT + rz * cosT;

    // Facets and curved surfaces get a wider range, to show their form.
    const facing = vx * lightX + vy * lightY + vz * lightZ;
    const lit = facets || puff ? smoothstep(-0.35, 0.75, facing) : smoothstep(0.05, 0.7, facing);
    const dark = 1 - lit;
    // Crisp horizontal bands, about nine over the height, that only show up
    // in the shadow.
    const band = smoothstep(0.1, 0.75, Math.cos(py * 28));
    // Fully lit cells stay fully opaque, so they show the exact object color.
    return (1 - dark * (s.shadow / 100)) * (1 - dark * (s.stripes / 100) * band);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      // Four samples per cell give the outline its faint edge pixels.
      for (let k = 0; k < 4; k++) {
        const u = (((c + (k & 1 ? 0.75 : 0.25)) / cols) * 2 - 1) * scale;
        const v = (1 - ((r + (k & 2 ? 0.75 : 0.25)) / rows) * 2) * scale;
        sum += trace(u, v);
      }
      frame[r * cols + c] = Math.round(Math.min(1, sum / 4) * 255);
    }
  }
  return frame;
}

/**
 * How much of the loop has to be exported before it repeats. Shapes look the
 * same after half a turn sideways, but not after half a turn upwards.
 */
export function loopPart(s: Settings) {
  return s.vertical % 2 === 0 ? 0.5 : 1;
}

/** Canvas size with whole-pixel cells, close to `target` px wide. */
export function canvasSize(columns: number, target = 1200) {
  const cellWidth = Math.max(6, 3 * Math.round(target / columns / 3));
  const cellHeight = cellWidth / CELL_ASPECT;
  return {
    width: columns * cellWidth,
    height: rowsFor(columns) * cellHeight,
    cellWidth,
    cellHeight,
  };
}

export function drawFrame(
  canvas: HTMLCanvasElement,
  frame: Uint8Array,
  s: Settings,
  colors: { background: string | null; object: string }
) {
  const { width, height, cellWidth, cellHeight } = canvasSize(s.columns);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.globalAlpha = 1;
  if (colors.background) {
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const gap = Math.round((cellWidth * s.gap) / 100 / 2) * 2;
  ctx.fillStyle = colors.object;
  for (let i = 0; i < frame.length; i++) {
    if (!frame[i]) continue;
    const x = (i % s.columns) * cellWidth;
    const y = Math.floor(i / s.columns) * cellHeight;
    ctx.globalAlpha = (frame[i] / 255) * (s.opacity / 100);
    ctx.fillRect(x + gap / 2, y + gap / 2, cellWidth - gap, cellHeight - gap);
  }
  ctx.globalAlpha = 1;
}
