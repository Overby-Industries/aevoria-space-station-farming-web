import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { keepBest, loadBest } from '../src/game/best.ts';
import { FarmGame } from '../src/game/farmGame.ts';
import { isBetter, MISSION, missionDone, missionStars } from '../src/game/mission.ts';
import type { MissionResult } from '../src/game/mission.ts';
import { slotState } from '../src/game/slotState.ts';
import { SLOTS_PER_BED } from '../src/game/station.ts';
import { SPECIES_KEYS } from '../src/rules/types.ts';
import type { SpeciesKey } from '../src/rules/types.ts';
import { loadTestRules } from './helpers.ts';

const none = Object.fromEntries(SPECIES_KEYS.map((key) => [key, 0])) as Record<SpeciesKey, number>; // nothing harvested of any crop

// a player who looks every six game hours, does what each button says, and plants what the mission still needs
function playMission(game: FarmGame, everyHours = 6): void {
  const rounds = (24 * 200) / everyHours;
  for (let turn = 0; turn < rounds && game.getSnapshot().mission.phase === 'playing'; turn++) {
    for (let slot = 0; slot < SLOTS_PER_BED && game.getSnapshot().mission.phase === 'playing'; slot++) {
      const kind = slotState(game.bay, 0, slot).kind;
      if (kind === 'growing') continue;
      if (kind === 'sow') {
        const harvested = game.bay.status().harvestedBySpecies;
        const growing = (crop: SpeciesKey) => game.getSnapshot().slots.filter((v) => v.plant?.species === crop).length;
        game.setCrop(!harvested.tomato && growing('tomato') < 2 ? 'tomato' : !harvested.radish && growing('radish') < 2 ? 'radish' : 'lettuce');
      }
      game.press({ bed: 0, slot });
      if (kind === 'harvest' || kind === 'clear') slot--; // the slot is empty now: sow it
    }
    // the frames of a few game hours (the game takes at most a few hours per frame)
    for (let hours = 0; hours < everyHours; hours += 4) game.tick(1);
    game.publish();
  }
}

async function playRound(seed: number, ledLevel: number | null, everyHours = 6) {
  const game = new FarmGame(await loadTestRules(), { seed });
  game.start();
  if (ledLevel !== null) game.setLedLevel(ledLevel);
  playMission(game, everyHours);
  return game;
}

test('a round opens with the briefing, and time waits for the player to start', async () => {
  const game = new FarmGame(await loadTestRules(), { seed: 2 });
  assert.equal(game.getSnapshot().mission.phase, 'briefing');
  game.tick(1);
  game.publish();
  assert.equal(game.getSnapshot().status.clockH, 6);
  game.start();
  game.tick(0.5);
  game.publish();
  assert.ok(game.getSnapshot().status.clockH > 6);
  game.dispose();
});

test('the front row starts with lettuce; the back row is the player’s to sow', async () => {
  const game = new FarmGame(await loadTestRules(), { seed: 2 });
  assert.deepEqual(game.getSnapshot().slots.map((v) => v.plant?.species ?? '-'), ['-', '-', '-', '-', 'lettuce', 'lettuce', 'lettuce', 'lettuce']);
  game.dispose();
});

test('the mission needs lettuce, radish and tomato and enough food; potatoes only add weight', () => {
  assert.equal(missionDone({ ...none, lettuce: 1, radish: 0.1, potato: 5 }, 6.1), false);
  assert.equal(missionDone({ ...none, lettuce: 1, radish: 0.1, tomato: 0.5 }, 1.6), false);
  assert.equal(missionDone({ ...none, lettuce: 1, radish: 0.1, tomato: 0.9 }, MISSION.foodKg), true);
});

test('stars: finishing, losing nothing, and finishing in time', () => {
  assert.equal(missionStars(MISSION.starDay + 1, 3), 1);
  assert.equal(missionStars(MISSION.starDay + 1, 0), 2);
  assert.equal(missionStars(MISSION.starDay, 3), 2);
  assert.equal(missionStars(MISSION.starDay, 0), 3);
});

test('a careful player at the starting brightness wins, too late for the third star', async () => {
  const game = await playRound(5, null);
  const { mission } = game.getSnapshot();
  assert.equal(mission.phase, 'won');
  assert.equal(mission.result!.plantsLost, 0);
  assert.equal(mission.result!.stars, 2, JSON.stringify(mission.result));
  assert.ok(mission.result!.days > MISSION.starDay && mission.result!.days < 140, JSON.stringify(mission.result));
  game.dispose();
});

test('with the LEDs at 70% a careful player wins three stars; time stops on the result, and play can go on or start again', async () => {
  const game = await playRound(5, 0.7);
  const { mission } = game.getSnapshot();
  assert.equal(mission.phase, 'won');
  assert.equal(mission.result!.plantsLost, 0);
  assert.equal(mission.result!.stars, 3, JSON.stringify(mission.result));
  assert.ok(mission.result!.foodKg >= MISSION.foodKg);
  assert.ok(mission.result!.days > 90 && mission.result!.days <= MISSION.starDay);

  const day = game.getSnapshot().status.day;
  game.tick(1);
  game.publish();
  assert.equal(game.getSnapshot().status.day, day); // the result is showing

  game.keepGrowing();
  assert.equal(game.getSnapshot().mission.phase, 'free');

  game.restart(11);
  const fresh = game.getSnapshot();
  assert.equal(fresh.mission.phase, 'playing');
  assert.equal(fresh.status.day, 1);
  assert.equal(fresh.status.harvestedKg, 0);
  assert.equal(fresh.beds[0].lightLevel, 0.6); // a new bed starts at the usual brightness
  assert.equal(fresh.mission.result, null);
  assert.equal(fresh.slots.filter((v) => v.plant).length, 4);
  game.dispose();
});

test('players who look only every two or three days still win in time with the LEDs at 70%', async () => {
  for (const [seed, everyHours] of [[9, 48], [4, 72]]) {
    const game = await playRound(seed, 0.7, everyHours);
    const { mission } = game.getSnapshot();
    assert.equal(mission.phase, 'won', `every ${everyHours} h`);
    assert.ok(mission.result!.days <= MISSION.starDay, `every ${everyHours} h: ${JSON.stringify(mission.result)}`);
    game.dispose();
  }
});

const storage = new Map<string, string>();
const fakeStorage = { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) };
afterEach(() => {
  storage.clear();
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

test('the best round is kept: more stars first, then fewer days', () => {
  Object.assign(globalThis, { localStorage: fakeStorage });
  const result = (stars: number, days: number): MissionResult => ({ stars, days, foodKg: 2.1, plantsLost: 0 });
  assert.equal(loadBest(), null);
  assert.deepEqual(keepBest(result(2, 128)), result(2, 128));
  assert.deepEqual(keepBest(result(1, 110)), result(2, 128));
  assert.deepEqual(keepBest(result(3, 118)), result(3, 118));
  assert.deepEqual(keepBest(result(3, 119)), result(3, 118));
  assert.ok(isBetter(result(3, 105), result(3, 118)));
});

test('without storage the game still works', () => {
  assert.equal(loadBest(), null);
  assert.doesNotThrow(() => keepBest({ stars: 1, days: 200, foodKg: 2, plantsLost: 2 }));
});
