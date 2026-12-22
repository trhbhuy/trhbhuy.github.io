import { clamp, cloudNoise, glow, lerp, newCanvas, random, rgba, smooth, TURN, type Ctx } from './tools';
import type { Palette } from './palette';

/** Clouds are soft, so they are worked out for one point in every 3 × 3 px and then enlarged. */
const CELL = 3;

/** Paints the sky from the top of the picture to the horizon: colours, stars, clouds lit from the horizon. */
export function paintSky(ctx: Ctx, width: number, horizon: number, sunX: number, p: Palette, stars: boolean) {
  const [columns, rows] = [Math.ceil(width / CELL) + 1, Math.ceil(horizon / CELL) + 1];
  const [small, smallCtx] = newCanvas(columns, rows);
  const image = smallCtx.createImageData(columns, rows);
  const cover = new Float32Array(columns * rows);

  for (let row = 0; row < rows; row++) {
    const up = 1 - row / (rows - 1); // 0 at the horizon, 1 at the top
    const down = 1 - up;
    let at = 1;
    while (at < p.sky.length - 1 && p.sky[at][0] < down) at++;
    const [low, high] = [p.sky[at - 1], p.sky[at]];
    const k = clamp((down - low[0]) / (high[0] - low[0]));
    const base = [0, 1, 2].map((c) => lerp(low[1][c], high[1][c], k));
    // The clouds lie on a flat layer above the land, so they get smaller towards the horizon
    const depth = 1 / (up + 0.2);
    const near = smooth(0.03, 0.2, up);
    const warm = Math.exp(-up * 3.4);
    for (let column = 0; column < columns; column++) {
      const x = ((column * CELL - sunX) / horizon) * depth;
      const z = depth * 2.1;
      const bend = cloudNoise(x * 1.1 + 11, z * 1.1 + 4, 2) * 1.3;
      const [at0, at1] = [x * 1.9 + bend, z * 2.2 + bend * 0.7];
      const thick = cloudNoise(at0, at1, 7);
      const amount = smooth(0.49, 0.63, thick) * near;
      const thin = smooth(0.48, 0.8, cloudNoise(x * 0.8 + z * 0.5 + 40, z * 4.6 - x * 1.1 + bend * 1.6, 5)) * near * 0.55;
      // Compare with a point nearer to the light: thinner there means this side is lit
      const toLight = cloudNoise(at0 - x * 0.12, at1 + 0.2, 5);
      const lit = clamp(0.42 + (thick - toLight) * 3.4 + (1 - amount) * 0.42);
      const sunny = p.sunAlpha * Math.exp(-(((column * CELL - sunX) / (width * 0.42)) ** 2) - up * 4.6);
      const edge = clamp(warm * 1.15);
      const i = row * columns + column;
      cover[i] = Math.max(amount, thin);
      for (let c = 0; c < 3; c++) {
        const bright = lerp(p.cloudLit[c], p.cloudEdge[c], edge);
        let value = lerp(base[c], p.sun[c], sunny);
        value = lerp(value, bright, thin * p.cloudAlpha);
        value = lerp(value, lerp(p.cloudShade[c], bright, lit), amount * p.cloudAlpha * (1 - sunny * 0.55));
        image.data[i * 4 + c] = value;
      }
      image.data[i * 4 + 3] = 255;
    }
  }
  smallCtx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, columns, rows, 0, 0, columns * CELL, rows * CELL);

  if (!stars) return;
  for (let i = 0; i < (width * horizon) / 1100; i++) {
    const band = random(i + 0.11) > 0.55; // about half of the stars lie in a loose band across the sky
    const x = random(i + 0.7) * width;
    const y = band
      ? horizon * (0.42 - 0.36 * (x / width) + 0.3 * (random(i + 2) + random(i + 3) + random(i + 4) - 1.5))
      : random(i + 0.3) ** 1.4 * horizon * 0.85;
    if (y < 0 || y > horizon * 0.86) continue;
    const clear = 1 - cover[Math.floor(y / CELL) * columns + Math.floor(x / CELL)];
    ctx.fillStyle = rgba([214, 228, 255], (0.14 + 0.8 * random(i + 9) ** 4) * clear * (1 - y / horizon));
    ctx.beginPath();
    ctx.arc(x, y, 0.35 + 0.95 * random(i + 5) ** 6, 0, TURN);
    ctx.fill();
  }
}

/** Large, very soft discs of light, as from a camera lens. */
export function paintBokeh(ctx: Ctx, width: number, height: number, p: Palette, strength: number) {
  for (let i = 0; i < 26; i++) {
    const x = random(i + 21) * width;
    const y = random(i + 22) ** 1.3 * height * 0.62;
    const r = height * (0.008 + 0.03 * random(i + 23) ** 2);
    const color = p.accents[i % 3];
    ctx.fillStyle = rgba(color, strength * (0.35 + 0.65 * random(i + 24)));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
    ctx.fill();
    ctx.strokeStyle = rgba(color, strength * 1.4);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    glow(ctx, x, y, r * 2.4, r * 2.4, color, strength * 0.8);
  }
}
