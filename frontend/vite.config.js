import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * 静的サイト版の HTML を、ファイルを直接開いても(file://)動く形にする Vite のプラグインです。
 * ブラウザは file:// では、type="module" のスクリプトと、crossorigin の付いた CSS を読み込みません。
 * そこで、普通のスクリプト(defer)と、普通の CSS の読み込みに書き換えます。
 * @returns {import('vite').Plugin}
 */
function openFromFile() {
  return {
    name: 'open-from-file',
    enforce: 'post',
    transformIndexHtml: (html) =>
      html
        .replaceAll('<script type="module" crossorigin', '<script defer')
        .replaceAll('<link rel="stylesheet" crossorigin', '<link rel="stylesheet"'),
  };
}

// 2つの版を、同じコードから作ります。
//   vite build               完全版。バックエンド(/api)と組み合わせて使います
//   vite build --mode pages  静的サイト版。GitHub Pages に置けます。ファイルを直接開いても動きます
// base を相対パスにして、https://<ユーザー名>.github.io/<リポジトリ名>/app/ のような場所でも動くようにします。
export default defineConfig(({ command, mode }) => {
  const staticSite = command === 'build' && mode === 'pages';
  return {
    base: './',
    plugins: [react(), staticSite && openFromFile()],
    build: {
      // 画面に含めたライブラリ(React など)のライセンス文を、一緒に配ります
      license: { fileName: 'licenses.md' },
      ...(staticSite && { rollupOptions: { output: { format: 'iife' } } }),
    },
    server: {
      port: 5173,
      proxy: { '/api': 'http://127.0.0.1:8000' },
    },
  };
});
