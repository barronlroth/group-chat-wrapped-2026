import { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useBlurControls } from '../../shared/BlurContext';
import {
  copyCardToClipboard,
  downloadCardPng,
  downloadCardsZip,
  type ExportCardItem,
} from '../../shared/exportCard';
import type { WrappedPayload } from '../../shared/types';
import { extractSlideBlurrables } from './EditorialPrimitives';
import { EditorialMemberCard, EditorialShareCard } from './EditorialShareCards';
import { ForensicsDrawer } from './ForensicsDrawer';
import { PrototypeSwitcher } from './PrototypeSwitcher';
import type { ShareTarget } from './ShareModal';

interface FinaleGalleryProps {
  data: WrappedPayload;
  muted: boolean;
  onToggleMute: () => void;
  onReplay: () => void;
  onOpenShare: (target: ShareTarget) => void;
  initialForensicsOpen?: boolean;
}

const CARD_SCALE = 0.44;
const CARD_W = Math.round(540 * CARD_SCALE);
const CARD_H = Math.round(960 * CARD_SCALE);

export function FinaleGallery({
  data,
  muted,
  onToggleMute,
  onReplay,
  onOpenShare,
  initialForensicsOpen = false,
}: FinaleGalleryProps) {
  const { isBlurred, isHiddenSlide, toggleBlur, toggleHideSlide } = useBlurControls();
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const memberRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [forensicsOpen, setForensicsOpen] = useState(initialForensicsOpen);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [zipStatus, setZipStatus] = useState<string | null>(null);

  const visibleSlideCount = data.slides.filter((s) => !isHiddenSlide(s.id)).length;
  const totalZipCount = visibleSlideCount + data.cast.length;

  const handleCopy = async (id: string, node: HTMLDivElement | null) => {
    if (!node || busyId) return;
    setBusyId(id);
    try {
      await copyCardToClipboard(node);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadOne = async (id: string, filename: string, node: HTMLDivElement | null) => {
    if (!node || busyId) return;
    setBusyId(id);
    try {
      await downloadCardPng(node, filename);
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadAllZip = async () => {
    if (zipStatus) return;
    const items: ExportCardItem[] = [];

    data.slides.forEach((slide, idx) => {
      if (isHiddenSlide(slide.id)) return;
      const el = slideRefs.current[slide.id];
      if (!el) return;
      const num = String(idx + 1).padStart(2, '0');
      items.push({
        filename: `slides/${num}-${slide.kind}.png`,
        element: el,
      });
    });

    data.cast.forEach((member) => {
      const el = memberRefs.current[member.id];
      if (!el) return;
      const slug = member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      items.push({
        filename: `cast/roast-${slug}.png`,
        element: el,
      });
    });

    if (items.length === 0) return;

    setZipStatus(`Packing 0 / ${items.length}…`);
    try {
      const safeChat = data.chatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await downloadCardsZip(
        items,
        `${safeChat}-editorial-${data.year}.zip`,
        (done, total) => setZipStatus(`Packing ${done} / ${total}…`),
      );
      setZipStatus(`Downloaded ${items.length} cards`);
      setTimeout(() => setZipStatus(null), 2600);
    } catch {
      setZipStatus('Zip export failed');
      setTimeout(() => setZipStatus(null), 2600);
    }
  };

  return (
    <div className="editorial-root editorial-scroll h-full w-full overflow-y-auto bg-[#0B0B0E] text-[#F8F7F2]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/12 bg-[#0B0B0E]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-6 py-3.5 md:px-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="editorial-display text-lg uppercase truncate">{data.chatName}</span>
            {data.isDemo && (
              <span className="editorial-mono rounded-full bg-[#D9FF3F] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0B0B0D]">
                Demo Mode
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="editorial-mono inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#F8F7F2] hover:bg-white/16 cursor-pointer"
            >
              <RotateCcw size={13} /> Replay Story
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#F8F7F2] hover:bg-white/16 cursor-pointer"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <PrototypeSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1380px] flex-col gap-12 px-6 py-10 md:px-10 md:py-12">
        {/* Finale Hero Banner */}
        <section
          className="relative overflow-hidden rounded-2xl p-7 sm:p-10"
          style={{ backgroundColor: '#D9FF3F', color: '#0B0B0D' }}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="editorial-display text-4xl sm:text-6xl uppercase leading-[0.94]">
                THE {data.year} EXPORT GALLERY
              </h1>
              <p className="mt-3 text-base sm:text-lg font-bold text-[#2A3306]">
                Every slide and defendant roast formatted at 1080×1920 (@2x). Blur sensitive
                receipts, Cmd+V straight into iMessage, or grab the complete ZIP drop.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleDownloadAllZip}
                disabled={Boolean(zipStatus) || totalZipCount === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B0B0D] px-5 py-3.5 text-sm font-extrabold text-[#D9FF3F] transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <Archive size={17} />
                <span>{zipStatus ?? `Download All (${totalZipCount} PNGs .zip)`}</span>
              </button>

              <button
                type="button"
                onClick={() => setForensicsOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B0B0D]/12 px-4 py-3.5 text-sm font-extrabold text-[#0B0B0D] hover:bg-[#0B0B0D]/20 cursor-pointer"
              >
                <Database size={16} />
                <span>{forensicsOpen ? 'Hide Receipts & Stats' : 'Receipts & Stats'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Collapsible Raw Forensics Drawer */}
        <ForensicsDrawer
          forensics={data.forensics}
          open={forensicsOpen}
          onToggle={() => setForensicsOpen((v) => !v)}
        />

        {/* Section 1: Story Slide 9:16 Cards */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/12 pb-3">
            <h2 className="editorial-display text-2xl sm:text-3xl uppercase">
              Story 9:16 Shareout Posters ({visibleSlideCount} / {data.slides.length})
            </h2>
            <span className="editorial-mono text-xs text-[#B5B2A8]">
              Click any card to blur individual receipts before exporting
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.slides.map((slide, idx) => {
              const hidden = isHiddenSlide(slide.id);
              const blurrables = extractSlideBlurrables(slide);
              const anyBlurred = blurrables.some((b) => isBlurred(b.id));
              const cardKey = `slide-${slide.id}`;

              return (
                <article
                  key={slide.id}
                  className={`flex flex-col items-center gap-3 rounded-2xl bg-[#14141A] p-4 transition-opacity ${
                    hidden ? 'opacity-45' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenShare({ type: 'slide', slide })}
                    className="overflow-hidden rounded-xl cursor-pointer transition-transform hover:scale-[1.015]"
                    style={{
                      width: CARD_W,
                      height: CARD_H,
                      boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
                    }}
                    title="Open 9:16 share sheet & blur controls"
                  >
                    <EditorialShareCard
                      ref={(el) => {
                        slideRefs.current[slide.id] = el;
                      }}
                      slide={slide}
                      chatName={data.chatName}
                      year={data.year}
                      isDemo={data.isDemo}
                      scale={CARD_SCALE}
                    />
                  </button>

                  <div className="w-full flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate text-[#EAE8E0]">
                        {String(idx + 1).padStart(2, '0')}. {slide.headline}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleHideSlide(slide.id)}
                        className="editorial-mono shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase cursor-pointer"
                        style={{
                          backgroundColor: hidden ? '#FF4324' : 'rgba(255,255,255,0.1)',
                          color: hidden ? '#0B0908' : '#D5D2C8',
                        }}
                        title={hidden ? 'Include in ZIP export' : 'Exclude from ZIP export'}
                      >
                        {hidden ? 'Hidden' : 'Include'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(cardKey, slideRefs.current[slide.id])}
                        disabled={busyId === cardKey}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D9FF3F] px-2.5 py-2 text-xs font-extrabold text-[#0B0B0D] hover:opacity-90 cursor-pointer"
                      >
                        {copiedId === cardKey ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedId === cardKey ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadOne(
                            cardKey,
                            `editorial-${slide.kind}-${data.year}.png`,
                            slideRefs.current[slide.id],
                          )
                        }
                        disabled={busyId === cardKey}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-bold text-[#F8F7F2] hover:bg-white/16 cursor-pointer"
                        title="Download 1080×1920 PNG"
                      >
                        <Download size={13} /> PNG
                      </button>

                      {blurrables.length > 0 && (
                        <button
                          type="button"
                          onClick={() => blurrables.forEach((b) => toggleBlur(b.id))}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: anyBlurred ? '#FF4324' : 'rgba(255,255,255,0.1)',
                            color: anyBlurred ? '#0B0908' : '#F8F7F2',
                          }}
                          title={anyBlurred ? 'Unblur receipts on card' : 'Blur receipts on card'}
                          aria-label={anyBlurred ? 'Unblur receipts on card' : 'Blur receipts on card'}
                        >
                          {anyBlurred ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 2: Cast Member 9:16 Roast Cards */}
        <section className="flex flex-col gap-5 pb-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/12 pb-3">
            <h2 className="editorial-display text-2xl sm:text-3xl uppercase">
              Cast Defendant 9:16 Roast Cards ({data.cast.length})
            </h2>
            <span className="editorial-mono text-xs text-[#B5B2A8]">
              Individual mugshot posters ready to drop into the chat
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.cast.map((member, idx) => {
              const cardKey = `member-${member.id}`;
              const rcptId = member.signatureReceipt?.id;
              const rcptBlurred = rcptId ? isBlurred(rcptId) : false;

              return (
                <article
                  key={member.id}
                  className="flex flex-col items-center gap-3 rounded-2xl bg-[#14141A] p-4"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onOpenShare({ type: 'member', member, memberIndex: idx })
                    }
                    className="overflow-hidden rounded-xl cursor-pointer transition-transform hover:scale-[1.015]"
                    style={{
                      width: CARD_W,
                      height: CARD_H,
                      boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
                    }}
                    title={`Inspect ${member.name}'s 9:16 roast card`}
                  >
                    <EditorialMemberCard
                      ref={(el) => {
                        memberRefs.current[member.id] = el;
                      }}
                      member={member}
                      memberIndex={idx}
                      chatName={data.chatName}
                      year={data.year}
                      isDemo={data.isDemo}
                      scale={CARD_SCALE}
                    />
                  </button>

                  <div className="w-full flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#F8F7F2] truncate">
                        {member.name}
                      </span>
                      <span className="editorial-mono text-[11px] text-[#D9FF3F] truncate">
                        {member.archetypeTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(cardKey, memberRefs.current[member.id])}
                        disabled={busyId === cardKey}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D9FF3F] px-2.5 py-2 text-xs font-extrabold text-[#0B0B0D] hover:opacity-90 cursor-pointer"
                      >
                        {copiedId === cardKey ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedId === cardKey ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadOne(
                            cardKey,
                            `editorial-roast-${member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${data.year}.png`,
                            memberRefs.current[member.id],
                          )
                        }
                        disabled={busyId === cardKey}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-bold text-[#F8F7F2] hover:bg-white/16 cursor-pointer"
                      >
                        <Download size={13} /> PNG
                      </button>

                      {rcptId && (
                        <button
                          type="button"
                          onClick={() => toggleBlur(rcptId)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: rcptBlurred ? '#FF4324' : 'rgba(255,255,255,0.1)',
                            color: rcptBlurred ? '#0B0908' : '#F8F7F2',
                          }}
                          title={rcptBlurred ? 'Unblur receipt' : 'Blur receipt'}
                          aria-label={rcptBlurred ? 'Unblur receipt' : 'Blur receipt'}
                        >
                          {rcptBlurred ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
