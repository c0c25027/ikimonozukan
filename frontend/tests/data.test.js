import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { REVEAL_COLORS, SPECIMEN_GUIDE_PINS } from '../src/data/constants.js';
import { RANKS, SAMPLES, SPECIES, SPOTS } from '../src/data/game-data.js';
import { photoUrl, samplePhotos } from '../src/lib/assets.js';

const PUBLIC = new URL('../public/', import.meta.url);
const ids = SPECIES.map((s) => s.speciesId);

test('場所にある植物は、すべて図鑑にあり、どの季節にもヒントがあります', () => {
  for (const spot of SPOTS) {
    assert.deepEqual(spot.species.filter((id) => !ids.includes(id)), [], spot.name);
    assert.deepEqual(Object.keys(spot.seasonHints).sort(), ['autumn', 'spring', 'summer', 'winter']);
  }
});

test('どの植物にも、手がかり3つと、同じ順のお手本の丸、色、見本の画像があります', () => {
  for (const { speciesId, clues, image } of SPECIES) {
    assert.equal(clues.length, 3);
    assert.deepEqual(SPECIMEN_GUIDE_PINS[speciesId].map((p) => p.clueId), clues.map((c) => c.clueId));
    assert.ok(REVEAL_COLORS[speciesId]);
    assert.ok(existsSync(new URL(image, PUBLIC)), image);
  }
});

test('サンプル写真は6種すべてにあり、2枚ともファイルがあります', () => {
  assert.deepEqual(SAMPLES.map((s) => s.speciesId).sort(), [...ids].sort());
  for (const photo of ids.flatMap(samplePhotos)) assert.ok(existsSync(new URL(photoUrl(photo), PUBLIC)), photo);
});

test('最後のランクには、すべての手がかりを見つけると届きます', () => {
  assert.equal(RANKS.at(-1).need, SPECIES.length * 3);
});
