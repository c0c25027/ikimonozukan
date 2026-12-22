import { identification } from '../services/identification.js';

/** 写真の扱いと、画像の作り方の説明です。文は、版によって変わります。 */
export function AppNote() {
  return (
    <footer className="app-footer-note">
      {identification.usesNetwork ? (
        <p>
          写真と記録は、このブラウザの中に保存します。AIに聞くときだけ、写真を{' '}
          <a href="https://my.plantnet.org/">Pl@ntNet API</a> に送ります。
        </p>
      ) : (
        <p>
          写真は、このブラウザの外に送信しません。<a href="../index.html">このアプリについて</a>
        </p>
      )}
      <p>見本とサンプルの画像は、すべて生成AI(Gemini)で作成しました。実物と異なる場合があります。</p>
    </footer>
  );
}
