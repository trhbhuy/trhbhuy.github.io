// Small helpers shared by the parts of the background picture.

export type Theme = 'light' | 'dark';
export type Ctx = CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];
export interface Point { x: number; y: number }

export const TURN = Math.PI * 2;

export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
/** Smooth step from 0 (at `from`) to 1 (at `to`). */
export const smooth = (from: number, to: number, v: number) => {
  const k = clamp((v - from) / (to - from));
  return k * k * (3 - 2 * k);
};
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const rgba = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${clamp(alpha)})`;
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k)),
];

/** Repeatable "random" number between 0 and 1. */
export const random = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const TABLE = Float32Array.from({ length: 65536 }, (_, i) => random(i * 0.37 + 1));
const noise2 = (x: number, y: number) => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - cx, y - cy];
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const row = (cy & 255) << 8;
  const next = ((cy + 1) & 255) << 8;
  const a = TABLE[row | (cx & 255)];
  const b = TABLE[row | ((cx + 1) & 255)];
  const c = TABLE[next | (cx & 255)];
  const d = TABLE[next | ((cx + 1) & 255)];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
};
/** Cloud-like noise, 0 to 1: every octave adds finer detail. */
export const cloudNoise = (x: number, y: number, octaves: number) => {
  let sum = 0;
  let size = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += size * noise2(x, y);
    total += size;
    // Turning the grid a little for every octave hides its lines
    [x, y] = [x * 1.63 + y * 1.21 + 7.3, y * 1.63 - x * 1.21 + 3.1];
    size *= 0.5;
  }
  return sum / total;
};

export function newCanvas(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext('2d') as Ctx];
}

/** A soft oval glow. */
export function glow(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: Rgb, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, rgba(color, alpha));
  fill.addColorStop(0.45, rgba(color, alpha * 0.36));
  fill.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = fill;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** Camera that looks straight ahead: heights stay vertical, depth z runs to the vanishing point. */
export interface Camera { x: number; horizon: number; focus: number; height: number }
export interface Projected extends Point { scale: number }
export const project = (camera: Camera, x: number, y: number, z: number): Projected => {
  const scale = camera.focus / z;
  return { x: camera.x + x * scale, y: camera.horizon - (y - camera.height) * scale, scale };
};
