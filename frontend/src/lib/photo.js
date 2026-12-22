/** 保存する写真の、長いほうの辺の上限(px)です。 */
export const MAX_EDGE = 1280;

/**
 * 長いほうの辺が上限に収まる大きさを求めます。小さい写真は拡大しません。
 * @param {number} width
 * @param {number} height
 * @param {number} [maxEdge]
 * @returns {{ width: number, height: number }}
 */
export function fitSize(width, height, maxEdge = MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * data URL を Blob にします。
 * @param {string} dataUrl
 * @returns {Blob}
 */
export function dataUrlToBlob(dataUrl) {
  const [head, base64] = dataUrl.split(',');
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  return new Blob([bytes], { type: head.slice('data:'.length).split(';')[0] });
}

/**
 * 写真を縮小し、JPEG の data URL にします。
 * 描き直すため、元の写真に入っている撮影場所などの付加情報(EXIF)は残りません。
 * @param {Blob} blob
 * @returns {Promise<string>}
 * @throws ブラウザが読めない形式のとき
 */
export async function toStoredPhoto(blob) {
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  try {
    const { width, height } = fitSize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    bitmap.close();
  }
}

/**
 * 写真を、AI に送る JPEG の Blob にします。サンプルの写真も、同じ形に変えます。
 * @param {string} url data URL か、サンプルの画像の URL
 * @returns {Promise<Blob>}
 */
export async function toJpegBlob(url) {
  if (url.startsWith('data:image/jpeg')) return dataUrlToBlob(url);
  const response = await fetch(url);
  return dataUrlToBlob(await toStoredPhoto(await response.blob()));
}
