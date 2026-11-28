import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bedPosition, BED_CENTERS, SLOT_OFFSETS } from '../src/scene/layout.ts';
import { brushedPixels, deckPixels } from '../src/scene/textures.ts';

// the JSON part of a binary glTF file
function gltf(path: string): { nodes: { name?: string; translation?: number[] }[]; materials: { name: string }[] } {
  const data = readFileSync(new URL(path, import.meta.url));
  return JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString('utf8'));
}

test('the slots sit where the planter model marks them', () => {
  const { nodes } = gltf('../public/models/planter_tray.glb');
  SLOT_OFFSETS.forEach((offset, slot) => {
    const marker = nodes.find((n) => n.name === `Slot_${slot}`)!;
    offset.forEach((value, k) => assert.ok(Math.abs(value - marker.translation![k]) < 1e-6, `slot ${slot} axis ${k}`));
  });
});

test('the grow light has the material the lamps switch', () => {
  assert.ok(gltf('../public/models/grow_light.glb').materials.some((m) => m.name === 'LED_Emissive'));
});

test('one bed stands in the middle of the front bench; four stand where the desktop game puts them', () => {
  assert.deepEqual(bedPosition(0, 1), [0, 0.8, 0.55]);
  assert.deepEqual(bedPosition(3, 4), BED_CENTERS[3]);
});

test('the surfaces are the same every time, and opaque', () => {
  for (const make of [() => deckPixels(64), () => brushedPixels(64)]) {
    const a = make();
    assert.deepEqual(a, make());
    for (let i = 3; i < a.length; i += 4) assert.equal(a[i], 255);
  }
});
