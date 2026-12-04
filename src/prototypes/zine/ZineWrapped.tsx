import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import './zine.css';
import { BlurProvider } from '../../shared/BlurContext';
import { useWrappedData } from '../../shared/useWrappedData';
import { useStoryPlayback } from '../../shared/PlaybackEngine';
import { useWrappedAudio } from '../../shared/audio';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { getSlideStock } from './zineTheme';
import { SuspenseRedactionOverlay } from './ZinePrimitives';
import ZineSlideRenderer from './ZineSlideRenderer';
import ZineShareModal, { type ShareTarget } from './ZineShareModal';
import ZineFinaleGallery from './ZineFinaleGallery';

export default function ZineWrapped() {
  return (
    <BlurProvider>
      <ZineWrappedInner />
    </BlurProvider>
  );
}

function ZineWrappedInner() {
  const [searchParams] = useSearchParams();
  const preserved = new URLSearchParams();
  const chatParam = searchParams.get('chat');
  const pipelineParam = searchParams.get('pipeline');
  if (chatParam) preserved.set('chat', chatParam);
  if (pipelineParam) preserved.set('pipeline', pipelineParam);
  const qs = preserved.toString();
  const suffix = qs ? `?${qs}` : '';

  const { data, loading, error, isStaticExport, reload } = useWrappedData();
  const { muted, toggleMute, triggerSfx } = useWrappedAudio('zine');

  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [slammedSlideId, setSlammedSlideId] = useState<string | null>(null);
  const [initialApplied, setInitialApplied] = useState(false);

  const slides = data?.slides ?? [];

  const handleSlideChange = useCallback(
    (_index: number, nextSlide: WrappedSlide | null) => {
      setSlammedSlideId(null);
      if (!nextSlide) {
        triggerSfx('pop');
        return;
      }
      if (nextSlide.suspense) {
        triggerSfx('suspense');
      } else {
        triggerSfx('tick');
      }
    },
    [triggerSfx],
  );

  const handleSuspenseReveal = useCallback(
    (revealedSlide: WrappedSlide) => {
      setSlammedSlideId(revealedSlide.id);
      triggerSfx('shutter');
      setTimeout(() => triggerSfx('slam'), 70);
    },
    [triggerSfx],
  );

  const playback = useStoryPlayback({
    slides,
    externalPause: shareTarget !== null,
    onSlideChange: handleSlideChange,
    onSuspenseReveal: handleSuspenseReveal,
  });

  // Apply optional URL deep-link params (?slide=3|finale, ?share=1) once slides load
  useEffect(() => {
    if (initialApplied || slides.length === 0) return;
    setInitialApplied(true);
    const slideParam = searchParams.get('slide');
    const shareParam = searchParams.get('share');
    if (slideParam === 'finale') {
      playback.goToFinale();
      return;
    }
    let targetIdx = 0;
    if (slideParam !== null) {
      const parsed = Number.parseInt(slideParam, 10);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed < slides.length) {
        targetIdx = parsed;
        playback.goTo(parsed);
      }
    }
    if (shareParam === '1' && slides[targetIdx]) {
      setShareTarget({ kind: 'slide', slide: slides[targetIdx] });
    }
  }, [initialApplied, slides, searchParams, playback]);

  // Trigger suspense SFX if the very first slide opens in tease beat
  useEffect(() => {
    if (playback.slide?.suspense && playback.beat === 'tease') {
      triggerSfx('suspense');
    }
  }, [playback.slide?.id, playback.beat, triggerSfx]);

  // Loading State
  if (loading) {
    return (
      <div className="zine-root flex h-screen w-screen flex-col items-center justify-center bg-[#ECD9AC] p-8 text-[#1B1610]">
        <div className="w-full max-w-md border-2 border-[#1B1610] bg-[#FBF5E6] p-8 text-center zine-paper-shadow">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#B82117]" />
          <h1 className="mt-4 font-zine-display text-4xl uppercase">
            DEVELOPING FORENSIC CASE FILE
          </h1>
          <p className="mt-2 font-zine-typewriter text-sm text-[#4D4030]">
            Hydrating 2026 receipts from chat.db and pressing risograph plates...
          </p>
        </div>
      </div>
    );
  }

  // Error or Empty State
  if (error || !data || slides.length === 0) {
    return (
      <div className="zine-root flex h-screen w-screen flex-col items-center justify-center bg-[#F2E9D8] p-8 text-[#1A1714]">
        <div className="w-full max-w-lg border-2 border-[#1A1714] bg-[#FAF5EA] p-8 zine-paper-shadow">
          <h1 className="font-zine-display text-4xl uppercase text-[#C4281C]">
            CASE FILE UNAVAILABLE
          </h1>
          <p className="mt-3 font-zine-typewriter text-sm leading-relaxed text-[#4A433A]">
            {error || 'No slides were returned for this group chat.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reload(false)}
              className="inline-flex items-center gap-2 border-2 border-[#1A1714] bg-[#C4281C] px-4 py-2 font-zine-forensic text-xs font-bold uppercase text-[#FAF4E6] hover:bg-[#A61E14]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <Link
              to="/zine?chat=demo"
              className="inline-flex items-center gap-2 border-2 border-[#1A1714] bg-[#F7E83A] px-4 py-2 font-zine-forensic text-xs font-bold uppercase text-[#191816] hover:bg-[#ECD9AC]"
            >
              Open Demo Chat
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 border-2 border-[#1A1714] bg-[#FAF5EA] px-4 py-2 font-zine-forensic text-xs font-bold uppercase text-[#1A1714] hover:bg-[#ECD9AC]"
            >
              Back to Chats
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Finale Export Gallery View
  if (playback.isFinale) {
    return (
      <>
        <ZineFinaleGallery
          data={data}
          muted={muted}
          onToggleMute={toggleMute}
          onReplay={playback.restart}
          onInspect={(target) => setShareTarget(target)}
        />
        {shareTarget && (
          <ZineShareModal
            target={shareTarget}
            chatName={data.chatName}
            onClose={() => setShareTarget(null)}
          />
        )}
      </>
    );
  }

  const activeSlide = playback.slide!;
  const isTease = playback.beat === 'tease' && Boolean(activeSlide.suspense);
  const stock = isTease ? getSlideStock('aged-like-milk') : getSlideStock(activeSlide.kind);

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement | null;
    if (el?.closest('button, a, nav, [role="dialog"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    if (ratio < 0.28) {
      playback.prev();
    } else {
      playback.next();
    }
  };

  const handleSelectMember = (member: CastMember) => {
    const idx = Math.max(
      0,
      data.cast.findIndex((m) => m.id === member.id),
    );
    setShareTarget({ kind: 'member', member, caseIndex: idx });
  };

  const controlBg = stock.isDark
    ? 'bg-[#191816]/72 text-[#F5EFE0] border-[#F5EFE0]/45 hover:bg-[#F7E83A] hover:text-[#191816] hover:border-[#191816]'
    : 'bg-[#FAF5EA]/88 text-[#1A1714] border-[#1A1714] hover:bg-[#F7E83A] hover:text-[#191816]';

  return (
    <div
      onClick={handleStageClick}
      className="zine-root relative h-screen w-screen overflow-hidden select-none"
      style={{ backgroundColor: stock.bg, color: stock.ink }}
    >
      {/* TOP CHROME: Inked Tape Progress Bars + Controls */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-4 pt-3 sm:px-8">
        <div className="mx-auto max-w-[1260px]">
          {/* Stories Progress Tape Meter */}
          <div
            className="pointer-events-auto flex items-center gap-1.5"
            role="tablist"
            aria-label="Story progress"
          >
            {slides.map((s, idx) => {
              const fillPct =
                idx < playback.currentIndex
                  ? 100
                  : idx === playback.currentIndex
                    ? Math.round(playback.progress * 100)
                    : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === playback.currentIndex}
                  aria-label={`Slide ${idx + 1}: ${s.headline}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playback.goTo(idx);
                  }}
                  className="group relative h-2.5 flex-1 cursor-pointer overflow-hidden border transition-opacity"
                  style={{
                    borderColor: stock.isDark
                      ? 'rgba(245, 239, 224, 0.5)'
                      : 'rgba(26, 23, 20, 0.55)',
                    backgroundColor: stock.isDark
                      ? 'rgba(25, 24, 22, 0.45)'
                      : 'rgba(250, 245, 234, 0.6)',
                  }}
                >
                  <div
                    className="h-full transition-[width] duration-75"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: stock.isDark ? '#F7E83A' : '#1A1714',
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Control Strip */}
          <div className="pointer-events-auto mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* Left: Chat Issue Tag & Counter */}
            <div className="flex items-center gap-2">
              <span
                className="border px-2 py-1 font-zine-forensic text-[11px] font-bold uppercase tracking-wider"
                style={{
                  borderColor: stock.isDark ? 'rgba(245,239,224,0.45)' : '#1A1714',
                  backgroundColor: stock.isDark ? 'rgba(25,24,22,0.72)' : 'rgba(250,245,234,0.88)',
                  color: stock.isDark ? '#F5EFE0' : '#1A1714',
                }}
              >
                {data.chatName} · {String(playback.currentIndex + 1).padStart(2, '0')}/
                {String(slides.length).padStart(2, '0')}
              </span>
              {data.isDemo && (
                <span className="border border-[#1A1714] bg-[#F7E83A] px-2 py-1 font-zine-forensic text-[10px] font-bold uppercase text-[#191816]">
                  DEMO
                </span>
              )}
            </div>

            {/* Right: Playback, 9:16 Share, Finale, Prototype Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playback.togglePause();
                }}
                title={playback.isPaused ? 'Resume (Space)' : 'Pause (Space)'}
                className={`inline-flex h-8 w-8 items-center justify-center border transition-colors ${controlBg}`}
              >
                {playback.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMute();
                }}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className={`inline-flex h-8 w-8 items-center justify-center border transition-colors ${controlBg}`}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              {/* Subtle 9:16 Share Button on Every Slide */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShareTarget({ kind: 'slide', slide: activeSlide });
                }}
                className="inline-flex h-8 items-center gap-1.5 border border-[#1A1714] bg-[#F7E83A] px-2.5 font-zine-forensic text-[11px] font-bold uppercase tracking-wider text-[#191816] transition-colors hover:bg-[#FAF5EA]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>9:16 Share</span>
              </button>

              {/* Quick Jump to Finale Gallery */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playback.goToFinale();
                }}
                className={`inline-flex h-8 items-center gap-1.5 border px-2.5 font-zine-forensic text-[11px] font-bold uppercase tracking-wider transition-colors ${controlBg}`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Finale</span>
              </button>

              {/* Compact Top-Right Prototype Switcher */}
              <nav
                aria-label="Prototype Switcher"
                onClick={(e) => e.stopPropagation()}
                className="flex h-8 items-center border border-[#1A1714] bg-[#FAF5EA]/94 font-zine-forensic text-[11px] font-bold uppercase text-[#1A1714]"
              >
                <Link
                  to={`/editorial${suffix}`}
                  className="flex h-full items-center border-r border-[#1A1714] px-2 hover:bg-[#ECD9AC]"
                >
                  Editorial
                </Link>
                <Link
                  to={`/imessage${suffix}`}
                  className="flex h-full items-center border-r border-[#1A1714] px-2 hover:bg-[#ECD9AC]"
                >
                  iMessage
                </Link>
                <span className={`flex h-full items-center ${isStaticExport ? '' : 'border-r border-[#1A1714] '}bg-[#1A1714] px-2 text-[#F7E83A]`}>
                  Zine
                </span>
                {!isStaticExport && (
                  <Link to="/" className="flex h-full items-center px-2 hover:bg-[#ECD9AC]">
                    Chats
                  </Link>
                )}
              </nav>
            </div>
          </div>
        </div>
      </header>

      {/* FULL-BLEED SLIDE STAGE */}
      <main className="h-full w-full">
        <AnimatePresence mode="wait">
          {isTease && activeSlide.suspense ? (
            <SuspenseRedactionOverlay
              key={`tease-${activeSlide.id}`}
              setupLine={activeSlide.suspense.setupLine}
              setupSubline={activeSlide.suspense.setupSubline}
              onRevealClick={playback.next}
            />
          ) : (
            <ZineSlideRenderer
              key={`reveal-${activeSlide.id}`}
              slide={activeSlide}
              chatName={data.chatName}
              isRevealedSlam={slammedSlideId === activeSlide.id}
              onSelectMember={handleSelectMember}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Subtle Edge Navigation Arrows */}
      <button
        type="button"
        aria-label="Previous slide"
        onClick={(e) => {
          e.stopPropagation();
          playback.prev();
        }}
        className={`fixed left-2.5 top-1/2 z-20 hidden -translate-y-1/2 items-center justify-center border p-1.5 opacity-60 transition-opacity hover:opacity-100 md:inline-flex ${controlBg}`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        aria-label="Next slide"
        onClick={(e) => {
          e.stopPropagation();
          playback.next();
        }}
        className={`fixed right-2.5 top-1/2 z-20 hidden -translate-y-1/2 items-center justify-center border p-1.5 opacity-60 transition-opacity hover:opacity-100 md:inline-flex ${controlBg}`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* 9:16 Share / Defendant Dossier Modal */}
      {shareTarget && (
        <ZineShareModal
          target={shareTarget}
          chatName={data.chatName}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  );
}
