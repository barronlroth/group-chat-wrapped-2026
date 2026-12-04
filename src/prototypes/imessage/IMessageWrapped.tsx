import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Pause,
  Play,
  RefreshCw,
  Share,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import './imessage.css';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { BlurProvider } from '../../shared/BlurContext';
import { useWrappedData } from '../../shared/useWrappedData';
import { useStoryPlayback } from '../../shared/PlaybackEngine';
import { useWrappedAudio } from '../../shared/audio';
import {
  ContactAvatar,
  IMSG,
  MessageBubble,
  TypingIndicatorBubble,
  getSlideSurfaceMode,
} from './primitives';
import { SlideRenderer } from './SlideRenderer';
import { ShareModal, type ShareTarget } from './ShareModal';
import { FinaleGallery } from './FinaleGallery';

export default function IMessageWrapped() {
  return (
    <BlurProvider>
      <IMessageWrappedInner />
    </BlurProvider>
  );
}

function IMessageWrappedInner() {
  const [searchParams] = useSearchParams();
  const { data, loading, error, reload } = useWrappedData();
  const { muted, toggleMute, triggerSfx } = useWrappedAudio('imessage');

  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [selectedMember, setSelectedMember] = useState<CastMember | null>(null);

  const slides = data?.slides ?? [];

  const handleSlideChange = useCallback(
    (_idx: number, nextSlide: WrappedSlide | null) => {
      if (!nextSlide) {
        triggerSfx('whoosh');
        return;
      }
      if (nextSlide.suspense) {
        triggerSfx('suspense');
      } else {
        triggerSfx('pop');
      }
    },
    [triggerSfx],
  );

  const handleSuspenseReveal = useCallback(() => {
    triggerSfx('pop');
    setTimeout(() => triggerSfx('slam'), 60);
  }, [triggerSfx]);

  const playback = useStoryPlayback({
    slides,
    externalPause: Boolean(shareTarget) || Boolean(selectedMember),
    onSlideChange: handleSlideChange,
    onSuspenseReveal: handleSuspenseReveal,
  });

  // Support optional deep-link query params (?slide=<idx>, ?view=finale, ?share=1, ?forensics=1)
  const initialSlideParam = searchParams.get('slide');
  const initialViewParam = searchParams.get('view');
  const initialShareParam = searchParams.get('share');
  const initialForensicsParam = searchParams.get('forensics');
  const [appliedDeepLink, setAppliedDeepLink] = useState(false);

  useEffect(() => {
    if (appliedDeepLink || !data || slides.length === 0) return;
    setAppliedDeepLink(true);
    if (initialViewParam === 'finale') {
      playback.goToFinale();
      return;
    }
    if (initialSlideParam !== null) {
      const idx = Number.parseInt(initialSlideParam, 10);
      if (Number.isFinite(idx) && idx >= 0 && idx < slides.length) {
        playback.goTo(idx);
        if (initialShareParam === '1') {
          setShareTarget({ kind: 'slide', slide: slides[idx] });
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
    slides,
    initialSlideParam,
    initialViewParam,
    initialShareParam,
    playback,
  ]);

  // Allow Esc to close Cast Detail Sheet
  useEffect(() => {
    if (!selectedMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMember]);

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

  // Loading state
  if (loading) {
    return (
      <div className="imsg-root imsg-dark h-screen w-screen bg-black text-white flex flex-col items-center justify-center p-8 gap-5">
        <TypingIndicatorBubble senderName="Group Chat Wrapped 2026" dark />
        <div className="text-center">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">
            Extracting 2026 iMessage Forensics
          </h1>
          <p className="text-[14.5px] text-[#AEAEB2] mt-1">
            Hydrating verbatim receipts, tapbacks, and attachments…
          </p>
        </div>
      </div>
    );
  }

  // Error state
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
              className="rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] text-white px-4 py-2 text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
            <Link
              to="/imessage?chat=demo"
              className="rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white px-4 py-2 text-[14px] font-semibold"
            >
              Open Demo Chat
            </Link>
            <Link
              to="/"
              className="rounded-full bg-white/8 hover:bg-white/15 text-[#D1D1D6] px-4 py-2 text-[14px] font-semibold"
            >
              Chats
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDarkStage =
    playback.isFinale ||
    (playback.slide ? getSlideSurfaceMode(playback.slide.kind) === 'dark' : true);

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (playback.isFinale || shareTarget || selectedMember) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, [data-interactive="true"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.25) {
      playback.prev();
    } else {
      playback.next();
    }
  };

  return (
    <div
      onClick={handleStageClick}
      style={{
        backgroundColor: isDarkStage ? IMSG.bgDark : IMSG.bgLight,
        color: isDarkStage ? '#FFFFFF' : '#111111',
      }}
      className={`imsg-root ${isDarkStage ? 'imsg-dark' : ''} ${
        playback.isFinale ? 'min-h-screen w-full' : 'h-screen w-screen overflow-hidden'
      } relative transition-colors duration-300`}
    >
      {/* Top Fixed Stories Progress Bars & Chrome */}
      <header
        data-interactive="true"
        className={`fixed top-0 left-0 right-0 z-30 px-4 md:px-6 pt-3 pb-2.5 transition-colors ${
          playback.isFinale
            ? 'bg-black/92 border-b border-white/10'
            : isDarkStage
              ? 'bg-gradient-to-b from-black/85 via-black/45 to-transparent'
              : 'bg-gradient-to-b from-white/92 via-white/60 to-transparent'
        }`}
      >
        {/* Stories Progress Segments */}
        <div className="flex items-center gap-1.5 w-full mb-2.5">
          {slides.map((s, idx) => {
            const fillPct = playback.isFinale
              ? 100
              : idx < playback.currentIndex
                ? 100
                : idx === playback.currentIndex
                  ? Math.round(playback.progress * 100)
                  : 0;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => playback.goTo(idx)}
                aria-label={`Jump to slide ${idx + 1}: ${s.headline}`}
                className="group flex-1 h-2 flex items-center cursor-pointer"
              >
                <span
                  className={`w-full h-[3.5px] rounded-full overflow-hidden transition-all group-hover:h-[5px] ${
                    isDarkStage ? 'bg-white/20' : 'bg-black/14'
                  }`}
                >
                  <span
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: isDarkStage ? IMSG.blueDark : IMSG.blueLight,
                    }}
                    className="block h-full rounded-full transition-[width] duration-75"
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Navigation & Prototype Switcher Bar */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Thread Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="hidden sm:flex items-center -space-x-1.5">
              {data.cast.slice(0, 3).map((m) => (
                <ContactAvatar
                  key={m.id}
                  name={m.name}
                  initials={m.initials}
                  avatarUrl={m.avatarUrl}
                  accentHue={m.accentHue}
                  size={24}
                  dark={isDarkStage}
                  className={isDarkStage ? 'ring-2 ring-black' : 'ring-2 ring-white'}
                />
              ))}
            </div>
            <span
              className={`text-[14px] font-semibold tracking-tight truncate ${
                isDarkStage ? 'text-white' : 'text-[#111111]'
              }`}
            >
              {data.chatName}
            </span>
            {data.isDemo && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
                  isDarkStage
                    ? 'bg-white/12 text-[#AEAEB2]'
                    : 'bg-black/7 text-[#525257]'
                }`}
              >
                Demo
              </span>
            )}
            <span
              className={`hidden md:inline text-[12px] font-medium imsg-tabular shrink-0 ${
                isDarkStage ? 'text-[#AEAEB2]' : 'text-[#636366]'
              }`}
            >
              {playback.isFinale
                ? 'Export Gallery'
                : `${playback.currentIndex + 1} / ${slides.length}`}
            </span>
          </div>

          {/* Right: Controls + Prototype Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Prototype Switcher */}
            <nav
              aria-label="Prototype switcher"
              className={`hidden md:flex items-center rounded-full p-0.5 text-[12px] font-semibold ${
                isDarkStage ? 'bg-[#1C1C1E]' : 'bg-[#F2F2F7]'
              }`}
            >
              <Link
                to={`/editorial${preservedQuery}`}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  isDarkStage
                    ? 'text-[#AEAEB2] hover:text-white'
                    : 'text-[#525257] hover:text-black'
                }`}
              >
                Editorial
              </Link>
              <span
                className={`px-2.5 py-1 rounded-full ${
                  isDarkStage ? 'bg-[#0A84FF] text-white' : 'bg-[#007AFF] text-white'
                }`}
              >
                iMessage
              </span>
              <Link
                to={`/zine${preservedQuery}`}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  isDarkStage
                    ? 'text-[#AEAEB2] hover:text-white'
                    : 'text-[#525257] hover:text-black'
                }`}
              >
                Zine
              </Link>
              <Link
                to="/"
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  isDarkStage
                    ? 'text-[#AEAEB2] hover:text-white'
                    : 'text-[#525257] hover:text-black'
                }`}
              >
                Chats
              </Link>
            </nav>

            {/* Subtle 9:16 Share Button on every slide */}
            {!playback.isFinale && playback.slide && (
              <button
                type="button"
                onClick={() => {
                  triggerSfx('tick');
                  setShareTarget({ kind: 'slide', slide: playback.slide! });
                }}
                className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isDarkStage
                    ? 'bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white'
                    : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#111111]'
                }`}
                title="Open 9:16 Share Sheet for this slide"
              >
                <Share size={13} />
                <span>9:16 Share</span>
              </button>
            )}

            {/* Jump to Finale Gallery */}
            {!playback.isFinale && (
              <button
                type="button"
                onClick={playback.goToFinale}
                className={`rounded-full p-1.5 sm:px-2.5 sm:py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  isDarkStage
                    ? 'bg-[#1C1C1E] hover:bg-[#2C2C2E] text-[#D1D1D6]'
                    : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#3A3A3C]'
                }`}
                title="Open Finale Export Gallery"
                aria-label="Open Finale Export Gallery"
              >
                <Grid2x2 size={14} />
                <span className="hidden lg:inline">Export</span>
              </button>
            )}

            {/* Pause / Play */}
            {!playback.isFinale && (
              <button
                type="button"
                onClick={playback.togglePause}
                className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkStage
                    ? 'bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white'
                    : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#111111]'
                }`}
                aria-label={playback.isPaused ? 'Resume playback' : 'Pause playback'}
                title={playback.isPaused ? 'Resume (Space)' : 'Pause (Space)'}
              >
                {playback.isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} />}
              </button>
            )}

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                isDarkStage
                  ? 'bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white'
                  : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#111111]'
              }`}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute soundtrack & SFX' : 'Mute soundtrack & SFX'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage: Story Slides OR Finale Export Gallery */}
      {playback.isFinale ? (
        <FinaleGallery
          data={data}
          initialForensicsOpen={initialForensicsParam === '1'}
          onReplay={playback.restart}
          onJumpToSlide={(idx) => playback.goTo(idx)}
          onOpenShare={(target) => setShareTarget(target)}
          onActionSfx={() => triggerSfx('tick')}
        />
      ) : playback.slide ? (
        <>
          <SlideRenderer
            slide={playback.slide}
            data={data}
            beat={playback.beat}
            onSelectMember={(member) => {
              triggerSfx('tick');
              setSelectedMember(member);
            }}
            onGoToFinale={playback.goToFinale}
            onRevealNow={playback.next}
          />

          {/* Quiet edge navigation arrows for mouse discoverability */}
          <div
            data-interactive="true"
            className="fixed bottom-4 left-6 right-6 z-20 flex items-center justify-between pointer-events-none"
          >
            <button
              type="button"
              onClick={playback.prev}
              className={`pointer-events-auto w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                isDarkStage
                  ? 'bg-white/10 hover:bg-white/18 text-white'
                  : 'bg-black/6 hover:bg-black/12 text-[#111111]'
              }`}
              aria-label="Previous slide"
              title="Previous (←)"
            >
              <ChevronLeft size={18} />
            </button>

            <span
              className={`text-[11.5px] font-medium select-none hidden sm:inline ${
                isDarkStage ? 'text-[#8E8E93]' : 'text-[#6E6E73]'
              }`}
            >
              Click or ← / → to navigate · Space to {playback.isPaused ? 'resume' : 'pause'}
            </span>

            <button
              type="button"
              onClick={playback.next}
              className={`pointer-events-auto w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                isDarkStage
                  ? 'bg-white/10 hover:bg-white/18 text-white'
                  : 'bg-black/6 hover:bg-black/12 text-[#111111]'
              }`}
              aria-label="Next slide"
              title="Next (→)"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </>
      ) : null}

      {/* Cast Member Detail Sheet (iOS Contact Info Drawer) */}
      {selectedMember && (
        <div
          data-interactive="true"
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedMember.name} Case File`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[24px] bg-[#1C1C1E] text-white p-6 flex flex-col gap-5"
            style={{ boxShadow: '0 24px 68px rgba(0,0,0,0.6)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <ContactAvatar
                  name={selectedMember.name}
                  initials={selectedMember.initials}
                  avatarUrl={selectedMember.avatarUrl}
                  accentHue={selectedMember.accentHue}
                  size={56}
                  dark
                />
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white leading-tight">
                    {selectedMember.name}
                  </h2>
                  <div className="text-[14px] font-semibold text-[#0A84FF] mt-0.5">
                    {selectedMember.archetypeTitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close contact sheet"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-[14px] bg-[#2C2C2E] p-3">
                <div className="text-[18px] font-bold text-white imsg-tabular">
                  {selectedMember.messageCount.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#AEAEB2]">Messages</div>
              </div>
              <div className="rounded-[14px] bg-[#2C2C2E] p-3">
                <div className="text-[18px] font-bold text-[#0A84FF] imsg-tabular">
                  {selectedMember.sharePct.toFixed(1)}%
                </div>
                <div className="text-[11px] text-[#AEAEB2]">Chat Share</div>
              </div>
              <div className="rounded-[14px] bg-[#2C2C2E] p-3">
                <div className="text-[18px] font-bold text-[#FF453A] imsg-tabular truncate">
                  {selectedMember.signatureStatValue}
                </div>
                <div className="text-[11px] text-[#AEAEB2] truncate">
                  {selectedMember.signatureStatLabel}
                </div>
              </div>
            </div>

            <div className="rounded-[16px] bg-[#2C2C2E] p-4">
              <div className="text-[15px] font-semibold text-white">{selectedMember.tagline}</div>
              <p className="mt-1.5 text-[13.5px] text-[#D1D1D6] leading-[1.45]">
                {selectedMember.fullRoast}
              </p>
            </div>

            {selectedMember.signatureReceipt && (
              <MessageBubble receipt={selectedMember.signatureReceipt} side="left" dark compact />
            )}

            <button
              type="button"
              onClick={() => {
                const m = selectedMember;
                setSelectedMember(null);
                setShareTarget({ kind: 'member', member: m });
              }}
              className="w-full rounded-[14px] bg-[#0A84FF] hover:bg-[#1E8FFF] text-white font-semibold text-[15px] py-3 px-4 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share size={16} />
              <span>Open 9:16 Contact-Poster Roast Card</span>
            </button>
          </div>
        </div>
      )}

      {/* Per-Slide or Per-Member 9:16 Share Modal */}
      {shareTarget && (
        <ShareModal
          target={shareTarget}
          data={data}
          onClose={() => setShareTarget(null)}
          onActionSfx={() => triggerSfx('tick')}
        />
      )}
    </div>
  );
}
