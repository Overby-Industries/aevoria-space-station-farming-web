// The station's own "What now?" hints: the power budget and the LED brightness.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FarmGame } from '../src/game/farmGame.ts';
import { loadTestRules } from './helpers.ts';

test('lamps over the power budget are the first thing to say', async () => {
  const game = new FarmGame(await loadTestRules(), { seed: 3 });
  game.start();
  game.setLedLevel(1);
  assert.equal(game.getSnapshot().status.lightsOn, true);
  const advice = game.askWhatNow();
  assert.equal(advice.key, 'power');
  assert.match(advice.text, /power budget/);
  game.dispose();
});

test('with the bed full and all well, it suggests turning the LEDs up to 70%', async () => {
  const game = new FarmGame(await loadTestRules(), { seed: 3 });
  game.start();
  for (const [slot, crop] of [[0, 'radish'], [1, 'tomato'], [2, 'lettuce'], [3, 'lettuce']] as const) {
    game.setCrop(crop);
    game.press({ bed: 0, slot });
  }
  assert.equal(game.askWhatNow().key, 'led');
  game.setLedLevel(0.7);
  assert.equal(game.askWhatNow().key, 'status');
  game.dispose();
});
