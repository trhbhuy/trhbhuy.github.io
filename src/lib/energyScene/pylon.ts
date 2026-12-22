import { mix, project, rgba, TURN, type Camera, type Ctx, type Rgb } from './tools';

/** A lattice tower is built in 3D, in metres: x across the line, y up, z along the line. */
export const TOWER_HEIGHT = 50;
type Vector = readonly [x: number, y: number, z: number];

/** Half the width of the body at a height. */
const BODY: ReadonlyArray<readonly [height: number, half: number]> = [[0, 4.9], [26.5, 1.62], [42.4, 1.02], [46.5, 0.66], [50, 0.1]];
const PANELS = [0, 7.4, 13, 17.6, 21.2, 24.1, 26.5, 28.6, 30.6, 32.7, 34.7, 36.7, 38.6, 40.4, 42.4, 44.5, 46.5, 48.4];
const ARMS: ReadonlyArray<readonly [height: number, reach: number]> = [[28.6, 8.2], [34.7, 9.9], [40.4, 7.3]];
const ARM_RISE = 2;
const INSULATOR = 3.5;

const halfAt = (height: number) => {
  for (let i = 1; i < BODY.length; i++) {
    const [[a, wa], [b, wb]] = [BODY[i - 1], BODY[i]];
    if (height <= b) return wa + ((wb - wa) * (height - a)) / (b - a);
  }
  return 0.1;
};
const between = (a: Vector, b: Vector, k: number): Vector => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export interface Steel { dark: Rgb; mid: Rgb; lit: Rgb }

/** Where the wires hang, relative to the foot of a tower: six conductors and the earth wire on top. */
export const HANGERS: ReadonlyArray<readonly [x: number, y: number]> = [
  ...ARMS.flatMap(([height, reach]) => [[-reach, height + 0.3 - INSULATOR], [reach, height + 0.3 - INSULATOR]] as const),
  [0, TOWER_HEIGHT],
];

/** Paints one tower. `haze` (0 to 1) moves its colours towards `air`, as distance does. */
export function paintPylon(ctx: Ctx, camera: Camera, atX: number, atZ: number, steel: Steel, air: Rgb, haze: number) {
  const size = project(camera, atX, 0, atZ).scale;
  const fine = size > 6;
  const tone = (color: Rgb) => mix(color, air, haze);
  const [dark, mid, lit] = [tone(steel.dark), tone(steel.mid), tone(steel.lit)];
  const [darkInk, midInk, litInk, backInk] = [rgba(dark), rgba(mid), rgba(lit), rgba(mix(mid, air, 0.38))];
  const at = ([x, y, z]: Vector) => project(camera, atX + x, y, atZ + z);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  /** A steel bar with a dark body and a bright edge on the side of the light. */
  const bar = (a: Vector, b: Vector, wide: number, ink: string, shine = 0) => {
    const [from, to] = [at(a), at(b)];
    const w = Math.max(fine ? 0.5 : 0.4, (wide * (from.scale + to.scale)) / 2);
    ctx.lineWidth = w;
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    if (!shine || w < 1) return;
    ctx.globalAlpha = shine;
    ctx.lineWidth = w * 0.36;
    ctx.strokeStyle = litInk;
    ctx.beginPath();
    ctx.moveTo(from.x + w * 0.3, from.y - w * 0.12);
    ctx.lineTo(to.x + w * 0.3, to.y - w * 0.12);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  const corner = (sx: number, sz: number, height: number): Vector => [sx * halfAt(height), height, sz * halfAt(height)];

  /** The bracing between two legs. */
  const face = (one: readonly [number, number], two: readonly [number, number], ink: string, shine: number, weight: number) => {
    for (let i = 0; i < PANELS.length - 1; i++) {
      const [low, high] = [PANELS[i], PANELS[i + 1]];
      const [a, b] = [corner(...one, low), corner(...two, low)];
      const [c, d] = [corner(...one, high), corner(...two, high)];
      const main = (i < 6 ? 0.15 : 0.12) * weight;
      const small = 0.075 * weight;
      if (high <= 46.5) bar(c, d, main, ink, shine);
      if (i === 0) {
        // Open foot: two long struts that meet in the middle of the first crossbar
        const top = between(c, d, 0.5);
        bar(a, top, main * 1.15, ink, shine);
        bar(b, top, main * 1.15, ink, shine);
        if (!fine) continue;
        for (const [leg, end] of [[a, c], [b, d]] as const) {
          for (const k of [0.3, 0.55, 0.78]) {
            bar(between(leg, end, k), between(leg, top, k), small, ink);
            bar(between(leg, end, k), between(leg, top, k - 0.2), small, ink);
          }
          bar(between(leg, top, 0.78), between(end, top, 0.5), small, ink);
        }
        continue;
      }
      bar(a, d, main, ink, shine);
      bar(b, c, main, ink, shine);
      if (!fine || i > 5) continue;
      // Second, thinner bracing in the wide lower part
      const cross = halfAt(low) / (halfAt(low) + halfAt(high));
      const middle = between(a, d, cross);
      for (const [leg, end] of [[a, c], [b, d]] as const) {
        const side = between(leg, end, cross);
        bar(side, middle, small, ink);
        bar(between(leg, end, cross / 2), between(leg, middle, 0.5), small, ink);
        bar(side, between(leg, middle, 0.5), small, ink);
        bar(side, between(end, middle, 0.5), small, ink);
      }
    }
  };
  const leg = (sx: number, sz: number, ink: string, shine: number) => {
    for (let i = 0; i < PANELS.length - 1; i++) {
      bar(corner(sx, sz, PANELS[i]), corner(sx, sz, PANELS[i + 1]), i < 6 ? 0.36 : 0.26, ink, shine);
    }
    bar(corner(sx, sz, 48.4), [0, 50, 0], 0.2, ink, shine);
  };
  const arms = (sz: number, ink: string, shine: number) => {
    for (const [height, reach] of ARMS) {
      for (const sx of [-1, 1]) {
        const tip: Vector = [sx * reach, height + 0.3, sz * 0.12];
        const [low, high] = [corner(sx, sz, height), corner(sx, sz, height + ARM_RISE)];
        const other = corner(sx, -sz, height);
        const steps = fine ? 8 : 4;
        for (let i = 0; i < steps; i++) {
          const [a, b, c] = [i / steps, (i + 0.5) / steps, (i + 1) / steps];
          bar(between(low, tip, a), between(high, tip, b), 0.075, ink);
          bar(between(high, tip, b), between(low, tip, c), 0.075, ink);
          if (sz > 0 && fine) {
            bar(between(low, tip, a), between(other, tip, b), 0.06, ink);
            bar(between(other, tip, b), between(low, tip, c), 0.06, ink);
          }
        }
        bar(low, tip, 0.2, ink, shine);
        bar(high, tip, 0.17, ink, shine);
      }
    }
  };

  if (fine) {
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const [a, b] = [at([sx * 5.05 - 0.85, 0.75, sz * 5.05]), at([sx * 5.05 + 0.85, -0.5, sz * 5.05])];
      ctx.fillStyle = midInk;
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.fillStyle = rgba(lit, 0.75);
      ctx.fillRect(a.x, a.y, b.x - a.x, (b.y - a.y) * 0.22);
    }
  }
  // Far sides first. The light comes from the right, so the right side is the bright one.
  face([-1, 1], [1, 1], backInk, 0, 0.85);
  face([-1, 1], [-1, -1], backInk, 0, 0.85);
  leg(-1, 1, backInk, 0);
  leg(1, 1, midInk, 0.35);
  arms(1, backInk, 0);
  face([1, -1], [1, 1], midInk, 0.75, 1);
  face([-1, -1], [1, -1], darkInk, 0.4, 1);
  arms(-1, darkInk, 0.75);
  leg(-1, -1, darkInk, 0.55);
  leg(1, -1, darkInk, 1);

  // Insulator strings: a stack of discs that ends in a ring
  for (const [x, low] of HANGERS.slice(0, 6)) {
    const top = low + INSULATOR;
    bar([x, top, 0], [x, low, 0], 0.09, darkInk);
    if (size < 3) continue;
    const discs = fine ? 15 : 7;
    for (let i = 0; i < discs; i++) {
      const spot = at([x, top - 0.35 - (i * (INSULATOR - 0.9)) / discs, 0]);
      ctx.fillStyle = darkInk;
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, spot.scale * 0.25, spot.scale * 0.085, 0, 0, TURN);
      ctx.fill();
      if (!fine) continue;
      ctx.fillStyle = rgba(lit, 0.85);
      ctx.beginPath();
      ctx.ellipse(spot.x + spot.scale * 0.07, spot.y - spot.scale * 0.03, spot.scale * 0.13, spot.scale * 0.03, 0, 0, TURN);
      ctx.fill();
    }
    if (!fine) continue;
    const ring = at([x, low + 0.35, 0]);
    ctx.strokeStyle = darkInk;
    ctx.lineWidth = Math.max(0.7, ring.scale * 0.06);
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.scale * 0.36, ring.scale * 0.13, 0, 0, TURN);
    ctx.stroke();
    bar([x - 0.32, low, 0], [x + 0.32, low, 0], 0.13, darkInk, 0.6);
  }
}
