import { useCallback, useEffect, useRef, useState } from 'react';

/** 観察の途中と発表の画面です。「戻る」や「進む」では開き直さず、地図を見せます(同じ観察の二重の登録を防ぎます)。 */
const ONE_WAY = ['capture', 'evidence', 'reveal'];

/**
 * 画面の切り替えと、ブラウザの「戻る」「進む」を受け持ちます。
 * 写真は大きく、履歴に入れられないため、履歴には番号だけを入れ、画面の内容はメモリに持ちます。
 */
export function useScreens() {
  const [screen, setScreen] = useState({ name: 'start' });
  const visited = useRef([screen]);

  useEffect(() => {
    history.replaceState({ index: 0 }, '');
    const onPopState = (event) => {
      const target = visited.current[event.state?.index] ?? { name: 'start' };
      setScreen(ONE_WAY.includes(target.name) ? { name: 'map' } : target);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const go = useCallback((name, params = {}) => {
    const next = { name, ...params };
    const index = (history.state?.index ?? 0) + 1;
    visited.current = [...visited.current.slice(0, index), next];
    history.pushState({ index }, '');
    setScreen(next);
  }, []);

  return { screen, go };
}
