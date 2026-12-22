/**
 * @file 画面とサービスが共通で使う、データの形の定義です(JSDoc)。
 */

/** @typedef {'spring'|'summer'|'autumn'|'winter'} Season */

/**
 * 写真につけた丸(証拠のピン)です。
 * @typedef {Object} Pin
 * @property {string} clueId
 * @property {number} num 手がかりの番号(1〜3)
 * @property {number} x 4:3 の枠の左上からの割合(0〜1)
 * @property {number} y
 * @property {number} photoIndex 何枚目の写真か(0から)
 */

/**
 * 判定の候補1つです。
 * @typedef {Object} JudgmentCandidate
 * @property {string|null} speciesId 図鑑の6種にないときは null
 * @property {string} name
 * @property {string} scientificName
 * @property {number} score 確からしさ(0〜1)
 */

/**
 * 参考判定の結果です。
 * @typedef {Object} Judgment
 * @property {'ai'|'demo'} source ai: 実際の AI の結果 / demo: 体験用に用意した例
 * @property {JudgmentCandidate[]} candidates 確からしい順。植物と認識されなかったときは空
 */

/**
 * 図鑑の記録です。
 * @typedef {Object} FieldEntry
 * @property {string} entryId
 * @property {string} speciesId 「謎のまま残す」を選んだ記録は 'unknown'
 * @property {string[]} photos 縮小した写真(data URL)か、サンプルの印('sample:kunugi-1' など)
 * @property {Pin[]} pins
 * @property {Judgment|null} judgment
 * @property {string} spotId
 * @property {string} capturedAt ISO 8601
 * @property {Season} season
 */

/**
 * 設定です。
 * @typedef {Object} Settings
 * @property {string} nickname
 * @property {boolean} soundEnabled
 * @property {boolean} reducedMotion
 */

export {};
