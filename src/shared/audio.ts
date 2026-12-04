import { useCallback, useEffect, useRef, useState } from 'react';
import type { PrototypeTheme } from './types';

export type SfxKind = 'whoosh' | 'pop' | 'suspense' | 'slam' | 'shutter' | 'tick';

const THEME_TRACKS: Record<PrototypeTheme, string> = {
  editorial: '/audio/editorial-theme.mp3',
  imessage: '/audio/imessage-theme.mp3',
  zine: '/audio/zine-theme.mp3',
};

const BASE_MUSIC_VOLUME = 0.28;
const FADE_IN_MS = 900;

interface DuckSpec {
  targetMultiplier: number;
  attackMs: number;
  holdMs: number;
  releaseMs: number;
}

const DUCK_SPECS: Partial<Record<SfxKind, DuckSpec>> = {
  slam: {
    targetMultiplier: 0.34,
    attackMs: 35,
    holdMs: 240,
    releaseMs: 560,
  },
  suspense: {
    targetMultiplier: 0.48,
    attackMs: 140,
    holdMs: 620,
    releaseMs: 650,
  },
};

type DuckListener = (spec: DuckSpec) => void;
const activeDuckListeners = new Set<DuckListener>();

let sharedCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let cachedNoiseCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) sharedCtx = new Ctor();
  }
  if (sharedCtx?.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseCtx === ctx) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  cachedNoiseCtx = ctx;
  return buffer;
}

function createNoiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  return source;
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function notifyDuck(kind: SfxKind): void {
  const spec = DUCK_SPECS[kind];
  if (!spec) return;
  activeDuckListeners.forEach((listener) => listener(spec));
}

export function playSfx(kind: SfxKind, muted = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  notifyDuck(kind);

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(1, now);
  master.connect(ctx.destination);

  if (kind === 'slam') {
    // 1) Deep sub-drop impact
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(155, now);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.3);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 0.38);

    // 2) Punchy mid-low body thump
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(240, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    bodyGain.gain.setValueAtTime(0.24, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.15);

    // 3) Crisp transient slap noise burst
    const crack = createNoiseSource(ctx);
    const crackFilter = ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(1400, now);
    crackFilter.Q.setValueAtTime(0.9, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.28, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(master);
    crack.start(now);
    crack.stop(now + 0.065);
    return;
  }

  if (kind === 'pop') {
    // Authentic soft iMessage-style bubble pop: warm pitch-bent fundamental + glassy overtone
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(390, now);
    body.frequency.exponentialRampToValueAtTime(860, now + 0.048);
    body.frequency.exponentialRampToValueAtTime(640, now + 0.095);
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.16, now + 0.007);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    body.connect(bodyGain);
    bodyGain.connect(master);
    body.start(now);
    body.stop(now + 0.115);

    const glint = ctx.createOscillator();
    const glintGain = ctx.createGain();
    glint.type = 'triangle';
    glint.frequency.setValueAtTime(1180, now + 0.006);
    glint.frequency.exponentialRampToValueAtTime(1620, now + 0.055);
    glintGain.gain.setValueAtTime(0.001, now + 0.006);
    glintGain.gain.linearRampToValueAtTime(0.045, now + 0.014);
    glintGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    glint.connect(glintGain);
    glintGain.connect(master);
    glint.start(now + 0.006);
    glint.stop(now + 0.08);
    return;
  }

  if (kind === 'suspense') {
    const duration = 0.78;

    // 1) Rising detuned synth tension swell
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(240, now);
    padFilter.frequency.exponentialRampToValueAtTime(1650, now + duration);
    padFilter.Q.setValueAtTime(3.2, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.001, now);
    padGain.gain.exponentialRampToValueAtTime(0.11, now + duration * 0.88);
    padGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.06);
    padFilter.connect(padGain);
    padGain.connect(master);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(110, now);
    oscA.frequency.exponentialRampToValueAtTime(220, now + duration);
    oscA.connect(padFilter);
    oscA.start(now);
    oscA.stop(now + duration + 0.07);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(165.8, now);
    oscB.frequency.exponentialRampToValueAtTime(331.5, now + duration);
    oscB.connect(padFilter);
    oscB.start(now);
    oscB.stop(now + duration + 0.07);

    // 2) Rising filtered snare/cymbal swell
    const riser = createNoiseSource(ctx);
    const riserFilter = ctx.createBiquadFilter();
    riserFilter.type = 'bandpass';
    riserFilter.frequency.setValueAtTime(420, now);
    riserFilter.frequency.exponentialRampToValueAtTime(3200, now + duration);
    riserFilter.Q.setValueAtTime(1.6, now);
    const riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0.002, now);
    riserGain.gain.exponentialRampToValueAtTime(0.13, now + duration * 0.92);
    riserGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.05);
    riser.connect(riserFilter);
    riserFilter.connect(riserGain);
    riserGain.connect(master);
    riser.start(now);
    riser.stop(now + duration + 0.06);

    // 3) Subtle double low-tom pulse at start & midpoint
    [0, 0.36].forEach((offset, idx) => {
      const pulse = ctx.createOscillator();
      const pulseGain = ctx.createGain();
      pulse.type = 'sine';
      pulse.frequency.setValueAtTime(idx === 0 ? 88 : 104, now + offset);
      pulse.frequency.exponentialRampToValueAtTime(46, now + offset + 0.14);
      pulseGain.gain.setValueAtTime(idx === 0 ? 0.12 : 0.16, now + offset);
      pulseGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      pulse.connect(pulseGain);
      pulseGain.connect(master);
      pulse.start(now + offset);
      pulse.stop(now + offset + 0.17);
    });
    return;
  }

  if (kind === 'shutter') {
    // Realistic Polaroid / mechanical camera snap: dual curtain clicks + subtle metallic body click
    const clicks = [
      { offset: 0, freq: 2400, tone: 1380, amp: 0.2 },
      { offset: 0.042, freq: 3400, tone: 820, amp: 0.15 },
    ];
    clicks.forEach(({ offset, freq, tone, amp }) => {
      const t = now + offset;
      const noise = createNoiseSource(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(freq, t);
      hp.Q.setValueAtTime(1.2, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(amp, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.026);
      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(master);
      noise.start(t);
      noise.stop(t + 0.032);

      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(tone, t);
      clickOsc.frequency.exponentialRampToValueAtTime(tone * 0.35, t + 0.02);
      clickGain.gain.setValueAtTime(amp * 0.45, t);
      clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.024);
      clickOsc.connect(clickGain);
      clickGain.connect(master);
      clickOsc.start(t);
      clickOsc.stop(t + 0.028);
    });
    return;
  }

  if (kind === 'tick') {
    // Crisp high-precision mechanical UI tick
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1240, now);
    ping.frequency.exponentialRampToValueAtTime(680, now + 0.024);
    pingGain.gain.setValueAtTime(0.095, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    ping.connect(pingGain);
    pingGain.connect(master);
    ping.start(now);
    ping.stop(now + 0.036);

    const click = createNoiseSource(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2800, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.055, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);
    click.connect(filter);
    filter.connect(clickGain);
    clickGain.connect(master);
    click.start(now);
    click.stop(now + 0.014);
    return;
  }

  // 'whoosh' — airy swept bandpass noise + subtle pitch glide for crisp slide transitions
  const whooshNoise = createNoiseSource(ctx);
  const whooshFilter = ctx.createBiquadFilter();
  whooshFilter.type = 'bandpass';
  whooshFilter.frequency.setValueAtTime(260, now);
  whooshFilter.frequency.exponentialRampToValueAtTime(1950, now + 0.095);
  whooshFilter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
  whooshFilter.Q.setValueAtTime(1.5, now);

  const whooshGain = ctx.createGain();
  whooshGain.gain.setValueAtTime(0.001, now);
  whooshGain.gain.linearRampToValueAtTime(0.14, now + 0.07);
  whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

  whooshNoise.connect(whooshFilter);
  whooshFilter.connect(whooshGain);
  whooshGain.connect(master);
  whooshNoise.start(now);
  whooshNoise.stop(now + 0.26);

  const airOsc = ctx.createOscillator();
  const airGain = ctx.createGain();
  airOsc.type = 'sine';
  airOsc.frequency.setValueAtTime(220, now);
  airOsc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
  airGain.gain.setValueAtTime(0.001, now);
  airGain.gain.linearRampToValueAtTime(0.035, now + 0.05);
  airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  airOsc.connect(airGain);
  airGain.connect(master);
  airOsc.start(now);
  airOsc.stop(now + 0.18);
}

export function useWrappedAudio(theme: PrototypeTheme) {
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  // Envelope state: effectiveVolume = BASE_MUSIC_VOLUME * fadeMultiplier * duckMultiplier
  const fadeMultiplierRef = useRef(0);
  const duckMultiplierRef = useRef(1);
  const fadeRafRef = useRef<number | null>(null);
  const duckRafRef = useRef<number | null>(null);

  const syncVolume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = clampVolume(
      BASE_MUSIC_VOLUME * fadeMultiplierRef.current * duckMultiplierRef.current,
    );
  }, []);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const cancelDuck = useCallback(() => {
    if (duckRafRef.current !== null) {
      cancelAnimationFrame(duckRafRef.current);
      duckRafRef.current = null;
    }
  }, []);

  const runFadeIn = useCallback(
    (durationMs = FADE_IN_MS) => {
      cancelFade();
      fadeMultiplierRef.current = 0;
      syncVolume();
      const startTime = performance.now();

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        // Smooth ease-out curve for natural music entrance
        fadeMultiplierRef.current = 1 - Math.pow(1 - progress, 2.2);
        syncVolume();
        if (progress < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [cancelFade, syncVolume],
  );

  const runDuck = useCallback(
    (spec: DuckSpec) => {
      if (mutedRef.current) return;
      const audio = audioRef.current;
      if (!audio || audio.paused) return;

      cancelDuck();
      const startMultiplier = duckMultiplierRef.current;
      const startTime = performance.now();
      const attackEnd = spec.attackMs;
      const holdEnd = attackEnd + spec.holdMs;
      const totalDuration = holdEnd + spec.releaseMs;

      const step = (now: number) => {
        const elapsed = now - startTime;
        if (elapsed <= attackEnd) {
          const t = attackEnd > 0 ? elapsed / attackEnd : 1;
          duckMultiplierRef.current =
            startMultiplier + (spec.targetMultiplier - startMultiplier) * t;
        } else if (elapsed <= holdEnd) {
          duckMultiplierRef.current = spec.targetMultiplier;
        } else if (elapsed < totalDuration) {
          const t = (elapsed - holdEnd) / spec.releaseMs;
          const eased = 1 - Math.pow(1 - t, 2);
          duckMultiplierRef.current =
            spec.targetMultiplier + (1 - spec.targetMultiplier) * eased;
        } else {
          duckMultiplierRef.current = 1;
          syncVolume();
          duckRafRef.current = null;
          return;
        }

        syncVolume();
        duckRafRef.current = requestAnimationFrame(step);
      };

      duckRafRef.current = requestAnimationFrame(step);
    },
    [cancelDuck, syncVolume],
  );

  useEffect(() => {
    activeDuckListeners.add(runDuck);
    return () => {
      activeDuckListeners.delete(runDuck);
    };
  }, [runDuck]);

  useEffect(() => {
    const audio = new Audio(THEME_TRACKS[theme]);
    audio.loop = true;
    audio.volume = 0;
    audio.preload = 'auto';
    audioRef.current = audio;
    fadeMultiplierRef.current = 0;
    duckMultiplierRef.current = 1;

    const tryStart = () => {
      if (mutedRef.current) return;
      if (!audio.paused) return;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          runFadeIn(FADE_IN_MS);
          window.removeEventListener('pointerdown', unlock);
          window.removeEventListener('keydown', unlock);
        })
        .catch(() => {});
    };

    const unlock = () => {
      tryStart();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    tryStart();

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      cancelFade();
      cancelDuck();
      audio.pause();
      audio.src = '';
      audioRef.current = null;
      setPlaying(false);
    };
  }, [theme, runFadeIn, cancelFade, cancelDuck]);

  const prevMutedRef = useRef(muted);
  useEffect(() => {
    if (prevMutedRef.current === muted) return;
    prevMutedRef.current = muted;
    const audio = audioRef.current;
    if (!audio) return;
    if (muted) {
      cancelFade();
      cancelDuck();
      fadeMultiplierRef.current = 0;
      duckMultiplierRef.current = 1;
      audio.volume = 0;
      audio.pause();
      setPlaying(false);
    } else if (audio.paused) {
      audio
        .play()
        .then(() => {
          setPlaying(true);
          runFadeIn(650);
        })
        .catch(() => {});
    }
  }, [muted, runFadeIn, cancelFade, cancelDuck]);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const triggerSfx = useCallback((kind: SfxKind) => {
    playSfx(kind, mutedRef.current);
  }, []);

  return { muted, playing, toggleMute, triggerSfx };
}
