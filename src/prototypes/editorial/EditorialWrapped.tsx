import './editorial.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BlurProvider } from '../../shared/BlurContext';
import { useStoryPlayback } from '../../shared/PlaybackEngine';
import { useWrappedAudio } from '../../shared/audio';
import { useWrappedData } from '../../shared/useWrappedData';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { FinaleGallery } from './FinaleGallery';
import { PrototypeSwitcher } from './PrototypeSwitcher';
import { ShareModal, type ShareTarget } from './ShareModal';
import { SlideStage } from './SlideStage';
import { getSlidePalette } from './palette';

function EditorialWrappedInner() {
  const [searchParams] = useSearchParams();
  const { data, loading, error, reload } = useWrappedData();
  const { muted, toggleMute, triggerSfx } = useWrappedAudio('editorial');
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const deepLinkAppliedRef = useRef(false);

  const slides = data?.slides ?? [];

  const handleSlideChange = useCallback(
    (_idx: number, nextSlide: WrappedSlide | null) => {
      if (!nextSlide) {
        triggerSfx('pop');
        return;
      }
      if (nextSlide.suspense) {
        triggerSfx('suspense');
      } else {
        triggerSfx('whoosh');
      }
    },
    [triggerSfx],
  );

  const handleSuspenseReveal = useCallback(() => {
    triggerSfx('slam');
  }, [triggerSfx]);

  const playback = useStoryPlayback({
    slides,
    externalPause: shareTarget !== null,
    onSlideChange: handleSlideChange,
    onSuspenseReveal: handleSuspenseReveal,
  });

  // Optional deep-link query params (?slide=2, ?view=finale, ?share=1)
  useEffect(() => {
    if (deepLinkAppliedRef.current || slides.length === 0) return;
    deepLinkAppliedRef.current = true;
    const viewParam = searchParams.get('view');
    const slideParam = searchParams.get('slide');
    const shareParam = searchParams.get('share');
    if (viewParam === 'finale') {
      playback.goToFinale();
      return;
    }
    let idx = 0;
    if (slideParam !== null) {
      const parsed = Number.parseInt(slideParam, 10);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed < slides.length) {
        idx = parsed;
        playback.goTo(parsed);
      }
    }
    if (shareParam === '1' && slides[idx]) {
      setShareTarget({ type: 'slide', slide: slides[idx] });
    }
  }, [slides, searchParams, playback]);

  // Trigger suspense SFX if first slide happens to have suspense
  useEffect(() => {
    if (playback.slide?.suspense && playback.beat === 'tease') {
      triggerSfx('suspense');
    }
  }, [playback.slide?.id, playback.beat, triggerSfx]);

  const handleSelectMember = useCallback(
    (member: CastMember, index: number) => {
      triggerSfx('pop');
      setShareTarget({ type: 'member', member, memberIndex: index });
    },
    [triggerSfx],
  );

  if (loading) {
    return (
      <div className="editorial-root flex h-screen w-screen flex-col items-center justify-center gap-5 bg-[#0B0B0E] p-8 text-[#F8F7F2]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#D9FF3F]/25 border-t-[#D9FF3F]" />
        <div className="text-center">
          <h1 className="editorial-display text-3xl uppercase">ASSEMBLING FORENSIC CASE FILE</h1>
          <p className="editorial-mono mt-2 text-xs uppercase text-[#B5B2A8]">
            Hydrating verbatim 2026 SQLite receipts…
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="editorial-root flex h-screen w-screen flex-col items-center justify-center gap-6 bg-[#0B0B0E] p-8 text-[#F8F7F2]">
        <div className="max-w-lg text-center">
          <h1 className="editorial-display text-4xl uppercase text-[#FF4324]">
            COULD NOT LOAD WRAPPED
          </h1>
          <p className="mt-3 text-base text-[#D0CDC4]">
            {error || 'No Wrapped payload was returned for this chat.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reload(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#D9FF3F] px-5 py-3 text-sm font-extrabold text-[#0B0B0D] cursor-pointer"
            >
              <RefreshCw size={15} /> Try Again
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-[#F8F7F2]"
            >
              Back to Chat Picker
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (playback.isFinale) {
    return (
      <div className="h-screen w-screen overflow-hidden">
        <FinaleGallery
          data={data}
          muted={muted}
          onToggleMute={toggleMute}
          onReplay={playback.restart}
          initialForensicsOpen={searchParams.get('forensics') === '1'}
          onOpenShare={(target) => {
            triggerSfx('pop');
            setShareTarget(target);
          }}
        />
        <ShareModal
          target={shareTarget}
          chatName={data.chatName}
          year={data.year}
          isDemo={data.isDemo}
          onClose={() => setShareTarget(null)}
        />
      </div>
    );
  }

  const activeSlide = playback.slide;
  const palette = activeSlide ? getSlidePalette(activeSlide.kind) : getSlidePalette('opener');
  const isTease = Boolean(activeSlide?.suspense) && playback.beat === 'tease';

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.28) {
      playback.prev();
    } else {
      playback.next();
    }
  };

  return (
    <div
      className="editorial-root relative h-screen w-screen overflow-hidden select-none"
      onClick={handleStageClick}
    >
      {/* Top Stories Progress Bars + Compact HUD */}
      <div
        className="pointer-events-none absolute top-0 right-0 left-0 z-30 flex flex-col gap-2.5 px-5 pt-3.5 md:px-10"
      >
        {/* Stories Progress Segments */}
        <div
          className="pointer-events-auto flex w-full items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {slides.map((s, idx) => {
            const fillPct =
              idx < playback.currentIndex
                ? 100
                : idx === playback.currentIndex
                  ? Math.round(playback.progress * 100)
                  : 0;
            const barTrack = isTease ? 'rgba(255,255,255,0.22)' : 'rgba(11,11,14,0.24)';
            const barFill = isTease
              ? '#D9FF3F'
              : palette.bg === '#0B0B0E' || palette.bg === '#1A0816' || palette.bg === '#1535F5' || palette.bg === '#095231'
                ? '#FFF8EC'
                : '#0B0B0D';

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => playback.goTo(idx)}
                aria-label={`Jump to slide ${idx + 1}: ${s.headline}`}
                className="group relative h-2.5 flex-1 flex items-center cursor-pointer"
              >
                <span
                  className="block h-1 w-full overflow-hidden rounded-full transition-all group-hover:h-1.5"
                  style={{ backgroundColor: barTrack }}
                >
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: barFill,
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* HUD Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Chat identity & playback controls */}
          <div
            className="pointer-events-auto flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="editorial-mono flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold"
              style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
            >
              <span className="max-w-[160px] truncate">{data.chatName}</span>
              <span className="opacity-55">
                {playback.currentIndex + 1}/{slides.length}
              </span>
              {data.isDemo && (
                <span className="rounded bg-[#D9FF3F] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#0B0B0D]">
                  DEMO
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={playback.togglePause}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-opacity hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
              title={playback.isPaused ? 'Resume (Space)' : 'Pause (Space)'}
              aria-label={playback.isPaused ? 'Resume story' : 'Pause story'}
            >
              {playback.isPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-opacity hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>

          {/* Right: 9:16 Share + Finale Jump + Compact Prototype Switcher */}
          <div
            className="pointer-events-auto flex flex-wrap items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {activeSlide && (
              <button
                type="button"
                onClick={() => {
                  triggerSfx('pop');
                  setShareTarget({ type: 'slide', slide: activeSlide });
                }}
                className="editorial-mono inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-transform hover:scale-[1.03] cursor-pointer"
                style={{
                  backgroundColor: isTease ? '#D9FF3F' : palette.accent,
                  color: isTease ? '#0B0B0D' : palette.accentFg,
                }}
              >
                <Share2 size={13} />
                <span>9:16 Share</span>
              </button>
            )}

            <button
              type="button"
              onClick={playback.goToFinale}
              className="editorial-mono inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-opacity hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
              title="Open Finale Export Gallery & Raw Forensics"
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Finale</span>
            </button>

            <PrototypeSwitcher bg={palette.hudBg} fg={palette.hudFg} />
          </div>
        </div>
      </div>

      {/* Main Full-Bleed Slide Stage */}
      {activeSlide && (
        <SlideStage
          slide={activeSlide}
          beat={playback.beat}
          onSelectMember={handleSelectMember}
        />
      )}

      {/* Subtle Edge Navigation Chevrons */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playback.prev();
        }}
        aria-label="Previous slide"
        className="absolute top-1/2 left-3 z-20 hidden -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full opacity-0 transition-opacity hover:opacity-100 focus:opacity-100 md:inline-flex cursor-pointer"
        style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playback.next();
        }}
        aria-label="Next slide"
        className="absolute top-1/2 right-3 z-20 hidden -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full opacity-0 transition-opacity hover:opacity-100 focus:opacity-100 md:inline-flex cursor-pointer"
        style={{ backgroundColor: palette.hudBg, color: palette.hudFg }}
      >
        <ChevronRight size={20} />
      </button>

      {/* 9:16 Share Modal */}
      <ShareModal
        target={shareTarget}
        chatName={data.chatName}
        year={data.year}
        isDemo={data.isDemo}
        onClose={() => setShareTarget(null)}
      />
    </div>
  );
}

export default function EditorialWrapped() {
  return (
    <BlurProvider>
      <EditorialWrappedInner />
    </BlurProvider>
  );
}
