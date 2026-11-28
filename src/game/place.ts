// What differs between the two farming sims, for the code they share: advisor.ts and training.ts are the same files in both.
import type { BedInfo, Status } from '../rules/types.ts';
import { MISSION } from './mission.ts';

export { SLOTS_PER_BED } from './station.ts';

export const PLACE = {
  medium: 'growing medium',
  reservoir: 'water tank',
  day: 'day',
  days: 'days',
  welcome: 'Welcome aboard',
  mission: `grow lettuce, radish and tomato, and ${MISSION.foodKg} kg of food in all, as fresh food for the station's crew`,
} as const;

export interface Note {
  key: string;
  text: string;
}

// hints only this place has, for "What now?": the urgent ones come early, the tips when nothing else needs doing
export function placeNotes(status: Status, beds: BedInfo[], playing: boolean): { urgent: Note[]; tips: Note[] } {
  const urgent: Note[] = [];
  const tips: Note[] = [];
  if (status.lightsOn && status.powerDemandW > status.powerBudgetW * 1.001) {
    urgent.push({ key: 'power', text: 'The lamps ask for more than the power budget, so they are dimmed. Turn LED brightness down to save power.' });
  }
  if (playing && beds.some((bed) => bed.lightLevel < 0.7)) {
    tips.push({ key: 'led', text: 'There is no sunlight up here: turning LED brightness up to 70% makes the bed grow faster.' });
  }
  return { urgent, tips };
}
