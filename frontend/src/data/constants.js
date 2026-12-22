
/** 季節です。 */
export const SEASONS = [
  { id: 'spring', label: '春', ruby: 'はる' },
  { id: 'summer', label: '夏', ruby: 'なつ' },
  { id: 'autumn', label: '秋', ruby: 'あき' },
  { id: 'winter', label: '冬', ruby: 'ふゆ' },
];

/** 正体があらわれる演出で、かげを満たす色です(植物ごと)。 */
export const REVEAL_COLORS = {
  konara: { fill: '#3c6e37', accent: '#7c5c38' },
  kunugi: { fill: '#355f2e', accent: '#6d4c2f' },
  mizunara: { fill: '#2f6537', accent: '#567844' },
  yamayuri: { fill: '#d6c87a', accent: '#8e6b28' },
  higanbana: { fill: '#b53445', accent: '#7d202e' },
  hinoki: { fill: '#23593a', accent: '#4a6b52' },
};

/** お手本の絵につける丸です。x・y は左上からの割合、w・h は絵の幅・高さに対する割合(%)です。 */
export const SPECIMEN_GUIDE_PINS = {
  konara: [
    { clueId: 'konara-1', num: 1, x: 0.70, y: 0.28, w: 28, h: 26 },
    { clueId: 'konara-2', num: 2, x: 0.50, y: 0.51, w: 20, h: 20 },
    { clueId: 'konara-3', num: 3, x: 0.58, y: 0.67, w: 22, h: 24 },
  ],
  kunugi: [
    { clueId: 'kunugi-1', num: 1, x: 0.34, y: 0.32, w: 28, h: 24 },
    { clueId: 'kunugi-2', num: 2, x: 0.67, y: 0.57, w: 24, h: 24 },
    { clueId: 'kunugi-3', num: 3, x: 0.48, y: 0.73, w: 28, h: 26 },
  ],
  mizunara: [
    { clueId: 'mizunara-1', num: 1, x: 0.27, y: 0.42, w: 28, h: 28 },
    { clueId: 'mizunara-2', num: 2, x: 0.51, y: 0.55, w: 20, h: 20 },
    { clueId: 'mizunara-3', num: 3, x: 0.50, y: 0.35, w: 32, h: 26 },
  ],
  yamayuri: [
    { clueId: 'yamayuri-1', num: 1, x: 0.45, y: 0.50, w: 42, h: 36 },
    { clueId: 'yamayuri-2', num: 2, x: 0.62, y: 0.41, w: 24, h: 22 },
    { clueId: 'yamayuri-3', num: 3, x: 0.48, y: 0.60, w: 24, h: 22 },
  ],
  higanbana: [
    { clueId: 'higanbana-1', num: 1, x: 0.50, y: 0.44, w: 36, h: 28 },
    { clueId: 'higanbana-2', num: 2, x: 0.74, y: 0.36, w: 28, h: 26 },
    { clueId: 'higanbana-3', num: 3, x: 0.50, y: 0.73, w: 20, h: 28 },
  ],
  hinoki: [
    { clueId: 'hinoki-1', num: 1, x: 0.30, y: 0.52, w: 26, h: 28 },
    { clueId: 'hinoki-2', num: 2, x: 0.75, y: 0.54, w: 26, h: 28 },
    { clueId: 'hinoki-3', num: 3, x: 0.50, y: 0.76, w: 26, h: 20 },
  ],
};
