import type { FarmRules, RulesBay, SettingKey } from '../rules/types.ts';

// One bed of the station's hydroponics bay, set up the way the desktop game sets up its bay (aevoria-space-station-farming,
// godot/scripts/greenhouse.gd, make_bay): no sunlight, so the LEDs do the growing (06:00 to 22:00, inside a power budget); a water
// tank that gets back 90% of what the plants breathe out, with nothing to top it up; and a stock of nutrients. This edition has one of
// the desktop bay's four beds, so it gets a quarter of its power and supplies. DESIGN VALUES, like all the numbers in the rules.
export const LED_W_PER_BED = 160; // a bed's LEDs at full brightness

export const STATION_SETTINGS: ReadonlyArray<readonly [SettingKey, number]> = [
  ['led_w_per_bed', LED_W_PER_BED],
  ['power_budget_w', 120],
  ['tank_capacity_l', 50],
  ['tank_l', 30],
  ['nutrient_stock', 5],
];

export const BED_ROWS = 2;
export const BED_COLS = 4;
export const SLOTS_PER_BED = BED_ROWS * BED_COLS;
export const BED_AREA_M2 = 0.72;
export const LED_LEVEL = 0.6; // where the desktop game's LED slider starts

// the brightest the beds' LEDs can run inside the power budget: asked for more, the rules dim them to this
export function ledCap(powerBudgetW: number, beds: number): number {
  return Math.min(1, powerBudgetW / (LED_W_PER_BED * beds));
}

export function makeStationBay(rules: FarmRules, seed: number, beds: number): RulesBay {
  const bay = new rules.Bay(seed);
  for (let i = 0; i < beds; i++) bay.addBed(BED_ROWS, BED_COLS, BED_AREA_M2);
  for (const [key, value] of STATION_SETTINGS) {
    if (!bay.setSetting(key, value)) throw new Error(`the rules do not know the setting ${key}`);
  }
  for (let i = 0; i < beds; i++) bay.setBedLightLevel(i, LED_LEVEL);
  return bay;
}
