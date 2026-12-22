import { useEffect, useMemo, useRef, useState } from 'react';
import { SPOTS } from './data/game-data.js';
import {
  getCurrentSeason,
  getRankInfo,
  getSpotProgress,
  getVerifiedClueIds,
  UNKNOWN,
} from './lib/rules.js';
import { useScreens } from './lib/useScreens.js';
import { useSoundEffects } from './lib/useSoundEffects.js';
import { fieldGuideRepository } from './services/FieldGuideRepository.js';
import { identification } from './services/identification.js';
import { CaptureView } from './ui/CaptureView.jsx';
import { EvidenceView } from './ui/EvidenceView.jsx';
import { ExplorerView } from './ui/ExplorerView.jsx';
import { GuideDetailView } from './ui/GuideDetailView.jsx';
import { GuideView } from './ui/GuideView.jsx';
import { HowToGuideModal } from './ui/HowToGuideModal.jsx';
import { Icon } from './ui/icons.jsx';
import { AnimatedForestBackdrop, BootLoader, JudgeLoader } from './ui/loaders.jsx';
import { MapView } from './ui/MapView.jsx';
import { ReportView } from './ui/ReportView.jsx';
import { RevealView } from './ui/RevealView.jsx';
import { StartView } from './ui/StartView.jsx';

const BOOT_MS = 1150;
/** 判定の演出を見せる、いちばん短い時間です(ミリ秒)。 */
const JUDGE_MIN_MS = 4000;
const TABS = [
  { id: 'map', label: '地図', icon: 'map' },
  { id: 'guide', label: '図鑑', icon: 'book' },
  { id: 'explorer', label: '探検家', icon: 'compass' },
];
/** 記録の番号を作ります。crypto.randomUUID は、http で開いたスマートフォンでは使えないためです。 */
const newEntryId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 押したボタンの種類に合う音を選びます。 */
function soundFor(button) {
  if (button.matches('.btn-abort, .btn-ghost, .howto-close-btn')) return 'playBack';
  if (button.matches('.btn-primary')) return 'playConfirm';
  return 'playTap';
}

/**
 * アプリの本体です。画面の切り替え、記録と設定の読み書き、音を受け持ちます。
 * 画面(screen.name): start / map / guide / explorer / detail / report / capture / evidence / reveal
 */
export function App() {
  const [entries, setEntries] = useState([]);
  const [settings, setSettings] = useState(() => ({
    nickname: '',
    soundEnabled: true,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));
  const { screen, go } = useScreens();
  const [selectedSpotId, setSelectedSpotId] = useState(null);
  const [clearingSpotId, setClearingSpotId] = useState(null);
  const [booting, setBooting] = useState(!settings.reducedMotion);
  const [judging, setJudging] = useState(null);
  const [showHowTo, setShowHowTo] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [ripple, setRipple] = useState(null);
  const contentRef = useRef(null);
  const firstScreen = useRef(true);

  const { nickname, soundEnabled, reducedMotion } = settings;
  const sound = useSoundEffects(soundEnabled);
  const season = useMemo(() => getCurrentSeason(), []);
  const discoveredIds = useMemo(
    () => [...new Set(entries.map((e) => e.speciesId).filter((id) => id !== UNKNOWN))],
    [entries],
  );

  useEffect(() => {
    Promise.all([fieldGuideRepository.listEntries(), fieldGuideRepository.loadSettings()])
      .then(([saved, savedSettings]) => {
        setEntries(saved);
        setSettings((now) => ({ ...now, ...savedSettings }));
      })
      .catch((cause) => {
        console.error(cause);
        setStorageFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!booting) return undefined;
    const timer = setTimeout(() => setBooting(false), BOOT_MS);
    return () => clearTimeout(timer);
  }, [booting]);

  // 画面が変わったら、スクロールと、読み上げやキーボードの位置を先頭に戻します
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    window.scrollTo(0, 0);
    contentRef.current.focus({ preventScroll: true });
  }, [screen]);

  const changeSettings = (change) => {
    const next = { ...settings, ...change };
    setSettings(next);
    fieldGuideRepository.saveSettings(next).catch(() => setStorageFailed(true));
  };

  const handlePointerDown = (event) => {
    sound.startBgmIfReady();
    const button = event.target.closest('button, a');
    if (button) sound[soundFor(button)]();
    if (!reducedMotion) setRipple({ x: event.clientX, y: event.clientY, key: event.timeStamp });
  };

  /** 参考判定を頼みます。演出が短すぎないように、返事が早くても少し待ちます。 */
  const judge = async (photos) => {
    setJudging({ photoCount: photos.length });
    sound.playAiStart();
    sound.startAiLoop();
    try {
      const [result] = await Promise.all([
        identification.judge(photos),
        wait(reducedMotion ? 0 : JUDGE_MIN_MS),
      ]);
      sound.playAiDone();
      return result;
    } finally {
      sound.stopAiLoop();
      setJudging(null);
    }
  };

  /** 観察を記録します。「謎の標本」の続きは、見つけた日・場所・季節を変えずに書き換えます。 */
  const saveEntry = async ({ speciesId, pins, judgment }) => {
    const { spotId, photos, original } = screen;
    const entry = {
      entryId: original?.entryId ?? newEntryId(),
      capturedAt: original?.capturedAt ?? new Date().toISOString(),
      season: original?.season ?? season,
      spotId,
      speciesId,
      photos,
      pins,
      judgment,
    };
    await fieldGuideRepository.saveEntry(entry);
    sound.playRegister();
    const next = [entry, ...entries.filter((e) => e.entryId !== entry.entryId)].sort((a, b) =>
      b.capturedAt.localeCompare(a.capturedAt),
    );
    const spot = SPOTS.find((s) => s.spotId === spotId);
    const before = getRankInfo(entries);
    setEntries(next);
    go('reveal', {
      entry,
      prevRankLevel: before.currentRank.level,
      prevProgressPercent: before.progressPercent,
      newRankInfo: getRankInfo(next),
      newlyAddedClues: Math.max(0, getVerifiedClueIds(next).size - getVerifiedClueIds(entries).size),
      clearedSpotId: getSpotProgress(spot, entries).hasAnyDiscovery ? null : spotId,
    });
  };

  const deleteEntry = async (entryId) => {
    try {
      await fieldGuideRepository.deleteEntry(entryId);
    } catch (cause) {
      console.error(cause);
      setStorageFailed(true);
      return;
    }
    const next = entries.filter((e) => e.entryId !== entryId);
    setEntries(next);
    if (screen.name === 'detail' && !next.some((e) => e.speciesId === screen.speciesId)) go('guide');
  };

  const clearAll = async () => {
    try {
      await fieldGuideRepository.clearAll();
    } catch (cause) {
      console.error(cause);
      setStorageFailed(true);
      return;
    }
    setEntries([]);
    setSettings((now) => ({ ...now, nickname: '' }));
    setSelectedSpotId(null);
  };

  const backToMap = () => {
    const { clearedSpotId } = screen;
    // 開いていた場所のシートを閉じ、もやが晴れるところを見せます
    setSelectedSpotId(null);
    go('map');
    if (clearedSpotId) {
      setClearingSpotId(clearedSpotId);
      setTimeout(() => setClearingSpotId(null), 1600);
    }
  };

  const activeTab = { detail: 'guide', report: 'guide' }[screen.name] ?? screen.name;
  const showTabs = TABS.some((tab) => tab.id === activeTab);

  const views = {
    start: () => (
      <StartView
        reducedMotion={reducedMotion}
        onStart={() => {
          sound.playBoot();
          go('map');
        }}
      />
    ),
    map: () => (
      <MapView
        entries={entries}
        currentSeason={season}
        selectedSpotId={selectedSpotId}
        onSelectSpot={setSelectedSpotId}
        onStartChase={(spotId, targetSpeciesId) => go('capture', { spotId, targetSpeciesId })}
        clearingSpotId={clearingSpotId}
      />
    ),
    capture: () => (
      <CaptureView
        spotId={screen.spotId}
        targetSpeciesId={screen.targetSpeciesId}
        onPhotoReady={(photos) => go('evidence', { spotId: screen.spotId, targetSpeciesId: screen.targetSpeciesId, photos })}
        onAbort={() => go('map')}
        onPlayShutter={sound.playShutter}
      />
    ),
    evidence: () => (
      <EvidenceView
        spotId={screen.spotId}
        initialSpeciesId={screen.targetSpeciesId ?? null}
        photos={screen.photos}
        discoveredIds={discoveredIds}
        onJudge={judge}
        onSave={saveEntry}
        onAbort={() => go('map')}
        onPlayPin={sound.playPin}
      />
    ),
    reveal: () => (
      <RevealView
        entry={screen.entry}
        prevRankLevel={screen.prevRankLevel}
        prevProgressPercent={screen.prevProgressPercent}
        newRankInfo={screen.newRankInfo}
        newlyAddedClues={screen.newlyAddedClues}
        reducedMotion={reducedMotion}
        nickname={nickname}
        onSaveNickname={(value) => changeSettings({ nickname: value })}
        onFinishToMap={backToMap}
        onOpenGuide={() => go('guide')}
        onPlayReveal={sound.playReveal}
      />
    ),
    guide: () => (
      <GuideView
        entries={entries}
        onOpenSpecies={(speciesId) => go('detail', { speciesId })}
        onRetryUnknown={(original) => go('evidence', { spotId: original.spotId, photos: original.photos, original })}
        onDeleteEntry={deleteEntry}
      />
    ),
    detail: () => (
      <GuideDetailView
        speciesId={screen.speciesId}
        entries={entries}
        onBack={() => go('guide')}
        onOpenReport={(entryId) => go('report', { entryId, speciesId: screen.speciesId })}
        onDeleteEntry={deleteEntry}
      />
    ),
    report: () => (
      <ReportView
        entry={entries.find((e) => e.entryId === screen.entryId)}
        nickname={nickname}
        onBack={() => go('detail', { speciesId: screen.speciesId })}
      />
    ),
    explorer: () => (
      <ExplorerView
        entries={entries}
        nickname={nickname}
        onSaveNickname={(value) => changeSettings({ nickname: value })}
        soundEnabled={soundEnabled}
        onToggleSound={() => changeSettings({ soundEnabled: !soundEnabled })}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => changeSettings({ reducedMotion: !reducedMotion })}
        onClearAll={clearAll}
      />
    ),
  };

  return (
    <div className={`app-root ${reducedMotion ? 'reduced-motion' : ''}`} onPointerDown={handlePointerDown}>
      {ripple && (
        <span
          key={ripple.key}
          className="global-green-ripple no-print"
          style={{ left: `${ripple.x}px`, top: `${ripple.y}px` }}
          onAnimationEnd={() => setRipple(null)}
          aria-hidden="true"
        />
      )}
      <div className="mobile-frame-shell">
        <AnimatedForestBackdrop />
        <header className="app-topbar no-print">
          <span className="app-brand">いきものずかん</span>
          <button type="button" className="floating-howto-btn" onClick={() => setShowHowTo(true)}>
            <span className="howto-q-badge" aria-hidden="true">
              ?
            </span>
            <span>使い方</span>
          </button>
          <button
            type="button"
            className={`floating-sound-btn ${soundEnabled ? 'is-on' : ''}`}
            aria-pressed={soundEnabled}
            onClick={() => changeSettings({ soundEnabled: !soundEnabled })}
          >
            <span className="sound-wave-dot" aria-hidden="true" />
            <span>音 {soundEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </header>
        {storageFailed && (
          <p className="notice-error no-print" role="alert">
            このブラウザでは、記録を保存できませんでした。プライベートブラウズを使っているときは、ふつうの画面で開き直してください
          </p>
        )}

        <main ref={contentRef} tabIndex={-1} className={`app-content ${showTabs ? 'has-tabs' : ''}`}>
          {views[screen.name]()}
        </main>

        {showTabs && (
          <nav className="bottom-nav no-print" aria-label="画面の切り替え">
            {TABS.map(({ id, label, icon }) => (
              <button
                key={id}
                type="button"
                className={`bottom-tab ${activeTab === id ? 'is-active' : ''}`}
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <Icon name={icon} size={20} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        )}

        {showHowTo && <HowToGuideModal onClose={() => setShowHowTo(false)} reducedMotion={reducedMotion} />}
        {judging && <JudgeLoader demo={!identification.usesNetwork} photoCount={judging.photoCount} />}
        {booting && <BootLoader onSkip={() => setBooting(false)} />}
      </div>
    </div>
  );
}
