import { SPECIES } from '../../data/game-data.js';
import { photoUrl } from '../../lib/assets.js';
import { toJpegBlob } from '../../lib/photo.js';
import { IdentificationError } from '../IdentificationService.js';

/** バックエンドが返す失敗の識別子と、画面に出す文です。 */
const MESSAGES = {
  not_configured: 'AIの設定がまだです。大人の人に見せてください（PLANTNET_API_KEY が未設定です）',
  auth: 'AIの設定に間違いがあります。大人の人に見せてください（API キーと、許可した IP アドレスを確かめてください）',
  quota: '今日AIに聞ける回数を使い切りました',
  too_large: '写真が大きすぎます',
  unsupported: 'この写真は使えません。別の写真を選んでください',
  timeout: 'AIの返事が遅れています。少し待ってから試してください',
};
const FALLBACK_MESSAGE = 'AIにつながりませんでした。電波を確かめてください';
const TOP = 3;

/**
 * バックエンド(/api/identify)経由で、AI に判定してもらう provider です。
 * API キーはバックエンドだけが持ち、ブラウザには渡しません。
 */
export class AiProvider {
  usesNetwork = true;

  /**
   * @param {string} endpoint
   * @param {{ fetchFn?: typeof fetch, toBlob?: (photo: string) => Promise<Blob> }} [deps] テストで差し替えるための部品
   */
  constructor(endpoint, { fetchFn = (...args) => fetch(...args), toBlob = (photo) => toJpegBlob(photoUrl(photo)) } = {}) {
    this.endpoint = endpoint;
    this.fetchFn = fetchFn;
    this.toBlob = toBlob;
  }

  canJudge() {
    return true;
  }

  /**
   * 同じ植物を写した写真を、まとめて送ります。
   * @param {string[]} photos
   * @returns {Promise<import('../../domain/types.js').Judgment>} 植物と認識されなかったときは、候補が空
   * @throws {IdentificationError}
   */
  async judge(photos) {
    let response;
    let result;
    try {
      const body = new FormData();
      for (const [index, photo] of photos.entries()) {
        body.append('images', await this.toBlob(photo), `photo-${index + 1}.jpg`);
      }
      response = await this.fetchFn(this.endpoint, { method: 'POST', body });
      result = await response.json();
    } catch {
      throw new IdentificationError(FALLBACK_MESSAGE, { retriable: true });
    }
    if (!response.ok) {
      throw new IdentificationError(MESSAGES[result.error] ?? FALLBACK_MESSAGE, {
        retriable: Boolean(result.retriable),
      });
    }
    return { source: 'ai', candidates: result.candidates.slice(0, TOP).map(toCandidate) };
  }
}

/**
 * AI の候補を、図鑑の6種と学名で結び付けます。6種にない植物は、speciesId を null にします。
 * @param {{ scientificName: string, commonName: string, score: number }} candidate
 * @returns {import('../../domain/types.js').JudgmentCandidate}
 */
function toCandidate({ scientificName, commonName, score }) {
  const known = SPECIES.find((s) => s.scientificName === scientificName);
  return {
    speciesId: known?.speciesId ?? null,
    name: known?.name ?? (commonName || scientificName),
    scientificName,
    score,
  };
}
