import { FeatureIconImg } from './icons.jsx';

const DISCLAIMER =
  'AIの判定は参考です。まちがえることもあります。はっきり知りたいときは、施設の職員さんに聞いてみてください。';

/** @param {number} score */
const percentText = (score) => (score < 0.01 ? '1%未満' : `${Math.round(score * 100)}%`);

/**
 * 参考判定の上位の候補です。体験用の例のときは、AI の結果ではないことを必ず示します。
 * @param {{ judgment: import('../domain/types.js').Judgment, currentSpeciesId: string, currentLabel: string,
 *           onRepin?: (speciesId: string) => void }} props onRepin がないときは、見るだけの表示です
 */
export function JudgmentCard({ judgment, currentSpeciesId, currentLabel, onRepin }) {
  const { source, candidates } = judgment;
  const demo = source === 'demo';
  return (
    <div className="ai-judge-card" role="region" aria-label="AIの参考判定">
      <div className="ai-judge-head">
        <div className="inline-icon-title">
          <FeatureIconImg name="ai" size={32} />
          <span className="ai-judge-badge">{demo ? 'AI参考判定（体験用の例）' : 'AIの参考判定'}</span>
        </div>
      </div>
      {demo && (
        <p className="ai-demo-note">
          この体験版では、実際のAIは動いていません。数字は、流れを試すために用意した例です。
        </p>
      )}
      {candidates.length === 0 ? (
        <p className="ai-judge-summary">
          AIは植物を見つけられませんでした。植物を大きく写すと、見つけやすくなります。
        </p>
      ) : (
        <div className="ai-top3-list">
          {candidates.map((candidate, index) => (
            <div key={candidate.scientificName} className={`ai-top3-row ${index === 0 ? 'is-rank1' : ''}`}>
              <div className="ai-top3-row-top">
                <span className="ai-rank-pill">{index + 1}位</span>
                <strong className="ai-cand-name">{candidate.name}</strong>
                {candidate.speciesId === currentSpeciesId && <span className="ai-current-tag">{currentLabel}</span>}
                <strong className="ai-cand-pct">{percentText(candidate.score)}</strong>
              </div>
              <div className="ai-cand-bar-track" aria-hidden="true">
                <div className="ai-cand-bar-fill" style={{ width: `${candidate.score * 100}%` }} />
              </div>
              {onRepin && candidate.speciesId && candidate.speciesId !== currentSpeciesId && (
                <div className="ai-top3-row-foot">
                  <button type="button" className="ai-repin-mini-btn" onClick={() => onRepin(candidate.speciesId)}>
                    この影で確かめる
                  </button>
                </div>
              )}
              {!candidate.speciesId && <p className="ai-cand-reason">この図鑑の6種にはない植物です</p>}
            </div>
          ))}
        </div>
      )}
      <div className="ai-judge-caution ai-caution-illustrated">
        <FeatureIconImg name="ranger" size={28} />
        <span>{DISCLAIMER}</span>
      </div>
    </div>
  );
}
