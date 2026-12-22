import { useEffect, useRef, useState } from 'react';
import { SPECIMEN_GUIDE_PINS } from '../data/constants.js';
import { SPECIES, SPOTS } from '../data/game-data.js';
import { RubyText, stripRuby } from '../lib/ruby.jsx';
import { useEvidence } from '../lib/useEvidence.js';
import { identification } from '../services/identification.js';
import { Icon } from './icons.jsx';
import { JudgmentCard } from './JudgmentCard.jsx';
import { PhotoDisplay, SpeciesMedia } from './media.jsx';
import { Modal } from './Modal.jsx';

/** 丸をつけられる範囲です。端では、丸が枠からはみ出すためです。 */
const EDGE = 0.05;
const clamp = (value) => Math.max(EDGE, Math.min(1 - EDGE, value));
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

/**
 * お手本の絵に、手がかりの場所を示す丸を重ねます。
 * @param {{ species: object, currentIndex: number|null, pinnedIds: string[], large?: boolean }} props
 *   currentIndex が null のときは、3つとも目立たせます
 */
function GuideRings({ species, currentIndex, pinnedIds, large = false }) {
  return SPECIMEN_GUIDE_PINS[species.speciesId].map((ring, index) => {
    const current = currentIndex === null || currentIndex === index;
    const state = current ? 'is-current' : pinnedIds.includes(ring.clueId) ? 'is-done' : 'is-other';
    return (
      <span
        key={ring.clueId}
        className={`ref-guide-pin ${large ? 'is-large' : ''} ${state}`}
        style={{ left: `${ring.x * 100}%`, top: `${ring.y * 100}%`, width: `${ring.w}%`, height: `${ring.h}%` }}
        aria-hidden="true"
      >
        <span className="ref-guide-num">{ring.num}</span>
      </span>
    );
  });
}

/** かげの一覧です。選ぶと onPick を呼びます。 */
function CandidateGrid({ spot, discoveredIds, currentId, countPins, onPick }) {
  const ordered = [
    ...SPECIES.filter((s) => spot.species.includes(s.speciesId)),
    ...SPECIES.filter((s) => !spot.species.includes(s.speciesId)),
  ];
  return (
    <div className="candidate-grid">
      {ordered.map((species) => {
        const found = discoveredIds.includes(species.speciesId);
        const count = countPins(species.speciesId);
        const current = species.speciesId === currentId;
        return (
          <button
            key={species.speciesId}
            type="button"
            className={`candidate-card ${current ? 'is-active' : ''}`}
            aria-pressed={current}
            onClick={() => onPick(species.speciesId)}
          >
            <SpeciesMedia species={species} mode={found ? 'color' : 'shadow'} named={found} className="candidate-thumb" />
            <span className="candidate-unknown">{found ? species.name : '？？？'}</span>
            {current && <span className="candidate-state">いまの影</span>}
            {count > 0 && <span className="compare-pin-pill">丸 {count}/3</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 写真に証拠の丸をつけ、正体を決める画面です。
 * 段階(phase): pick かげを選ぶ → pinning 丸をつける → check 見くらべる → decide 決める
 * 参考判定は、まだ図鑑にない植物のときだけ途中に入ります。結果は、かげを変えても使い回します。
 */
export function EvidenceView({ spotId, initialSpeciesId, photos, discoveredIds, onJudge, onSave, onAbort, onPlayPin }) {
  const spot = SPOTS.find((s) => s.spotId === spotId);
  const evidence = useEvidence(initialSpeciesId);
  const { species, clue, pins, unseenIds, clueIndex } = evidence;
  const [phase, setPhase] = useState(initialSpeciesId ? 'pinning' : 'pick');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [popup, setPopup] = useState(null);
  const [judgment, setJudgment] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const stageRef = useRef(null);
  const panelRef = useRef(null);

  // 段階が変わったら、先頭から見せます。決める段階では、判定の結果とボタンを見せます
  useEffect(() => {
    if (phase === 'decide') panelRef.current.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [phase]);

  const isNew = species && !discoveredIds.includes(species.speciesId);
  const canJudge = identification.canJudge(photos);
  const pinnedIds = pins.map((p) => p.clueId);
  const currentPin = clue && pins.find((p) => p.clueId === clue.clueId);
  const hideMyRings = phase === 'decide' && judgment !== null;
  const visiblePins = hideMyRings ? [] : pins.filter((p) => p.photoIndex === photoIndex);

  const pickSpecies = (speciesId) => {
    evidence.selectSpecies(speciesId);
    setPopup(null);
    setPhase('pinning');
  };

  const placePin = (x, y) => {
    evidence.placePin(clamp(x), clamp(y), photoIndex);
    navigator.vibrate?.(15);
    onPlayPin();
  };

  const handleStageClick = (event) => {
    if (phase !== 'pinning') return;
    const rect = stageRef.current.getBoundingClientRect();
    setCursor(null);
    placePin((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };

  const handleStageKeyDown = (event) => {
    if (phase !== 'pinning') return;
    const now = cursor ?? { x: 0.5, y: 0.5 };
    if (event.key in ARROWS) {
      event.preventDefault();
      const step = event.shiftKey ? 0.1 : 0.05;
      const [dx, dy] = ARROWS[event.key];
      setCursor({ x: clamp(now.x + dx * step), y: clamp(now.y + dy * step) });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      placePin(now.x, now.y);
    }
  };

  const isLastClue = clueIndex === 2;
  const afterClues = () => setPhase(judgment || !isNew ? 'decide' : 'check');
  const nextClue = () => (isLastClue ? afterClues() : evidence.goToClue(clueIndex + 1));
  const markUnseen = () => {
    evidence.markUnseen(isLastClue ? clueIndex : clueIndex + 1);
    if (isLastClue) afterClues();
  };

  const runJudge = async () => {
    setError(null);
    try {
      setJudgment(await onJudge(photos));
    } catch (cause) {
      setError({ message: cause.message, retriable: cause.retriable });
    }
    setPhase('decide');
  };

  const save = async (speciesId) => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ speciesId, pins, judgment });
    } catch (cause) {
      console.error(cause);
      setError({ message: '保存できませんでした。いらない記録を消してから、もう一度試してください', retriable: false });
      setSaving(false);
    }
  };

  const abortButton = (
    <button type="button" className="btn-abort" onClick={onAbort}>
      <Icon name="back" size={18} />
      <span>やめて地図に戻る</span>
    </button>
  );
  const compareButton = (className, label) => (
    <button type="button" className={className} onClick={() => setPopup('compare')}>
      {label}
    </button>
  );

  if (phase === 'pick') {
    return (
      <div className="flow-screen">
        <div className="flow-topbar">
          {abortButton}
          <h1 className="flow-step-indicator">2 / 3 影を選ぶ</h1>
        </div>
        <div className="flow-content candidate-pick-wrap">
          <div className="candidate-photo-mini">
            <PhotoDisplay photo={photos[0]} className="candidate-photo-img is-whole" />
          </div>
          <h2 className="section-heading">写真の植物に、いちばん近い影はどれ？</h2>
          <p className="muted-note">ちがったら、あとで別の影に変えられます。</p>
          <CandidateGrid spot={spot} discoveredIds={discoveredIds} currentId={null} countPins={evidence.countPins} onPick={pickSpecies} />
          {error && <p className="notice-error" role="alert">{error.message}</p>}
          <button type="button" className="btn-ghost btn-full" disabled={saving} onClick={() => save('unknown')}>
            <span>
              <RubyText text="どれでもない・{謎|なぞ}のまま残す" />
            </span>
          </button>
        </div>
      </div>
    );
  }

  const stepLabel = { pinning: `2 / 3 証拠さがし ${clueIndex + 1}/3`, check: '2 / 3 見くらべる', decide: '3 / 3 正体を決める' };

  return (
    <div className="flow-screen evidence-screen">
      <div className="flow-topbar">
        {abortButton}
        <h1 className="flow-step-indicator">{stepLabel[phase]}</h1>
      </div>

      <div className={`evidence-photo-zone evidence-compare-grid ${phase === 'check' ? 'is-pre-ai-focus' : ''}`}>
        <div className="pin-stage-col">
          <div
            ref={stageRef}
            className={`pin-stage ${phase === 'pinning' ? 'is-interactive' : ''}`}
            onClick={handleStageClick}
            onKeyDown={handleStageKeyDown}
            tabIndex={phase === 'pinning' ? 0 : -1}
            role="application"
            aria-label="自分の写真。特徴が見える場所を押すか、矢印キーで動かして Enter で丸をつけます"
          >
            <PhotoDisplay photo={photos[photoIndex]} className="is-whole" />
            <span className="stage-corner-label">
              あなたの写真{photos.length > 1 && ` ${photoIndex + 1}/${photos.length}`}
            </span>
            {hideMyRings && <span className="stage-ai-clean-note">自分の丸は、いま隠しています</span>}
            {visiblePins.map((pin) => {
              const active = phase === 'pinning' && pin.clueId === clue.clueId;
              const text = species.clues.find((c) => c.clueId === pin.clueId).text;
              return (
                <div
                  key={`${pin.clueId}-${pin.x}-${pin.y}`}
                  className={`photo-pin-anchor pin-pop ${phase === 'check' ? 'is-pre-ai-emphasis' : ''}`}
                  style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                >
                  <span className="photo-pin-dot">
                    <span className="photo-pin-num">{pin.num}</span>
                  </span>
                  {active && (
                    <span className={`photo-pin-tag ${pin.x > 0.4 ? 'tag-left' : ''}`}>{stripRuby(text)}</span>
                  )}
                </div>
              );
            })}
            {phase === 'pinning' && cursor && (
              <div className="kb-crosshair" style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }} aria-hidden="true" />
            )}
            {phase === 'pinning' && !currentPin && (
              <div className="pin-stage-prompt">
                <Icon name="pin" size={15} />
                <span>見えた場所をタップして、丸をつけよう</span>
              </div>
            )}
          </div>
          <p className="sr-only" role="status">
            {phase === 'pinning' && currentPin && `証拠 ${clueIndex + 1} に丸をつけました`}
          </p>
          {photos.length > 1 && (
            <div className="evidence-photo-switcher" role="group" aria-label="写真の切り替え">
              {photos.map((photo, index) => {
                const count = pins.filter((p) => p.photoIndex === index).length;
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
        </div>

        <div className="ref-guide-card">
          <div className="ref-guide-head">
            <span className="ref-guide-title">お手本 ？？？</span>
            <div className="ref-guide-head-btns">
              {phase === 'check' && compareButton('ref-guide-zoom-btn', '他の影とくらべる')}
              <button type="button" className="ref-guide-zoom-btn" onClick={() => setPopup('zoom')}>
                拡大
              </button>
            </div>
          </div>
          <button type="button" className="ref-guide-stage" onClick={() => setPopup('zoom')} aria-label="お手本を拡大する">
            <span className="ref-guide-square">
              <SpeciesMedia species={species} named={false} className="ref-guide-media" />
              <GuideRings species={species} currentIndex={phase === 'pinning' ? clueIndex : null} pinnedIds={pinnedIds} />
            </span>
          </button>
        </div>
      </div>

      <div ref={panelRef} className={`evidence-panel ${phase === 'pinning' ? 'is-sticky' : ''}`}>
        {phase === 'pinning' && (
          <div className="clue-workbench">
            <div className="clue-nav-header">
              <div className="clue-progress-ticks">
                {species.clues.map((c, index) => {
                  const pinned = pinnedIds.includes(c.clueId);
                  const skipped = unseenIds.includes(c.clueId);
                  return (
                    <button
                      key={c.clueId}
                      type="button"
                      className={`clue-tick clue-tick-pill ${index === clueIndex ? 'is-current' : ''} ${pinned ? 'is-pinned' : skipped ? 'is-skipped' : ''}`}
                      onClick={() => evidence.goToClue(index)}
                      aria-current={index === clueIndex ? 'step' : undefined}
                      aria-label={`手がかり${index + 1}${pinned ? '（丸をつけた）' : skipped ? '（見えない）' : ''}`}
                    >
                      <span>{index + 1}</span>
                      {(pinned || skipped) && <span className="clue-tick-state">{pinned ? '済' : '－'}</span>}
                    </button>
                  );
                })}
                <span className="clue-step-caption">手がかり</span>
              </div>
              {compareButton('btn-pin-compare', '他の影とくらべる')}
            </div>
            <p key={clue.clueId} className="clue-statement clue-fade-in">
              <RubyText text={clue.text} />
            </p>
            <div className="clue-actions-row">
              {currentPin && (
                <button type="button" className="btn-primary clue-main-btn" onClick={nextClue}>
                  <Icon name="check" size={18} />
                  <span>{isLastClue ? '次へ進む' : '次の手がかりへ'}</span>
                </button>
              )}
              <button
                type="button"
                className={currentPin ? 'btn-ghost clue-sub-btn' : 'btn-secondary clue-main-btn'}
                onClick={markUnseen}
              >
                この写真では見えない
              </button>
            </div>
          </div>
        )}

        {phase === 'check' && (
          <div className="pre-ai-workbench decide-enter">
            <div className="pre-ai-banner">
              <div className="pre-ai-head">
                <span className="pre-ai-badge">はじめて登録する植物</span>
                <span className="ai-judge-count">つけた丸 {pins.length} / 3</span>
              </div>
              <p className="pre-ai-title">つけた丸とお手本を、もう一度見くらべよう</p>
              <p className="pre-ai-text">
                {!canJudge
                  ? 'この体験版では、自分の写真のAI判定はできません。くらべた結果をもとに、自分で正体を決めよう。'
                  : identification.usesNetwork
                    ? '次に、AIの考えも聞いてみます。写真は、植物を調べる外部のサービス Pl@ntNet に送られます。'
                    : '次に、AIの考えを聞く流れを試せます（用意した例を表示します）。'}
              </p>
            </div>
            <div className="decide-buttons">
              {canJudge ? (
                <>
                  <button type="button" className="btn-primary" onClick={runJudge}>
                    <Icon name="loupe" size={18} />
                    <span>見くらべた・AIの考えを聞く</span>
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setPhase('decide')}>
                    AIに聞かずに自分で決める
                  </button>
                </>
              ) : (
                <button type="button" className="btn-primary" onClick={() => setPhase('decide')}>
                  <Icon name="check" size={18} />
                  <span>見くらべた・正体を決める</span>
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={() => setPhase('pinning')}>
                丸を直す
              </button>
            </div>
          </div>
        )}

        {phase === 'decide' && (
          <div className="decide-workbench decide-enter">
            {judgment && (
              <JudgmentCard
                judgment={judgment}
                currentSpeciesId={species.speciesId}
                currentLabel="いまの影"
                onRepin={pickSpecies}
              />
            )}
            {error && (
              <p className="notice-error" role="alert">
                {error.message}
              </p>
            )}
            {!judgment && canJudge && (!isNew || error?.retriable) && (
              <button type="button" className="btn-secondary btn-full" onClick={runJudge}>
                {error ? 'もう一度AIに聞く' : 'AIの考えも聞く'}
              </button>
            )}
            <div className="decide-buttons">
              <button type="button" className="btn-primary" disabled={saving} onClick={() => save(species.speciesId)}>
                <Icon name="stamp" size={18} />
                <span>正体はこの影だと思う（図鑑に登録）</span>
              </button>
              <div className="decide-secondary-row">
                <button type="button" className="btn-secondary" onClick={() => setPhase('pinning')}>
                  丸を直す
                </button>
                {compareButton('btn-secondary', '他の影とくらべる')}
                <button type="button" className="btn-ghost" disabled={saving} onClick={() => save('unknown')}>
                  <span>
                    <RubyText text="{謎|なぞ}のまま残す" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {popup === 'compare' && (
        <Modal label="他の影とくらべる" className="ref-zoom-backdrop" onClose={() => setPopup(null)}>
          <div className="ref-zoom-modal compare-popup-modal">
            <div className="ref-zoom-head">
              <div>
                <strong>他の影とくらべる</strong>
                <p className="compare-popup-note">つけた丸は、影ごとに残ります。戻れば続きから始められます。</p>
              </div>
              <button type="button" className="btn-ghost ref-zoom-close" onClick={() => setPopup(null)}>
                閉じる
              </button>
            </div>
            <CandidateGrid
              spot={spot}
              discoveredIds={discoveredIds}
              currentId={species.speciesId}
              countPins={evidence.countPins}
              onPick={pickSpecies}
            />
          </div>
        </Modal>
      )}

      {popup === 'zoom' && (
        <Modal label="お手本の拡大" className="ref-zoom-backdrop" onClose={() => setPopup(null)}>
          <div className="ref-zoom-modal">
            <div className="ref-zoom-head">
              <strong>お手本 ？？？</strong>
              <button type="button" className="btn-ghost ref-zoom-close" onClick={() => setPopup(null)}>
                閉じる
              </button>
            </div>
            <div className="ref-zoom-stage">
              <SpeciesMedia species={species} named={false} className="ref-zoom-media" />
              <GuideRings species={species} currentIndex={null} pinnedIds={pinnedIds} large />
            </div>
            <ul className="ref-zoom-legend">
              {species.clues.map((c, index) => (
                <li key={c.clueId} className={phase === 'pinning' && index === clueIndex ? 'is-current' : ''}>
                  <span className="ref-legend-num">{index + 1}</span>
                  <span>
                    <RubyText text={c.text} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Modal>
      )}
    </div>
  );
}
