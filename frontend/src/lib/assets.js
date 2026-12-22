/** 公開先のルートです。GitHub Pages のように、下の階層に置いても動きます。 */
const BASE = import.meta.env?.BASE_URL ?? './';

/** サンプル写真を表す印の先頭です。記録には、画像の代わりにこの印を保存します。 */
const SAMPLE_PREFIX = 'sample:';

/**
 * public/ にある画像の URL を返します。
 * @param {string} path
 * @returns {string}
 */
export const assetUrl = (path) => BASE + path;

/**
 * サンプル写真2枚の印を返します。
 * @param {string} speciesId
 * @returns {string[]}
 */
export const samplePhotos = (speciesId) => [1, 2].map((n) => `${SAMPLE_PREFIX}${speciesId}-${n}`);

/**
 * サンプル写真なら、写っている植物の speciesId を返します。
 * @param {string} photo
 * @returns {string|null}
 */
export const sampleSpeciesId = (photo) =>
  photo.startsWith(SAMPLE_PREFIX) ? photo.slice(SAMPLE_PREFIX.length).split('-')[0] : null;

/**
 * 記録の写真を、画像の URL にします。
 * @param {string} photo data URL か、サンプルの印
 * @returns {string}
 */
export const photoUrl = (photo) =>
  photo.startsWith(SAMPLE_PREFIX) ? assetUrl(`samples/${photo.slice(SAMPLE_PREFIX.length)}.webp`) : photo;
