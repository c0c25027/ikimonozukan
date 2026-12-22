import { useState } from 'react';
import { SPECIES, SPOTS } from '../data/game-data.js';
import { RubyText, stripRuby } from '../lib/ruby.jsx';
import { formatDateJP, getSeasonLabel, photosWithPins } from '../lib/rules.js';
import { Icon } from './icons.jsx';
import { PinnedPhoto } from './PinnedPhoto.jsx';

/** 自由研究に使える、A4 1枚の観察シートです。 */
export function ReportView({ entry, nickname, onBack }) {
  const [wonderNote, setWonderNote] = useState('');
  const species = entry ? SPECIES.find((s) => s.speciesId === entry.speciesId) : null;
  const spot = entry ? SPOTS.find((s) => s.spotId === entry.spotId) : null;

  if (!entry || !species) {
    return (
      <section className="page-scroll">
        <button type="button" className="btn-secondary" onClick={onBack}>
          戻る
        </button>
      </section>
    );
  }

  return (
    <section className="page-scroll report-screen" aria-label="観察シート">
      <div className="report-toolbar no-print">
        <button type="button" className="btn-ghost" onClick={onBack}>
          <Icon name="back" size={18} />
          <span>戻る</span>
        </button>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <Icon name="print" size={18} />
          <span>印刷する</span>
        </button>
      </div>

      <article className="a4-sheet">
        <header className="a4-header">
          <div>
            <span className="survey-code">FIELD OBSERVATION SHEET</span>
            <h1 className="a4-title">植物観察シート：{species.name}</h1>
            <p className="a4-sci">{species.scientificName}</p>
          </div>
          <div className="a4-meta-grid">
            <div>
              <span>調査者</span>
              <strong>{nickname || '探検家'}</strong>
            </div>
            <div>
              <span>記録日</span>
              <strong>
                {formatDateJP(entry.capturedAt)}（{getSeasonLabel(entry.season)}）
              </strong>
            </div>
            <div>
              <span>場所</span>
              <strong>{spot ? stripRuby(spot.name) : '森'}</strong>
            </div>
          </div>
        </header>

        <div className="a4-main-grid">
          <div className="a4-photos">
            {photosWithPins(entry).map(({ photo, index, pins }) => (
              <figure key={index}>
                <PinnedPhoto photo={photo} pins={pins} />
                {entry.photos.length > 1 && <figcaption>写真{index + 1}</figcaption>}
              </figure>
            ))}
          </div>

          <div className="a4-clues-box">
            <h2 className="a4-subhead">つけた丸と手がかり</h2>
            <ol className="a4-clue-list">
              {species.clues.map((clue, index) => {
                const pinned = entry.pins.some((p) => p.clueId === clue.clueId);
                return (
                  <li key={clue.clueId} className="a4-clue-item">
                    <span className={`a4-pin-num ${pinned ? 'has-pin' : ''}`}>{index + 1}</span>
                    <span>
                      <RubyText text={clue.text} />
                      {!pinned && <span className="a4-not-seen">（この日は見えなかった）</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="a4-desc">
              <RubyText text={species.description} />
            </p>
            {species.caution && (
              <p className="a4-caution">
                注意：<RubyText text={species.caution} />
              </p>
            )}
          </div>
        </div>

        <div className="a4-wonder-box">
          <label htmlFor="wonder-input" className="a4-subhead">
            なぜだろう？と思ったこと
          </label>
          <textarea
            id="wonder-input"
            className="a4-textarea"
            rows={4}
            value={wonderNote}
            onChange={(e) => setWonderNote(e.target.value)}
            placeholder="気づいたこと、疑問に思ったこと、別の季節に確かめたいことを記入しよう"
          />
        </div>

        <footer className="a4-footer">
          <span>いきものずかん ・ 野外調査シート</span>
          <span>見本とサンプルの画像は生成AI(Gemini)で作成</span>
        </footer>
      </article>
    </section>
  );
}
