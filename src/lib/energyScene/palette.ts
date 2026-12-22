import type { Rgb, Theme } from './tools';

export interface Palette {
  /** Sky colours from the top (0) to the horizon (1). */
  sky: ReadonlyArray<readonly [stop: number, color: Rgb]>;
  sun: Rgb;
  sunAlpha: number;
  cloudLit: Rgb;
  cloudShade: Rgb;
  cloudEdge: Rgb;
  cloudAlpha: number;
  ridges: readonly Rgb[];
  haze: Rgb;
  city: Rgb;
  window: Rgb;
  windowAlpha: number;
  landFar: Rgb;
  landNear: Rgb;
  leaf: Rgb;
  leafLit: Rgb;
  water: Rgb;
  waterAlpha: number;
  glint: Rgb;
  steelDark: Rgb;
  steel: Rgb;
  steelLit: Rgb;
  paint: Rgb;
  paintShade: Rgb;
  stripe: Rgb;
  wire: Rgb;
  accents: readonly Rgb[];
  link: Rgb;
  linkAlpha: number;
  glow: number;
  blend: GlobalCompositeOperation;
}

export const PALETTES: Record<Theme, Palette> = {
  light: {
    sky: [[0, [150, 188, 248]], [0.35, [184, 211, 253]], [0.72, [221, 232, 255]], [1, [247, 240, 255]]],
    sun: [255, 255, 255], sunAlpha: 0.9,
    cloudLit: [255, 255, 255], cloudShade: [158, 179, 233], cloudEdge: [226, 216, 252], cloudAlpha: 0.94,
    ridges: [[196, 207, 246], [172, 188, 238], [140, 160, 222]],
    haze: [206, 216, 249], city: [150, 166, 224], window: [255, 255, 255], windowAlpha: 0.55,
    landFar: [168, 190, 228], landNear: [92, 122, 178], leaf: [62, 86, 150], leafLit: [126, 156, 208],
    water: [120, 158, 226], waterAlpha: 0.42, glint: [255, 255, 255],
    steelDark: [46, 54, 104], steel: [82, 94, 152], steelLit: [176, 190, 232],
    paint: [250, 251, 255], paintShade: [126, 142, 200], stripe: [79, 70, 229],
    wire: [64, 88, 178],
    accents: [[14, 150, 233], [79, 70, 229], [139, 92, 246]],
    link: [67, 88, 214], linkAlpha: 0.46, glow: 0.85, blend: 'source-over',
  },
  dark: {
    sky: [[0, [4, 9, 32]], [0.35, [8, 24, 72]], [0.66, [20, 48, 126]], [0.86, [72, 70, 168]], [1, [168, 112, 204]]],
    sun: [214, 170, 240], sunAlpha: 0.62,
    cloudLit: [52, 84, 176], cloudShade: [9, 15, 48], cloudEdge: [214, 146, 226], cloudAlpha: 0.84,
    ridges: [[46, 50, 118], [27, 34, 88], [13, 19, 54]],
    haze: [70, 76, 156], city: [15, 20, 58], window: [196, 222, 255], windowAlpha: 0.9,
    landFar: [21, 30, 74], landNear: [5, 9, 25], leaf: [4, 8, 24], leafLit: [36, 58, 120],
    water: [9, 18, 54], waterAlpha: 0.5, glint: [176, 206, 255],
    steelDark: [5, 9, 26], steel: [15, 23, 56], steelLit: [112, 160, 238],
    paint: [214, 226, 255], paintShade: [44, 60, 128], stripe: [120, 110, 255],
    wire: [110, 196, 255],
    accents: [[56, 200, 255], [120, 150, 255], [178, 140, 255]],
    link: [120, 186, 255], linkAlpha: 0.44, glow: 1, blend: 'lighter',
  },
};
