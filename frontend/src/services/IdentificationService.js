/**
 * 判定の失敗を表します。message は、そのまま画面に出せる文です。
 */
export class IdentificationError extends Error {
  /**
   * @param {string} message
   * @param {{ retriable?: boolean }} [options] retriable: もう一度試すと成功する見込みがあるか
   */
  constructor(message, { retriable = false } = {}) {
    super(message);
    this.name = 'IdentificationError';
    this.retriable = retriable;
  }
}

/**
 * 参考判定のサービスです。判定の方法(provider)を差し替えて使います。
 *   - AiProvider:   バックエンド経由で、実際の AI が判定します(完全版)
 *   - DemoProvider: サンプル写真にだけ、体験用に用意した例を返します(静的サイト版)
 */
export class IdentificationService {
  /**
   * @param {{ usesNetwork: boolean, canJudge(photos: string[]): boolean,
   *           judge(photos: string[]): Promise<import('../domain/types.js').Judgment> }} provider
   */
  constructor(provider) {
    this.provider = provider;
  }

  /** @returns {boolean} 判定のときに、写真をブラウザの外に送るか */
  get usesNetwork() {
    return this.provider.usesNetwork;
  }

  /**
   * この写真を判定できるかを返します。できないときは、判定なしで本人が決めます。
   * @param {string[]} photos
   * @returns {boolean}
   */
  canJudge(photos) {
    return photos.length > 0 && this.provider.canJudge(photos);
  }

  /**
   * @param {string[]} photos
   * @returns {Promise<import('../domain/types.js').Judgment>}
   * @throws {IdentificationError}
   */
  async judge(photos) {
    if (!this.canJudge(photos)) throw new IdentificationError('この写真は判定できません');
    return this.provider.judge(photos);
  }
}
