import { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { CastMember, WrappedPayload, WrappedSlide } from '../../shared/types';
import {
  copyCardToClipboard,
  downloadCardPng,
  downloadCardsZip,
  type ExportCardItem,
} from '../../shared/exportCard';
import { useBlurControls } from '../../shared/BlurContext';
import { IMessageMemberCard, IMessageShareCard } from './IMessageShareCard';
import { ForensicsDrawer } from './ForensicsDrawer';
import type { ShareTarget } from './ShareModal';

interface FinaleGalleryProps {
  data: WrappedPayload;
  initialForensicsOpen?: boolean;
  onReplay: () => void;
  onJumpToSlide: (idx: number) => void;
  onOpenShare: (target: ShareTarget) => void;
  onActionSfx?: () => void;
}

export function FinaleGallery({
  data,
  initialForensicsOpen = false,
  onReplay,
  onJumpToSlide,
  onOpenShare,
  onActionSfx,
}: FinaleGalleryProps) {
  const { isHiddenSlide, toggleHideSlide, blurredIds } = useBlurControls();
  const [forensicsOpen, setForensicsOpen] = useState(initialForensicsOpen);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null);

  // Refs to full-size 540x960 offscreen capture elements
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const memberRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const visibleSlides = data.slides.filter((s) => !isHiddenSlide(s.id));

  const handleQuickCopy = async (key: string, node: HTMLDivElement | null) => {
    if (!node) return;
    try {
      await copyCardToClipboard(node);
      onActionSfx?.();
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleQuickDownload = async (filename: string, node: HTMLDivElement | null) => {
    if (!node) return;
    await downloadCardPng(node, filename);
    onActionSfx?.();
  };

  const handleDownloadZip = async () => {
    if (zipProgress) return;
    const items: ExportCardItem[] = [];

    visibleSlides.forEach((slide, i) => {
      const el = slideRefs.current[slide.id];
      if (el) {
        const idx = String(i + 1).padStart(2, '0');
        items.push({ filename: `${idx}-${slide.id}.png`, element: el });
      }
    });

    data.cast.forEach((member) => {
      const el = memberRefs.current[member.id];
      if (el) {
        items.push({ filename: `cast-${member.id}-poster.png`, element: el });
      }
    });

    if (items.length === 0) return;

    setZipProgress({ done: 0, total: items.length });
    try {
      const safeChat = data.chatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await downloadCardsZip(items, `${safeChat}-imessage-wrapped-${data.year}.zip`, (done, total) => {
        setZipProgress({ done, total });
      });
      onActionSfx?.();
    } finally {
      setZipProgress(null);
    }
  };

  const cardPreviewScale = 0.44;
  const cardPreviewW = Math.round(540 * cardPreviewScale);
  const cardPreviewH = Math.round(960 * cardPreviewScale);

  return (
    <div className="min-h-screen w-full bg-[#000000] text-white pt-22 pb-20 px-6 md:px-12 overflow-y-auto imsg-scroll">
      {/* Offscreen full-resolution 540x960 capture bank (opaque for html-to-image) */}
      <div
        style={{
          position: 'fixed',
          left: -9999,
          top: 0,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {data.slides.map((slide) => (
          <IMessageShareCard
            key={`export-slide-${slide.id}`}
            ref={(el) => {
              slideRefs.current[slide.id] = el;
            }}
            slide={slide}
            data={data}
          />
        ))}
        {data.cast.map((member) => (
          <IMessageMemberCard
            key={`export-member-${member.id}`}
            ref={(el) => {
              memberRefs.current[member.id] = el;
            }}
            member={member}
            chatName={data.chatName}
            year={data.year}
          />
        ))}
      </div>

      <div className="max-w-[1240px] mx-auto flex flex-col gap-10">
        {/* Finale Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/12 pb-7">
          <div>
            <h1 className="text-[clamp(2.2rem,4.4vw,3.8rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white">
              {data.chatName} — Export Gallery
            </h1>
            <p className="mt-2 text-[16px] text-[#AEAEB2]">
              Every 9:16 card exports at 1080×1920 (@2x PNG) ready for Cmd+V straight back into
              iMessage.
              {blurredIds.size > 0 && (
                <span className="ml-2 text-[#0A84FF] font-semibold">
                  ({blurredIds.size} receipt{blurredIds.size === 1 ? '' : 's'} currently blurred)
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onReplay}
              className="rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white px-4 py-2.5 text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw size={15} />
              <span>Replay Story</span>
            </button>

            <button
              type="button"
              onClick={() => setForensicsOpen((v) => !v)}
              className="rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white px-4 py-2.5 text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <SlidersHorizontal size={15} />
              <span>{forensicsOpen ? 'Hide Forensics' : 'Receipts & Stats'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={Boolean(zipProgress)}
              className="rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] disabled:opacity-65 text-white px-5 py-2.5 text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer imsg-tabular"
            >
              <Archive size={15} />
              <span>
                {zipProgress
                  ? `Exporting ${zipProgress.done} / ${zipProgress.total}…`
                  : `Download All (${visibleSlides.length + data.cast.length} Cards .zip)`}
              </span>
            </button>
          </div>
        </header>

        {/* Collapsible Raw Forensics Drawer */}
        <ForensicsDrawer
          forensics={data.forensics}
          open={forensicsOpen}
          onToggle={() => setForensicsOpen((v) => !v)}
        />

        {/* Section 1: Cast Member 9:16 Contact-Poster Roast Cards */}
        <section>
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white">
                Cast Contact-Poster Roast Cards
              </h2>
              <p className="text-[14px] text-[#AEAEB2] mt-0.5">
                Individual 9:16 iOS Contact Posters for every participant in {data.chatName}.
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#AEAEB2] imsg-tabular">
              {data.cast.length} posters
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data.cast.map((member: CastMember) => {
              const copyId = `member-${member.id}`;
              return (
                <div
                  key={member.id}
                  className="rounded-[20px] bg-[#1C1C1E] p-4 flex flex-col items-center gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenShare({ kind: 'member', member })}
                    className="rounded-[18px] overflow-hidden ring-1 ring-white/12 hover:ring-[#0A84FF] transition-all cursor-pointer"
                    style={{ width: cardPreviewW, height: cardPreviewH }}
                    title={`Customize blur or share ${member.name}'s card`}
                  >
                    <div
                      style={{
                        width: 540,
                        height: 960,
                        transform: `scale(${cardPreviewScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <IMessageMemberCard
                        member={member}
                        chatName={data.chatName}
                        year={data.year}
                      />
                    </div>
                  </button>

                  <div className="w-full flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-white truncate">{member.name}</div>
                      <div className="text-[12px] text-[#AEAEB2] truncate">
                        {member.archetypeTitle}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenShare({ kind: 'member', member })}
                      className="text-[12px] font-semibold text-[#0A84FF] hover:underline shrink-0 cursor-pointer"
                    >
                      Blur / Inspect
                    </button>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(copyId, memberRefs.current[member.id])}
                      className="rounded-[11px] bg-[#0A84FF] hover:bg-[#1E8FFF] text-white py-2 px-2.5 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === copyId ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickDownload(
                          `cast-${member.id}-poster.png`,
                          memberRefs.current[member.id],
                        )
                      }
                      className="rounded-[11px] bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white py-2 px-2.5 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download size={13} />
                      <span>PNG</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: All Slide 9:16 Shareout Cards */}
        <section>
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white">
                Slide 9:16 Receipt Cards
              </h2>
              <p className="text-[14px] text-[#AEAEB2] mt-0.5">
                Hide any sensitive slide from the ZIP export, or click a card to blur individual
                messages.
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#AEAEB2] imsg-tabular">
              {visibleSlides.length} / {data.slides.length} included in ZIP
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data.slides.map((slide: WrappedSlide, idx: number) => {
              const hidden = isHiddenSlide(slide.id);
              const copyId = `slide-${slide.id}`;
              return (
                <div
                  key={slide.id}
                  className={`rounded-[20px] bg-[#1C1C1E] p-4 flex flex-col items-center gap-3.5 transition-opacity ${
                    hidden ? 'opacity-45' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenShare({ kind: 'slide', slide })}
                    className="rounded-[18px] overflow-hidden ring-1 ring-white/12 hover:ring-[#0A84FF] transition-all cursor-pointer"
                    style={{ width: cardPreviewW, height: cardPreviewH }}
                    title="Inspect and toggle receipt blurs"
                  >
                    <div
                      style={{
                        width: 540,
                        height: 960,
                        transform: `scale(${cardPreviewScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <IMessageShareCard slide={slide} data={data} />
                    </div>
                  </button>

                  <div className="w-full flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToSlide(idx)}
                      className="text-left min-w-0 hover:text-[#0A84FF] transition-colors cursor-pointer"
                    >
                      <div className="text-[14px] font-bold text-white truncate">
                        {slide.headline}
                      </div>
                      <div className="text-[11.5px] text-[#AEAEB2] imsg-tabular">
                        Slide {idx + 1} · {slide.kind}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleHideSlide(slide.id);
                        onActionSfx?.();
                      }}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        hidden
                          ? 'bg-[#FF453A]/20 text-[#FF6961]'
                          : 'bg-white/10 text-[#D1D1D6] hover:bg-white/18'
                      }`}
                      title={hidden ? 'Include in ZIP export' : 'Exclude from ZIP export'}
                    >
                      {hidden ? <Eye size={11} /> : <EyeOff size={11} />}
                      <span>{hidden ? 'Hidden' : 'Hide'}</span>
                    </button>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(copyId, slideRefs.current[slide.id])}
                      className="rounded-[11px] bg-[#0A84FF] hover:bg-[#1E8FFF] text-white py-2 px-2.5 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === copyId ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickDownload(
                          `${String(idx + 1).padStart(2, '0')}-${slide.id}.png`,
                          slideRefs.current[slide.id],
                        )
                      }
                      className="rounded-[11px] bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white py-2 px-2.5 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download size={13} />
                      <span>PNG</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
