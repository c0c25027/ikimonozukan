import { useMemo, useState } from 'react';
import { SEASONS } from '../data/constants.js';
import { SPECIES, SPOTS } from '../data/game-data.js';
import { RubyText } from '../lib/ruby.jsx';
import { formatDateJP, getDiscoveredSpeciesCount, getRankInfo, getSeasonLabel, getSpeciesStatus, UNKNOWN } from '../lib/rules.js';
import { FeatureIconImg, Icon } from './icons.jsx';
import { PhotoDisplay, SpeciesMedia } from './media.jsx';
import { ConfirmDialog } from './Modal.jsx';

/** 図鑑の一覧です。未発見の植物は、かげで並びます。 */
export function GuideView({ entries, onOpenSpecies, onRetryUnknown, onDeleteEntry }) {
  const rankInfo = useMemo(() => getRankInfo(entries), [entries]);
  const discoveredCount = useMemo(() => getDiscoveredSpeciesCount(entries), [entries]);
  const unknownEntries = useMemo(
    () => entries.filter((e) => e.speciesId === UNKNOWN),
    [entries]
  );
  const [deletingId, setDeletingId] = useState(null);
  const remainingTotal = rankInfo.totalClues - rankInfo.verifiedCount;

  return (
    <section className="page-scroll" aria-label="いきものずかん">
      <header className="page-header page-header-illustrated">
        <div>
          <span className="survey-code">SPECIMEN INDEX</span>
          <h1 className="page-title">森の図鑑</h1>
          <div className="guide-summary-pills" style={{ marginTop: 8 }}>
            <span className="metric-chip">発見 {discoveredCount}/6</span>
            <span className="metric-chip">残りの手がかり {remainingTotal}</span>
          </div>
        </div>
        <FeatureIconImg name="guide" size={56} alt="" />
      </header>

      <div className="guide-grid">
        {SPECIES.map((sp) => {
          const st = getSpeciesStatus(sp.speciesId, entries);
          const isShadow = st.state === 'shadow';
          const isComplete = st.state === 'complete';
          return (
            <button
              key={sp.speciesId}
              type="button"
              className={`specimen-card state-${st.state}`}
              onClick={() => !isShadow && onOpenSpecies(sp.speciesId)}
              disabled={isShadow}
              aria-label={isShadow ? '未発見の植物' : `${sp.name}の詳細を開く`}
            >
              <div className="specimen-card-top">
                <span className={`state-tag tag-${st.state}`}>
                  {st.state === 'shadow' && '影'}
                  {st.state === 'discovered' && '発見'}
                  {st.state === 'clues' && `手がかり ${st.verifiedClueIds.length}/3`}
                  {isComplete && '標本完成'}
                </span>
                {isComplete && (
                  <span className="complete-seal" aria-hidden="true">
                    <Icon name="stamp" size={16} />
                  </span>
                )}
              </div>

              <SpeciesMedia
                species={sp}
                mode={isShadow ? 'shadow' : 'color'}
                className="specimen-card-media"
              />

              <div className="specimen-card-body">
                <p className="specimen-name">{isShadow ? '？？？' : sp.name}</p>
                {!isShadow && <p className="specimen-sci">{sp.scientificName}</p>}

                <div className="season-strip" aria-label="記録した季節">
                  {SEASONS.map((s) => {
                    const marked = st.seasons.includes(s.id);
                    return (
                      <span
                        key={s.id}
                        className={`season-dot ${marked ? 'is-marked' : ''}`}
                      >
                        {s.label}
                      </span>
                    );
                  })}
                </div>

                {!isShadow && st.remainingClues.length > 0 && (
                  <p className="remaining-clue-note">
                    残りの手がかり：あと{st.remainingClues.length}個
                  </p>
                )}
                {!isShadow && st.remainingClues.length === 0 && (
                  <p className="complete-season-note">他の季節にも観察に行こう</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="unknown-section">
        <div className="unknown-head">
          <h2 className="section-heading">謎の標本（{unknownEntries.length}）</h2>
        </div>
        {unknownEntries.length === 0 ? (
          <p className="muted-note">
            正体が分からない植物は、「謎のまま残す」を選ぶと、ここに並びます。
          </p>
        ) : (
          <div className="unknown-row">
            {unknownEntries.map((entry) => {
              const spot = SPOTS.find((s) => s.spotId === entry.spotId);
              return (
                <div key={entry.entryId} className="unknown-card">
                  <div className="unknown-thumb-wrap">
                    <PhotoDisplay photo={entry.photos[0]} className="unknown-thumb is-whole" />
                  </div>
                  <div className="unknown-meta">
                    <p className="unknown-date">
                      {formatDateJP(entry.capturedAt)}（{getSeasonLabel(entry.season)}）
                    </p>
                    {entry.judgment?.source === 'ai' && entry.judgment.candidates[0] && (
                      <p className="unknown-spot">AIの候補：{entry.judgment.candidates[0].name}</p>
                    )}
                    <p className="unknown-spot">
                      {spot ? <RubyText text={spot.name} /> : '森'}
                    </p>
                    <div className="unknown-actions">
                      <button
                        type="button"
                        className="btn-primary btn-compact"
                        onClick={() => onRetryUnknown(entry)}
                      >
                        証拠さがしを続ける
                      </button>
                      <button
                        type="button"
                        className="btn-ghost btn-compact"
                        onClick={() => setDeletingId(entry.entryId)}
                      >
                        消す
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {deletingId && (
        <ConfirmDialog
          title="この謎の標本を消しますか？"
          body="消した写真と丸は、元に戻せません。"
          action="記録を消す"
          onConfirm={() => onDeleteEntry(deletingId)}
          onClose={() => setDeletingId(null)}
        />
      )}
    </section>
  );
}
