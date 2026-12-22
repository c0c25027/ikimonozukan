import { useEffect, useMemo, useState } from 'react';
import { REVEAL_COLORS } from '../data/constants.js';
import { SPECIES } from '../data/game-data.js';
import { RubyText, stripRuby } from '../lib/ruby.jsx';
import { photosWithPins, UNKNOWN } from '../lib/rules.js';
import { Icon } from './icons.jsx';
import { SilhouetteSvg, SpeciesMedia } from './media.jsx';
import { PinnedPhoto } from './PinnedPhoto.jsx';

/** 図鑑に登録したあとの発表です。かげに色が満ち、ランクが進みます。押すと飛ばせます。 */
export function RevealView({
  entry,
  prevRankLevel,
  prevProgressPercent,
  newRankInfo,
  newlyAddedClues,
  reducedMotion,
  nickname,
  onSaveNickname,
  onFinishToMap,
  onOpenGuide,
  onPlayReveal,
}) {
  const isUnknown = entry.speciesId === UNKNOWN;
  const species = !isUnknown ? SPECIES.find((s) => s.speciesId === entry.speciesId) : null;
  const main = photosWithPins(entry)[0];
  const didRankUp = newRankInfo.currentRank.level > prevRankLevel;
  const [stage, setStage] = useState(reducedMotion ? 5 : 1);
  const [meterWidth, setMeterWidth] = useState(
    reducedMotion ? newRankInfo.progressPercent : prevProgressPercent
  );
  const [nickInput, setNickInput] = useState(nickname || '');
  const [nickSaved, setNickSaved] = useState(Boolean(nickname));

  useEffect(() => {
    onPlayReveal(didRankUp);
  }, [onPlayReveal, didRankUp]);

  useEffect(() => {
    if (reducedMotion) {
      setStage(5);
      setMeterWidth(newRankInfo.progressPercent);
      return undefined;
    }
    const timers = [
      setTimeout(() => setStage(2), 500),
      setTimeout(() => setStage(3), 820),
      setTimeout(() => setStage(4), 1850),
      setTimeout(() => {
        setStage(5);
        setTimeout(() => setMeterWidth(newRankInfo.progressPercent), 120);
      }, 2250),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reducedMotion, newRankInfo.progressPercent]);

  const skipAnimation = () => {
    if (stage < 5) {
      setStage(5);
      setMeterWidth(newRankInfo.progressPercent);
    }
  };

  const factObservation = useMemo(() => {
    if (isUnknown) {
      return '正体は、まだ分からない。「謎の標本」として残した。あとで証拠さがしの続きができる。';
    }
    if (!species) return '';
    if (entry.pins.length > 0) {
      const firstClue = species.clues.find((c) => c.clueId === entry.pins[0].clueId);
      if (firstClue) {
        return `「${stripRuby(firstClue.text)}」に気づいた。${species.name}を見分ける大事な手がかりだ。`;
      }
    }
    return `${species.name}として図鑑に記録した。次は、手がかりを写真でさがそう。`;
  }, [entry, isUnknown, species]);

  const palette = species
    ? REVEAL_COLORS[species.speciesId]
    : { fill: '#7f9986', accent: '#4a5b4f' };

  const handleNickSubmit = (e) => {
    e.preventDefault();
    onSaveNickname(nickInput.trim());
    setNickSaved(true);
  };

  return (
    <div
      className="reveal-screen"
      onClick={stage < 5 ? skipAnimation : undefined}
      role="region"
      aria-label="正体発表"
    >
      <div className="reveal-motes" aria-hidden="true">
        <span className="mote m1" />
        <span className="mote m2" />
        <span className="mote m3" />
        <span className="mote m4" />
        <span className="mote m5" />
        <span className="mote m6" />
      </div>

      <div className="reveal-inner">
        {stage < 5 && (
          <button
            type="button"
            className="reveal-skip-btn"
            onClick={(e) => {
              e.stopPropagation();
              skipAnimation();
            }}
          >
            スキップ
          </button>
        )}

        {stage === 1 && (
          <div className="reveal-photo-pulse">
            <PinnedPhoto photo={main.photo} pins={main.pins} className="is-glowing" />
            <p className="reveal-stage-caption">見つけた証拠をまとめています</p>
          </div>
        )}

        {stage >= 2 && (
          <div className="reveal-specimen-stage">
            <div className={`reveal-silhouette-box ${stage >= 5 ? 'is-settled' : ''}`}>
              <svg className={`reveal-rings ${stage >= 3 ? 'is-active' : ''}`} viewBox="0 0 260 260" aria-hidden="true">
                <circle cx="130" cy="130" r="118" fill="none" stroke="rgba(215, 242, 220, 0.25)" strokeWidth="1.2" strokeDasharray="5 5" />
                <circle cx="130" cy="130" r="88" fill="none" stroke="rgba(215, 242, 220, 0.18)" strokeWidth="1" />
              </svg>

              {isUnknown ? (
                <div className="reveal-unknown-emblem">
                  <Icon name="question" size={72} />
                </div>
              ) : (
                <div className="reveal-fill-stack">
                  <SilhouetteSvg
                    speciesId={species.speciesId}
                    color="rgba(233, 239, 232, 0.22)"
                    className="reveal-svg-layer"
                  />
                  <div className={`reveal-color-clip ${stage >= 3 ? 'is-filled' : ''}`}>
                    <svg viewBox="0 0 200 200" className="reveal-svg-layer" aria-hidden="true">
                      <defs>
                        <linearGradient id="revealFillGrad" x1="0" y1="1" x2="0" y2="0">
                          <stop offset="0%" stopColor={palette.accent} />
                          <stop offset="42%" stopColor="#6dc481" />
                          <stop offset="100%" stopColor="#dff7e4" />
                        </linearGradient>
                      </defs>
                      <path
                        d={species.silhouette}
                        fill="url(#revealFillGrad)"
                        fillRule="evenodd"
                      />
                    </svg>
                  </div>
                  {stage === 3 && <div className="reveal-rise-line" aria-hidden="true" />}
                  <SpeciesMedia
                    species={species}
                    mode="color"
                    className={`reveal-art-layer ${stage >= 3 ? 'is-visible' : ''}`}
                  />
                </div>
              )}

              {stage >= 4 && (
                <div className="specimen-stamp-seal" aria-hidden="true">
                  登録完了
                </div>
              )}
            </div>

            {stage >= 4 && (
              <div className="reveal-name-block name-reveal-pop">
                <p className="reveal-answer-lead">{isUnknown ? 'まだ分からない植物' : 'きみの答えは'}</p>
                <h1 className="reveal-name-big">
                  {isUnknown ? '謎の標本' : species.name}
                </h1>
                {species && <p className="reveal-sci">{species.scientificName}</p>}
              </div>
            )}

            {stage >= 5 && (
              <div className="reveal-card-panel card-slide-in">
                <div className="reveal-compare-pair" aria-label="自分の写真とお手本">
                  <div className="reveal-compare-box">
                    <span className="reveal-compare-label">あなたの写真</span>
                    <PinnedPhoto photo={main.photo} pins={main.pins} className="is-small" />
                    {entry.photos.length > 1 && (
                      <span className="reveal-compare-sub">ほか {entry.photos.length - 1} 枚も記録</span>
                    )}
                  </div>
                  <div className="reveal-compare-box">
                    <span className="reveal-compare-label">{species ? 'お手本' : '謎の標本'}</span>
                    <div className="reveal-compare-frame is-art">
                      {species ? (
                        <SpeciesMedia species={species} mode="color" className="reveal-compare-art" />
                      ) : (
                        <div className="reveal-compare-unknown">
                          <Icon name="question" size={36} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <p className="reveal-fact-line">{factObservation}</p>

                {species && species.caution && (
                  <div className="caution-banner">
                    <Icon name="alert" size={18} />
                    <span>
                      <RubyText text={species.caution} />
                    </span>
                  </div>
                )}

                <div className={`reveal-rank-meter ${didRankUp ? 'is-rankup-glow' : ''}`}>
                  <div className="rank-meter-head">
                    <span>
                      Lv.{newRankInfo.currentRank.level}{' '}
                      <RubyText text={newRankInfo.currentRank.name} />
                    </span>
                    <span className="rank-delta">
                      {newlyAddedClues > 0
                        ? `手がかり +${newlyAddedClues}（計 ${newRankInfo.verifiedCount}/${newRankInfo.totalClues}）`
                        : `手がかり ${newRankInfo.verifiedCount}/${newRankInfo.totalClues}`}
                    </span>
                  </div>
                  <div
                    className="scale-bar"
                    role="progressbar"
                    aria-label="次のランクまで"
                    aria-valuenow={newRankInfo.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="scale-fill" style={{ width: `${meterWidth}%` }} />
                  </div>
                  {didRankUp && (
                    <p className="rankup-stamp rankup-pop">
                      <Icon name="stamp" size={16} />
                      <span>
                        ランクアップ：<RubyText text={newRankInfo.currentRank.name} />
                      </span>
                    </p>
                  )}
                  {newRankInfo.nextRank && (
                    <p className="next-goal-text">
                      次の「<RubyText text={newRankInfo.nextRank.name} />」まで、あと手がかり{' '}
                      {newRankInfo.remainingToNext}個
                    </p>
                  )}
                </div>

                {!nickSaved && (
                  <form className="nick-inline-form" onSubmit={handleNickSubmit}>
                    <label htmlFor="nick-first" className="nick-label">
                      探検家の名前（ニックネーム・あとでも決められます）
                    </label>
                    <div className="nick-row">
                      <input
                        id="nick-first"
                        type="text"
                        value={nickInput}
                        onChange={(e) => setNickInput(e.target.value)}
                        placeholder="例：どんぐり"
                        maxLength={16}
                        className="text-input"
                      />
                      <button type="submit" className="btn-secondary">
                        決定
                      </button>
                    </div>
                  </form>
                )}

                <div className="reveal-next-actions">
                  <button type="button" className="btn-primary" onClick={onFinishToMap}>
                    <Icon name="map" size={18} />
                    <span>地図に戻って、次の影を追う</span>
                  </button>
                  <button type="button" className="btn-secondary" onClick={onOpenGuide}>
                    <Icon name="book" size={18} />
                    <span>図鑑でカードを見る</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
