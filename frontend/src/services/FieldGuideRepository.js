import { IDBRepository } from './IDBRepository.js';

const SETTINGS_KEY = 'settings';

/**
 * 図鑑の記録と設定を保存するリポジトリです。保存先は、このブラウザの中だけです。
 */
export class FieldGuideRepository {
  constructor(idb = new IDBRepository()) {
    this.idb = idb;
  }

  /**
   * 記録を、新しい順に返します。
   * @returns {Promise<import('../domain/types.js').FieldEntry[]>}
   */
  async listEntries() {
    const entries = await this.idb.read('entries', (store) => store.getAll());
    return entries.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
  }

  /** @param {import('../domain/types.js').FieldEntry} entry 同じ entryId の記録は置き換えます */
  saveEntry(entry) {
    return this.idb.write('entries', (store) => store.put(entry));
  }

  /** @param {string} entryId */
  deleteEntry(entryId) {
    return this.idb.write('entries', (store) => store.delete(entryId));
  }

  /** @returns {Promise<Partial<import('../domain/types.js').Settings>>} 保存していないときは空 */
  async loadSettings() {
    const { key, ...settings } = (await this.idb.read('settings', (store) => store.get(SETTINGS_KEY))) ?? {};
    return settings;
  }

  /** @param {import('../domain/types.js').Settings} settings */
  saveSettings(settings) {
    return this.idb.write('settings', (store) => store.put({ key: SETTINGS_KEY, ...settings }));
  }

  /** 記録をすべて消します。設定は、ニックネームだけを消します。 */
  async clearAll() {
    await this.idb.write('entries', (store) => store.clear());
    await this.saveSettings({ ...(await this.loadSettings()), nickname: '' });
  }
}

export const fieldGuideRepository = new FieldGuideRepository();
