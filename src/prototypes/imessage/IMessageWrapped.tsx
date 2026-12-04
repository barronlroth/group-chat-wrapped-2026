import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  RefreshCw,
  Share,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import './imessage.css';
import type { CastMember } from '../../shared/types';
import { useWrappedData } from '../../shared/useWrappedData';
import { useWrappedAudio } from '../../shared/audio';
import {
  CommentaryNote,
  ContactAvatar,
  IMSG,
  MessageBubble,
  TypingIndicatorBubble,
  getSlideSurfaceMode,
} from './primitives';
import { buildLinearDeck } from './slideMeta';
import { SlideRenderer } from './SlideRenderer';
import { ShareModal, type ShareTarget } from './ShareModal';
import { FinaleGallery } from './FinaleGallery';

export default function IMessageWrapped() {
  const [searchParams] = useSearchParams();
  const { data, loading, error, reload } = useWrappedData();
  const { muted, toggleMute, triggerSfx } = useWrappedAudio('imessage');

  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [selectedMember, setSelectedMember] = useState<CastMember | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isFinale, setIsFinale] = useState(false);

  const slides = data?.slides ?? [];
  const deckSteps = useMemo(() => buildLinearDeck(slides), [slides]);

  // Reset to start whenever chat changes
  useEffect(() => {
    setStepIndex(0);
    setIsFinale(false);
  }, [data?.chatId, data?.pipelineUsed]);

  const currentStep = !isFinale && deckSteps[stepIndex] ? deckSteps[stepIndex] : null;
  const currentSlide = currentStep?.slide ?? null;

  const goToStep = useCallback(
    (idx: number) => {
      if (deckSteps.length === 0) return;
      const clamped = Math.max(0, Math.min(idx, deckSteps.length - 1));
      setIsFinale(false);
      setStepIndex(clamped);
      const target = deckSteps[clamped];
      if (target?.type === 'tease') {
        triggerSfx('suspense');
      } else if (target?.slide.suspense) {
        triggerSfx('pop');
        setTimeout(() => triggerSfx('slam'), 60);
      } else {
        triggerSfx('pop');
      }
    },
    [deckSteps, triggerSfx],
  );

  const goToFinale = useCallback(() => {
    setIsFinale(true);
    triggerSfx('whoosh');
  }, [triggerSfx]);

  const goToSlideIndex = useCallback(
    (slideIdx: number) => {
      const targetSlide = slides[slideIdx];
      if (!targetSlide) return;
      const foundIdx = deckSteps.findIndex(
        (st) => st.type === 'slide' && st.slide.id === targetSlide.id,
      );
      if (foundIdx >= 0) goToStep(foundIdx);
    },
    [slides, deckSteps, goToStep],
  );

  const next = useCallback(() => {
    if (isFinale) return;
    if (stepIndex + 1 >= deckSteps.length) {
      goToFinale();
    } else {
      goToStep(stepIndex + 1);
    }
  }, [isFinale, stepIndex, deckSteps.length, goToStep, goToFinale]);

  const prev = useCallback(() => {
    if (isFinale) {
      goToStep(Math.max(0, deckSteps.length - 1));
      return;
    }
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  }, [isFinale, stepIndex, deckSteps.length, goToStep]);

  const restart = useCallback(() => {
    goToStep(0);
  }, [goToStep]);

  // Manual keyboard navigation (Left/Right arrows, Spacebar advances cleanly)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (shareTarget || selectedMember) {
        if (e.key === 'Escape') {
          setShareTarget(null);
          setSelectedMember(null);
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [next, prev, shareTarget, selectedMember]);

  // Support optional deep-link query params (?slide=<idx>, ?view=finale, ?share=1, ?forensics=1)
  const initialSlideParam = searchParams.get('slide');
  const initialViewParam = searchParams.get('view');
  const initialShareParam = searchParams.get('share');
  const initialForensicsParam = searchParams.get('forensics');
  const [appliedDeepLink, setAppliedDeepLink] = useState(false);

  useEffect(() => {
    if (appliedDeepLink || !data || deckSteps.length === 0) return;
    setAppliedDeepLink(true);
    if (initialViewParam === 'finale') {
      setIsFinale(true);
      return;
    }
    if (initialSlideParam !== null) {
      const idx = Number.parseInt(initialSlideParam, 10);
      if (Number.isFinite(idx) && idx >= 0 && idx < deckSteps.length) {
        setStepIndex(idx);
        if (initialShareParam === '1') {
          setShareTarget({ kind: 'slide', slide: deckSteps[idx].slide });
        }
        return;
      }
    }
    if (initialShareParam === '1' && slides[0]) {
      setShareTarget({ kind: 'slide', slide: slides[0] });
    }
  }, [
    appliedDeepLink,
    data,
    deckSteps,
    slides,
    initialSlideParam,
    initialViewParam,
    initialShareParam,
  ]);

  // Preserve ?chat=...&pipeline=... across prototype switcher
  const preservedQuery = (() => {
    const qs = new URLSearchParams();
    const chat = searchParams.get('chat');
    const pipeline = searchParams.get('pipeline');
    if (chat) qs.set('chat', chat);
    if (pipeline) qs.set('pipeline', pipeline);
    const s = qs.toString();
    return s ? `?${s}` : '';
  })();

  if (loading) {
    return (
      <div className="imsg-root imsg-dark h-screen w-screen bg-black text-white flex flex-col items-center justify-center p-8 gap-5">
        <TypingIndicatorBubble senderName="Group Chat Wrapped 2026" dark />
        <div className="text-center">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">
            Analyzing Your 2026 Group Chat
          </h1>
          <p className="text-[14.5px] text-[#AEAEB2] mt-1">
            Pulling messages, reactions, and photos from Messages…
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="imsg-root imsg-dark h-screen w-screen bg-black text-white flex flex-col items-center justify-center p-8">
        <div className="max-w-md w-full rounded-[22px] bg-[#1C1C1E] p-7 text-center flex flex-col items-center gap-4">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Could Not Load Chat</h1>
          <p className="text-[14.5px] text-[#AEAEB2] leading-[1.45]">
            {error || 'No Wrapped payload returned from the local server.'}
          </p>
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={() => reload(false)}
              className="rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] text-white font-semibold text-[14px] px-4 py-2 inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
            <Link
              to="/"
              className="rounded-full bg-white/10 hover:bg-white/18 text-white font-semibold text-[14px] px-4 py-2"
            >
              Back to Chats
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const dark = isFinale
    ? true
    : currentSlide
      ? getSlideSurfaceMode(currentSlide.kind) === 'dark'
      : true;

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (isFinale || shareTarget || selectedMember) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-interactive="true"], button, a, input, textarea')) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.28) {
      prev();
    } else {
      next();
    }
  };

  return (
    <div
      style={{
        backgroundColor: dark ? IMSG.bgDark : IMSG.bgLight,
        color: dark ? '#FFFFFF' : '#111111',
      }}
      className={`imsg-root ${dark ? 'imsg-dark' : ''} relative min-h-screen w-screen overflow-x-hidden transition-colors duration-300 select-none`}
    >
      {/* Top Bar: Linear Manual Progress Segments + Group Info + Prototype Switcher */}
      <header
        data-interactive="true"
        className={`fixed top-0 inset-x-0 z-30 px-4 md:px-6 pt-3 pb-3 transition-colors duration-300 ${
          isFinale
            ? 'bg-black/92 backdrop-blur-md border-b border-white/10'
            : dark
              ? 'bg-gradient-to-b from-black/80 via-black/40 to-transparent'
              : 'bg-gradient-to-b from-white/95 via-white/75 to-transparent'
        }`}
      >
        {/* Discrete clickable step bars (no auto-timer) */}
        <div className="flex items-center gap-1.5 mb-2.5 max-w-[1360px] mx-auto">
          {deckSteps.map((st, idx) => {
            const filled = isFinale || idx <= stepIndex;
            const isCurrent = !isFinale && idx === stepIndex;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStep(idx)}
                aria-label={`Jump to slide ${idx + 1}`}
                className="flex-1 h-3 flex items-center cursor-pointer group"
              >
                <div
                  className={`w-full h-[3px] rounded-full overflow-hidden transition-all ${
                    dark ? 'bg-white/20 group-hover:bg-white/35' : 'bg-black/14 group-hover:bg-black/28'
                  }`}
                >
                  <div
                    style={{
                      width: filled ? '100%' : '0%',
                      backgroundColor: dark
                        ? isCurrent
                          ? '#FFFFFF'
                          : 'rgba(255,255,255,0.72)'
                        : isCurrent
                          ? IMSG.blueLight
                          : 'rgba(0,122,255,0.55)',
                    }}
                    className="h-full rounded-full transition-all duration-200"
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Controls Row */}
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-3">
          {/* Left: Authentic iMessage Group Header with real Contact avatars */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0">
              {data.cast.slice(0, 4).map((m) => (
                <ContactAvatar
                  key={m.id}
                  name={m.name}
                  initials={m.initials}
                  avatarUrl={m.avatarUrl}
                  accentHue={m.accentHue}
                  size={26}
                  dark={dark}
                  className={dark ? 'ring-[1.5px] ring-black' : 'ring-[1.5px] ring-white'}
                />
              ))}
            </div>
            <span
              className={`text-[14px] font-semibold truncate ${
                dark ? 'text-white' : 'text-[#111111]'
              }`}
            >
              {data.chatName}
            </span>
            {data.isDemo && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  dark ? 'bg-white/14 text-[#D1D1D6]' : 'bg-black/8 text-[#525257]'
                }`}
              >
                Demo
              </span>
            )}
            {!isFinale && (
              <span
                className={`hidden sm:inline text-[12px] font-medium imsg-tabular shrink-0 ${
                  dark ? 'text-[#AEAEB2]' : 'text-[#636366]'
                }`}
              >
                {stepIndex + 1} / {deckSteps.length}
              </span>
            )}
          </div>

          {/* Right: Prototype Switcher + 9:16 Share + Export Gallery + Mute */}
          <div className="flex items-center gap-2 shrink-0">
            <nav
              aria-label="Visual prototype switcher"
              className={`hidden md:inline-flex items-center rounded-full p-0.5 text-[12px] font-semibold ${
                dark ? 'bg-white/12 text-[#D1D1D6]' : 'bg-black/6 text-[#525257]'
              }`}
            >
              <Link
                to={`/editorial${preservedQuery}`}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  dark ? 'hover:text-white' : 'hover:text-black'
                }`}
              >
                Editorial
              </Link>
              <span
                style={{ backgroundColor: dark ? IMSG.blueDark : IMSG.blueLight }}
                className="px-2.5 py-1 rounded-full text-white"
              >
                iMessage
              </span>
              <Link
                to={`/zine${preservedQuery}`}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  dark ? 'hover:text-white' : 'hover:text-black'
                }`}
              >
                Zine
              </Link>
              <Link
                to="/"
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  dark ? 'hover:text-white' : 'hover:text-black'
                }`}
              >
                Chats
              </Link>
            </nav>

            {!isFinale && currentSlide && (
              <button
                type="button"
                onClick={() => setShareTarget({ kind: 'slide', slide: currentSlide })}
                className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  dark
                    ? 'bg-white/14 hover:bg-white/22 text-white'
                    : 'bg-black/6 hover:bg-black/12 text-[#111111]'
                }`}
                title="Preview & copy 9:16 shareout card"
              >
                <Share size={13} />
                <span className="hidden sm:inline">9:16 Share</span>
              </button>
            )}

            {!isFinale && (
              <button
                type="button"
                onClick={goToFinale}
                className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  dark
                    ? 'bg-white/10 hover:bg-white/18 text-[#D1D1D6]'
                    : 'bg-black/6 hover:bg-black/12 text-[#3A3A3C]'
                }`}
                title="Jump to Export Gallery & Receipts"
              >
                <Grid2x2 size={13} />
                <span className="hidden lg:inline">Export</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                dark
                  ? 'bg-white/12 hover:bg-white/22 text-white'
                  : 'bg-black/6 hover:bg-black/12 text-[#111111]'
              }`}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main View: Full-bleed Widescreen Slide OR Finale Export Gallery */}
      {isFinale ? (
        <FinaleGallery
          data={data}
          initialForensicsOpen={initialForensicsParam === '1'}
          onReplay={restart}
          onJumpToSlide={goToSlideIndex}
          onOpenShare={(target) => setShareTarget(target)}
          onActionSfx={() => triggerSfx('shutter')}
        />
      ) : (
        <main
          onClick={handleStageClick}
          className="relative h-screen w-screen overflow-hidden cursor-pointer"
        >
          {currentStep && (
            <SlideRenderer
              step={currentStep}
              data={data}
              onSelectMember={(member) => setSelectedMember(member)}
              onGoToFinale={goToFinale}
              onNext={next}
            />
          )}

          {/* Crisp manual left / right navigation buttons */}
          <div
            data-interactive="true"
            className="fixed bottom-5 inset-x-0 px-6 pointer-events-none flex items-center justify-between max-w-[1360px] mx-auto"
          >
            <button
              type="button"
              onClick={prev}
              disabled={stepIndex === 0}
              className={`pointer-events-auto h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all cursor-pointer disabled:opacity-25 disabled:cursor-default ${
                dark
                  ? 'bg-white/12 hover:bg-white/22 text-white'
                  : 'bg-black/6 hover:bg-black/14 text-[#111111]'
              }`}
              aria-label="Previous slide"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <span
              className={`hidden md:inline text-[12px] font-medium imsg-tabular ${
                dark ? 'text-[#8E8E93]' : 'text-[#636366]'
              }`}
            >
              Click or press ← / → to navigate
            </span>

            <button
              type="button"
              onClick={next}
              className={`pointer-events-auto h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                dark
                  ? 'bg-[#0A84FF] hover:bg-[#1E8FFF] text-white'
                  : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
              }`}
              aria-label="Next slide"
            >
              <span>{stepIndex + 1 >= deckSteps.length ? 'Export Gallery' : 'Next'}</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </main>
      )}

      {/* Cast Member Detail Sheet */}
      {selectedMember && (
        <div
          data-interactive="true"
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-40 bg-black/72 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedMember.name} profile`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[24px] bg-[#1C1C1E] text-white p-6 flex flex-col gap-5"
            style={{ boxShadow: '0 24px 68px rgba(0,0,0,0.65)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <ContactAvatar
                  name={selectedMember.name}
                  initials={selectedMember.initials}
                  avatarUrl={selectedMember.avatarUrl}
                  accentHue={selectedMember.accentHue}
                  size={58}
                  dark
                />
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white leading-tight">
                    {selectedMember.name}
                  </h2>
                  <div className="text-[14px] font-semibold text-[#0A84FF]">
                    {selectedMember.archetypeTitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close member details"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[14px] bg-[#2C2C2E] px-4 py-3">
                <div className="text-[22px] font-bold text-white imsg-tabular">
                  {selectedMember.messageCount.toLocaleString()}
                </div>
                <div className="text-[12px] text-[#AEAEB2] imsg-tabular">
                  Messages ({selectedMember.sharePct.toFixed(1)}%)
                </div>
              </div>
              <div className="rounded-[14px] bg-[#2C2C2E] px-4 py-3">
                <div className="text-[22px] font-bold text-[#0A84FF] imsg-tabular">
                  {selectedMember.signatureStatValue}
                </div>
                <div className="text-[12px] text-[#AEAEB2]">
                  {selectedMember.signatureStatLabel}
                </div>
              </div>
            </div>

            <CommentaryNote dark>{selectedMember.fullRoast}</CommentaryNote>

            {selectedMember.signatureReceipt && (
              <div className="rounded-[18px] bg-black/50 p-4 border border-white/8">
                <div className="text-[11px] font-semibold text-[#8E8E93] mb-2">
                  Actual iMessage Receipt
                </div>
                <MessageBubble
                  receipt={selectedMember.signatureReceipt}
                  cast={data.cast}
                  dark
                  compact
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="rounded-full bg-white/10 hover:bg-white/18 text-white font-semibold text-[14px] px-4 py-2 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const member = selectedMember;
                  setSelectedMember(null);
                  setShareTarget({ kind: 'member', member });
                }}
                className="rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] text-white font-semibold text-[14px] px-4 py-2 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share size={14} />
                <span>Share 9:16 Contact Poster</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9:16 Share Sheet Modal */}
      {shareTarget && (
        <ShareModal
          target={shareTarget}
          data={data}
          onClose={() => setShareTarget(null)}
          onActionSfx={() => triggerSfx('shutter')}
        />
      )}
    </div>
  );
}
