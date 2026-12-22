import { glow, lerp, mix, newCanvas, rgba, smooth, TURN, type Ctx, type Rgb } from './tools';

/** A wind turbine seen a little from the side. All sizes are shares of its height `tall` (foot to hub). */
export interface Turbine { x: number; foot: number; tall: number; haze: number; speed: number; phase: number }
export interface TurbinePaint { light: Rgb; shade: Rgb; stripe: Rgb; air: Rgb; dark: Rgb }

const BLADE = 0.57;
/** The rotor is turned away from the viewer, so it looks narrower. */
const TURNED = 0.84;
const HUB_SHIFT = 0.04;
const [FOOT_HALF, TOP_HALF] = [0.0175, 0.0108];

/** Outline of a blade: distance from the hub, then the leading and the trailing edge. */
const OUTLINE: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.019, 0.019], [0.05, 0.019, 0.02], [0.13, 0.022, 0.044], [0.21, 0.023, 0.057], [0.32, 0.021, 0.049], [0.5, 0.017, 0.034],
  [0.7, 0.0125, 0.0225], [0.86, 0.009, 0.0145], [0.95, 0.0062, 0.009], [0.985, 0.004, 0.0045], [1, 0.0005, 0.0005],
];
const edges = (at: number) => {
  let i = 1;
  while (i < OUTLINE.length - 1 && OUTLINE[i][0] < at) i++;
  const [a, b] = [OUTLINE[i - 1], OUTLINE[i]];
  const k = smooth(0, 1, (at - a[0]) / (b[0] - a[0])) * 0.5 + ((at - a[0]) / (b[0] - a[0])) * 0.5;
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)] as const;
};

export interface Blade { image: HTMLCanvasElement; bright: HTMLCanvasElement; length: number }

/** Paints one blade twice, in shade and in light; the turning rotor blends the two. */
export function makeBlade(length: number, paint: TurbinePaint, haze: number, ratio: number): Blade {
  const tone = (color: Rgb) => mix(color, paint.air, haze);
  const make = (inLight: boolean) => {
    const [canvas, ctx] = newCanvas(length * 0.16 * ratio, length * 1.04 * ratio);
    ctx.scale(ratio * length, ratio * length);
    ctx.translate(0.05, 1.02);
    const shape = new Path2D();
    for (let i = 0; i <= 60; i++) shape.lineTo(-edges(i / 60)[0], -i / 60);
    for (let i = 60; i >= 0; i--) shape.lineTo(edges(i / 60)[1], -i / 60);
    shape.closePath();
    const [bright, deep] = inLight
      ? [tone(paint.light), tone(mix(paint.light, paint.shade, 0.55))]
      : [tone(mix(paint.light, paint.shade, 0.5)), tone(mix(paint.shade, paint.dark, 0.12))];
    const across = ctx.createLinearGradient(-0.024, 0, 0.052, 0);
    across.addColorStop(0, rgba(mix(bright, deep, 0.35)));
    across.addColorStop(0.22, rgba(bright));
    across.addColorStop(0.45, rgba(mix(bright, deep, 0.4)));
    across.addColorStop(1, rgba(deep));
    ctx.fillStyle = across;
    ctx.fill(shape);
    ctx.save();
    ctx.clip(shape);
    ctx.fillStyle = rgba(tone(paint.stripe), 0.85);
    ctx.fillRect(-0.05, -0.93, 0.1, 0.035);
    ctx.fillRect(-0.05, -0.865, 0.1, 0.035);
    // The round root goes over into the flat wing
    const root = ctx.createLinearGradient(0, 0, 0, -0.2);
    root.addColorStop(0, rgba(deep, 0.75));
    root.addColorStop(1, rgba(deep, 0));
    ctx.fillStyle = root;
    ctx.fillRect(-0.05, -0.2, 0.12, 0.2);
    ctx.restore();
    ctx.strokeStyle = rgba(tone(mix(paint.shade, paint.dark, 0.35)), 0.55);
    ctx.lineWidth = 0.7 / length;
    ctx.stroke(shape);
    return canvas;
  };
  return { image: make(false), bright: make(true), length };
}

/** Paints everything that stands still: the tower and the machine house. */
export function paintTurbine(ctx: Ctx, { x, foot, tall, haze }: Turbine, paint: TurbinePaint, inWater: boolean) {
  const tone = (color: Rgb) => mix(color, paint.air, haze);
  const [light, shade, dark, stripe] = [tone(paint.light), tone(paint.shade), tone(paint.dark), tone(paint.stripe)];
  const hub = foot - tall;
  const large = tall > 150;
  const round = (half: number, color: Rgb = light) => {
    const fill = ctx.createLinearGradient(x - half, 0, x + half, 0);
    fill.addColorStop(0, rgba(mix(color, shade, 0.75)));
    fill.addColorStop(0.16, rgba(mix(color, shade, 0.95)));
    fill.addColorStop(0.62, rgba(mix(color, shade, 0.12)));
    fill.addColorStop(0.8, rgba(color));
    fill.addColorStop(1, rgba(mix(color, shade, 0.45)));
    return fill;
  };
  const halfAt = (level: number) => tall * lerp(FOOT_HALF, TOP_HALF, level);
  const slice = large ? 2 : Math.max(1, tall / 14);
  for (let y = hub; y < foot; y += slice) {
    const half = Math.max(0.55, halfAt((foot - y) / tall));
    ctx.fillStyle = round(half);
    ctx.fillRect(x - half, y, half * 2, Math.min(slice + 0.6, foot - y));
  }
  const [long, high] = [tall * 0.125, tall * 0.043];
  const [front, top] = [x - tall * (HUB_SHIFT - 0.006), hub - high * 0.62];
  const house = new Path2D();
  house.moveTo(front, top + high * 0.12);
  house.quadraticCurveTo(front + long * 0.06, top, front + long * 0.2, top);
  house.lineTo(front + long * 0.9, top + high * 0.05);
  house.quadraticCurveTo(front + long, top + high * 0.07, front + long, top + high * 0.24);
  house.lineTo(front + long * 0.97, top + high * 0.74);
  house.quadraticCurveTo(front + long * 0.95, top + high * 0.93, front + long * 0.82, top + high * 0.96);
  house.lineTo(front + long * 0.2, top + high * 1.02);
  house.quadraticCurveTo(front, top + high, front, top + high * 0.86);
  house.closePath();

  if (large) {
    // Joints between the tower parts
    for (const level of [0.3, 0.56, 0.79]) {
      const half = halfAt(level);
      ctx.strokeStyle = rgba(mix(shade, dark, 0.3), 0.6);
      ctx.lineWidth = Math.max(0.6, tall * 0.0013);
      ctx.beginPath();
      ctx.ellipse(x, foot - tall * level, half, half * 0.2, 0, 0, Math.PI);
      ctx.stroke();
    }
    // Shadow of the machine house on the tower
    const under = ctx.createLinearGradient(0, hub, 0, hub + tall * 0.07);
    under.addColorStop(0, rgba(mix(shade, dark, 0.5), 0.75));
    under.addColorStop(1, rgba(shade, 0));
    ctx.fillStyle = under;
    ctx.fillRect(x - halfAt(0.96), hub, halfAt(0.96) * 2, tall * 0.07);

    // Cooler and weather masts on the roof
    ctx.strokeStyle = rgba(mix(shade, dark, 0.4));
    ctx.lineWidth = Math.max(0.6, tall * 0.0014);
    ctx.beginPath();
    for (const [at, up] of [[0.6, 0.6], [0.66, 0.44]]) {
      ctx.moveTo(front + long * at, top + 1);
      ctx.lineTo(front + long * at, top - high * up);
      ctx.moveTo(front + long * (at - 0.025), top - high * up);
      ctx.lineTo(front + long * (at + 0.025), top - high * up);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(mix(light, shade, 0.7));
    ctx.fillRect(front + long * 0.78, top - high * 0.34, long * 0.16, high * 0.44);
    ctx.strokeStyle = rgba(mix(shade, dark, 0.5), 0.8);
    ctx.lineWidth = Math.max(0.5, tall * 0.0009);
    ctx.beginPath();
    for (let i = 1; i < 6; i++) {
      ctx.moveTo(front + long * (0.78 + 0.0267 * i), top - high * 0.32);
      ctx.lineTo(front + long * (0.78 + 0.0267 * i), top + high * 0.04);
    }
    ctx.stroke();
  }
  const skin = ctx.createLinearGradient(0, top, 0, top + high);
  skin.addColorStop(0, rgba(light));
  skin.addColorStop(0.45, rgba(mix(light, shade, 0.28)));
  skin.addColorStop(0.72, rgba(mix(light, shade, 0.7)));
  skin.addColorStop(1, rgba(mix(shade, dark, 0.35)));
  ctx.fillStyle = skin;
  ctx.fill(house);
  if (!large) return;
  ctx.strokeStyle = rgba(mix(shade, dark, 0.45), 0.65);
  ctx.lineWidth = Math.max(0.6, tall * 0.001);
  ctx.stroke(house);
  ctx.save();
  ctx.clip(house);
  ctx.fillStyle = rgba(stripe, 0.9);
  ctx.fillRect(front + long * 0.2, top + high * 0.56, long * 0.8, high * 0.1);
  ctx.strokeStyle = rgba(mix(shade, dark, 0.3), 0.55);
  ctx.beginPath();
  for (const at of [0.2, 0.46, 0.72]) {
    ctx.moveTo(front + long * at, top);
    ctx.lineTo(front + long * at, top + high);
  }
  for (let i = 0; i < 5; i++) {
    ctx.moveTo(front + long * 0.79, top + high * (0.2 + i * 0.065));
    ctx.lineTo(front + long * 0.93, top + high * (0.2 + i * 0.065));
  }
  ctx.stroke();
  ctx.restore();

  if (!inWater) return;
  // Foundation in the water: a wider tube with a platform, a railing, a door and ladders
  const deck = foot - tall * 0.105;
  const wide = tall * 0.0215;
  const tube = round(wide, mix(light, stripe, 0.55));
  ctx.fillStyle = tube;
  ctx.fillRect(x - wide, deck, wide * 2, foot - deck);
  ctx.fillStyle = rgba(mix(dark, shade, 0.4), 0.35);
  ctx.fillRect(x - wide, foot - tall * 0.02, wide * 2, tall * 0.02);
  const plate = wide * 2.15;
  ctx.strokeStyle = rgba(mix(shade, dark, 0.25));
  ctx.lineWidth = Math.max(0.7, tall * 0.0018);
  const rail = tall * 0.019;
  ctx.beginPath();
  ctx.ellipse(x, deck - rail, plate, plate * 0.17, 0, Math.PI, TURN);
  ctx.stroke();
  ctx.fillStyle = rgba(mix(shade, dark, 0.5));
  ctx.fillRect(x - wide * 0.12, deck - tall * 0.04, wide * 0.62, tall * 0.036);
  ctx.fillStyle = rgba(mix(light, shade, 0.4));
  ctx.beginPath();
  ctx.ellipse(x, deck, plate, plate * 0.17, 0, 0, TURN);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const turn = (i / 10) * Math.PI;
    const [px, py] = [x + Math.cos(turn) * plate, deck + Math.sin(turn) * plate * 0.17];
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - rail);
  }
  ctx.stroke();
  for (const up of [0.5, 1]) {
    ctx.beginPath();
    ctx.ellipse(x, deck - rail * up, plate, plate * 0.17, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.beginPath();
  for (const at of [-0.5, -0.12]) {
    ctx.moveTo(x + wide * at, deck + plate * 0.17);
    ctx.lineTo(x + wide * at, foot);
  }
  for (let y = deck + plate * 0.2; y < foot; y += tall * 0.007) {
    ctx.moveTo(x - wide * 0.5, y);
    ctx.lineTo(x - wide * 0.12, y);
  }
  ctx.stroke();
}

/** Paints the turning part at time t. */
export function paintRotor(ctx: Ctx, turbine: Turbine, blade: Blade, paint: TurbinePaint, t: number) {
  const { x, foot, tall, haze, speed, phase } = turbine;
  const [centreX, centreY] = [x - tall * HUB_SHIFT, foot - tall - tall * 0.0045];
  const length = tall * BLADE;
  const alpha = ctx.globalAlpha;
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.transform(TURNED, 0.05, 0, 1, 0, 0);
  for (let i = 0; i < 3; i++) {
    const turn = t * speed + phase + (i * TURN) / 3;
    ctx.save();
    ctx.rotate(turn);
    ctx.scale(length, length);
    ctx.drawImage(blade.image, -0.05, -1.02, 0.16, 1.04);
    ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(turn + 0.6));
    ctx.drawImage(blade.bright, -0.05, -1.02, 0.16, 1.04);
    ctx.globalAlpha = alpha;
    ctx.restore();
  }
  ctx.restore();
  const r = Math.max(0.9, tall * 0.0225);
  const nose = ctx.createRadialGradient(centreX + r * 0.2, centreY - r * 0.4, r * 0.1, centreX, centreY, r * 1.1);
  nose.addColorStop(0, rgba(mix(paint.light, paint.air, haze)));
  nose.addColorStop(0.55, rgba(mix(mix(paint.light, paint.shade, 0.45), paint.air, haze)));
  nose.addColorStop(1, rgba(mix(mix(paint.shade, paint.dark, 0.25), paint.air, haze)));
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.ellipse(centreX - r * 0.12, centreY, r * 0.92, r, 0, 0, TURN);
  ctx.fill();
}

/** The warning light on the machine house goes on and off slowly. */
export function paintBeacon(ctx: Ctx, { x, foot, tall, haze }: Turbine, color: Rgb, t: number) {
  const on = Math.max(0, Math.sin(t * 1.9)) ** 3 * (1 - haze);
  if (on > 0.02) glow(ctx, x + tall * 0.036, foot - tall * 1.034, tall * 0.03, tall * 0.03, color, on);
}
