import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, X } from 'lucide-react';
import { useBlurControls } from '../../shared/BlurContext';
import { copyCardToClipboard, downloadCardPng } from '../../shared/exportCard';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { extractSlideBlurrables, type BlurrableItem } from './EditorialPrimitives';
import { EditorialMemberCard, EditorialShareCard } from './EditorialShareCards';

export type ShareTarget =
  | { type: 'slide'; slide: WrappedSlide }
  | { type: 'member'; member: CastMember; memberIndex: number };

interface ShareModalProps {
  target: ShareTarget | null;
  chatName: string;
  year: number;
  isDemo: boolean;
  onClose: () => void;
}

export function ShareModal({ target, chatName, year, isDemo, onClose }: ShareModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { isBlurred, toggleBlur } = useBlurControls();
  const [busy, setBusy] = useState<'copy' | 'download' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setFeedback(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const blurrables: BlurrableItem[] =
    target.type === 'slide'
      ? extractSlideBlurrables(target.slide)
      : target.member.signatureReceipt
        ? [
            {
              id: target.member.signatureReceipt.id,
              label: `Signature Receipt · ${target.member.signatureReceipt.displayTime}`,
              preview: target.member.signatureReceipt.text,
            },
          ]
        : [];

  const fileSlug =
    target.type === 'slide'
      ? `editorial-${target.slide.kind}-${year}.png`
      : `editorial-roast-${target.member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${year}.png`;

  const handleCopy = async () => {
    if (!cardRef.current || busy) return;
    setBusy('copy');
    setFeedback(null);
    try {
      const outcome = await copyCardToClipboard(cardRef.current);
      setFeedback(
        outcome === 'copied'
          ? 'Copied 1080×1920 PNG — Cmd+V straight into iMessage'
          : 'Clipboard blocked — downloaded PNG instead',
      );
    } catch {
      setFeedback('Could not render image. Try Download PNG.');
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || busy) return;
    setBusy('download');
    setFeedback(null);
    try {
      await downloadCardPng(cardRef.current, fileSlug);
      setFeedback(`Saved ${fileSlug} (1080×1920)`);
    } catch {
      setFeedback('Export failed. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const previewScale = 0.52;
  const previewW = Math.round(540 * previewScale);
  const previewH = Math.round(960 * previewScale);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="9:16 Shareout Card Export"
    >
      <div
        className="editorial-root relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[#111115] text-[#F8F7F2] md:flex-row"
        style={{ border: '1.5px solid rgba(248,247,242,0.16)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Live 9:16 preview */}
        <div className="flex items-center justify-center bg-[#09090C] p-6 md:p-8 shrink-0">
          <div
            className="overflow-hidden rounded-xl"
            style={{
              width: previewW,
              height: previewH,
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            }}
          >
            {target.type === 'slide' ? (
              <EditorialShareCard
                ref={cardRef}
                slide={target.slide}
                chatName={chatName}
                year={year}
                isDemo={isDemo}
                scale={previewScale}
              />
            ) : (
              <EditorialMemberCard
                ref={cardRef}
                member={target.member}
                memberIndex={target.memberIndex}
                chatName={chatName}
                year={year}
                isDemo={isDemo}
                scale={previewScale}
              />
            )}
          </div>
        </div>

        {/* Right: Actions & Blur toggles */}
        <div className="flex flex-1 flex-col justify-between gap-6 overflow-y-auto p-6 sm:p-8">
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="editorial-display text-2xl sm:text-3xl uppercase">
                  {target.type === 'slide' ? '9:16 Shareout Card' : `${target.member.name} Roast Card`}
                </h2>
                <p className="mt-1.5 text-sm text-[#BDBAB0]">
                  Exports at crisp 1080×1920 (@2x) ready for iMessage drop-in.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#F8F7F2] hover:bg-white/20 cursor-pointer"
                aria-label="Close share sheet"
              >
                <X size={18} />
              </button>
            </div>

            {target.type === 'member' && (
              <div className="rounded-xl bg-[#1A1A21] p-4">
                <div className="editorial-mono text-xs font-bold uppercase text-[#D9FF3F]">
                  {target.member.archetypeTitle}
                </div>
                <p className="mt-1.5 text-sm leading-snug text-[#EAE8E0]">
                  {target.member.fullRoast}
                </p>
              </div>
            )}

            {/* Primary export actions */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9FF3F] px-5 py-3.5 text-sm font-extrabold text-[#0B0B0D] transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {feedback?.startsWith('Copied') ? <Check size={17} /> : <Copy size={17} />}
                <span>{busy === 'copy' ? 'Rendering 1080×1920…' : 'Copy Image (Cmd+V)'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-[#F8F7F2] transition-colors hover:bg-white/16 disabled:opacity-60 cursor-pointer"
              >
                <Download size={16} />
                <span>{busy === 'download' ? 'Saving PNG…' : 'Download PNG (1080×1920)'}</span>
              </button>

              {feedback && (
                <p className="editorial-mono text-xs font-bold text-[#D9FF3F]">{feedback}</p>
              )}
            </div>

            {/* Per-receipt blur toggles */}
            {blurrables.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-white/12">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">Redact Sensitive Receipts</span>
                  <span className="editorial-mono text-[11px] text-[#A8A59B]">
                    Updates live in card
                  </span>
                </div>
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto editorial-scroll pr-1">
                  {blurrables.map((item) => {
                    const blurred = isBlurred(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleBlur(item.id)}
                        className="flex items-center justify-between gap-3 rounded-lg bg-[#1A1A21] px-3.5 py-2.5 text-left transition-colors hover:bg-[#23232C] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="editorial-mono text-[11px] font-bold text-[#D9FF3F] truncate">
                            {item.label}
                          </div>
                          <div className="mt-0.5 text-xs text-[#C4C1B8] truncate">
                            {blurred ? '[ REDACTED ]' : item.preview}
                          </div>
                        </div>
                        <span
                          className="editorial-mono inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                          style={{
                            backgroundColor: blurred ? '#FF4324' : 'rgba(255,255,255,0.1)',
                            color: blurred ? '#0B0908' : '#F8F7F2',
                          }}
                        >
                          {blurred ? <Eye size={12} /> : <EyeOff size={12} />}
                          {blurred ? 'Blurred' : 'Blur'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/12 editorial-mono text-[11px] text-[#9A978E]">
            <span>ESC TO RESUME STORY</span>
            <span>540×960 @2X</span>
          </div>
        </div>
      </div>
    </div>
  );
}
