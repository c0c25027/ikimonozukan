import { PhotoDisplay } from './media.jsx';

/**
 * 丸をつけた写真です。写真は、丸をつけたときと同じ 4:3 の枠に全体を収めます。
 * 枠の形をどの画面でもそろえるため、丸の位置がずれません。
 * @param {{ photo: string, pins: import('../domain/types.js').Pin[], className?: string, children?: import('react').ReactNode }} props
 */
export function PinnedPhoto({ photo, pins, className = '', children }) {
  return (
    <div className={`pinned-photo ${className}`}>
      <PhotoDisplay photo={photo} className="is-whole" />
      {pins.map((pin) => (
        <span key={pin.clueId} className="pinned-ring" style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}>
          <span className="pinned-num">{pin.num}</span>
        </span>
      ))}
      {children}
    </div>
  );
}
