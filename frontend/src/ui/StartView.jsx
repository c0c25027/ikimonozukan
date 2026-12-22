import { useEffect, useState } from 'react';
import { SPECIES } from '../data/game-data.js';
import { RubyText } from '../lib/ruby.jsx';
import { AppNote } from './AppNote.jsx';
import { FeatureIconImg, Icon } from './icons.jsx';
import { SilhouetteSvg } from './media.jsx';

/** 最初の画面です。かげが入れかわり、押すと探検が始まります。 */
export function StartView({ onStart, reducedMotion }) {
  const [previewIdx, setPreviewIdx] = useState(1);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = setInterval(() => {
      setPreviewIdx((i) => (i + 1) % SPECIES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const currentSp = SPECIES[previewIdx] || SPECIES[1];

  return (
    <div className="start-screen">
      <div className="start-inner">
        <div className="start-kicker">
          <span className="survey-code">FIELD SURVEY 01</span>
          <span className="survey-rule" />
          <span className="survey-code">6 SPECIES</span>
        </div>
        <h1 className="start-title">いきものずかん</h1>
        <p className="start-sub">
          <RubyText text="{森|もり}の{影|かげ}を{追|お}い、{証拠|しょうこ}を見つけて、{正体|しょうたい}をつきとめよう。" />
        </p>

        <div className="start-silhouette-stage" aria-hidden="true">
          <svg className="start-contours spin-slow" viewBox="0 0 320 320">
            <circle cx="160" cy="160" r="142" fill="none" stroke="#9eb29f" strokeWidth="1.2" strokeDasharray="6 6" />
            <circle cx="160" cy="160" r="108" fill="none" stroke="#cdd8cc" strokeWidth="1" />
            <line x1="160" y1="8" x2="160" y2="34" stroke="#255c34" strokeWidth="2" />
            <line x1="160" y1="286" x2="160" y2="312" stroke="#255c34" strokeWidth="2" />
            <line x1="8" y1="160" x2="34" y2="160" stroke="#255c34" strokeWidth="2" />
            <line x1="286" y1="160" x2="312" y2="160" stroke="#255c34" strokeWidth="2" />
          </svg>
          <div className="start-scan-beam" />
          <SilhouetteSvg
            key={currentSp.speciesId}
            speciesId={currentSp.speciesId}
            color="#1f3b27"
            className="start-silhouette-svg silhouette-fade-in"
          />
          <span className="start-unknown-tag">SPECIMEN 0{previewIdx + 1} ・ ？？？</span>
        </div>

        <div className="start-feature-grid" aria-label="アプリの主な機能">
          <div className="start-feature-item">
            <FeatureIconImg name="map" size={44} alt="" />
            <span>地図で影を選ぶ</span>
          </div>
          <div className="start-feature-item">
            <FeatureIconImg name="capture" size={44} alt="" />
            <span>写真を撮る</span>
          </div>
          <div className="start-feature-item">
            <FeatureIconImg name="ai" size={44} alt="" />
            <span>証拠に丸をつける</span>
          </div>
          <div className="start-feature-item">
            <FeatureIconImg name="guide" size={44} alt="" />
            <span>図鑑を育てる</span>
          </div>
        </div>

        <button type="button" className="btn-primary btn-large" onClick={onStart}>
          <Icon name="compass" size={20} />
          <span>探検を始める</span>
        </button>

        <AppNote />
      </div>
    </div>
  );
}
