import { useEffect, useRef, useState } from 'react';
import { SAMPLES, SPECIES, SPOTS } from '../data/game-data.js';
import { samplePhotos } from '../lib/assets.js';
import { toStoredPhoto } from '../lib/photo.js';
import { RubyText } from '../lib/ruby.jsx';
import { FeatureIconImg, Icon } from './icons.jsx';
import { PhotoDisplay, SilhouetteSvg } from './media.jsx';

/** 1回の記録に使える写真の枚数の上限です。 */
const MAX_PHOTOS = 4;

/** 写真を撮る、選ぶ、またはサンプルを使う画面です。写真は、選んだときに縮小します。 */
export function CaptureView({ spotId, targetSpeciesId, onPhotoReady, onAbort, onPlayShutter }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [unreadable, setUnreadable] = useState(0);
  const spot = SPOTS.find((s) => s.spotId === spotId) || SPOTS[0];
  const targetSpecies = targetSpeciesId
    ? SPECIES.find((s) => s.speciesId === targetSpeciesId)
    : null;

  // 光る演出の間に画面を離れたら、次の画面に進みません
  const flashTimer = useRef(null);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const commitPhotosWithFlash = (photos) => {
    onPlayShutter();
    setShutterFlash(true);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => onPhotoReady(photos), 180);
  };

  const handleFileChange = async (event) => {
    const files = [...event.target.files].slice(0, MAX_PHOTOS - selectedPhotos.length);
    event.target.value = '';
    if (files.length === 0) return;
    const results = await Promise.allSettled(files.map(toStoredPhoto));
    const readable = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    setUnreadable(files.length - readable.length);
    if (readable.length > 0) {
      onPlayShutter();
      setSelectedPhotos((prev) => [...prev, ...readable].slice(0, MAX_PHOTOS));
    }
  };

  const removeSelectedPhoto = (idx) => {
    setSelectedPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="flow-screen">
      {shutterFlash && <div className="shutter-flash-overlay" aria-hidden="true" />}
      <div className="flow-topbar">
        <button type="button" className="btn-abort" onClick={onAbort}>
          <Icon name="back" size={18} />
          <span>やめて地図に戻る</span>
        </button>
        <h1 className="flow-step-indicator">1 / 3 写真（{MAX_PHOTOS}枚まで）</h1>
      </div>

      <div className="flow-content capture-layout">
        <div className="safety-strip safety-strip-illustrated" role="note">
          <FeatureIconImg name="safety" size={34} />
          <span><RubyText text="{触|さわ}らない・{採|と}らない・口に入れない" /></span>
        </div>

        <div className="viewfinder-box">
          <span className="vf-corner vf-tl" />
          <span className="vf-corner vf-tr" />
          <span className="vf-corner vf-bl" />
          <span className="vf-corner vf-br" />
          <div className="vf-scanline" aria-hidden="true" />
          <div className="vf-meta">
            <span>
              <RubyText text={spot.name} />
            </span>
            <span>{targetSpecies ? '追っている影' : '見つけてから考える'}</span>
          </div>
          <div className="vf-silhouette-wrap">
            {targetSpecies ? (
              <SilhouetteSvg
                speciesId={targetSpecies.speciesId}
                color="rgba(37, 92, 52, 0.30)"
                className="vf-silhouette vf-breathe"
              />
            ) : (
              <div className="vf-free-target">
                <Icon name="loupe" size={40} />
                <span>気になる植物を写そう</span>
              </div>
            )}
          </div>
          <p className="vf-talk">全体と、葉や実のアップを撮ると、証拠を見つけやすい。</p>
        </div>

        {unreadable > 0 && (
          <p className="notice-error" role="alert">
            読み込めない写真が{unreadable}枚ありました。別の写真を選んでください
          </p>
        )}

        {selectedPhotos.length > 0 && (
          <div className="multi-photo-tray" aria-label="選んだ写真">
            <div className="multi-photo-head">
              <strong>選んだ写真（{selectedPhotos.length} / {MAX_PHOTOS}枚）</strong>
              <span className="muted-inline">あと {MAX_PHOTOS - selectedPhotos.length} 枚追加できます</span>
            </div>
            <div className="multi-photo-grid">
              {selectedPhotos.map((pUrl, idx) => (
                <div key={`${idx}-${pUrl.slice(0, 24)}`} className="multi-photo-item">
                  <PhotoDisplay photo={pUrl} className="multi-photo-thumb" alt={`選んだ写真 ${idx + 1}`} />
                  <span className="multi-photo-idx">{idx + 1}</span>
                  <button
                    type="button"
                    className="multi-photo-del"
                    onClick={() => removeSelectedPhoto(idx)}
                    aria-label={`${idx + 1}枚目の写真を外す`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn-primary btn-full"
              onClick={() => commitPhotosWithFlash(selectedPhotos)}
            >
              <Icon name="check" size={18} />
              <span>この {selectedPhotos.length} 枚で証拠をさがす</span>
            </button>
          </div>
        )}

        <div className="capture-actions">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handleFileChange}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="btn-primary"
            disabled={selectedPhotos.length >= MAX_PHOTOS}
            onClick={() => cameraInputRef.current && cameraInputRef.current.click()}
          >
            <Icon name="camera" size={20} />
            <span>{selectedPhotos.length > 0 ? 'さらに撮る' : '写真を撮る'}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={selectedPhotos.length >= MAX_PHOTOS}
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
          >
            <Icon name="image" size={20} />
            <span>{selectedPhotos.length > 0 ? '写真を足す' : '写真を選ぶ'}</span>
          </button>
        </div>

        <div className="sample-tray">
          <div className="sample-tray-head">
            <div className="inline-icon-title">
              <FeatureIconImg name="capture" size={32} />
              <h2 className="sample-tray-title">
                写真がないときは、サンプルで試そう
              </h2>
            </div>
          </div>
          <div className="sample-grid">
            {SAMPLES.map((sample) => (
              <button
                key={sample.sampleId}
                type="button"
                className="sample-btn"
                onClick={() => commitPhotosWithFlash(samplePhotos(sample.speciesId))}
              >
                <div className="sample-thumb-pair">
                  <div className="sample-thumb-wrap is-main">
                    <PhotoDisplay photo={samplePhotos(sample.speciesId)[0]} className="sample-thumb" />
                  </div>
                  <div className="sample-thumb-wrap is-sub">
                    <PhotoDisplay photo={samplePhotos(sample.speciesId)[1]} className="sample-thumb" />
                  </div>
                  <span className="sample-pair-badge">2枚</span>
                </div>
                <span className="sample-label">
                  <RubyText text={sample.label} />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
