// Where things stand in the station's hydroponics bay, in metres, +y up and the window toward -z: the desktop game's numbers
// (aevoria-space-station-farming, godot/scripts/greenhouse.gd, and the planter in src/farm_shape_builder.cpp), so the two look alike.

import type { Vec3 } from './plants/meshBuilder.ts';

export const ROOM_HALF_W = 4; // the side walls
export const ROOM_H = 3.2;
export const BACK_Z = -3.8; // the back wall, with the window
export const WINDOW = { left: -2.2, right: 2.2, bottom: 0.9, top: 2.7 } as const;
export const LIGHT_HEIGHT = 1.55; // the LED bar above its bed
export const ROOM_TOP = 3.35; // the hanger wires end here
export const BENCH_Z = [-1.05, 0.55] as const;

// Earth outside the window: low and large, so only its limb shows across the window
export const EARTH_POS: Vec3 = [-4, -23, -42];
export const EARTH_RADIUS = 22;

// the desktop game's four beds, back to front
export const BED_CENTERS: readonly Vec3[] = [
  [-0.78, 0.8, -1.05],
  [0.78, 0.8, -1.05],
  [-0.78, 0.8, 0.55],
  [0.78, 0.8, 0.55],
];

// With one bed (this edition) it stands in the middle of the front bench.
export function bedPosition(bed: number, beds: number): Vec3 {
  return beds === 1 ? [0, 0.8, 0.55] : BED_CENTERS[bed];
}

const SOIL_Y = 0.17;
const COLS = [-0.4275, -0.1425, 0.1425, 0.4275];
const ROWS = [-0.135, 0.135];

// Where each of a bed's eight slots is, from the bed's position: row by row, as the rules number them (slot = row * 4 + col).
export const SLOT_OFFSETS: readonly Vec3[] = ROWS.flatMap((z) => COLS.map((x): Vec3 => [x, SOIL_Y, z]));

export function slotPosition(bed: Vec3, slot: number): Vec3 {
  const o = SLOT_OFFSETS[slot];
  return [bed[0] + o[0], bed[1] + o[1], bed[2] + o[2]];
}
