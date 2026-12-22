import { useState } from 'react';
import { SPECIES } from '../data/game-data.js';

/** まだ何も確かめていない状態です。 */
const EMPTY = { pins: [], unseenIds: [], clueIndex: 0 };

/**
 * 証拠さがしの途中の状態です。丸・「見えない」・進み具合を、かげ(植物)ごとに別々に持ちます。
 * 別のかげに切り替えても写し取らず、元のかげに戻ると元の丸が出ます。
 * @param {string|null} initialSpeciesId
 */
export function useEvidence(initialSpeciesId) {
  const [speciesId, setSpeciesId] = useState(initialSpeciesId);
  const [bySpecies, setBySpecies] = useState({});

  const species = SPECIES.find((s) => s.speciesId === speciesId) ?? null;
  const evidence = bySpecies[speciesId] ?? EMPTY;
  const clue = species?.clues[evidence.clueIndex] ?? null;

  const update = (change) =>
    setBySpecies((all) => ({ ...all, [speciesId]: { ...EMPTY, ...all[speciesId], ...change } }));

  return {
    species,
    clue,
    ...evidence,
    selectSpecies: setSpeciesId,
    goToClue: (clueIndex) => update({ clueIndex }),
    /** @param {string} id そのかげにつけた丸の数を返します */
    countPins: (id) => bySpecies[id]?.pins.length ?? 0,
    /** 今の手がかりに丸をつけます。つけ直すと、前の丸を置き換えます。 */
    placePin: (x, y, photoIndex) =>
      update({
        pins: [
          ...evidence.pins.filter((p) => p.clueId !== clue.clueId),
          { clueId: clue.clueId, num: evidence.clueIndex + 1, x, y, photoIndex },
        ].sort((a, b) => a.num - b.num),
        unseenIds: evidence.unseenIds.filter((id) => id !== clue.clueId),
      }),
    /** 今の手がかりを「見えない」にして、次に進みます。 */
    markUnseen: (nextIndex) =>
      update({
        pins: evidence.pins.filter((p) => p.clueId !== clue.clueId),
        unseenIds: [...new Set([...evidence.unseenIds, clue.clueId])],
        clueIndex: nextIndex,
      }),
  };
}
