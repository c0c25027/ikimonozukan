import { SAMPLES, SPECIES } from '../data/game-data.js';
import { assetUrl, photoUrl, sampleSpeciesId } from '../lib/assets.js';
import { stripRuby } from '../lib/ruby.jsx';

/** 植物のかげです。名前が分からないように、読み上げでは「植物の影」とだけ伝えます。 */
export function SilhouetteSvg({ speciesId, color = '#1e3526', className = '' }) {
  const { silhouette } = SPECIES.find((s) => s.speciesId === speciesId);
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="植物の影">
      <path d={silhouette} fill={color} fillRule="evenodd" />
    </svg>
  );
}

/**
 * 植物の見本です。
 * @param {{ species: object, mode?: 'color'|'shadow', named?: boolean, className?: string }} props
 *   named が false のときは、読み上げでも名前を明かしません
 */
export function SpeciesMedia({ species, mode = 'color', named = true, className = '' }) {
  if (mode === 'shadow') {
    return (
      <div className={`media-frame media-shadow ${className}`}>
        <SilhouetteSvg speciesId={species.speciesId} className="media-svg" />
      </div>
    );
  }
  return (
    <div className={`media-frame media-color ${className}`}>
      <img src={assetUrl(species.image)} alt={named ? species.name : 'お手本の絵'} className="media-img" />
    </div>
  );
}

/**
 * 記録の写真です。サンプルの写真は、答えではなく写っている様子を読み上げます。
 * @param {{ photo: string, className?: string, alt?: string }} props
 */
export function PhotoDisplay({ photo, className = '', alt = '撮影した植物の写真' }) {
  const sample = SAMPLES.find((s) => s.speciesId === sampleSpeciesId(photo));
  return <img src={photoUrl(photo)} alt={sample && alt ? stripRuby(sample.label) : alt} className={`photo-img ${className}`} />;
}
