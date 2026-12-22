import { SEASONS } from '../data/constants.js';
import { RANKS, SPECIES } from '../data/game-data.js';

/** 「謎のまま残す」を選んだ記録の speciesId です。 */
export const UNKNOWN = 'unknown';

/** 月から季節を求めます。 */
export function getCurrentSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export function getSeasonLabel(seasonId) {
  const found = SEASONS.find((s) => s.id === seasonId);
  return found ? found.label : '冬';
}

export function formatDateJP(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

/** 確かめた手がかりの集まりです。同じ植物の同じ手がかりは、1回だけ数えます。 */
export function getVerifiedClueIds(entries) {
  const set = new Set();
  for (const entry of entries) {
    if (!entry || entry.speciesId === UNKNOWN) continue;
    const sp = SPECIES.find((s) => s.speciesId === entry.speciesId);
    if (!sp) continue;
    const validIds = new Set(sp.clues.map((c) => c.clueId));
    for (const pin of entry.pins || []) {
      if (validIds.has(pin.clueId)) {
        set.add(pin.clueId);
      }
    }
  }
  return set;
}

/** 今のランクと、次のランクまでの数を求めます。 */
export function getRankInfo(entries) {
  const verifiedSet = getVerifiedClueIds(entries);
  const verifiedCount = verifiedSet.size;
  let currentRank = RANKS[0];
  let nextRank = null;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (verifiedCount >= RANKS[i].need) {
      currentRank = RANKS[i];
      nextRank = RANKS[i + 1] || null;
    }
  }
  const remainingToNext = nextRank ? Math.max(0, nextRank.need - verifiedCount) : 0;
  const span = nextRank ? nextRank.need - currentRank.need : 1;
  const inSpan = nextRank ? verifiedCount - currentRank.need : 1;
  const progressPercent = nextRank ? Math.min(100, Math.round((inSpan / span) * 100)) : 100;
  return {
    currentRank,
    nextRank,
    verifiedCount,
    totalClues: SPECIES.reduce((sum, s) => sum + s.clues.length, 0),
    remainingToNext,
    progressPercent,
  };
}

/** 1種の状態(shadow / discovered / clues / complete)と、残りの手がかり・季節を求めます。 */
export function getSpeciesStatus(speciesId, entries) {
  const sp = SPECIES.find((s) => s.speciesId === speciesId);
  if (!sp) {
    return {
      state: 'shadow',
      verifiedClueIds: [],
      remainingClues: [],
      seasons: [],
      entries: [],
      latestEntry: null,
    };
  }
  const matched = entries.filter((e) => e.speciesId === speciesId);
  if (matched.length === 0) {
    return {
      state: 'shadow',
      verifiedClueIds: [],
      remainingClues: sp.clues,
      seasons: [],
      entries: [],
      latestEntry: null,
    };
  }
  const verifiedSet = new Set();
  const seasonSet = new Set();
  for (const e of matched) {
    if (e.season) seasonSet.add(e.season);
    for (const p of e.pins || []) {
      verifiedSet.add(p.clueId);
    }
  }
  const verifiedClueIds = sp.clues.map((c) => c.clueId).filter((id) => verifiedSet.has(id));
  const remainingClues = sp.clues.filter((c) => !verifiedSet.has(c.clueId));
  let state = 'discovered';
  if (verifiedClueIds.length >= sp.clues.length) {
    state = 'complete';
  } else if (verifiedClueIds.length > 0) {
    state = 'clues';
  }
  const sorted = [...matched].sort((a, b) => new Date(b.capturedAt) - new Date(a.capturedAt));
  return {
    state,
    verifiedClueIds,
    remainingClues,
    seasons: Array.from(seasonSet),
    entries: sorted,
    latestEntry: sorted[0] || null,
  };
}

/** 場所ごとの、見つけた種類の数を求めます。 */
export function getSpotProgress(spot, entries) {
  let discoveredCount = 0;
  for (const spId of spot.species) {
    const st = getSpeciesStatus(spId, entries);
    if (st.state !== 'shadow') discoveredCount += 1;
  }
  const spotEntries = entries.filter((e) => e.spotId === spot.spotId);
  return {
    discoveredCount,
    totalCount: spot.species.length,
    hasAnyDiscovery: discoveredCount > 0 || spotEntries.length > 0,
  };
}

export function getAllVisitedSeasons(entries) {
  const set = new Set();
  for (const e of entries) {
    if (e.season) set.add(e.season);
  }
  return Array.from(set);
}

export function getDiscoveredSpeciesCount(entries) {
  return SPECIES.filter((s) => getSpeciesStatus(s.speciesId, entries).state !== 'shadow').length;
}

/**
 * 丸がついた写真だけを、丸と組にして返します。丸が1つもないときは、1枚目だけを返します。
 * @param {import('../domain/types.js').FieldEntry} entry
 * @returns {Array<{ photo: string, index: number, pins: import('../domain/types.js').Pin[] }>}
 */
export function photosWithPins(entry) {
  const all = entry.photos.map((photo, index) => ({
    photo,
    index,
    pins: entry.pins.filter((p) => p.photoIndex === index),
  }));
  const pinned = all.filter((item) => item.pins.length > 0);
  return pinned.length > 0 ? pinned : all.slice(0, 1);
}
