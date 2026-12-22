import { useEffect, useState } from 'react';
import { SPECIES } from '../data/game-data.js';
import { SilhouetteSvg } from './media.jsx';
import { Modal } from './Modal.jsx';

/** 起動の画面です。押すと飛ばせます。 */
export function BootLoader({ onSkip }) {
  return (
    <div className="boot-overlay" role="status" aria-live="polite" onClick={onSkip}>
      <div className="boot-card">
        <div className="boot-emblem">
          <svg viewBox="0 0 120 120" className="boot-compass-svg" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#cdd8cc" strokeWidth="1.2" strokeDasharray="4 4" className="spin-slow" />
            <circle cx="60" cy="60" r="38" fill="#ffffff" stroke="#255c34" strokeWidth="2" />
            <path d="M60 28 V92 M28 60 H92" stroke="#cdd8cc" strokeWidth="1" />
            <path
              d="M60 76 V42 M60 58 C50 54 46 46 48 38 C56 40 60 48 60 58 Z M60 54 C70 50 74 42 72 34 C64 36 60 44 60 54 Z"
              fill="#255c34"
              fillOpacity="0.24"
              stroke="#255c34"
              strokeWidth="1.8"
            />
          </svg>
        </div>
        <span className="survey-code">FIELD SURVEY</span>
        <h1 className="boot-title">いきものずかん</h1>
        <p className="boot-status">森の地図をひろげています</p>
        <div className="boot-bar">
          <div className="boot-bar-fill" />
        </div>
      </div>
    </div>
  );
}

/** 判定を待つ間に、順に出す言葉です。 */
const JUDGE_MESSAGES = [
  '写真をひろげているよ',
  '葉や花の形をのぞいているよ',
  'にている植物をさがしているよ',
  'もうすぐ候補が分かるよ',
];

/** 演出の長さの目安です(ミリ秒)。返事が遅いときは、棒が最後の手前で待ちます。 */
const JUDGE_MS = 4000;

/**
 * 参考判定を待つ間の画面です。
 * @param {{ demo: boolean, photoCount: number }} props demo は、AI を動かさない体験用の演出のとき true です
 */
export function JudgeLoader({ demo, photoCount }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - start), 100);
    return () => clearInterval(timer);
  }, []);

  const progress = Math.min(95, Math.round((elapsed / JUDGE_MS) * 100));
  const message = JUDGE_MESSAGES[Math.min(JUDGE_MESSAGES.length - 1, Math.floor((elapsed / JUDGE_MS) * JUDGE_MESSAGES.length))];
  const silhouette = SPECIES[Math.floor(elapsed / 560) % SPECIES.length];

  return (
    <Modal label="AI参考判定中" className="ai-popup-backdrop" onClose={() => {}}>
      <div className="ai-judge-loader-card ai-popup-enter">
        <div className="ai-loader-top-meta">
          <span className="survey-code">{demo ? '体験用の演出' : 'AI参考判定'}</span>
          <span className="ai-loader-photo-pill">写真 {photoCount} 枚</span>
        </div>
        <div className="ai-fun-bubble" key={message} role="status">
          <span>{message}</span>
        </div>
      <div className="ai-fun-scene" aria-hidden="true">
        {/* Floating forest leaves & rolling acorn */}
        <svg className="ai-float-leaf lf1" viewBox="0 0 36 36">
          <path d="M6 28 C10 12, 22 6, 30 6 C28 18, 22 28, 6 28 Z" fill="#4f9b5e" stroke="#255c34" strokeWidth="1.5" />
          <path d="M8 26 L26 10" stroke="#e9efe8" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <svg className="ai-float-leaf lf2" viewBox="0 0 36 36">
          <path d="M8 26 C8 12, 18 6, 28 10 C26 22, 18 28, 8 26 Z" fill="#d9a21b" stroke="#8a6510" strokeWidth="1.4" />
          <path d="M10 24 L24 12" stroke="#fff7df" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <svg className="ai-roll-acorn" viewBox="0 0 40 40">
          <ellipse cx="20" cy="24" rx="10" ry="12" fill="#8d5b32" stroke="#533219" strokeWidth="1.6" />
          <path d="M9 17 C9 10, 31 10, 31 17 Z" fill="#5d4229" stroke="#3c2918" strokeWidth="1.5" />
          <line x1="20" y1="7" x2="20" y2="12" stroke="#3c2918" strokeWidth="2.2" strokeLinecap="round" />
        </svg>

        {/* Specimen silhouette card being inspected */}
        <div className="ai-fun-specimen-card">
          <SilhouetteSvg
            speciesId={silhouette.speciesId}
            color="#255c34"
            className="ai-loader-sil-svg"
          />
          <span className="ai-sparkle sp1" />
          <span className="ai-sparkle sp2" />
          <span className="ai-sparkle sp3" />
        </div>

        {/* Playful bouncing magnifying glass sweeping over the specimen */}
        <svg className="ai-fun-loupe" viewBox="0 0 72 72">
          <line x1="45" y1="45" x2="64" y2="64" stroke="#7a4c25" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx="30" cy="30" r="20" fill="rgba(255, 255, 255, 0.58)" stroke="#255c34" strokeWidth="4.5" />
          <path d="M20 21 A13 13 0 0 1 32 16" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>

        {/* Flipping field-guide book pages at the bottom */}
        <div className="ai-fun-book">
          <span className="ai-book-page left" />
          <span className="ai-book-page flipping" />
          <span className="ai-book-page right" />
        </div>
      </div>
        <div className="ai-progress-track" aria-hidden="true">
          <div className="ai-progress-fill" style={{ width: `${progress}%` }}>
            <span className="ai-progress-sheen" />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** 森の光と葉が動く背景です。 */
export function AnimatedForestBackdrop() {
  return (
    <div className="forest-live-bg no-print" aria-hidden="true">
      <div className="forest-sunbeam sb1" />
      <div className="forest-sunbeam sb2" />
      <div className="forest-sunbeam sb3" />
      <svg className="forest-bg-leaf bl1" viewBox="0 0 40 40">
        <path d="M8 32 C10 14, 24 6, 34 8 C32 22, 22 34, 8 32 Z" fill="rgba(53, 122, 69, 0.22)" />
      </svg>
      <svg className="forest-bg-leaf bl2" viewBox="0 0 40 40">
        <path d="M10 30 C10 14, 22 8, 32 12 C28 24, 18 32, 10 30 Z" fill="rgba(217, 162, 27, 0.20)" />
      </svg>
      <svg className="forest-bg-leaf bl3" viewBox="0 0 40 40">
        <path d="M8 32 C10 14, 24 6, 34 8 C32 22, 22 34, 8 32 Z" fill="rgba(37, 92, 52, 0.17)" />
      </svg>
      <svg className="forest-bg-leaf bl4" viewBox="0 0 40 40">
        <path d="M10 30 C10 14, 22 8, 32 12 C28 24, 18 32, 10 30 Z" fill="rgba(85, 148, 95, 0.20)" />
      </svg>
      <span className="forest-mote fm1" />
      <span className="forest-mote fm2" />
      <span className="forest-mote fm3" />
      <span className="forest-mote fm4" />
      <span className="forest-mote fm5" />
      <span className="forest-mote fm6" />
    </div>
  );
}
