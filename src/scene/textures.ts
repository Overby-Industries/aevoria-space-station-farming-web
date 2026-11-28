// The station's surfaces, drawn once in the browser after the desktop game's recipes (godot/scripts/greenhouse.gd): deck plating and
// brushed metal. Plain pixel code with a fixed seed, so each looks the same every time and the tests can run it. (The Earth outside
// the window is drawn by the graphics chip: earthBake.ts.)

type Rgb = readonly [number, number, number];
const rgb = (hex: number): Rgb => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function put(pixels: Uint8ClampedArray, i: number, c: Rgb): void {
  pixels[i] = c[0];
  pixels[i + 1] = c[1];
  pixels[i + 2] = c[2];
  pixels[i + 3] = 255;
}

// Deck plating: cells x cells plates a tile, each a slightly different tone with a fine grain, dark seams between them (the desktop
// game's "panel" skin and its colours).
export function deckPixels(size: number, cells = 4, seed = 5): Uint8ClampedArray<ArrayBuffer> {
  const dark = rgb(0x2c2e32);
  const base = rgb(0x4d5157);
  const high = rgb(0x767b81);
  const seam = rgb(0x1c1d20);
  const random = mulberry32(seed);
  const tones = Array.from({ length: cells * cells }, () => random());
  const plate = size / cells;
  const seamW = Math.max(1, Math.round(size / 170));
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const edge = Math.min(x % plate, y % plate, plate - (x % plate), plate - (y % plate));
      const t = tones[Math.floor(y / plate) * cells + Math.floor(x / plate)];
      let c = t < 0.5 ? mix(dark, base, 0.55 + t * 0.9) : mix(base, high, (t - 0.5) * 0.8);
      const grain = (random() - 0.5) * 14;
      c = [c[0] + grain, c[1] + grain, c[2] + grain];
      if (edge < seamW) c = seam;
      else if (edge < seamW * 2) c = mix(c, high, 0.25); // a lit lip beside each seam
      put(pixels, (y * size + x) * 4, c);
    }
  }
  return pixels;
}

// Brushed metal: a grey multiplier for a surface's colour, with faint streaks along x.
export function brushedPixels(size: number, seed = 17): Uint8ClampedArray<ArrayBuffer> {
  const random = mulberry32(seed);
  const rows = Array.from({ length: size }, () => random());
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = clamp01(1 - 0.16 * (0.7 * rows[y] + 0.3 * random())) * 255;
      put(pixels, (y * size + x) * 4, [v, v, v]);
    }
  }
  return pixels;
}
