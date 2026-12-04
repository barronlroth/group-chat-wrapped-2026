import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { CastMember, WrappedPayload, WrappedSlide } from '../../shared/types';
import { copyCardToClipboard, downloadCardPng } from '../../shared/exportCard';
import { IMessageMemberCard, IMessageShareCard } from './IMessageShareCard';

export type ShareTarget =
  | { kind: 'slide'; slide: WrappedSlide }
  | { kind: 'member'; member: CastMember };

interface ShareModalProps {
  target: ShareTarget;
  data: WrappedPayload;
  onClose: () => void;
  onActionSfx?: () => void;
}

export function ShareModal({ target, data, onClose, onActionSfx }: ShareModalProps) {
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'working' | 'copied' | 'downloaded'>('idle');
  const [downloadWorking, setDownloadWorking] = useState(false);

  const filename =
    target.kind === 'slide'
      ? `group-chat-unwrapped-${target.slide.id}-9x16.png`
      : `group-chat-unwrapped-${target.member.id}-9x16.png`;

  const modalTitle =
    target.kind === 'slide'
      ? 'Share 9:16 Slide Card'
      : `${target.member.name} — 9:16 Contact Poster`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = async () => {
    if (!exportRef.current || copyState === 'working') return;
    setCopyState('working');
    try {
      const result = await copyCardToClipboard(exportRef.current);
      onActionSfx?.();
      setCopyState(result);
      setTimeout(() => setCopyState('idle'), 2400);
    } catch {
      setCopyState('idle');
    }
  };

  const handleDownload = async () => {
    if (!exportRef.current || downloadWorking) return;
    setDownloadWorking(true);
    try {
      await downloadCardPng(exportRef.current, filename);
      onActionSfx?.();
    } finally {
      setDownloadWorking(false);
    }
  };

  const previewScale = 0.6;

  return (
    <div
      data-interactive="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/72 flex items-center justify-center p-4 md:p-6 imsg-root"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
    >
      {/* Offscreen full-resolution 540×960 capture node */}
      <div
        style={{
          position: 'fixed',
          left: -9999,
          top: 0,
          pointerEvents: 'none',
          width: 540,
          height: 960,
        }}
        aria-hidden="true"
      >
        {target.kind === 'slide' ? (
          <IMessageShareCard ref={exportRef} slide={target.slide} data={data} />
        ) : (
          <IMessageMemberCard
            ref={exportRef}
            member={target.member}
            cast={data.cast}
            chatName={data.chatName}
            year={data.year}
          />
        )}
      </div>

      {/* Interactive Share Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[760px] max-h-[92vh] rounded-[24px] bg-[#1C1C1E] text-white overflow-hidden flex flex-col md:flex-row"
        style={{ boxShadow: '0 24px 72px rgba(0,0,0,0.65)' }}
      >
        {/* Left: Live 9:16 Card Preview */}
        <div className="bg-[#0C0C0E] p-6 flex items-center justify-center shrink-0">
          <div
            style={{
              width: Math.round(540 * previewScale),
              height: Math.round(960 * previewScale),
              boxShadow: '0 18px 46px rgba(0,0,0,0.65)',
            }}
            className="rounded-[24px] overflow-hidden ring-1 ring-white/15 relative shrink-0"
          >
            <div
              style={{
                width: 540,
                height: 960,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }}
            >
              {target.kind === 'slide' ? (
                <IMessageShareCard slide={target.slide} data={data} />
              ) : (
                <IMessageMemberCard
                  member={target.member}
                  cast={data.cast}
                  chatName={data.chatName}
                  year={data.year}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex-1 p-6 flex flex-col justify-between gap-6 overflow-y-auto imsg-scroll">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.02em] text-white">
                  {modalTitle}
                </h2>
                <p className="text-[14px] text-[#AEAEB2] mt-1.5 leading-[1.45]">
                  Exports at crisp 1080×1920 (@2x PNG) branded with Group Chat Unwrapped — paste
                  straight into iMessage with Cmd+V.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                aria-label="Close share sheet"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleCopy}
                disabled={copyState === 'working'}
                className="w-full rounded-[14px] bg-[#0A84FF] hover:bg-[#1E8FFF] disabled:opacity-60 text-white font-semibold text-[15px] py-3 px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copyState === 'copied' ? (
                  <>
                    <Check size={17} strokeWidth={2.6} />
                    <span>Copied! Press Cmd+V in iMessage</span>
                  </>
                ) : copyState === 'downloaded' ? (
                  <>
                    <Check size={17} strokeWidth={2.6} />
                    <span>Saved PNG (clipboard unavailable)</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    <span>
                      {copyState === 'working' ? 'Rendering 1080×1920…' : 'Copy Image (Cmd+V)'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={downloadWorking}
                className="w-full rounded-[14px] bg-[#2C2C2E] hover:bg-[#3A3A3C] disabled:opacity-60 text-white font-semibold text-[15px] py-3 px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download size={16} />
                <span>{downloadWorking ? 'Saving PNG…' : 'Download PNG'}</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 text-[12px] text-[#8E8E93] flex items-center justify-between">
            <span>540×960 → 1080×1920 PNG</span>
            <span>Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
