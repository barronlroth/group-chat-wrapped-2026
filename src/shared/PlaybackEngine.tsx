import { useCallback, useEffect, useRef, useState } from 'react';
import type { WrappedSlide } from './types';

export interface StoryPlaybackState {
  currentIndex: number;
  slide: WrappedSlide | null;
  isFinale: boolean;
  isPaused: boolean;
  /** 0..1 progress of current slide */
  progress: number;
  /** 'tease' during 2-beat suspense setup, 'reveal' once slam triggers */
  beat: 'tease' | 'reveal';
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  goToFinale: () => void;
  restart: () => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
}

interface Options {
  slides: WrappedSlide[];
  externalPause?: boolean;
  onSlideChange?: (index: number, slide: WrappedSlide | null) => void;
  onSuspenseReveal?: (slide: WrappedSlide) => void;
}

export function useStoryPlayback({
  slides,
  externalPause = false,
  onSlideChange,
  onSuspenseReveal,
}: Options): StoryPlaybackState {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFinale, setIsFinale] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [beat, setBeat] = useState<'tease' | 'reveal'>('reveal');

  const isPaused = manualPaused || externalPause || isFinale;
  const elapsedRef = useRef(0);
  const revealedRef = useRef(false);
  const lastFrameRef = useRef<number | null>(null);

  const slide = !isFinale && slides[currentIndex] ? slides[currentIndex] : null;

  const resetForSlide = useCallback(
    (idx: number, finale: boolean) => {
      elapsedRef.current = 0;
      lastFrameRef.current = null;
      setProgress(0);
      setIsFinale(finale);
      if (finale) {
        revealedRef.current = true;
        setBeat('reveal');
        onSlideChange?.(slides.length, null);
        return;
      }
      const target = slides[idx] ?? null;
      const hasSuspense = Boolean(target?.suspense);
      revealedRef.current = !hasSuspense;
      setBeat(hasSuspense ? 'tease' : 'reveal');
      onSlideChange?.(idx, target);
    },
    [slides, onSlideChange],
  );

  // Initialize beat when slides first arrive
  useEffect(() => {
    if (slides.length > 0 && currentIndex === 0 && !isFinale) {
      const hasSuspense = Boolean(slides[0]?.suspense);
      revealedRef.current = !hasSuspense;
      setBeat(hasSuspense ? 'tease' : 'reveal');
    }
  }, [slides]);

  const next = useCallback(() => {
    if (isFinale) return;
    // If currently in suspense tease, clicking Next immediately triggers the slam reveal
    if (slide?.suspense && !revealedRef.current) {
      revealedRef.current = true;
      elapsedRef.current = Math.max(elapsedRef.current, slide.suspense.revealDelayMs);
      setBeat('reveal');
      onSuspenseReveal?.(slide);
      return;
    }
    if (currentIndex + 1 >= slides.length) {
      resetForSlide(slides.length, true);
    } else {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      resetForSlide(nextIdx, false);
    }
  }, [isFinale, slide, currentIndex, slides.length, resetForSlide, onSuspenseReveal]);

  const prev = useCallback(() => {
    if (isFinale) {
      const lastIdx = Math.max(0, slides.length - 1);
      setCurrentIndex(lastIdx);
      resetForSlide(lastIdx, false);
      return;
    }
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      resetForSlide(prevIdx, false);
    } else {
      resetForSlide(0, false);
    }
  }, [isFinale, currentIndex, slides.length, resetForSlide]);

  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, slides.length - 1));
      setCurrentIndex(clamped);
      resetForSlide(clamped, false);
    },
    [slides.length, resetForSlide],
  );

  const goToFinale = useCallback(() => {
    resetForSlide(slides.length, true);
  }, [slides.length, resetForSlide]);

  const restart = useCallback(() => {
    setManualPaused(false);
    setCurrentIndex(0);
    resetForSlide(0, false);
  }, [resetForSlide]);

  const togglePause = useCallback(() => {
    setManualPaused((p) => !p);
  }, []);

  // Auto-advance rAF loop
  useEffect(() => {
    if (isPaused || !slide) {
      lastFrameRef.current = null;
      return;
    }
    const durationMs = Math.max(4000, slide.durationSec * 1000);
    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(100, now - lastFrameRef.current);
      lastFrameRef.current = now;
      elapsedRef.current += dt;

      if (slide.suspense && !revealedRef.current && elapsedRef.current >= slide.suspense.revealDelayMs) {
        revealedRef.current = true;
        setBeat('reveal');
        onSuspenseReveal?.(slide);
      }

      const pct = Math.min(1, elapsedRef.current / durationMs);
      setProgress(pct);

      if (pct >= 1) {
        if (currentIndex + 1 >= slides.length) {
          resetForSlide(slides.length, true);
        } else {
          const nextIdx = currentIndex + 1;
          setCurrentIndex(nextIdx);
          resetForSlide(nextIdx, false);
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, slide, currentIndex, slides.length, resetForSlide, onSuspenseReveal]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [next, prev, togglePause]);

  return {
    currentIndex,
    slide,
    isFinale,
    isPaused,
    progress,
    beat,
    next,
    prev,
    goTo,
    goToFinale,
    restart,
    togglePause,
    setPaused: setManualPaused,
  };
}
