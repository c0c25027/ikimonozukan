import { SPECIES } from '../../data/game-data.js';
import { sampleSpeciesId } from '../../lib/assets.js';

/**
 * サンプル写真ごとの、体験用の例です。実際の AI の出力ではなく、画面の流れを試すために決めた値です。
 * @type {Record<string, Array<[string, number]>>}
 */
const EXAMPLES = {
  kunugi: [['kunugi', 0.78], ['konara', 0.13], ['mizunara', 0.05]],
  konara: [['konara', 0.71], ['mizunara', 0.18], ['kunugi', 0.07]],
  mizunara: [['mizunara', 0.69], ['konara', 0.21], ['kunugi', 0.06]],
  yamayuri: [['yamayuri', 0.87], ['higanbana', 0.04], ['konara', 0.02]],
  higanbana: [['higanbana', 0.91], ['yamayuri', 0.03], ['konara', 0.01]],
  hinoki: [['hinoki', 0.74], ['konara', 0.03], ['mizunara', 0.02]],
};

/**
 * 静的サイト版の provider です。AI は動かしません。
 * サンプル写真には用意した例を返し、本人の写真は判定しません(見せかけの結果を出さないためです)。
 */
export class DemoProvider {
  usesNetwork = false;

  /** @param {string[]} photos */
  canJudge(photos) {
    return photos.every((photo) => sampleSpeciesId(photo) === sampleSpeciesId(photos[0])) && sampleSpeciesId(photos[0]) in EXAMPLES;
  }

  /**
   * @param {string[]} photos
   * @returns {Promise<import('../../domain/types.js').Judgment>}
   */
  async judge(photos) {
    const candidates = EXAMPLES[sampleSpeciesId(photos[0])].map(([speciesId, score]) => {
      const { name, scientificName } = SPECIES.find((s) => s.speciesId === speciesId);
      return { speciesId, name, scientificName, score };
    });
    return { source: 'demo', candidates };
  }
}
