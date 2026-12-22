import { assetUrl } from '../lib/assets.js';

/** 機能を表す絵です。飾りとして使うときは、alt を空のままにします。 */
export function FeatureIconImg({ name, size = 40, alt = '' }) {
  return (
    <span
      className="feature-icon-badge"
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-hidden={alt ? undefined : 'true'}
    >
      <img src={assetUrl(`icons/${name}.webp`)} alt={alt} className="feature-icon-img" />
    </span>
  );
}

/** 線の太さをそろえたアイコンです。 */
export function Icon({ name, size = 20, className = '' }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
  };
  switch (name) {
    case 'map':
      return (
        <svg {...props}>
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
          <line x1="9" y1="3" x2="9" y2="18" />
          <line x1="15" y1="6" x2="15" y2="21" />
        </svg>
      );
    case 'book':
      return (
        <svg {...props}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <line x1="9" y1="7" x2="16" y2="7" />
          <line x1="9" y1="11" x2="14" y2="11" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...props}>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      );
    case 'image':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <polyline points="21 16 16 11 5 20" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...props}>
          <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'loupe':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16" y2="16" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...props}>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'print':
      return (
        <svg {...props}>
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...props}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </svg>
      );
    case 'back':
      return (
        <svg {...props}>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      );
    case 'stamp':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="6" strokeDasharray="2 2" />
          <polyline points="9 12 11 14 15 10" />
        </svg>
      );
    case 'question':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.1-2.5 3.4" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'close':
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    default:
      return null;
  }
}

/* Scenic botanical illustration for each of the 4 forest spots */

/** 場所の挿し絵です。 */
export function SpotIllustration({ spotId }) {
  switch (spotId) {
    case 'spot-01':
      return (
        <svg viewBox="0 0 220 76" className="spot-illust-svg" aria-hidden="true">
          <rect width="220" height="76" fill="#e5eee3" />
          <path d="M0 56 Q 60 46, 120 54 T 220 50 L 220 76 L 0 76 Z" fill="#d2e1cf" />
          <path d="M78 76 Q 108 58, 134 46" fill="none" stroke="#c8beaa" strokeWidth="14" strokeLinecap="round" />
          <g stroke="#255c34" strokeWidth="1.5" fill="#bfd6bc">
            <circle cx="34" cy="36" r="14" />
            <circle cx="52" cy="40" r="11" />
            <circle cx="182" cy="34" r="15" />
            <circle cx="164" cy="42" r="10" />
          </g>
          {/* Wooden entrance gate */}
          <g stroke="#6c543c" strokeWidth="3" strokeLinecap="round">
            <line x1="92" y1="64" x2="92" y2="28" />
            <line x1="130" y1="64" x2="130" y2="28" />
            <line x1="84" y1="32" x2="138" y2="32" />
            <line x1="92" y1="40" x2="130" y2="40" strokeWidth="1.8" />
          </g>
          {/* Fallen leaves */}
          <ellipse cx="64" cy="64" rx="5" ry="2.2" fill="#8b6642" opacity="0.7" />
          <ellipse cx="148" cy="62" rx="4.5" ry="2" fill="#8b6642" opacity="0.6" />
          <ellipse cx="114" cy="68" rx="4" ry="1.8" fill="#a36c3e" opacity="0.6" />
        </svg>
      );
    case 'spot-02':
      return (
        <svg viewBox="0 0 220 76" className="spot-illust-svg" aria-hidden="true">
          <rect width="220" height="76" fill="#e4ede7" />
          <path d="M0 44 Q 70 34, 140 44 T 220 38 L 220 76 L 0 76 Z" fill="#cde0cf" />
          {/* Rocky stream */}
          <path d="M168 18 C 145 36, 138 48, 118 76 L 166 76 C 178 52, 184 36, 200 18 Z" fill="#a6c7cc" opacity="0.85" />
          <path d="M174 26 C 158 42, 152 54, 140 70" fill="none" stroke="#eef7f9" strokeWidth="2" strokeDasharray="5 5" />
          {/* Stream rocks */}
          <ellipse cx="114" cy="60" rx="11" ry="6" fill="#8b9c92" stroke="#4a5b4f" strokeWidth="1.2" />
          <ellipse cx="132" cy="66" rx="8" ry="4.5" fill="#9eb0a5" stroke="#4a5b4f" strokeWidth="1.2" />
          <ellipse cx="176" cy="56" rx="10" ry="5.5" fill="#8b9c92" stroke="#4a5b4f" strokeWidth="1.2" />
          {/* Ferns & cypress silhouette */}
          <g stroke="#255c34" strokeWidth="1.6" fill="none">
            <path d="M36 66 Q 42 42, 60 32" />
            <path d="M40 54 L 30 48 M45 46 L 36 40 M50 39 L 44 33" />
            <path d="M62 68 Q 70 48, 86 42" />
          </g>
          <polygon points="24,52 14,22 34,22" fill="#255c34" opacity="0.32" />
        </svg>
      );
    case 'spot-03':
      return (
        <svg viewBox="0 0 220 76" className="spot-illust-svg" aria-hidden="true">
          <rect width="220" height="76" fill="#e6efe4" />
          <path d="M0 54 Q 90 22, 220 52 L 220 76 L 0 76 Z" fill="#cfe0cc" />
          {/* Oak trees on hill */}
          <g stroke="#4a5b4f" strokeWidth="2.2">
            <line x1="62" y1="54" x2="62" y2="30" />
            <line x1="114" y1="48" x2="114" y2="24" />
            <line x1="164" y1="56" x2="164" y2="34" />
          </g>
          <g fill="#255c34" opacity="0.28" stroke="#255c34" strokeWidth="1.4">
            <circle cx="62" cy="24" r="14" />
            <circle cx="114" cy="18" r="16" />
            <circle cx="164" cy="28" r="13" />
          </g>
          {/* Acorn motif */}
          <g transform="translate(186, 54)">
            <ellipse cx="0" cy="6" rx="5" ry="6" fill="#7c5633" />
            <path d="M-6 3 Q 0 -3, 6 3 Z" fill="#573d24" />
            <line x1="0" y1="-2" x2="0" y2="-6" stroke="#573d24" strokeWidth="1.6" />
          </g>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 220 76" className="spot-illust-svg" aria-hidden="true">
          <rect width="220" height="76" fill="#e9f0ea" />
          {/* Distant mountain ridges */}
          <path d="M0 44 L 46 20 L 94 38 L 154 14 L 220 40 L 220 76 L 0 76 Z" fill="#d4e2d5" />
          <path d="M0 58 Q 76 34, 146 48 T 220 46 L 220 76 L 0 76 Z" fill="#c3d7c3" />
          {/* Contour lines & ridge trail */}
          <path d="M20 66 Q 92 48, 166 56" fill="none" stroke="#255c34" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.6" />
          <circle cx="184" cy="18" r="7" fill="#d9a21b" opacity="0.45" />
        </svg>
      );
  }
}

/* Season botanical motif illustration */

/** 季節の印です。 */
export function SeasonMotif({ seasonId }) {
  switch (seasonId) {
    case 'spring':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 20V10" />
          <path d="M12 12C12 7 16 5 19 5c0 4-2 7-7 7z" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 14C12 9 8 7 5 7c0 4 2 7 7 7z" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'summer':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
        </svg>
      );
    case 'autumn':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 4v3" />
          <path d="M7 10c0-2 2.2-3 5-3s5 1 5 3H7z" fill="currentColor" fillOpacity="0.24" />
          <path d="M8 10v3.5c0 3 1.8 5.5 4 6.5 2.2-1 4-3.5 4-6.5V10" />
        </svg>
      );
    default:
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
  }
}

/* Explorer Rank Crest Illustration (scales with level 1-6) */

/** ランクの紋章です。 */
export function RankCrestIllustration({ level }) {
  return (
    <svg viewBox="0 0 88 88" className="rank-crest-svg" aria-hidden="true">
      <polygon
        points="44,4 78,22 78,62 44,84 10,62 10,22"
        fill="#e9efe8"
        stroke={level >= 5 ? '#d9a21b' : '#255c34'}
        strokeWidth="2.4"
      />
      <polygon
        points="44,11 71,26 71,58 44,76 17,58 17,26"
        fill="none"
        stroke="#6f8273"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Botanical leaf emblem */}
      <path
        d="M44 62 V28 M44 46 C34 42 30 34 32 25 C40 27 44 35 44 46 Z M44 42 C54 38 58 30 56 21 C48 23 44 31 44 42 Z"
        fill="#255c34"
        fillOpacity="0.24"
        stroke="#255c34"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Level pips along bottom */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle
          key={i}
          cx={26 + i * 7.2}
          cy={68}
          r={i < level ? 2.5 : 1.7}
          fill={i < level ? (level === 6 ? '#d9a21b' : '#255c34') : '#cdd8cc'}
        />
      ))}
    </svg>
  );
}

/* Field Kit Banner Illustration for Guide / Explorer headers */
