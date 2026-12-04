import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Loader2, X } from 'lucide-react';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { copyCardToClipboard, downloadCardPng } from '../../shared/exportCard';
import { useBlurControls } from '../../shared/BlurContext';
import { getSlideBlurrableItems, type BlurrableItem } from './zineTheme';
import { ZineMemberShareCard, ZineSlideShareCard } from './ZineShareCard';

export type ShareTarget =
  | { kind: 'slide'; slide: WrappedSlide }
  | { kind: 'member'; member: CastMember; caseIndex: number };

interface Props {
  target: ShareTarget;
  chatName: string;
  onClose: () => void;
}

export default function ZineShareModal({ target, chatName, onClose }: Props) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { isBlurred, toggleBlur } = useBlurControls();

  const [copyState, setCopyState] = useState<'idle' | 'working' | 'copied' | 'downloaded'>('idle');
  const [downloadState, setDownloadState] = useState<'idle' | 'working' | 'done'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const blurrableItems: BlurrableItem[] =
    target.kind === 'slide'
      ? getSlideBlurrableItems(target.slide)
      : target.member.signatureReceipt
        ? [
            {
              id: target.member.signatureReceipt.id,
              label: `${target.member.name} (${target.member.signatureReceipt.displayTime})`,
              preview: target.member.signatureReceipt.text,
            },
          ]
        : [];

  const fileSlug =
    target.kind === 'slide'
      ? `zine-2026-${target.slide.kind}`
      : `zine-2026-cast-${target.member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const handleCopy = async () => {
    if (!cardRef.current) return;
    setErrorMsg(null);
    setCopyState('working');
    try {
      const outcome = await copyCardToClipboard(cardRef.current);
      setCopyState(outcome);
      setTimeout(() => setCopyState('idle'), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to render image');
      setCopyState('idle');
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setErrorMsg(null);
    setDownloadState('working');
    try {
      await downloadCardPng(cardRef.current, `${fileSlug}.png`);
      setDownloadState('done');
      setTimeout(() => setDownloadState('idle'), 2200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to download PNG');
      setDownloadState('idle');
    }
  };

  // Scale 540x960 preview down cleanly to 324x576 (0.6x)
  const previewScale = 0.6;
  const previewW = Math.round(540 * previewScale);
  const previewH = Math.round(960 * previewScale);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="9:16 Share Sheet"
      onClick={onClose}
      className="zine-root fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/82 p-4 backdrop-blur-xs sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border-2 border-[#1A1714] bg-[#F2E9D8] text-[#1A1714] zine-modal-shadow md:flex-row"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share sheet"
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-9 w-9 items-center justify-center border-2 border-[#1A1714] bg-[#FAF5EA] text-[#1A1714] transition-colors hover:bg-[#1A1714] hover:text-[#F7E83A]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Live 9:16 Card Preview */}
        <div className="flex shrink-0 items-center justify-center border-b-2 border-[#1A1714] bg-[#24211D] p-5 md:border-b-0 md:border-r-2 md:p-7">
          <div
            style={{ width: `${previewW}px`, height: `${previewH}px` }}
            className="relative overflow-hidden zine-polaroid-shadow"
          >
            <div
              style={{
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
                width: '540px',
                height: '960px',
              }}
            >
              {target.kind === 'slide' ? (
                <ZineSlideShareCard ref={cardRef} slide={target.slide} chatName={chatName} />
              ) : (
                <ZineMemberShareCard
                  ref={cardRef}
                  member={target.member}
                  chatName={chatName}
                  caseIndex={target.caseIndex}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Export Actions + Redaction Controls */}
        <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-6 zine-scroll md:p-7">
          <div>
            <h2 className="pr-10 font-zine-display text-3xl uppercase leading-none text-[#1A1714]">
              {target.kind === 'slide' ? '9:16 ZINE POSTER' : `${target.member.name} — MUGSHOT CARD`}
            </h2>
            <p className="mt-1.5 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
              1080 × 1920 PNG (@2×) · BUILT FOR IMESSAGE CMD+V
            </p>

            {/* Primary Export Buttons */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleCopy}
                disabled={copyState === 'working'}
                className="inline-flex flex-1 items-center justify-center gap-2 border-2 border-[#1A1714] bg-[#C4281C] px-4 py-3 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#FAF4E6] transition-colors hover:bg-[#A61E14] disabled:opacity-60"
              >
                {copyState === 'working' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : copyState === 'copied' || copyState === 'downloaded' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>
                  {copyState === 'copied'
                    ? 'Copied! Cmd+V in Chat'
                    : copyState === 'downloaded'
                      ? 'Saved PNG (Clipboard Blocked)'
                      : 'Copy Image (Cmd+V)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={downloadState === 'working'}
                className="inline-flex items-center justify-center gap-2 border-2 border-[#1A1714] bg-[#FAF5EA] px-4 py-3 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#1A1714] transition-colors hover:bg-[#F7E83A] disabled:opacity-60"
              >
                {downloadState === 'working' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : downloadState === 'done' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{downloadState === 'done' ? 'Downloaded' : 'Download PNG'}</span>
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 border-2 border-[#C4281C] bg-[#FAF5EA] px-3 py-2 font-zine-forensic text-xs font-bold text-[#C4281C]">
                {errorMsg}
              </div>
            )}

            {/* Per-Receipt Redaction / Blur Controls */}
            <div className="mt-6 border-t-2 border-[#1A1714] pt-4">
              <div className="flex items-center justify-between">
                <span className="font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#1A1714]">
                  Receipt Redaction Controls
                </span>
                <span className="font-zine-forensic text-[11px] text-[#534B41]">
                  {blurrableItems.length} item{blurrableItems.length === 1 ? '' : 's'}
                </span>
              </div>

              {blurrableItems.length === 0 ? (
                <p className="mt-2.5 font-zine-typewriter text-xs text-[#534B41]">
                  No raw message receipts or photos on this card.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {blurrableItems.map((item) => {
                    const blurred = isBlurred(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 border border-[#1A1714]/40 bg-[#FAF5EA] p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#1A1714]">
                            {item.label}
                          </div>
                          <p className="mt-0.5 line-clamp-2 font-zine-typewriter text-xs text-[#534B41]">
                            “{item.preview}”
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleBlur(item.id)}
                          className={`inline-flex shrink-0 items-center gap-1.5 border border-[#1A1714] px-2.5 py-1 font-zine-forensic text-[11px] font-bold uppercase transition-colors ${
                            blurred
                              ? 'bg-[#C4281C] text-[#FAF4E6]'
                              : 'bg-[#F2E9D8] text-[#1A1714] hover:bg-[#F7E83A]'
                          }`}
                        >
                          {blurred ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Unblur</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Blur</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-[#1A1714]/25 pt-3 font-zine-forensic text-[11px] text-[#534B41]">
            Playback is paused while inspecting this 9:16 poster. Press ESC to return.
          </div>
        </div>
      </div>
    </div>
  );
}
