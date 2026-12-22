import { Fragment, useMemo, useState } from 'react';
import { SPECIES, SPOTS } from '../data/game-data.js';
import { RubyText, stripRuby } from '../lib/ruby.jsx';
import { getRankInfo, getSeasonLabel, getSpeciesStatus, getSpotProgress } from '../lib/rules.js';
import { Icon, SpotIllustration } from './icons.jsx';
import { SpeciesMedia } from './media.jsx';
import { Modal } from './Modal.jsx';

/** 森の地図です。場所を選ぶと、そこにいる植物のかげが出ます。 */
export function MapView({
  entries,
  currentSeason,
  selectedSpotId,
  onSelectSpot,
  onStartChase,
  clearingSpotId,
}) {
  const [walkPromptTarget, setWalkPromptTarget] = useState(null);

  const selectedSpot = SPOTS.find((s) => s.spotId === selectedSpotId) || null;
  const clearingSpot = SPOTS.find((s) => s.spotId === clearingSpotId) || null;
  const rankInfo = useMemo(() => getRankInfo(entries), [entries]);

  const handleChooseTarget = (spotId, speciesId) => {
    setWalkPromptTarget({ spotId, speciesId });
  };

  const confirmWalkAndCapture = () => {
    if (!walkPromptTarget) return;
    const { spotId, speciesId } = walkPromptTarget;
    setWalkPromptTarget(null);
    onStartChase(spotId, speciesId);
  };

  return (
    <section className="map-screen" aria-label="森の地図">
      <h1 className="sr-only">森の地図</h1>
      <div className="map-top-strip">
        <div className="map-top-left">
          <span className="map-badge-season">{getSeasonLabel(currentSeason)}の調査</span>
          <span className="map-rank-mini">
            Lv.{rankInfo.currentRank.level} <RubyText text={rankInfo.currentRank.name} />
          </span>
        </div>
        <div className="map-top-right">
          <span className="map-clue-counter">
            手がかり {rankInfo.verifiedCount}/{rankInfo.totalClues}
          </span>
        </div>
      </div>

      <div className="map-canvas-wrap">
        <div
          className="map-canvas"
          role="region"
          aria-label="架空の森の絵地図"
          // 場所の丸ではないところを押したら、シートを閉じます
          onClick={(event) => !event.target.closest('button') && onSelectSpot(null)}
        >
          <div className="map-stage">
          <svg
            viewBox="0 0 400 500"
            className="map-art"
            aria-hidden="true"
          >
            <rect width="400" height="500" fill="#e5ece3" />
            <path d="M-20 440 Q 90 390, 170 430 T 420 390" fill="none" stroke="#cbd7c9" strokeWidth="1.2" />
            <path d="M-20 330 Q 110 270, 210 310 T 420 260" fill="none" stroke="#c2d1c0" strokeWidth="1.2" />
            <path d="M15 215 Q 115 150, 225 185 T 415 140" fill="none" stroke="#b8cbb6" strokeWidth="1.2" />
            <path d="M140 85 Q 240 25, 360 80 T 420 110" fill="none" stroke="#b0c5ae" strokeWidth="1.2" />
            <ellipse cx="285" cy="92" rx="92" ry="52" fill="#d5e2d2" opacity="0.7" />
            <ellipse cx="115" cy="212" rx="86" ry="58" fill="#cedfcd" opacity="0.72" />
            <path
              d="M420 170 C 405 200, 390 218, 365 245 C 330 285, 315 315, 295 345 C 275 375, 330 415, 345 480 C 355 530, 350 580, 362 700"
              fill="none"
              stroke="#9bbec4"
              strokeWidth="14"
              strokeLinecap="round"
              opacity="0.65"
            />
            <path
              d="M420 170 C 405 200, 390 218, 365 245 C 330 285, 315 315, 295 345 C 275 375, 330 415, 345 480 C 355 530, 350 580, 362 700"
              fill="none"
              stroke="#ddebf0"
              strokeWidth="3"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            <path
              d="M 88 410 C 165 385, 245 350, 288 310 C 260 255, 160 245, 112 210 C 155 155, 220 125, 280 90"
              fill="none"
              stroke="#c7bea8"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="trail-marching"
              d="M 88 410 C 165 385, 245 350, 288 310 C 260 255, 160 245, 112 210 C 155 155, 220 125, 280 90"
              fill="none"
              stroke="#536b59"
              strokeWidth="1.8"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
            <g fill="#255c34" opacity="0.22">
              <circle cx="62" cy="175" r="18" />
              <circle cx="88" cy="158" r="22" />
              <circle cx="145" cy="168" r="16" />
              <circle cx="48" cy="360" r="20" />
              <circle cx="242" cy="58" r="14" />
              <circle cx="332" cy="128" r="18" />
              <circle cx="215" cy="378" r="15" />
            </g>
            <g stroke="#6d563f" strokeWidth="2.5" fill="none" opacity="0.7">
              <line x1="60" y1="430" x2="60" y2="404" />
              <line x1="84" y1="430" x2="84" y2="404" />
              <line x1="55" y1="408" x2="89" y2="408" />
            </g>
            <g transform="translate(36, 462)" stroke="#4a5b4f" strokeWidth="1.2" fill="none" opacity="0.7">
              <circle cx="0" cy="0" r="14" />
              <line x1="0" y1="-12" x2="0" y2="12" />
              <line x1="-12" y1="0" x2="12" y2="0" />
              <polygon points="0,-12 3,-4 -3,-4" fill="#255c34" stroke="none" />
            </g>
          </svg>

          {clearingSpot && (
            <div className="map-cleared-toast" role="status">
              <Icon name="stamp" size={16} />
              <span>{stripRuby(clearingSpot.name)}のもやが晴れた</span>
            </div>
          )}

          {SPOTS.map((spot) => {
            const prog = getSpotProgress(spot, entries);
            const isSelected = selectedSpotId === spot.spotId;
            const isClearing = clearingSpotId === spot.spotId;
            const showMist = !prog.hasAnyDiscovery || isClearing;
            return (
              <Fragment key={spot.spotId}>
                {showMist && (
                  <div
                    className={`map-mist ${isClearing ? 'map-mist-clearing' : 'map-mist-drift'}`}
                    style={{ left: `${spot.mapX}%`, top: `${spot.mapY}%` }}
                    aria-hidden="true"
                  />
                )}
                {isClearing && (
                  <div
                    className="map-clear-burst"
                    style={{ left: `${spot.mapX}%`, top: `${spot.mapY}%` }}
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  className={`map-spot-node ${isSelected ? 'is-selected' : ''} ${
                    prog.discoveredCount === prog.totalCount ? 'is-all-found' : ''
                  } ${!prog.hasAnyDiscovery ? 'is-unvisited' : ''}`}
                  style={{ left: `${spot.mapX}%`, top: `${spot.mapY}%` }}
                  onClick={() => onSelectSpot(spot.spotId)}
                  aria-pressed={isSelected}
                  aria-label={`${stripRuby(spot.name)} ${prog.discoveredCount}種発見/${prog.totalCount}種中`}
                >
                  <span className="spot-node-ring">
                    {!prog.hasAnyDiscovery && <span className="spot-radar-ping" aria-hidden="true" />}
                    <span className="spot-node-count">
                      {prog.discoveredCount}/{prog.totalCount}
                    </span>
                  </span>
                  <span className="spot-node-label">
                    <RubyText text={spot.name} />
                  </span>
                </button>
              </Fragment>
            );
          })}

          </div>

          {!selectedSpot && (
            <div className="map-floating-hint">
              <RubyText text="場所を選んで、{影|かげ}をさがそう" />
            </div>
          )}
        </div>
      </div>

      {selectedSpot && (
        <SpotSheet
          spot={selectedSpot}
          entries={entries}
          currentSeason={currentSeason}
          onClose={() => onSelectSpot(null)}
          onChooseTarget={handleChooseTarget}
        />
      )}

      {walkPromptTarget && (
        <Modal label="歩くときの約束" className="modal-backdrop" onClose={() => setWalkPromptTarget(null)}>
          <div className="modal-card modal-enter">
            <span className="survey-code">FIELD SAFETY</span>
            <h2 className="modal-title">
              スマホをしまって、まわりを見よう
            </h2>
            <p className="modal-body">
              大人の人といっしょに、足もとに気をつけてさがそう。歩いている間は、画面を見ないよ。
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-primary" onClick={confirmWalkAndCapture}>
                <Icon name="camera" size={18} />
                <span>見つけた・写真を撮る</span>
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setWalkPromptTarget(null)}
              >
                地図に戻る
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

/** 場所ごとの、季節のヒントとかげの一覧です。 */
function SpotSheet({ spot, entries, currentSeason, onClose, onChooseTarget }) {
  const prog = getSpotProgress(spot, entries);
  const seasonHint = spot.seasonHints[currentSeason] || spot.seasonHints.winter;

  return (
    <div
      className="spot-sheet-drawer sheet-slide-up"
      role="region"
      aria-label={stripRuby(spot.name)}
    >
      <div className="spot-illust-banner">
        <SpotIllustration spotId={spot.spotId} />
      </div>

      <div className="spot-sheet-header">
        <div>
          <span className="survey-code">
            AREA {spot.spotId.replace('spot-', '')} ・ {prog.discoveredCount}/{prog.totalCount} 発見
          </span>
          <h2 className="spot-sheet-title">
            <RubyText text={spot.name} />
          </h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="閉じる"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      <p className="spot-season-hint">
        <span className="season-tag">{getSeasonLabel(currentSeason)}のヒント</span>
        <span>
          <RubyText text={seasonHint} />
        </span>
      </p>

      <p className="family-talk-line">いっしょにいる人は、どの影だと思う？</p>

      <div className="spot-shadow-grid">
        {spot.species.map((spId) => {
          const sp = SPECIES.find((s) => s.speciesId === spId);
          if (!sp) return null;
          const st = getSpeciesStatus(spId, entries);
          const isFound = st.state !== 'shadow';
          return (
            <button
              key={spId}
              type="button"
              className={`spot-shadow-btn ${isFound ? 'is-found' : ''} ${
                st.state === 'complete' ? 'is-complete' : ''
              }`}
              onClick={() => onChooseTarget(spot.spotId, spId)}
            >
              <SpeciesMedia
                species={sp}
                mode={isFound ? 'color' : 'shadow'}
                className="spot-shadow-thumb"
              />
              <span className="spot-shadow-name">{isFound ? sp.name : '？？？'}</span>
              <span className="spot-shadow-meta">
                {st.state === 'complete'
                  ? '標本完成'
                  : isFound
                  ? `手がかり ${st.verifiedClueIds.length}/3`
                  : 'この影を追う'}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn-secondary btn-full"
        onClick={() => onChooseTarget(spot.spotId, null)}
      >
        <Icon name="loupe" size={18} />
        <span>見つけてから考える</span>
      </button>
    </div>
  );
}
