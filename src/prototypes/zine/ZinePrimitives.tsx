import { useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  Heart,
  HelpCircle,
  Laugh,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { HydratedPhotoReceipt, HydratedReceipt, TapbackSummary } from '../../shared/types';
import { useBlurControls } from '../../shared/BlurContext';
import type { PaperStock } from './zineTheme';

/** Crisp geometric risograph print registration marks in the four corners */
export function RegistrationMarks({ color }: { color: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-4 z-10 select-none opacity-45"
      aria-hidden="true"
    >
      {(['top-0 left-0', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 right-0'] as const).map(
        (pos) => (
          <svg
            key={pos}
            className={`absolute ${pos} h-4 w-4`}
            viewBox="0 0 16 16"
            fill="none"
            stroke={color}
            strokeWidth="1.2"
          >
            <line x1="8" y1="0" x2="8" y2="16" />
            <line x1="0" y1="8" x2="16" y2="8" />
            <circle cx="8" cy="8" r="3.5" />
          </svg>
        ),
      )}
    </div>
  );
}

/** Clean translucent CSS masking tape strip */
export function MaskingTape({
  position = 'top-center',
  dark = false,
  className = '',
}: {
  position?: 'top-center' | 'top-left' | 'top-right' | 'bottom-right';
  dark?: boolean;
  className?: string;
}) {
  const posClasses: Record<typeof position, string> = {
    'top-center': '-top-3 left-1/2 -translate-x-1/2 -rotate-2 w-24 h-6',
    'top-left': '-top-2.5 -left-4 -rotate-[28deg] w-20 h-5',
    'top-right': '-top-2.5 -right-4 rotate-[26deg] w-20 h-5',
    'bottom-right': '-bottom-2.5 -right-3 -rotate-[22deg] w-20 h-5',
  };
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 block ${
        dark ? 'zine-tape-dark' : 'zine-tape'
      } ${posClasses[position]} ${className}`}
    />
  );
}

/** Crisp double-bordered typographic ink rubber stamp */
export function RubberStamp({
  label,
  color = '#B82117',
  rotate = -5,
  size = 'md',
  slam = false,
  className = '',
}: {
  label: string;
  color?: string;
  rotate?: number;
  size?: 'sm' | 'md' | 'lg';
  slam?: boolean;
  className?: string;
}) {
  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] tracking-[0.16em] border-2'
      : size === 'lg'
        ? 'px-5 py-1.5 text-2xl tracking-[0.14em] border-[3px]'
        : 'px-3.5 py-1 text-sm tracking-[0.15em] border-[2.5px]';

  const innerStyle: CSSProperties = {
    color,
    borderColor: color,
    boxShadow: `inset 0 0 0 1px ${color}`,
  };

  if (slam) {
    return (
      <motion.div
        initial={{ scale: 2.1, opacity: 0, rotate: rotate - 8 }}
        animate={{ scale: 1, opacity: 0.94, rotate }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 22,
          mass: 0.75,
        }}
        style={innerStyle}
        className={`inline-block select-none font-zine-display uppercase leading-none ${sizeClass} ${className}`}
      >
        <span className="block border border-current px-1.5 py-0.5">{label}</span>
      </motion.div>
    );
  }

  return (
    <div
      style={{ ...innerStyle, transform: `rotate(${rotate}deg)` }}
      className={`inline-block select-none font-zine-display uppercase leading-none opacity-92 ${sizeClass} ${className}`}
    >
      <span className="block border border-current px-1.5 py-0.5">{label}</span>
    </div>
  );
}

/** Warm translucent highlighter band behind key incriminating quotes */
export function HighlightMark({
  children,
  tone = 'yellow',
  className = '',
}: {
  children: ReactNode;
  tone?: 'yellow' | 'pink';
  className?: string;
}) {
  return (
    <mark
      className={`${
        tone === 'pink' ? 'zine-highlight-pink' : 'zine-highlight-yellow'
      } ${className}`}
    >
      {children}
    </mark>
  );
}

/** Pure lucide-react tapback badges — zero emojis */
export function TapbackBadges({
  tapbacks,
  compact = false,
  dark = false,
}: {
  tapbacks: TapbackSummary[];
  compact?: boolean;
  dark?: boolean;
}) {
  if (!tapbacks || tapbacks.length === 0) return null;

  const renderIcon = (type: TapbackSummary['type']) => {
    const cls = compact ? 'h-3 w-3' : 'h-3.5 w-3.5';
    switch (type) {
      case 'love':
        return <Heart className={cls} strokeWidth={2.2} />;
      case 'like':
        return <ThumbsUp className={cls} strokeWidth={2.2} />;
      case 'dislike':
        return <ThumbsDown className={cls} strokeWidth={2.2} />;
      case 'laugh':
        return <Laugh className={cls} strokeWidth={2.2} />;
      case 'emphasize':
        return <AlertCircle className={cls} strokeWidth={2.2} />;
      case 'question':
        return <HelpCircle className={cls} strokeWidth={2.2} />;
      default:
        return <Sparkles className={cls} strokeWidth={2.2} />;
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tapbacks.map((tb, idx) => (
        <span
          key={`${tb.type}-${idx}`}
          className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-zine-forensic font-bold ${
            compact ? 'text-[10px]' : 'text-[11px]'
          } ${
            dark
              ? 'border-[#F5EFE0]/40 bg-[#191816] text-[#F7E83A]'
              : 'border-[#1A1714]/40 bg-[#F2E9D8] text-[#1A1714]'
          }`}
        >
          {renderIcon(tb.type)}
          <span>{tb.count}</span>
        </span>
      ))}
    </div>
  );
}

/** Clipped archival paper sheet with soft paper elevation and optional tape */
export function PaperClipping({
  children,
  stock,
  tilt = 0,
  tape = 'top-center',
  className = '',
  onClick,
}: {
  children: ReactNode;
  stock: PaperStock;
  tilt?: number;
  tape?: 'top-center' | 'top-left' | 'top-right' | 'none';
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: stock.clipBg,
        color: stock.clipInk,
        borderColor: stock.clipBorder,
        transform: tilt !== 0 ? `rotate(${tilt}deg)` : undefined,
      }}
      className={`relative border-2 p-4 zine-paper-shadow ${className}`}
    >
      {tape !== 'none' && <MaskingTape position={tape} dark={stock.id === 'carbon'} />}
      {children}
    </div>
  );
}

/** Forensic iMessage receipt printout slip with live BlurContext support */
export function ReceiptSlip({
  receipt,
  stock,
  highlight = false,
  highlightTone = 'yellow',
  stampText,
  tilt = 0,
  tape = 'top-center',
  compact = false,
  interactiveBlur = true,
  className = '',
}: {
  receipt: HydratedReceipt;
  stock: PaperStock;
  highlight?: boolean;
  highlightTone?: 'yellow' | 'pink';
  stampText?: string;
  tilt?: number;
  tape?: 'top-center' | 'top-left' | 'top-right' | 'none';
  compact?: boolean;
  interactiveBlur?: boolean;
  className?: string;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const blurred = isBlurred(receipt.id);
  const darkClip = stock.id === 'carbon';

  return (
    <div
      style={{
        backgroundColor: stock.clipBg,
        color: stock.clipInk,
        borderColor: stock.clipBorder,
        transform: tilt !== 0 ? `rotate(${tilt}deg)` : undefined,
      }}
      className={`relative border-2 zine-paper-shadow ${
        compact ? 'p-3' : 'p-4'
      } ${className}`}
    >
      {tape !== 'none' && <MaskingTape position={tape} dark={darkClip} />}

      {/* Receipt Header Metadata */}
      <div
        className={`flex items-center justify-between gap-2 border-b pb-1.5 font-zine-forensic ${
          compact ? 'text-[10px]' : 'text-xs'
        }`}
        style={{
          borderColor: darkClip ? 'rgba(245,239,224,0.28)' : 'rgba(26,23,20,0.24)',
          color: stock.clipMuted,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-bold uppercase tracking-wider truncate"
            style={{ color: stock.clipInk }}
          >
            {receipt.senderName}
          </span>
          <span aria-hidden="true">/</span>
          <span className="truncate">{receipt.displayTime}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="opacity-75">#{receipt.msgId}</span>
          {interactiveBlur && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleBlur(receipt.id);
              }}
              title={blurred ? 'Unredact receipt' : 'Redact receipt for sharing'}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                blurred
                  ? 'bg-[#C4281C] text-[#FAF4E6]'
                  : darkClip
                    ? 'bg-[#F5EFE0]/12 text-[#F5EFE0] hover:bg-[#F5EFE0]/22'
                    : 'bg-[#1A1714]/8 text-[#1A1714] hover:bg-[#1A1714]/16'
              }`}
            >
              {blurred ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              <span>{blurred ? 'Show' : 'Redact'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Verbatim Quote Body */}
      <div className={`relative ${compact ? 'mt-2' : 'mt-2.5'}`}>
        <p
          className={`font-zine-typewriter leading-snug ${
            compact ? 'text-[13px]' : 'text-[15px] md:text-base'
          } ${blurred ? 'select-none blur-[7px]' : ''}`}
          style={{ color: stock.clipInk }}
        >
          “
          {highlight && !blurred ? (
            <HighlightMark tone={highlightTone}>{receipt.text}</HighlightMark>
          ) : (
            receipt.text
          )}
          ”
        </p>

        {blurred && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="border-2 border-[#C4281C] bg-[#191816] px-2.5 py-0.5 font-zine-display text-xs tracking-[0.18em] text-[#FAF4E6] -rotate-2">
              REDACTED RECEIPT
            </span>
          </div>
        )}
      </div>

      {/* Footer: Tapbacks & Optional Stamp */}
      {(receipt.tapbacks.length > 0 || stampText) && (
        <div
          className={`flex items-center justify-between gap-2 ${
            compact ? 'mt-2 pt-1.5' : 'mt-3 pt-2'
          } zine-receipt-edge`}
          style={{
            borderColor: darkClip ? 'rgba(245,239,224,0.28)' : 'rgba(26,23,20,0.22)',
          }}
        >
          <TapbackBadges tapbacks={receipt.tapbacks} compact={compact} dark={darkClip} />
          {stampText && (
            <span
              className="font-zine-forensic text-[10px] font-bold uppercase tracking-widest"
              style={{ color: stock.stampInk }}
            >
              [{stampText}]
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** Crisp Polaroid frame with matte white border, masking tape, typewriter caption & reply slip */
export function PolaroidFrame({
  photo,
  tilt = -2,
  compact = false,
  interactiveBlur = true,
  className = '',
}: {
  photo: HydratedPhotoReceipt;
  tilt?: number;
  compact?: boolean;
  interactiveBlur?: boolean;
  className?: string;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const blurred = isBlurred(photo.id);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className={`relative bg-[#FCFBF7] text-[#1A1714] zine-polaroid-shadow ${
        compact ? 'p-2.5 pb-4' : 'p-3.5 pb-5'
      } ${className}`}
    >
      <MaskingTape position="top-center" />

      {/* Photo Aperture */}
      <div
        className={`relative w-full overflow-hidden bg-[#221F1B] ${
          compact ? 'aspect-[4/3]' : 'aspect-[4/3]'
        }`}
      >
        {!imgFailed ? (
          <img
            src={photo.imageUrl}
            alt={photo.caption}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-[filter] duration-200 ${
              blurred ? 'scale-105 blur-[18px]' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#23201C] px-4 text-center text-[#F2E9D8]">
            <Camera className="h-7 w-7 text-[#F7E83A]" strokeWidth={1.75} />
            <span className="font-zine-forensic text-[11px] uppercase tracking-widest text-[#F2E9D8]/80">
              PHOTO EXHIBIT #{photo.attachmentId}
            </span>
          </div>
        )}

        {blurred && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#191816]/45">
            <RubberStamp label="REDACTED PHOTO" color="#F7E83A" rotate={-6} size="sm" />
          </div>
        )}

        {/* Top-right sender + blur button */}
        <div className="absolute right-2 top-2 flex items-center gap-1.5">
          <span className="bg-[#191816]/88 px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase tracking-wider text-[#FAF4E6]">
            {photo.senderName} · {photo.displayTime}
          </span>
          {interactiveBlur && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleBlur(photo.id);
              }}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-zine-forensic text-[10px] font-bold uppercase ${
                blurred
                  ? 'bg-[#C4281C] text-[#FAF4E6]'
                  : 'bg-[#191816]/88 text-[#F7E83A] hover:bg-[#191816]'
              }`}
              title={blurred ? 'Show photo' : 'Redact photo'}
            >
              {blurred ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            </button>
          )}
        </div>
      </div>

      {/* Polaroid Matte Bottom Caption */}
      <div className={compact ? 'mt-2.5 space-y-1.5' : 'mt-3 space-y-2'}>
        <p
          className={`font-zine-typewriter leading-snug text-[#1A1714] ${
            compact ? 'text-xs line-clamp-3' : 'text-[13px] md:text-sm'
          }`}
        >
          {photo.caption}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <TapbackBadges tapbacks={photo.tapbacks} compact={compact} />
          <span className="font-zine-forensic text-[10px] font-bold uppercase tracking-wider text-[#5A5146]">
            ATT #{photo.attachmentId}
          </span>
        </div>

        {photo.topReply && (
          <div
            className={`border border-[#1A1714]/35 bg-[#F7E83A]/75 text-[#191816] ${
              compact ? 'mt-1.5 px-2 py-1 text-[11px]' : 'mt-2 px-2.5 py-1.5 text-xs'
            }`}
          >
            <span className="font-zine-forensic font-bold uppercase">
              {photo.topReply.senderName}:{' '}
            </span>
            <span className="font-zine-typewriter">“{photo.topReply.text}”</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** 2-Beat Suspense Redacted Manila Case-File Teaser */
export function SuspenseRedactionOverlay({
  setupLine,
  setupSubline,
  onRevealClick,
}: {
  setupLine: string;
  setupSubline?: string;
  onRevealClick: () => void;
}) {
  return (
    <motion.div
      key="suspense-tease"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      onClick={onRevealClick}
      className="relative flex h-full w-full cursor-pointer items-center justify-center p-6 md:p-12"
      style={{ backgroundColor: '#ECD9AC', color: '#1B1610' }}
    >
      <RegistrationMarks color="#1B1610" />

      <div className="relative w-full max-w-2xl border-2 border-[#1B1610] bg-[#FBF4E1] p-7 md:p-10 zine-paper-shadow">
        <MaskingTape position="top-left" />
        <MaskingTape position="top-right" />

        {/* Manila Folder Tab Header */}
        <div className="flex items-center justify-between border-b-2 border-[#1B1610] pb-3 font-zine-forensic text-xs font-bold uppercase tracking-widest text-[#4D4030]">
          <span>CASE FILE // SEALED EXHIBIT</span>
          <span>YEAR 2026</span>
        </div>

        {/* Redacted Censor Bars */}
        <div className="my-6 space-y-3" aria-hidden="true">
          <div className="flex items-center gap-3">
            <div className="h-8 w-3/5 bg-[#1B1610]" />
            <div className="h-8 w-1/4 bg-[#1B1610]/85" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-6 w-2/5 bg-[#1B1610]/90" />
            <div className="h-6 w-1/2 bg-[#1B1610]" />
          </div>
        </div>

        {/* Tease Setup Copy */}
        <h2 className="font-zine-display text-3xl uppercase leading-tight text-[#1B1610] md:text-5xl">
          {setupLine}
        </h2>
        {setupSubline && (
          <p className="mt-3 font-zine-typewriter text-base text-[#4D4030] md:text-lg">
            {setupSubline}
          </p>
        )}

        {/* Stamp + Click Prompt */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#1B1610] pt-4">
          <RubberStamp label="UNSEALING..." color="#B82117" rotate={-4} size="md" />
          <span className="font-zine-forensic text-xs font-bold uppercase tracking-widest text-[#1B1610]">
            CLICK TO SLAM EXHIBIT OPEN
          </span>
        </div>
      </div>
    </motion.div>
  );
}
