/**
 * IndexedDB の読み書きをまとめたクラスです。
 *   - entries:  図鑑の記録。主キー entryId
 *   - settings: 設定。主キー key
 */
export class IDBRepository {
  constructor(dbName = 'ikimonozukan', version = 2) {
    this.dbName = dbName;
    this.version = version;
    this.dbPromise = null;
  }

  /**
   * データベースを開きます。2回目からは、開いたものを使い回します。
   * @returns {Promise<IDBDatabase>}
   */
  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, this.version);
      req.onupgradeneeded = () => {
        const db = req.result;
        // 版1は公開前の試作で、記録の形が違うため引き継ぎません
        for (const name of [...db.objectStoreNames]) db.deleteObjectStore(name);
        db.createObjectStore('entries', { keyPath: 'entryId' });
        db.createObjectStore('settings', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    this.dbPromise.catch(() => {
      this.dbPromise = null;
    });
    return this.dbPromise;
  }

  /**
   * 1つの保存先に書き込み、完了を待ちます。
   * @param {string} storeName
   * @param {(store: IDBObjectStore) => void} action
   * @returns {Promise<void>}
   */
  async write(storeName, action) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      action(tx.objectStore(storeName));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  /**
   * 1つの保存先から読み取ります。
   * @param {string} storeName
   * @param {(store: IDBObjectStore) => IDBRequest} query
   * @returns {Promise<any>}
   */
  async read(storeName, query) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const req = query(db.transaction(storeName, 'readonly').objectStore(storeName));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
}
