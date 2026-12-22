import { useEffect, useState } from 'react';
import { assetUrl } from '../lib/assets.js';
import { Modal } from './Modal.jsx';

/** 使い方の6場面です。画像は、実際の画面を撮ったものです。画面を変えたら撮り直します。 */
const CHAPTERS = [
  ['森の地図', '地図から、まだ見つけていない影を選ぶ', '場所を選ぶと、そこにいる植物の影が出ます。追いたい影を1つ選びます。'],
  ['写真', '写真を撮る、または選ぶ', '全体と、葉や実のアップなど、4枚まで使えます。写真がないときは、サンプルで試せます。'],
  ['証拠さがし', 'お手本とくらべて、写真に丸をつける', '手がかりが見えた場所をタップします。見えないときは「この写真では見えない」を選びます。'],
  ['参考判定', 'AIの考えも聞いてみる', 'はじめての植物では、上位3つの候補を参考にできます。聞かずに進むこともできます。'],
  ['正体', '正体を自分で決める', '決めると、影に色が満ちて名前があらわれます。迷ったら「謎のまま残す」も選べます。'],
  ['図鑑', '図鑑を育てる', 'つけた丸と季節の印がカードに残ります。残りの手がかりは、次の目標になります。'],
];
const STEP_MS = 4500;

/**
 * 使い方のガイドです。自動で進み、好きな場面にも移れます。
 * @param {{ onClose: () => void, reducedMotion: boolean }} props
 */
export function HowToGuideModal({ onClose, reducedMotion }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const move = (delta) => setStep((s) => (s + delta + CHAPTERS.length) % CHAPTERS.length);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => setStep((s) => (s + 1) % CHAPTERS.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step]);

  const [, title, text] = CHAPTERS[step];

  return (
    <Modal label="アプリの使い方" className="howto-modal-backdrop" onClose={onClose}>
      <div className="howto-modal-card">
        <div className="howto-modal-header">
          <h2 className="howto-modal-title">アプリの使い方</h2>
          <button type="button" className="howto-close-btn" onClick={onClose}>
            閉じる
          </button>
        </div>
        <div className="howto-modal-stage">
          <img className="howto-shot" src={assetUrl(`guide/step-${step + 1}.webp`)} alt={`「${title}」の画面`} width="390" height="700" />
        </div>
        <div className="howto-modal-footer">
          <div className="howto-active-caption">
            <span className="howto-caption-num">{step + 1}</span>
            <div>
              <div className="howto-caption-title">{title}</div>
              <div className="howto-caption-desc">{text}</div>
            </div>
          </div>
          <div className="howto-modal-controls">
            <button type="button" className="howto-modal-ctrl" onClick={() => move(-1)}>
              前へ
            </button>
            <button type="button" className="howto-modal-ctrl is-primary" onClick={() => setPlaying((p) => !p)}>
              {playing ? '止める' : '自動で見る'}
            </button>
            <button type="button" className="howto-modal-ctrl" onClick={() => move(1)}>
              次へ
            </button>
          </div>
          <div className="howto-chapter-pills">
            {CHAPTERS.map(([label], index) => (
              <button
                key={label}
                type="button"
                aria-current={index === step ? 'step' : undefined}
                className={`howto-ch-pill ${index === step ? 'is-active' : ''}`}
                onClick={() => setStep(index)}
              >
                {index + 1}. {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
