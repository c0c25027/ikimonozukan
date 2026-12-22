import { useMemo, useState } from 'react';
import { SEASONS } from '../data/constants.js';
import { RANKS } from '../data/game-data.js';
import { RubyText } from '../lib/ruby.jsx';
import { getAllVisitedSeasons, getDiscoveredSpeciesCount, getRankInfo } from '../lib/rules.js';
import { AppNote } from './AppNote.jsx';
import { FeatureIconImg, Icon, RankCrestIllustration, SeasonMotif } from './icons.jsx';
import { ConfirmDialog } from './Modal.jsx';

/** ランク、見つけた種類、訪れた季節、設定の画面です。 */
export function ExplorerView({
  entries,
  nickname,
  onSaveNickname,
  soundEnabled,
  onToggleSound,
  reducedMotion,
  onToggleReducedMotion,
  onClearAll,
}) {
  const rankInfo = useMemo(() => getRankInfo(entries), [entries]);
  const discoveredCount = useMemo(() => getDiscoveredSpeciesCount(entries), [entries]);
  const visitedSeasons = useMemo(() => getAllVisitedSeasons(entries), [entries]);
  const [nameDraft, setNameDraft] = useState(nickname);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveName = (e) => {
    e.preventDefault();
    onSaveNickname(nameDraft.trim());
  };

  return (
    <section className="page-scroll" aria-label="探検家のページ">
      <header className="page-header page-header-illustrated">
        <div>
          <span className="survey-code">EXPLORER RECORD</span>
          <h1 className="page-title">
            {nickname ? `${nickname}の調査記録` : '探検家のページ'}
          </h1>
        </div>
        <FeatureIconImg name="notebook" size={52} alt="" />
      </header>

      <div className="explorer-rank-card">
        <div className="rank-card-top">
          <div className="rank-crest-wrap">
            <RankCrestIllustration level={rankInfo.currentRank.level} />
            <div>
              <span className="survey-code">RANK {rankInfo.currentRank.level} / 6</span>
              <h2 className="rank-title-big">
                <RubyText text={rankInfo.currentRank.name} />
              </h2>
            </div>
          </div>
          <div className="rank-clue-big">
            <strong>{rankInfo.verifiedCount}</strong>
            <span>/ {rankInfo.totalClues} 手がかり</span>
          </div>
        </div>

        <div
          className="scale-bar"
          role="progressbar"
          aria-label="次のランクまで"
          aria-valuenow={rankInfo.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="scale-fill" style={{ width: `${rankInfo.progressPercent}%` }} />
        </div>

        <p className="muted-note">
          {rankInfo.nextRank ? (
            <>
              次の「<RubyText text={rankInfo.nextRank.name} />」まで、あと手がかり{' '}
              {rankInfo.remainingToNext}個
            </>
          ) : (
            'すべての手がかりを見つけた。'
          )}
        </p>

        <div className="rank-ladder">
          {RANKS.map((r) => {
            const reached = rankInfo.verifiedCount >= r.need;
            return (
              <div key={r.level} className={`ladder-step ${reached ? 'is-reached' : ''}`}>
                <span className="ladder-lv">Lv.{r.level}</span>
                <span className="ladder-name">
                  <RubyText text={r.name} />
                </span>
                <span className="ladder-need">{r.need}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="explorer-stats-row">
        <div className="stat-box">
          <span className="survey-code">SPECIES</span>
          <strong className="stat-num">{discoveredCount} / 6</strong>
          <span className="stat-label">見つけた種類</span>
        </div>
        <div className="stat-box">
          <span className="survey-code">SEASONS</span>
          <strong className="stat-num">{visitedSeasons.length} / 4</strong>
          <span className="stat-label">訪れた季節</span>
        </div>
      </div>

      <div className="detail-card-section">
        <h2 className="section-heading">訪れた季節</h2>
        <div className="season-stamps-row">
          {SEASONS.map((s) => {
            const visited = visitedSeasons.includes(s.id);
            return (
              <div key={s.id} className={`season-stamp-box ${visited ? 'is-marked' : ''}`}>
                <SeasonMotif seasonId={s.id} />
                <span className="season-stamp-char">{s.label}</span>
                <span className="season-stamp-sub">{visited ? '記録あり' : 'まだ'}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="detail-card-section">
        <h2 className="section-heading">設定</h2>
        <form className="setting-name-form" onSubmit={handleSaveName}>
          <label htmlFor="explorer-nick" className="setting-label">
            ニックネーム
          </label>
          <div className="nick-row">
            <input
              id="explorer-nick"
              type="text"
              className="text-input"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="例：どんぐり"
              maxLength={16}
            />
            <button type="submit" className="btn-secondary">
              保存
            </button>
          </div>
        </form>

        <div className="toggle-row">
          <div>
            <p className="setting-label">BGM・効果音</p>
            <p className="muted-note">森の音楽と、押したときや発表のときの音</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            className={`toggle-btn ${soundEnabled ? 'is-on' : ''}`}
            onClick={onToggleSound}
          >
            {soundEnabled ? 'オン' : 'オフ'}
          </button>
        </div>

        <div className="toggle-row">
          <div>
            <p className="setting-label">動きを控えめにする</p>
            <p className="muted-note">演出を飛ばして、結果だけを見せます</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            className={`toggle-btn ${reducedMotion ? 'is-on' : ''}`}
            onClick={onToggleReducedMotion}
          >
            {reducedMotion ? 'オン' : 'オフ'}
          </button>
        </div>

        <div className="clear-all-row">
          <button
            type="button"
            className="btn-danger-ghost"
            onClick={() => setConfirmClear(true)}
          >
            <Icon name="trash" size={18} />
            <span>すべての記録を消す</span>
          </button>
        </div>
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="すべての記録を消しますか？"
          body="図鑑とランクが最初に戻ります。消した写真は、元に戻せません。"
          action="すべて消す"
          onConfirm={() => {
            setNameDraft('');
            onClearAll();
          }}
          onClose={() => setConfirmClear(false)}
        />
      )}

      <AppNote />
    </section>
  );
}
