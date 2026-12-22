import { Fragment } from 'react';

/** ふりがなの記法 {漢字|かんじ} を、<ruby> にして表示します。 */
export function RubyText({ text }) {
  if (!text) return null;
  const parts = String(text).split(/(\{[^|{}]+\|[^|{}]+\})/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\{([^|{}]+)\|([^|{}]+)\}$/);
        if (m) {
          return (
            <ruby key={i}>
              {m[1]}
              <rt>{m[2]}</rt>
            </ruby>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

/** ふりがなの記法を外し、漢字だけにします。 */
export function stripRuby(text) {
  if (!text) return '';
  return String(text).replace(/\{([^|{}]+)\|[^|{}]+\}/g, '$1');
}
