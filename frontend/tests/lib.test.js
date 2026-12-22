import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitSize } from '../src/lib/photo.js';
import {
  getCurrentSeason,
  getRankInfo,
  getSpeciesStatus,
  getSpotProgress,
  photosWithPins,
  UNKNOWN,
} from '../src/lib/rules.js';

let count = 0;
/** 番号の手がかりに丸をつけた記録を作ります。 */
const entry = (speciesId, numbers, change = {}) => ({
  entryId: `e${(count += 1)}`,
  speciesId,
  photos: ['a', 'b'],
  pins: numbers.map((num) => ({ clueId: `${speciesId}-${num}`, num, x: 0.5, y: 0.5, photoIndex: 0 })),
  judgment: null,
  spotId: 'spot-01',
  capturedAt: '2026-10-01T00:00:00.000Z',
  season: 'autumn',
  ...change,
});

test('季節は月で決まります(境目の月)', () => {
  const season = (month) => getCurrentSeason(new Date(2026, month - 1, 1));
  assert.deepEqual(
    [2, 3, 5, 6, 8, 9, 11, 12].map(season),
    ['winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter'],
  );
});

test('写真は長い辺を上限に収め、小さいものは拡大しません', () => {
  assert.deepEqual(fitSize(4000, 3000, 1280), { width: 1280, height: 960 });
  assert.deepEqual(fitSize(3000, 4000, 1280), { width: 960, height: 1280 });
  assert.deepEqual(fitSize(300, 200, 1280), { width: 300, height: 200 });
  assert.deepEqual(fitSize(10000, 1, 1280), { width: 1280, height: 1 });
});

test('最初の1種で3つ見つけるとランク2になり、同じ手がかりは二重に数えません', () => {
  const first = entry('kunugi', [1, 2, 3]);
  assert.equal(getRankInfo([]).currentRank.level, 1);
  assert.equal(getRankInfo([first]).currentRank.level, 2);
  assert.equal(getRankInfo([first, entry('kunugi', [1, 2])]).verifiedCount, 3);
});

test('謎の標本の丸は、ランクに数えません', () => {
  const unknown = { ...entry('kunugi', [1, 2, 3]), speciesId: UNKNOWN };
  assert.equal(getRankInfo([unknown]).verifiedCount, 0);
  assert.equal(getSpeciesStatus('kunugi', [unknown]).state, 'shadow');
});

test('カードの状態は、影・発見・手がかり・標本完成の順に進み、季節が重なります', () => {
  const state = (...entries) => getSpeciesStatus('konara', entries).state;
  assert.equal(state(), 'shadow');
  assert.equal(state(entry('konara', [])), 'discovered');
  assert.equal(state(entry('konara', [2])), 'clues');
  assert.equal(state(entry('konara', [1, 2]), entry('konara', [3])), 'complete');
  const seasons = getSpeciesStatus('konara', [entry('konara', []), entry('konara', [], { season: 'spring' })]).seasons;
  assert.deepEqual(seasons.sort(), ['autumn', 'spring']);
});

test('場所のもやは、その場所の植物を見つけると晴れます', () => {
  const spot = { spotId: 'spot-01', species: ['konara', 'kunugi'] };
  assert.equal(getSpotProgress(spot, []).hasAnyDiscovery, false);
  assert.deepEqual(getSpotProgress(spot, [entry('konara', [])]), {
    discoveredCount: 1,
    totalCount: 2,
    hasAnyDiscovery: true,
  });
});

test('丸は、つけた写真とだけ組になります', () => {
  const onSecond = entry('konara', [1]);
  onSecond.pins[0].photoIndex = 1;
  assert.deepEqual(photosWithPins(onSecond).map((p) => [p.photo, p.pins.length]), [['b', 1]]);
  assert.deepEqual(photosWithPins(entry('konara', [])).map((p) => p.photo), ['a']);
});
