import { useState } from 'react';
import { SEASONS } from '../data/constants.js';
import { SPECIES, SPOTS } from '../data/game-data.js';
import { RubyText, stripRuby } from '../lib/ruby.jsx';
import { formatDateJP, getSeasonLabel, getSpeciesStatus, photosWithPins } from '../lib/rules.js';
import { Icon, SeasonMotif } from './icons.jsx';
import { JudgmentCard } from './JudgmentCard.jsx';
import { PhotoDisplay, SpeciesMedia } from './media.jsx';
import { ConfirmDialog } from './Modal.jsx';

/** 図鑑のカード1枚の詳細です。同じ植物を何度も記録したときは、切り替えて見られます。 */
export function GuideDetailView({
  speciesId,
  entries,
  onBack,
  onOpenReport,
  onDeleteEntry,
}) {
  const species = SPECIES.find((s) => s.speciesId === speciesId);
  const status = getSpeciesStatus(speciesId, entries);
  const [selectedEntryId, setSelectedEntryId] = useState(
    status.latestEntry ? status.latestEntry.entryId : null
  );
  const [activePinClueId, setActivePinClueId] = useState(null);
  const [photoIndex, setPhotoIndex] = useState(() => (status.latestEntry ? photosWithPins(status.latestEntry)[0].index : 0));
  const [confirming, setConfirming] = useState(false);

  const activeEntry =
    status.entries.find((e) => e.entryId === selectedEntryId) || status.latestEntry;
  if (!species || !activeEntry) {
    return (
      <section className="page-scroll">
        <button type="button" className="btn-secondary" onClick={onBack}>
          <Icon name="back" size={18} />
          <span>図鑑に戻る</span>
        </button>
      </section>
    );
  }

  const spot = SPOTS.find((s) => s.spotId === activeEntry.spotId);
  const shownPins = activeEntry.pins.filter((p) => p.photoIndex === photoIndex);

  return (
    <section className="page-scroll detail-screen" aria-label={`${species.name}の標本カード`}>
      <div className="detail-topbar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          <Icon name="back" size={18} />
          <span>図鑑に戻る</span>
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onOpenReport(activeEntry.entryId)}
        >
          <Icon name="print" size={18} />
          <span>観察シート</span>
        </button>
      </div>

      <div className="detail-header-block">
        <div>
          <span className={`state-tag tag-${status.state}`}>
            {status.state === 'complete'
              ? '標本完成'
              : status.state === 'clues'
              ? `手がかり ${status.verifiedClueIds.length}/3`
              : '発見'}
          </span>
          <h1 className="detail-name">{species.name}</h1>
          <p className="detail-sci">{species.scientificName}</p>
        </div>
        <SpeciesMedia species={species} mode="color" className="detail-ref-mini" />
      </div>

      {species.caution && (
        <div className="caution-banner" role="alert">
          <Icon name="alert" size={20} />
          <div>
            <strong>注意：</strong>
            <RubyText text={species.caution} />
          </div>
        </div>
      )}

      {status.entries.length > 1 && (
        <div className="entry-switcher" role="tablist" aria-label="記録の切り替え">
          {status.entries.map((e, idx) => (
            <button
              key={e.entryId}
              type="button"
              role="tab"
              aria-selected={e.entryId === activeEntry.entryId}
              className={`entry-tab ${e.entryId === activeEntry.entryId ? 'is-active' : ''}`}
              onClick={() => {
                setSelectedEntryId(e.entryId);
                setPhotoIndex(photosWithPins(e)[0].index);
                setActivePinClueId(null);
              }}
            >
              #{status.entries.length - idx} {formatDateJP(e.capturedAt)}（{getSeasonLabel(e.season)}）
            </button>
          ))}
        </div>
      )}

      <div className="detail-photo-frame">
        <PhotoDisplay photo={activeEntry.photos[photoIndex]} className="is-whole" />
        {shownPins.map((pin) => {
          const text = stripRuby(species.clues.find((c) => c.clueId === pin.clueId).text);
          const active = activePinClueId === pin.clueId;
          return (
            <button
              key={pin.clueId}
              type="button"
              className={`photo-pin-anchor detail-pin-btn ${active ? 'is-highlighted' : ''}`}
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
              onClick={() => setActivePinClueId(active ? null : pin.clueId)}
              aria-label={`丸${pin.num} ${text}`}
            >
              <span className="photo-pin-dot">
                <span className="photo-pin-num">{pin.num}</span>
              </span>
              {active && <span className={`photo-pin-tag ${pin.x > 0.4 ? 'tag-left' : ''}`}>{text}</span>}
            </button>
          );
        })}
      </div>

      {activeEntry.photos.length > 1 && (
        <div className="evidence-photo-switcher detail-photo-switcher" role="group" aria-label="写真の切り替え">
          {activeEntry.photos.map((photo, index) => {
            const count = activeEntry.pins.filter((p) => p.photoIndex === index).length;
            return (
              <button
                key={index}
                type="button"
                aria-pressed={index === photoIndex}
                aria-label={`写真${index + 1}（丸${count}個）`}
                className={`photo-switch-btn ${index === photoIndex ? 'is-active' : ''}`}
                onClick={() => setPhotoIndex(index)}
              >
                <PhotoDisplay photo={photo} className="photo-switch-img" alt="" />
                <span className="photo-switch-num">{index + 1}</span>
                {count > 0 && <span className="photo-switch-badge">{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="detail-card-section">
        <h2 className="section-heading">見つけた手がかり（{status.verifiedClueIds.length}/3）</h2>
        <ul className="clue-check-list">
          {species.clues.map((clue, index) => {
            const verified = status.verifiedClueIds.includes(clue.clueId);
            const pin = activeEntry.pins.find((p) => p.clueId === clue.clueId);
            const note = pin ? `写真${pin.photoIndex + 1}に丸` : verified ? '別の日の記録で確認' : 'まだ見つけていない';
            const body = (
              <>
                <span className="clue-marker">{verified ? index + 1 : '残'}</span>
                <span className="clue-check-body">
                  <span>
                    <RubyText text={clue.text} />
                  </span>
                  <span className="clue-pin-meta">{note}</span>
                </span>
              </>
            );
            const className = `clue-check-item ${verified ? 'is-verified' : 'is-remaining'} ${activePinClueId === clue.clueId ? 'is-highlighted' : ''}`;
            return (
              <li key={clue.clueId}>
                {pin ? (
                  <button
                    type="button"
                    className={`${className} is-clickable`}
                    onClick={() => {
                      setPhotoIndex(pin.photoIndex);
                      setActivePinClueId(clue.clueId);
                    }}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={className}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="detail-card-section">
        <h2 className="section-heading">記録した季節</h2>
        <div className="season-stamps-row">
          {SEASONS.map((s) => {
            const marked = status.seasons.includes(s.id);
            return (
              <div key={s.id} className={`season-stamp-box ${marked ? 'is-marked' : ''}`}>
                <SeasonMotif seasonId={s.id} />
                <span className="season-stamp-char">{s.label}</span>
                <span className="season-stamp-sub">{marked ? '記録あり' : 'まだ'}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="detail-card-section">
        <h2 className="section-heading">どんな植物？</h2>
        <p className="detail-desc">
          <RubyText text={species.description} />
        </p>
        <dl className="detail-meta-list">
          <div>
            <dt>見つけた場所</dt>
            <dd>{spot ? <RubyText text={spot.name} /> : '森'}</dd>
          </div>
          <div>
            <dt>記録日</dt>
            <dd>
              {formatDateJP(activeEntry.capturedAt)}（{getSeasonLabel(activeEntry.season)}）
            </dd>
          </div>
        </dl>
      </div>

      {activeEntry.judgment && (
        <details className="detail-card-section detail-ai-record">
          <summary className="section-heading">登録したときのAI参考判定</summary>
          <JudgmentCard judgment={activeEntry.judgment} currentSpeciesId={species.speciesId} currentLabel="登録した植物" />
        </details>
      )}

      <div className="detail-danger-zone">
        <button type="button" className="btn-danger-ghost" onClick={() => setConfirming(true)}>
          <Icon name="trash" size={18} />
          <span>この記録を消す</span>
        </button>
      </div>

      {confirming && (
        <ConfirmDialog
          title="この記録を消しますか？"
          body="この記録だけで見つけた手がかりは減り、ランクも戻ります。"
          action="記録を消す"
          onConfirm={() => onDeleteEntry(activeEntry.entryId)}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  );
}
