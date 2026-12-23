import { clamp, cloudNoise, glow, lerp, mix, project, random, rgba, smooth, TURN, type Camera, type Ctx, type Rgb } from './tools';
import type { Palette } from './palette';

interface Land { ctx: Ctx; width: number; height: number; ratio: number; camera: Camera; p: Palette; dark: boolean }

/** Hills in layers; the far ones are paler. */
export function paintHills({ ctx, width, height, camera, p }: Land) {
  p.ridges.forEach((color, layer) => {
    const base = camera.horizon + 2;
    const tall = height * (0.12 - layer * 0.036);
    const fill = ctx.createLinearGradient(0, base - tall, 0, base);
    fill.addColorStop(0, rgba(color));
    fill.addColorStop(1, rgba(mix(color, p.haze, 0.6)));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, base + 4);
    for (let x = 0; x <= width + 2; x += 2) {
      const at = x / height;
      const hill = cloudNoise(at * (1.5 + layer * 1.1) + layer * 9, layer * 5 + 2, 5) - 0.24;
      const trees = layer === 2 ? cloudNoise(at * 90, 8, 3) * height * 0.007 : 0;
      ctx.lineTo(x, base - Math.max(0, hill) * tall * 1.7 - trees);
    }
    ctx.lineTo(width, base + 4);
    ctx.fill();
  });
}

/** A city on the horizon. */
export function paintCity({ ctx, height, camera, p, dark }: Land, from: number, to: number) {
  const base = camera.horizon + 2;
  const middle = lerp(from, to, 0.62);
  for (const row of [0, 1]) {
    let x = from;
    for (let i = 0; x < to; i++) {
      const seed = i + row * 300;
      const wide = height * (0.006 + 0.012 * random(seed + 1));
      const centre = Math.exp(-(((x - middle) / ((to - from) * 0.24)) ** 2));
      const tall = height * (0.012 + 0.016 * random(seed + 2) + centre * (0.018 + 0.062 * random(seed + 3) ** 1.6)) * (row ? 0.72 : 1);
      const color = mix(p.city, p.haze, row ? 0.12 : 0.5);
      const fill = ctx.createLinearGradient(x, base - tall, x + wide, base);
      fill.addColorStop(0, rgba(mix(color, p.haze, 0.1)));
      fill.addColorStop(1, rgba(mix(color, p.haze, 0.45)));
      ctx.fillStyle = fill;
      ctx.fillRect(x, base - tall, wide, tall);
      if (random(seed + 4) > 0.6) ctx.fillRect(x + wide * 0.2, base - tall * 1.12, wide * 0.55, tall * 0.13);
      if (random(seed + 5) > 0.82) ctx.fillRect(x + wide * 0.45, base - tall * 1.35, Math.max(0.7, wide * 0.05), tall * 0.36);
      ctx.fillStyle = rgba(mix(color, p.window, 0.35), 0.35);
      ctx.fillRect(x + wide * 0.86, base - tall, wide * 0.14, tall);
      for (let wy = base - tall + 2.5; wy < base - 3; wy += 3) {
        for (let wx = x + 1.4; wx < x + wide - 1.6; wx += 2.6) {
          const on = random(wx * 3.1 + wy * 7.7);
          if (on < (dark ? 0.52 : 0.6)) continue;
          ctx.fillStyle = rgba(on > 0.9 ? p.accents[2] : p.window, p.windowAlpha * (0.25 + 0.75 * random(on * 91)) * (row ? 1 : 0.6));
          ctx.fillRect(wx, wy, 1.1, 1.3);
        }
      }
      x += wide * (row ? 1 + 1.3 * random(seed + 6) : 0.85 + 0.4 * random(seed + 6));
    }
  }
}

/** The shore runs beside the power line to the vanishing point. */
export const shoreAt = (camera: Camera, y: number) => {
  const z = (camera.focus * camera.height) / Math.max(0.5, y - camera.horizon);
  const bend = (cloudNoise(z * 0.016, 3, 4) - 0.5) * 22;
  return project(camera, -17 + bend, 0, z).x;
};

/** Water on the right: a mirror of the sky and the city, broken up by small waves. */
export function paintWater({ ctx, width, height, ratio, camera, p, dark }: Land) {
  const { horizon } = camera;
  const step = 1 / ratio;
  const source = ctx.canvas;
  for (let y = horizon; y < height; y += step) {
    const near = (y - horizon) / (height - horizon);
    const from = shoreAt(camera, y);
    const wave = Math.sin(y * 2.4 / (0.12 + near)) * 0.6 + (random(Math.floor(y * ratio)) - 0.5);
    const shift = wave * (0.6 + near * 9);
    const mirror = Math.max(1, horizon - (y - horizon) * (1.5 + near * 1.2) - 1 + wave * near * 6);
    const left = Math.max(0, from);
    ctx.drawImage(source, (left + shift) * ratio, mirror * ratio, (width - left) * ratio, 1, left, y, width - left, step * 1.6);
  }
  const shape = new Path2D();
  shape.moveTo(width, horizon);
  for (let y = horizon; y <= height; y += 2) shape.lineTo(shoreAt(camera, y), y);
  shape.lineTo(width, height);
  ctx.save();
  ctx.clip(shape);
  const tint = ctx.createLinearGradient(0, horizon, 0, height);
  tint.addColorStop(0, rgba(p.water, p.waterAlpha * 0.15));
  tint.addColorStop(0.35, rgba(p.water, p.waterAlpha * 0.75));
  tint.addColorStop(1, rgba(p.water, Math.min(1, p.waterAlpha * 1.55)));
  ctx.fillStyle = tint;
  ctx.fillRect(0, horizon, width, height - horizon);
  // Waves: short strokes, longer and wider apart when near
  for (let i = 0; i < width * 1.5; i++) {
    const near = random(i + 41) ** 1.7;
    const y = horizon + 1 + near * (height - horizon);
    const x = random(i + 43) * width;
    const long = (3 + 46 * near) * (0.4 + random(i + 44));
    const bright = random(i + 45);
    ctx.strokeStyle = bright > 0.42 ? rgba(p.glint, (dark ? 0.2 : 0.46) * bright * (1 - near * 0.35)) : rgba(mix(p.water, p.landNear, 0.5), 0.3);
    ctx.lineWidth = 0.5 + near * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + long / 2, y - near * 2.4 * (bright - 0.3), x + long, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A tree: a trunk with branches and a crown of leaf tufts in a few loose groups. */
function paintTree({ ctx, p, dark }: Land, x: number, foot: number, tall: number, haze: number, seed: number) {
  const tone = (color: Rgb) => mix(color, p.haze, haze);
  const [deep, lit] = [tone(p.leaf), tone(mix(p.leaf, p.leafLit, dark ? 0.6 : 0.85))];
  const poplar = random(seed + 3) > 0.66;
  const groups = Array.from({ length: poplar ? 7 : 9 }, (_, i) => ({
    x: poplar ? (random(seed + i * 3.1) - 0.5) * 0.09 : (random(seed + i * 3.1) - 0.5) * 0.62 * (1 - 0.45 * (i / 9)),
    y: poplar ? 0.2 + 0.11 * i : 0.4 + 0.5 * (i / 9) + 0.06 * random(seed + i),
    size: poplar ? 0.095 * (1 - 0.07 * i) : 0.13 + 0.06 * random(seed + i * 5.3),
  }));
  ctx.strokeStyle = rgba(deep);
  ctx.lineCap = 'round';
  for (const group of groups) {
    ctx.lineWidth = Math.max(0.5, tall * 0.014);
    ctx.beginPath();
    ctx.moveTo(x, foot - tall * 0.2);
    ctx.quadraticCurveTo(x, foot - tall * group.y * 0.75, x + group.x * tall, foot - tall * group.y);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(0.7, tall * 0.034);
  ctx.beginPath();
  ctx.moveTo(x, foot);
  ctx.lineTo(x, foot - tall * 0.36);
  ctx.stroke();
  const leaves = Math.round(clamp(tall * 7, 40, 420));
  for (let i = 0; i < leaves; i++) {
    const group = groups[i % groups.length];
    const turn = random(seed + i * 1.7) * TURN;
    const out = random(seed + i * 2.3) ** 0.6 * 1.25;
    const [dx, dy] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.8];
    const late = i / leaves;
    ctx.fillStyle = rgba(mix(deep, lit, late ** 1.5 * clamp(0.38 + dx * 0.42 - dy * 0.5 + group.x * 0.8)), 0.94);
    ctx.beginPath();
    ctx.ellipse(x + (group.x + dx * group.size) * tall, foot - (group.y - dy * group.size) * tall,
      Math.max(0.6, tall * 0.03 * (0.5 + random(seed + i))), Math.max(0.5, tall * 0.019 * (0.5 + random(seed + i * 1.3))), turn, 0, TURN);
    ctx.fill();
  }
}

/** Fields, trees and grass on the left. */
export function paintFields(land: Land) {
  const { ctx, width, height, camera, p, dark } = land;
  const { horizon } = camera;
  const shape = new Path2D();
  shape.moveTo(0, horizon);
  // One step past the lower edge, so that no gap is left there
  for (let y = horizon; y < height + 2; y += 2) shape.lineTo(shoreAt(camera, y) + 1, y);
  shape.lineTo(0, height + 2);
  ctx.save();
  ctx.clip(shape);
  const ground = ctx.createLinearGradient(0, horizon, 0, height);
  ground.addColorStop(0, rgba(mix(p.landFar, p.haze, 0.5)));
  ground.addColorStop(0.3, rgba(p.landFar));
  ground.addColorStop(1, rgba(p.landNear));
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, width, height - horizon);
  // Fields in different tones, all in the same perspective as the power line
  const rows = [58, 76, 98, 128, 170, 235, 340, 540, 1000, 2600];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = 0; c < 9; c++) {
      const [left, right] = [-(c + 1) * 46 - 10 + 14 * random(r), -c * 46 - 10 + 14 * random(r)];
      const corners = [[left, rows[r]], [right, rows[r]], [right, rows[r + 1]], [left, rows[r + 1]]].map(([x, z]) => project(camera, x, 0, z));
      const tone = random(r * 13 + c * 7);
      ctx.fillStyle = rgba(tone > 0.5 ? p.leafLit : p.leaf, (dark ? 0.2 : 0.17) * Math.abs(tone - 0.5) * 2);
      ctx.beginPath();
      corners.forEach((q) => ctx.lineTo(q.x, q.y));
      ctx.fill();
      ctx.strokeStyle = rgba(p.leafLit, dark ? 0.12 : 0.22);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const x = lerp(left, right, k / 9);
        const [a, b] = [project(camera, x, 0, rows[r]), project(camera, x, 0, rows[r + 1])];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // Woods in the distance: rows of treetops, one in front of the other
  [1150, 760, 520, 370].forEach((z, row) => {
    const { y: foot, scale } = project(camera, 0, 0, z);
    const shore = shoreAt(camera, foot) - 4;
    const color = mix(p.leaf, p.haze, 0.62 - row * 0.13);
    const top = (x: number) => {
      const at = x / scale;
      const wood = smooth(0.4, 0.58, cloudNoise(at * 0.011 + row * 31, row + 0.5, 3)) * smooth(shore, shore - 40 * scale, x);
      return scale * wood * (6 + 5 * cloudNoise(at * 0.09, row + 7, 2) + 3.4 * cloudNoise(at * 0.55, row + 3, 3));
    };
    const fill = ctx.createLinearGradient(0, foot - 13 * scale, 0, foot);
    fill.addColorStop(0, rgba(mix(color, mix(p.leafLit, p.haze, 0.35), 0.45)));
    fill.addColorStop(0.7, rgba(color));
    fill.addColorStop(1, rgba(mix(color, p.leaf, 0.25)));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, foot + 1);
    for (let x = 0; x <= shore; x += 0.8) ctx.lineTo(x, foot + 1 - top(x));
    ctx.lineTo(shore, foot + 1);
    ctx.fill();
  });
  const trees = Array.from({ length: 34 }, (_, i) => ({ z: 190 + 420 * random(i + 610) ** 1.3, at: random(i + 620), seed: i * 19 + 5 }));
  trees.sort((a, b) => b.z - a.z);
  for (const { z, at, seed } of trees) {
    const foot = project(camera, 0, 0, z).y;
    paintTree(land, at * (shoreAt(camera, foot) - 6), foot + 1, (camera.focus / z) * (7 + 6 * random(seed + 1)), clamp((z - 120) / 900) * 0.6, seed);
  }
  glow(ctx, camera.x, horizon, width * 0.5, height * 0.05, p.haze, dark ? 0.6 : 0.75);
}

/** Grass stalks from x = `from` to `to(y)`; they are longer and darker near the lower edge. */
export function paintGrass({ ctx, height, camera, p, dark }: Land, from: number, to: (y: number) => number, amount: number, tall = 1) {
  for (let i = 0; i < amount; i++) {
    const near = (i / amount) ** 0.8;
    const y = lerp(camera.horizon + height * 0.06, height * 1.015, near);
    const edge = smooth(0, 0.3, random(i + 801)) * smooth(1, 0.85, random(i + 801));
    const x = lerp(from, to(y), random(i + 801));
    const long = height * lerp(0.008, 0.052, near ** 1.6) * (0.45 + 0.75 * random(i + 802)) * tall * (0.4 + 0.6 * edge);
    const lean = (random(i + 803) - 0.42) * long * 0.7;
    const bright = random(i + 804);
    ctx.strokeStyle = rgba(mix(mix(p.landNear, p.leaf, 0.35 + near * 0.6), p.leafLit, bright ** 3 * (dark ? 0.75 : 0.85)), 0.9);
    ctx.lineWidth = lerp(0.6, 1.7, near) * (0.6 + 0.6 * random(i + 805));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.2, y - long * 0.6, x + lean, y - long);
    ctx.stroke();
    if (near > 0.45 && bright > 0.93) {
      ctx.fillStyle = rgba(mix(p.leafLit, p.accents[i % 3] as Rgb, 0.4), 0.85);
      ctx.beginPath();
      ctx.ellipse(x + lean, y - long, 1.3, 3.4, lean / long, 0, TURN);
      ctx.fill();
    }
  }
}
