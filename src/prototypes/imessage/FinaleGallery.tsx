import { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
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
import { getPreloadedWrapped } from '../../shared/useWrappedData';
import { IMessageMemberCard, IMessageShareCard } from './IMessageShareCard';
import { ForensicsDrawer } from './ForensicsDrawer';
import { getSlideHeaderCopy } from './slideMeta';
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
  const isStaticExport = Boolean(getPreloadedWrapped());
  const [forensicsOpen, setForensicsOpen] = useState(initialForensicsOpen);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareExpiry, setShareExpiry] = useState<'7d' | '30d' | ''>('7d');
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareResult, setShareResult] = useState<{
    shareUrl: string;
    expiresAt: string | null;
  } | null>(null);

  const handlePublishSpacefast = async () => {
    if (shareBusy) return;
    setShareBusy(true);
    setShareError(null);
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(data.chatId)}/spacefast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pipeline: data.pipelineUsed,
          expires: shareExpiry || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        shareUrl?: string;
        expiresAt?: string | null;
        error?: string;
      };
      if (!res.ok || !body.shareUrl) {
        throw new Error(body.error || `Server returned ${res.status}`);
      }
      setShareResult({ shareUrl: body.shareUrl, expiresAt: body.expiresAt ?? null });
      onActionSfx?.();
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Failed to publish private link.');
    } finally {
      setShareBusy(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareResult?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareResult.shareUrl);
      onActionSfx?.();
      setCopiedKey('spacefast-url');
      setTimeout(() => setCopiedKey((prev) => (prev === 'spacefast-url' ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const memberRefs = useRef<Record<string, HTMLDivElement | null>>({});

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

    data.slides.forEach((slide, i) => {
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
      await downloadCardsZip(items, `${safeChat}-group-chat-unwrapped-${data.year}.zip`, (done, total) => {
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
      {/* Offscreen full-resolution 540x960 capture bank */}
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
            cast={data.cast}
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
              Every 9:16 Group Chat Unwrapped card exports at 1080×1920 (@2x PNG) ready for Cmd+V
              straight back into iMessage.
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
              <span>{forensicsOpen ? 'Hide Stats' : 'Receipts & Stats'}</span>
            </button>

            {!isStaticExport && (
              <button
                type="button"
                onClick={() => setShareOpen((v) => !v)}
                className="rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white px-4 py-2.5 text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Lock size={14} />
                <span>Share Private Link</span>
              </button>
            )}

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
                  : `Download All (${data.slides.length + data.cast.length} Cards .zip)`}
              </span>
            </button>
          </div>
        </header>

        {/* Opt-in Private Spacefast Share Panel */}
        {!isStaticExport && shareOpen && (
          <section className="rounded-[20px] border border-white/12 bg-[#1C1C1E] p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-white">
                  <Link2 size={15} className="text-[#0A84FF]" />
                  <span>Publish Private Interactive Link (Spacefast)</span>
                </div>
                <p className="mt-1 text-[13px] text-[#AEAEB2] max-w-[680px]">
                  Opt-in cloud upload: packs this deck, contact avatars, and curated photos into a
                  private Spacefast Space (bare URL blocked with 403) and creates a scoped read-only
                  viewer link your friends can open on their phones without an account. Requires the
                  signed-in Spacefast CLI (<code className="imsg-mono text-white/90">spacefast login</code>).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label="Link expiration"
                  value={shareExpiry}
                  onChange={(e) => setShareExpiry(e.target.value as '7d' | '30d' | '')}
                  disabled={shareBusy}
                  className="rounded-full bg-black/40 border border-white/15 px-3 py-2 text-[13px] text-white"
                >
                  <option value="7d">Expires in 7 days</option>
                  <option value="30d">Expires in 30 days</option>
                  <option value="">No expiry</option>
                </select>

                <button
                  type="button"
                  onClick={handlePublishSpacefast}
                  disabled={shareBusy}
                  className="rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] disabled:opacity-65 text-white px-4 py-2 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {shareBusy ? <Loader2 size={14} className="animate-spin" /> : <Lock size={13} />}
                  <span>{shareBusy ? 'Publishing…' : 'Create Private Link'}</span>
                </button>
              </div>
            </div>

            {shareError && (
              <div className="rounded-xl border border-[#FF453A]/35 bg-[#FF453A]/10 px-4 py-3 text-[13px] text-[#FF9F9A]">
                {shareError}
              </div>
            )}

            {shareResult && (
              <div className="rounded-xl border border-[#30D158]/35 bg-[#30D158]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold uppercase tracking-wide text-[#30D158]">
                    Private Viewer Link Ready
                  </div>
                  <div className="mt-0.5 text-[13px] text-white imsg-mono truncate">
                    {shareResult.shareUrl}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="rounded-full bg-white text-black px-3.5 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'spacefast-url' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === 'spacefast-url' ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  <a
                    href={shareResult.shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-white/12 hover:bg-white/20 text-white px-3.5 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={13} />
                    <span>Open</span>
                  </a>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Collapsible Raw Stats Drawer */}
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
                Cast Contact-Poster Cards
              </h2>
              <p className="text-[14px] text-[#AEAEB2] mt-0.5">
                Individual 9:16 posters for every participant in {data.chatName}.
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
                    title={`Open ${member.name}'s 9:16 card`}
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
                        cast={data.cast}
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
                      Preview
                    </button>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(copyId, memberRefs.current[member.id])}
                      className="rounded-[12px] bg-[#0A84FF] hover:bg-[#1E8FFF] text-white py-2 px-3 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === copyId ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickDownload(
                          `group-chat-unwrapped-${member.id}-poster.png`,
                          memberRefs.current[member.id],
                        )
                      }
                      className="rounded-[12px] bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white py-2 px-3 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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

        {/* Section 2: Slide 9:16 Shareout Cards */}
        <section>
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white">
                9:16 Slide Cards
              </h2>
              <p className="text-[14px] text-[#AEAEB2] mt-0.5">
                Click any card to inspect or jump back to the full-screen slide.
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#AEAEB2] imsg-tabular">
              {data.slides.length} slides
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data.slides.map((slide: WrappedSlide, idx: number) => {
              const copyId = `slide-${slide.id}`;
              const meta = getSlideHeaderCopy(slide, data);
              return (
                <div
                  key={slide.id}
                  className="rounded-[20px] bg-[#1C1C1E] p-4 flex flex-col items-center gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenShare({ kind: 'slide', slide })}
                    className="rounded-[18px] overflow-hidden ring-1 ring-white/12 hover:ring-[#0A84FF] transition-all cursor-pointer"
                    style={{ width: cardPreviewW, height: cardPreviewH }}
                    title={`Open 9:16 share sheet for ${meta.categoryTitle}`}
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
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-white truncate">
                        {meta.categoryTitle}
                      </div>
                      <button
                        type="button"
                        onClick={() => onJumpToSlide(idx)}
                        className="text-[12px] text-[#0A84FF] hover:underline cursor-pointer"
                      >
                        Jump to slide {idx + 1}
                      </button>
                    </div>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(copyId, slideRefs.current[slide.id])}
                      className="rounded-[12px] bg-[#0A84FF] hover:bg-[#1E8FFF] text-white py-2 px-3 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === copyId ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickDownload(
                          `group-chat-unwrapped-${slide.id}.png`,
                          slideRefs.current[slide.id],
                        )
                      }
                      className="rounded-[12px] bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white py-2 px-3 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
