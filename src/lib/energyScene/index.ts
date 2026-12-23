// The page background. On the left a power line runs into the distance; its energy turns into a
// network of nodes across the sky, and the network ends in forecast curves above a city, water and
// wind turbines. Drawn for this site in code; no outside artwork.
//
// buildEnergyScene() paints everything that never moves once: `still` (sky, land, water) and `front`
// (power line, turbines, grass). draw() copies both and adds the moving parts in between, so a very
// detailed picture stays cheap. It depends only on the size, the theme and the time t in seconds: the
// still version is the same drawing at STILL_TIME.
//
// tools.ts: helpers · palette.ts: colours · sky.ts · land.ts · pylon.ts · turbine.ts

import { paintCity, paintFields, paintGrass, paintHills, paintWater, shoreAt } from './land';
import { PALETTES } from './palette';
import { HANGERS, paintPylon, TOWER_HEIGHT } from './pylon';
import { paintBokeh, paintSky } from './sky';
import {
  clamp, glow, lerp, mix, newCanvas, project, random, rgba, smooth, TURN,
  type Camera, type Ctx, type Point, type Projected, type Rgb, type Theme,
} from './tools';
import { makeBlade, paintBeacon, paintRotor, paintTurbine, type Turbine, type TurbinePaint } from './turbine';

export type { Theme } from './tools';
export interface EnergyScene { draw(ctx: Ctx, t: number): void }
export const STILL_TIME = 6;

/** Widest text column of the site (max-w-6xl), in px. The large objects stand beside it. */
const CONTENT_WIDTH = 1152;
/** Distances of the towers, in metres. The last gap is wider, so that the last two stand clearly apart. */
const TOWERS_AT = [75, 141, 207, 345];
/** Where the wires come from (behind the viewer) and where they fade out (behind the last tower). */
const [WIRES_FROM, WIRES_TO] = [9, 480];
const [FIRST, TOWERS] = [TOWERS_AT[0], TOWERS_AT.length];
/** How far the wires hang through, in metres. */
const SAG = 5.2;
/** How far a light runs along the wires, in spans: from behind the viewer to just past the last tower. */
const RUN = TOWERS + 0.6;

interface Node extends Point { size: number; phase: number; hub: boolean; color: number }

/** A soft point of light, painted once and then copied. */
function lightSprite(color: Rgb, core: Rgb): HTMLCanvasElement {
  const [canvas, ctx] = newCanvas(96, 96);
  const fill = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [stop, tone, alpha] of [[0, core, 1], [0.07, core, 0.95], [0.14, color, 0.62], [0.38, color, 0.17], [1, color, 0]] as const) {
    fill.addColorStop(stop, rgba(tone, alpha));
  }
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 96, 96);
  return canvas;
}

export function buildEnergyScene(width: number, height: number, theme: Theme, ratio = 1): EnergyScene {
  const p = PALETTES[theme];
  const dark = theme === 'dark';
  const [still, ctx] = newCanvas(width * ratio, height * ratio);
  const [front, fore] = newCanvas(width * ratio, height * ratio);
  ctx.scale(ratio, ratio);
  fore.scale(ratio, ratio);

  // --- Where everything stands -------------------------------------------------------------------
  const horizon = height * 0.8;
  /** Free space beside the text column. */
  const side = Math.max(width * 0.11, (width - CONTENT_WIDTH) / 2);
  const tallest = Math.min(height * 0.85, Math.max(side * 4, height * 0.58));
  const focus = (tallest * FIRST) / TOWER_HEIGHT;
  const camera: Camera = { x: width * 0.6, horizon, focus, height: (height * 0.172 * FIRST) / focus };
  const lineX = ((side * 0.54 - camera.x) * FIRST) / focus;

  const lights = p.accents.map((color) => lightSprite(color, dark ? [255, 255, 255] : mix(color, [255, 255, 255], 0.25)));
  const light = (target: Ctx, x: number, y: number, radius: number, color: number, alpha: number) => {
    target.globalAlpha = clamp(alpha * p.glow);
    target.drawImage(lights[color], x - radius, y - radius, radius * 2, radius * 2);
  };

  // --- Behind: sky, hills, city, water, fields -----------------------------------------------------
  const land = { ctx, width, height, ratio, camera, p, dark };
  paintSky(ctx, width, horizon + 4, camera.x, p, dark);
  glow(ctx, width * 0.95, height * 0.3, width * 0.36, height * 0.5, p.accents[0], dark ? 0.13 : 0.08);
  glow(ctx, width * 0.02, height * 0.2, width * 0.36, height * 0.45, p.accents[1], dark ? 0.13 : 0.06);
  paintHills(land);
  glow(ctx, camera.x, horizon, width * 0.55, height * 0.11, p.sun, p.sunAlpha * 0.5);
  paintCity(land, width * 0.63, width * 1.01);
  glow(ctx, width * 0.86, horizon, width * 0.26, height * 0.05, p.haze, dark ? 0.55 : 0.7);

  const paint: TurbinePaint = { light: p.paint, shade: p.paintShade, stripe: p.stripe, air: p.haze, dark: p.steelDark };
  paintWater(land);
  paintFields(land);

  // --- In front: turbines, power line, grass ---------------------------------------------------------
  const large = Math.min(height * 0.6, height * 0.28 + width * 0.24);
  const turbines: Turbine[] = [
    { x: width - side * 1.7, foot: horizon + height * 0.014, tall: large * 0.27, haze: 0.4, speed: 0.8, phase: 1.1 },
    { x: width - side * 1.32, foot: horizon + height * 0.024, tall: large * 0.36, haze: 0.3, speed: 0.72, phase: 0.4 },
    { x: width - side * 0.86, foot: horizon + height * 0.042, tall: large * 0.52, haze: 0.18, speed: 0.62, phase: 1.5 },
    { x: width - side * 0.34, foot: horizon + height * 0.115, tall: large, haze: 0.02, speed: 0.5, phase: 2.35 },
  ];
  for (const turbine of turbines) {
    // Its mirror image in the water
    for (let i = 0; i < 34; i++) {
      const at = i / 34;
      const half = turbine.tall * 0.02 * (1 - at * 0.4);
      fore.fillStyle = rgba(mix(p.paint, p.water, dark ? 0.35 : 0.1), 0.34 * (1 - at) * (1 - turbine.haze));
      fore.fillRect(turbine.x - half + Math.sin(i * 1.9) * turbine.tall * (0.004 + at * 0.012), turbine.foot + at * turbine.tall * 0.24, half * 2, turbine.tall * 0.0048);
    }
    paintTurbine(fore, turbine, paint);
    fore.strokeStyle = rgba(p.glint, 0.6 * (1 - turbine.haze));
    fore.lineWidth = Math.max(0.6, turbine.tall * 0.0018);
    for (const grow of [1.25, 1.9]) {
      fore.beginPath();
      fore.ellipse(turbine.x, turbine.foot, turbine.tall * 0.0215 * grow, turbine.tall * 0.0042 * grow, 0, 0, TURN);
      fore.stroke();
    }
  }

  const steel = { dark: p.steelDark, mid: p.steel, lit: p.steelLit };
  const towerZ = (i: number) => (i < 0 ? WIRES_FROM : TOWERS_AT[i] ?? WIRES_TO);
  /** A point on wire k between tower i and the next one; tower -1 stands behind the viewer. */
  const onWire = (i: number, k: number, v: number): Projected => {
    const [x, y] = HANGERS[k];
    const sag = (k === 6 ? 0.6 : 1) * SAG * 4 * v * (1 - v);
    return project(camera, lineX + x, y - sag, lerp(towerZ(i), towerZ(i + 1), v));
  };
  /** The wires fade out behind the last tower, as if the line goes on in the haze. */
  const beyond = (i: number, v: number) => (i < TOWERS - 1 ? 1 : (1 - v) ** 1.5);
  for (let i = TOWERS - 1; i >= -1; i--) {
    const haze = clamp((1 - FIRST / towerZ(i)) * 0.92);
    HANGERS.forEach((_, k) => {
      // Close to the viewer every conductor is a pair of wires
      for (const pair of i < 1 && k < 6 ? [-0.24, 0.24] : [0]) {
        let last = onWire(i, k, 0);
        for (let s = 1; s <= 26; s++) {
          const next = onWire(i, k, s / 26);
          const wide = clamp(next.scale * 0.085, 0.55, 3.4);
          const seen = beyond(i, s / 26);
          const line = () => {
            fore.beginPath();
            fore.moveTo(last.x + pair * last.scale, last.y);
            fore.lineTo(next.x + pair * next.scale, next.y);
            fore.stroke();
          };
          if (dark && !(pair > 0)) {
            fore.lineCap = 'butt';
            for (const [grow, alpha] of [[8, 0.07], [3.5, 0.14]]) {
              fore.strokeStyle = rgba(p.wire, alpha * seen);
              fore.lineWidth = wide * grow;
              line();
            }
          }
          fore.lineCap = seen < 1 ? 'butt' : 'round';
          fore.strokeStyle = rgba(mix(k === 6 ? p.steelLit : p.wire, p.haze, haze * 0.6), (dark ? 0.8 : 0.85) * seen);
          fore.lineWidth = wide * (k === 6 ? 0.8 : 1);
          line();
          if (pair > 0 && s % 5 === 0) {
            fore.beginPath();
            fore.moveTo(next.x - pair * next.scale, next.y);
            fore.lineTo(next.x + pair * next.scale, next.y);
            fore.stroke();
          }
          last = next;
        }
      }
    });
    if (i >= 0) paintPylon(fore, camera, lineX, towerZ(i), steel, p.haze, haze);
  }
  const foreLand = { ...land, ctx: fore };
  const shore = (y: number) => Math.max(50, shoreAt(camera, y) - 3);
  paintGrass(foreLand, -10, shore, Math.min(4200, shore(height) * 5));
  paintGrass(foreLand, width - side * 0.8, () => width + 40, side * 1.5, 1.5);

  // --- The network: two streams, from the top left and from the end of the line, open to the top right ---
  const start: Point = { x: camera.x - 4, y: horizon - height * 0.06 };
  /** A point on the fan: u runs along it (0 to 1), v across it (-1 to 1). */
  const fan = (u: number, v: number, t = 0): Point => ({
    x: start.x + (width * 1.04 - start.x) * u,
    y: start.y - height * (0.3 * u ** 1.5 + 0.15 * u ** 3)
      + v * height * (0.012 + 0.31 * u ** 1.2)
      + height * 0.035 * u * Math.sin(u * 6.2 + v * 2.1 + t * 0.18),
  });
  /** The stream across the sky: s runs from the left edge (0) to the right edge (1). */
  const stream = (s: number, v: number, t = 0): Point => {
    const x = lerp(-0.03, 1.04, s) * width;
    const u = clamp((x - start.x) / (width * 1.04 - start.x));
    const waist = height * (0.5 + v * 0.055);
    const left = lerp(height * (0.2 + v * 0.17), waist, smooth(0, 0.58, s));
    const wave = height * 0.022 * Math.sin(s * 7.5 + v * 2.6 + t * 0.16) + height * 0.012 * Math.sin(s * 15 - v * 4 - t * 0.11);
    return { x, y: lerp(left, fan(u, v * 0.92 - 0.06, t).y, smooth(0.5, 0.86, s)) + wave * (1 - u * 0.6) };
  };
  const strands = Array.from({ length: 19 }, (_, i) => (i - 9) / 9);
  const trace = (target: Ctx, at: (k: number) => Point, steps: number) => {
    target.beginPath();
    for (let i = 0; i <= steps; i++) {
      const spot = at(i / steps);
      target.lineTo(spot.x, spot.y);
    }
    target.stroke();
  };
  const count = Math.round(clamp(width / 5.4, 110, 330));
  const nodes: Node[] = Array.from({ length: count }, (_, i) => {
    const across = (random(i + 300) + random(i + 400) - 1) * 1.15;
    const spot = i % 5 < 3 ? fan(0.05 + 0.95 * random(i + 200) ** 0.72, across) : stream(random(i + 200) ** 1.15 * 0.8, across * 1.5);
    return {
      ...spot,
      size: 0.7 + 0.9 * random(i + 800),
      phase: random(i + 900) * TURN,
      hub: random(i + 600) > 0.87,
      color: i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
    };
  });
  const reach = height * 0.17;
  const links: { a: number; b: number; strength: number }[] = [];
  const linked = new Set<number>();
  nodes.forEach((node, a) => {
    nodes
      .map((other, b) => ({ b, distance: Math.hypot(other.x - node.x, other.y - node.y) }))
      .filter(({ b, distance }) => b !== a && distance < reach)
      .sort((one, two) => one.distance - two.distance)
      .slice(0, node.hub ? 7 : 3)
      .forEach(({ b, distance }) => {
        const key = Math.min(a, b) * count + Math.max(a, b);
        if (linked.has(key)) return;
        linked.add(key);
        links.push({ a, b, strength: 1 - distance / reach });
      });
  });

  // --- Forecast curves that rise to the right -----------------------------------------------------------
  const startX = width * 0.62;
  const progress = (x: number) => (x - startX) / (width - startX);
  const forecast = (x: number, t: number, order: number) => {
    const u = progress(x);
    return height * (0.71 - [0.34, 0.21, 0.1][order] * u ** 1.7 - order * 0.01)
      - height * (0.012 + 0.03 * u) * Math.sin(u * (9 + order * 2.1) - t * 0.22 + order * 1.9)
      - height * 0.012 * u * Math.sin(u * 21 + t * 0.13 + order);
  };

  ctx.globalCompositeOperation = p.blend;
  paintBokeh(ctx, width, height, p, dark ? 0.05 : 0.055);
  // Fine dust of light along both streams
  for (let i = 0; i < width / 1.5; i++) {
    const across = (random(i + 1100) + random(i + 1200) - 1) * 1.5;
    const spot = i % 2 ? fan(random(i + 1000), across) : stream(random(i + 1000), across * 1.25);
    ctx.fillStyle = rgba(p.accents[i % 3], (dark ? 0.75 : 0.6) * random(i + 1400) ** 1.5);
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 0.4 + 0.8 * random(i + 1500) ** 2, 0, TURN);
    ctx.fill();
  }
  // Data columns: dotted lines that stand on the forecast
  for (let x = startX + width * 0.06, i = 0; x < width; x += width * 0.0068, i++) {
    const u = progress(x);
    const foot = forecast(x, STILL_TIME, 0) + height * 0.03;
    const tall = height * (0.03 + 0.24 * u * random(i + 1700));
    for (let y = 0; y < tall; y += 4.2) {
      ctx.fillStyle = rgba(p.accents[i % 4 === 0 ? 2 : 0], (dark ? 0.5 : 0.42) * u * (1 - y / tall));
      ctx.fillRect(x, foot - y, 1.3, 2);
    }
    const below = ctx.createLinearGradient(0, foot, 0, foot + height * 0.14);
    below.addColorStop(0, rgba(p.accents[0], (dark ? 0.24 : 0.2) * u));
    below.addColorStop(1, rgba(p.accents[0], 0));
    ctx.fillStyle = below;
    ctx.fillRect(x, foot + height * 0.02 * random(i), 1.2, height * 0.14);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // A trace of film grain keeps the smooth sky free of colour steps
  const [grain, grainCtx] = newCanvas(180, 180);
  const dots = grainCtx.createImageData(180, 180);
  for (let i = 0; i < 180 * 180; i++) {
    const value = random(i + 0.5);
    dots.data.fill(value > 0.5 ? 255 : 0, i * 4, i * 4 + 3);
    dots.data[i * 4 + 3] = Math.abs(value - 0.5) * (dark ? 10 : 10);
  }
  grainCtx.putImageData(dots, 0, 0);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat') as CanvasPattern;
  ctx.fillRect(0, 0, width, height);

  // --- Moving parts ---------------------------------------------------------------------------------------
  const blades = turbines.map((turbine) => makeBlade(turbine.tall * 0.57, paint, turbine.haze, ratio));
  const glints = Array.from({ length: Math.round(width / 16) }, (_, i) => {
    const close = random(i + 1900) ** 1.5;
    const y = horizon + 3 + close * (height - horizon);
    const from = shoreAt(camera, y) + 8;
    return { x: lerp(from, width, random(i + 1950)), y, long: 3 + 22 * close, phase: random(i + 1990) * TURN };
  });
  const across = ctx.createLinearGradient(start.x, 0, width, 0);
  across.addColorStop(0, rgba(p.accents[0], 0));
  across.addColorStop(0.1, rgba(p.accents[0], 0.6));
  across.addColorStop(0.35, rgba(p.accents[1], 0.42));
  across.addColorStop(1, rgba(p.accents[2], 0.32));
  const along = ctx.createLinearGradient(0, 0, width, 0);
  along.addColorStop(0, rgba(p.accents[0], 0.6));
  along.addColorStop(0.3, rgba(p.accents[1], 0.42));
  along.addColorStop(0.62, rgba(p.accents[0], 0.5));
  along.addColorStop(1, rgba(p.accents[2], 0.28));
  const curveInk = p.accents.map((color) => {
    const ink = ctx.createLinearGradient(startX, 0, width, 0);
    ink.addColorStop(0, rgba(color, 0));
    ink.addColorStop(0.45, rgba(color, 0.7));
    ink.addColorStop(1, rgba(color, 0.95));
    return ink;
  });
  const band = ctx.createLinearGradient(startX, 0, width, 0);
  band.addColorStop(0, rgba(p.accents[0], 0));
  band.addColorStop(1, rgba(p.accents[0], dark ? 0.16 : 0.2));

  const draw = (target: Ctx, t: number) => {
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
    target.drawImage(still, 0, 0, width, height);

    target.globalCompositeOperation = p.blend;
    target.strokeStyle = rgba(p.glint);
    target.lineWidth = 1.1;
    for (const { x, y, long, phase } of glints) {
      const shine = Math.sin(t * 1.1 + phase);
      if (shine <= 0) continue;
      target.globalAlpha = shine * (dark ? 0.5 : 0.75);
      target.beginPath();
      target.moveTo(x - long * shine * 0.5, y);
      target.lineTo(x + long * shine * 0.5, y);
      target.stroke();
    }

    // Fine lines of both streams, and energy that runs along them
    target.lineWidth = 0.9;
    strands.forEach((v, i) => {
      target.globalAlpha = (dark ? 0.72 : 0.72) * (1 - 0.55 * Math.abs(v));
      target.strokeStyle = across;
      trace(target, (k) => fan(k, v, t), 40);
      if (i % 3 === 1) return;
      target.strokeStyle = along;
      trace(target, (k) => stream(k, v, t), 64);
    });
    for (let i = 0; i < 24; i++) {
      const u = (t * (i % 2 ? 0.045 : 0.03) + i * 0.618) % 1;
      const v = strands[(i * 7) % 19];
      const spot = i % 2 ? fan(u, v, t) : stream(u, v, t);
      light(target, spot.x, spot.y, i % 2 ? 5 + 6 * u : 9, i % 3, 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
    }

    // Network
    const live = nodes.map((node) => ({
      x: node.x + 5 * Math.sin(t * 0.32 + node.phase),
      y: node.y + 5 * Math.cos(t * 0.27 + node.phase * 1.7),
    }));
    target.lineWidth = 0.8;
    target.strokeStyle = rgba(p.link);
    for (const [low, high] of [[0, 0.4], [0.4, 0.7], [0.7, 1.01]]) {
      target.globalAlpha = p.linkAlpha * (low + 0.3);
      target.beginPath();
      for (const { a, b, strength } of links) {
        if (strength < low || strength >= high) continue;
        target.moveTo(live[a].x, live[a].y);
        target.lineTo(live[b].x, live[b].y);
      }
      target.stroke();
    }
    nodes.forEach((node, i) => {
      const beat = 0.75 + 0.25 * Math.sin(t * 0.9 + node.phase * 3);
      light(target, live[i].x, live[i].y, node.hub ? 17 * beat : node.size * 4.4, node.color, node.hub ? 0.95 : 0.8);
    });
    for (let i = 0; i < 20 && links.length; i++) {
      const trip = t * 0.4 + i * 0.37;
      const v = trip % 1;
      const { a, b } = links[Math.floor(random(i + Math.floor(trip) * 13) * links.length)];
      light(target, lerp(live[a].x, live[b].x, v), lerp(live[a].y, live[b].y, v), 6, i % 3, Math.sin(v * Math.PI));
    }

    // Forecast curves, with a band that grows wider towards the future
    const step = 10;
    const margin = (x: number) => height * 0.055 * progress(x);
    target.globalAlpha = 1;
    target.beginPath();
    for (let x = startX; x <= width + step; x += step) target.lineTo(x, forecast(x, t, 0) - margin(x));
    for (let x = width + step; x >= startX; x -= step) target.lineTo(x, forecast(x, t, 0) + margin(x));
    target.fillStyle = band;
    target.fill();
    for (const order of [2, 1, 0]) {
      target.strokeStyle = curveInk[order];
      for (const [lineWidth, alpha] of [[6, 0.13], [order ? 1.3 : 2, 1]]) {
        target.globalAlpha = alpha;
        target.lineWidth = lineWidth;
        target.beginPath();
        for (let x = startX; x <= width + step; x += step) target.lineTo(x, forecast(x, t, order));
        target.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const x = startX + (width - startX) * (0.3 + 0.13 * i + 0.03 * order);
        light(target, x, forecast(x, t, order), order ? 6 : 9, order, 0.85);
      }
    }

    // What stands in front of the network
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
    target.drawImage(front, 0, 0, width, height);
    turbines.forEach((turbine, i) => {
      paintBeacon(target, turbine, p.accents[2], t + i * 0.9);
      paintRotor(target, turbine, blades[i], paint, t);
    });

    // Energy on the wires, from the viewer to the horizon
    target.globalCompositeOperation = p.blend;
    for (let k = 0; k < 7; k++) {
      for (let i = 0; i < 3; i++) {
        const trip = ((t * 0.2 + i / 3 + k * 0.137) % 1) * RUN - 0.8;
        const segment = Math.floor(trip);
        for (let tail = 0; tail < 6; tail++) {
          const v = trip - segment - tail * 0.014;
          if (v < 0) break;
          const spot = onWire(segment, k, v);
          light(target, spot.x, spot.y, clamp(spot.scale * 1.25, 4, 20) * (1 - tail * 0.12), k % 3, (0.95 - tail * 0.16) * beyond(segment, v));
        }
      }
    }
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
  };
  return { draw };
}
