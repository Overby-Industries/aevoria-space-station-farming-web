// The goal of a round: fresh food for the station's crew. Harvest lettuce, radish and tomato (potatoes are slow, so they only count
// toward the weight) and enough food in all. Tuned by playing the real rules with scripted players: at the starting LED brightness
// (60%) a careful one wins around day 128; at 70%, players who look every one to three days win between day 109 and 118. Three stars
// need no plant lost and day 120, so the third is earned by turning up the LEDs.

import type { SpeciesKey } from '../rules/types.ts';

export const MISSION = {
  crops: ['lettuce', 'radish', 'tomato'] as readonly SpeciesKey[],
  foodKg: 2,
  starDay: 120,
} as const;

export interface MissionResult {
  days: number; // the station day the goal was reached on
  foodKg: number;
  plantsLost: number;
  stars: number; // 1 to 3
}

export function cropsHarvested(harvestedBySpecies: Record<SpeciesKey, number>): number {
  return MISSION.crops.filter((crop) => harvestedBySpecies[crop] > 0).length;
}

export function missionDone(harvestedBySpecies: Record<SpeciesKey, number>, foodKg: number): boolean {
  return cropsHarvested(harvestedBySpecies) === MISSION.crops.length && foodKg >= MISSION.foodKg;
}

export function missionStars(days: number, plantsLost: number): number {
  return 1 + (plantsLost === 0 ? 1 : 0) + (days <= MISSION.starDay ? 1 : 0);
}

// more stars beat fewer; with the same stars, fewer days win
export function isBetter(result: MissionResult, than: MissionResult | null): boolean {
  return !than || result.stars > than.stars || (result.stars === than.stars && result.days < than.days);
}
