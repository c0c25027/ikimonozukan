import { useEffect, useRef, useCallback } from 'react';

/**
 * 効果音と BGM です。音声ファイルを使わず、Web Audio API で作ります。
 * 画面が隠れている間は止めます。
 * @param {boolean} enabled
 */
export function useSoundEffects(enabled) {
  const ctxRef = useRef(null);
  const bgmTimerRef = useRef(null);
  const bgmStepRef = useRef(0);
  const aiLoopTimerRef = useRef(null);
  const aiLoopStepRef = useRef(0);
  const windNodesRef = useRef(null);
  const unlockedRef = useRef(false);

  const ensureCtx = useCallback(() => {
    if (!enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    unlockedRef.current = true;
    return ctxRef.current;
  }, [enabled]);

  // Play a single soft marimba/kalimba note
  const playTone = useCallback((ctx, freq, startOffset, duration, vol = 0.09, type = 'sine') => {
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }, []);

  // Gentle distant forest bird chirp harmonic
  const playBirdChirp = useCallback((ctx) => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2150, now);
    osc.frequency.exponentialRampToValueAtTime(2860, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(2380, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }, []);

  // Gentle forest breeze / wind sound (starts from boot loading screen)
  const stopWindAmbience = useCallback(() => {
    const nodes = windNodesRef.current;
    if (!nodes) return;
    try {
      nodes.src.stop();
      nodes.lfo.stop();
      nodes.src.disconnect();
      nodes.lfo.disconnect();
      nodes.gain.disconnect();
    } catch {
      // ignore
    }
    windNodesRef.current = null;
  }, []);

  const startWindAmbience = useCallback((isBootPhase = false) => {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const targetVol = isBootPhase ? 0.16 : 0.085;
    if (windNodesRef.current) {
      try {
        windNodesRef.current.gain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.35);
      } catch {
        // ignore
      }
      return;
    }
    // Synthesize 4 seconds of smooth pink-tinted forest breeze noise
    const sampleRate = ctx.sampleRate || 44100;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(440, ctx.currentTime);
    filter.Q.setValueAtTime(1.35, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.15, ctx.currentTime);
    lfoGain.gain.setValueAtTime(190, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 0.65);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start();
    lfo.start();
    windNodesRef.current = { src, lfo, filter, gain };
  }, [enabled]);

  // Attempt to play gentle wind ambience immediately on boot loading screen
  useEffect(() => {
    if (!enabled) return undefined;
    startWindAmbience(true);
    const unlockWind = () => {
      startWindAmbience(false);
    };
    window.addEventListener('pointerdown', unlockWind, { once: true, passive: true });
    window.addEventListener('keydown', unlockWind, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockWind);
      window.removeEventListener('keydown', unlockWind);
    };
  }, [enabled, startWindAmbience]);

  // Gentle pentatonic kid-friendly forest BGM loop
  const startBgmIfReady = useCallback(() => {
    startWindAmbience(false);
    if (!enabled) return;
    const ctx = ensureCtx();
    if (!ctx || bgmTimerRef.current) return;
    const melody = [
      523.25, 0, 659.25, 587.33,
      783.99, 0, 659.25, 0,
      880.0, 783.99, 659.25, 587.33,
      523.25, 0, 587.33, 0,
    ];
    const bass = [
      261.63, 0, 0, 0,
      329.63, 0, 0, 0,
      293.66, 0, 0, 0,
      261.63, 0, 196.0, 0,
    ];
    bgmTimerRef.current = setInterval(() => {
      if (!ctxRef.current || ctxRef.current.state !== 'running') return;
      const step = bgmStepRef.current % melody.length;
      const note = melody[step];
      const bNote = bass[step];
      if (note > 0) {
        playTone(ctxRef.current, note, 0, 0.44, 0.16, 'triangle');
      }
      if (bNote > 0) {
        playTone(ctxRef.current, bNote, 0, 0.72, 0.11, 'sine');
      }
      if (step === 7 && bgmStepRef.current % 32 === 7) {
        playBirdChirp(ctxRef.current);
      }
      bgmStepRef.current += 1;
    }, 460);
  }, [enabled, ensureCtx, playTone, playBirdChirp, startWindAmbience]);

  // 別のタブに移ったときや、画面を消したときは止めます
  useEffect(() => {
    const onVisibility = () => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else if (enabled) ctx.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [enabled]);

  const stopAiLoop = useCallback(() => {
    if (aiLoopTimerRef.current) {
      clearInterval(aiLoopTimerRef.current);
      aiLoopTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (bgmTimerRef.current) {
        clearInterval(bgmTimerRef.current);
        bgmTimerRef.current = null;
      }
      stopAiLoop();
      stopWindAmbience();
      if (ctxRef.current && ctxRef.current.state === 'running') {
        ctxRef.current.suspend().catch(() => {});
      }
    } else if (unlockedRef.current) {
      startWindAmbience(false);
      startBgmIfReady();
    }
    return () => {
      if (bgmTimerRef.current) {
        clearInterval(bgmTimerRef.current);
        bgmTimerRef.current = null;
      }
      stopAiLoop();
      stopWindAmbience();
    };
  }, [enabled, startBgmIfReady, stopAiLoop, startWindAmbience, stopWindAmbience]);

  // 1. アプリ起動音 (forest morning startup chime)
  const playBoot = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((f, i) => {
      playTone(ctx, f, i * 0.085, 0.34, 0.17, i === notes.length - 1 ? 'sine' : 'triangle');
    });
    playTone(ctx, 1567.98, 0.36, 0.42, 0.11, 'sine');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 2. タップ選択音 (crisp soft wood-droplet tap)
  const playTap = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    playTone(ctx, 660, 0, 0.065, 0.11, 'sine');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 3. 決定音 (cheerful 2-note marimba + bell confirmation)
  const playConfirm = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    playTone(ctx, 783.99, 0, 0.10, 0.16, 'triangle');
    playTone(ctx, 1046.5, 0.065, 0.20, 0.18, 'sine');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 4. 戻る・キャンセル音 (soft descending wooden pop)
  const playBack = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    playTone(ctx, 659.25, 0, 0.08, 0.13, 'triangle');
    playTone(ctx, 493.88, 0.055, 0.14, 0.13, 'sine');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 5. ピン・丸囲み音 (bright ascending pop chime)
  const playPin = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    playTone(ctx, 587.33, 0, 0.11, 0.18, 'triangle');
    playTone(ctx, 880.0, 0.06, 0.16, 0.20, 'sine');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 6. 写真撮影・選択音 (shutter click + chime)
  const playShutter = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.05);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
    playTone(ctx, 783.99, 0.05, 0.14, 0.14, 'triangle');
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 7. AI判定開始音 + AI判定中ループ効果音 (scanning marimba radar pulses)
  const playAiStart = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(ctx, f, i * 0.075, 0.18, 0.16, 'triangle');
    });
  }, [ensureCtx, startBgmIfReady, playTone]);

  const startAiLoop = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    stopAiLoop();
    aiLoopStepRef.current = 0;
    const scanSeq = [659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 987.77, 1174.66];
    aiLoopTimerRef.current = setInterval(() => {
      if (!ctxRef.current || ctxRef.current.state !== 'running') return;
      const f = scanSeq[aiLoopStepRef.current % scanSeq.length];
      playTone(ctxRef.current, f, 0, 0.14, 0.13, 'triangle');
      playTone(ctxRef.current, f * 1.5, 0.045, 0.10, 0.07, 'sine');
      aiLoopStepRef.current += 1;
    }, 340);
  }, [ensureCtx, stopAiLoop, playTone]);

  // 8. AI判定完了音 (sparkling discovery chime)
  const playAiDone = useCallback(() => {
    stopAiLoop();
    const ctx = ensureCtx();
    if (!ctx) return;
    [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(ctx, f, i * 0.08, 0.28, 0.18, 'sine');
    });
  }, [ensureCtx, stopAiLoop, playTone]);

  // 9. 図鑑登録時の効果音 (wooden stamp thump + rising color-fill sparkle)
  const playRegister = useCallback(() => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    const now = ctx.currentTime;
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, now);
    thump.frequency.exponentialRampToValueAtTime(68, now + 0.11);
    tGain.gain.setValueAtTime(0.24, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.14);

    [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(ctx, f, 0.07 + i * 0.055, 0.22, 0.17, 'triangle');
    });
  }, [ensureCtx, startBgmIfReady, playTone]);

  // 10. 図鑑登録完了時の効果音 (celebratory forest fanfare + rank-up sparkle)
  const playReveal = useCallback((isRankUp = false) => {
    const ctx = ensureCtx();
    if (!ctx) return;
    startBgmIfReady();
    const notes = isRankUp
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      playTone(ctx, freq, idx * 0.095, 0.38, 0.20, 'triangle');
      playTone(ctx, freq * 2, idx * 0.095 + 0.02, 0.22, 0.075, 'sine');
    });
    // Final warm major triad shimmer
    const chordStart = notes.length * 0.095 + 0.04;
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      playTone(ctx, f, chordStart, 0.56, 0.12, 'sine');
    });
  }, [ensureCtx, startBgmIfReady, playTone]);

  return {
    playBoot,
    playTap,
    playConfirm,
    playBack,
    playPin,
    playShutter,
    playAiStart,
    startAiLoop,
    stopAiLoop,
    playAiDone,
    playRegister,
    playReveal,
    startBgmIfReady,
  };
}
