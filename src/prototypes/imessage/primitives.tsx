import { useState, type ReactNode } from 'react';
import {
  Eye,
  EyeOff,
  Heart,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Image as ImageIcon,
  Globe,
  ExternalLink,
} from 'lucide-react';
import type {
  CastMember,
  HydratedPhotoReceipt,
  HydratedReceipt,
  SlideKind,
  TapbackSummary,
  TapbackType,
  WrappedSlide,
} from '../../shared/types';
import { useBlurControls } from '../../shared/BlurContext';

export type IMessageSurfaceMode = 'light' | 'dark';

export const IMSG = {
  blueLight: '#007AFF',
  blueDark: '#0A84FF',
  grayLight: '#E9E9EB',
  grayDark: '#2C2C2E',
  bgLight: '#FFFFFF',
  bgGroupedLight: '#F5F5F7',
  bgDark: '#000000',
  bgElevatedDark: '#1C1C1E',
  redLight: '#FF3B30',
  redDark: '#FF453A',
  greenLight: '#34C759',
  greenDark: '#30D158',
  pink: '#FF2D55',
  orange: '#FF9500',
};

export function getSlideSurfaceMode(kind: SlideKind): IMessageSurfaceMode {
  switch (kind) {
    case 'opener':
    case 'the-incident':
    case 'room-killer-monologue':
    case 'dirty-deleter':
    case 'three-am-demon':
    case 'zero-context':
    case 'left-on-crickets':
    case 'diagnosis':
      return 'dark';
    default:
      return 'light';
  }
}

/** Deterministic avatar background in iOS Contact Poster tones */
export function getContactColor(accentHue: number, dark = false): string {
  const h = ((accentHue % 360) + 360) % 360;
  return dark ? `hsl(${h} 62% 46%)` : `hsl(${h} 68% 48%)`;
}

export function getNameHue(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 360;
  }
  return hash;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ContactAvatar({
  name,
  initials,
  avatarUrl,
  accentHue,
  size = 36,
  dark = false,
  className = '',
}: {
  name: string;
  initials?: string;
  avatarUrl?: string;
  accentHue?: number;
  size?: number;
  dark?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const bg = getContactColor(accentHue ?? getNameHue(name), dark);
  const label = initials || getInitials(name);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover shrink-0 select-none ${className}`}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        fontSize: Math.max(10, Math.round(size * 0.37)),
      }}
      className={`rounded-full shrink-0 flex items-center justify-center font-semibold tracking-tight text-white select-none ${className}`}
      aria-label={name}
    >
      {label}
    </div>
  );
}

/** Crisp geometric Apple Messages Tapback glyphs — zero raw unicode/emoji */
export function TapbackGlyph({
  type,
  size = 15,
  className = '',
}: {
  type: TapbackType;
  size?: number;
  className?: string;
}) {
  switch (type) {
    case 'love':
      return <Heart size={size} className={className} fill="currentColor" strokeWidth={2.2} />;
    case 'like':
      return <ThumbsUp size={size} className={className} fill="currentColor" strokeWidth={2} />;
    case 'dislike':
      return <ThumbsDown size={size} className={className} fill="currentColor" strokeWidth={2} />;
    case 'laugh':
      return (
        <svg
          width={size * 1.45}
          height={size}
          viewBox="0 0 28 18"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <text
            x="14"
            y="8.5"
            textAnchor="middle"
            fill="currentColor"
            fontSize="8.8"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
            letterSpacing="-0.4"
          >
            HA
          </text>
          <text
            x="15"
            y="16.2"
            textAnchor="middle"
            fill="currentColor"
            fontSize="8.8"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
            letterSpacing="-0.4"
          >
            HA
          </text>
        </svg>
      );
    case 'emphasize':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 18 18"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M5.5 2.5L6.5 11.2M12.5 2.5L11.5 11.2"
            stroke="currentColor"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <circle cx="6.6" cy="15" r="1.45" fill="currentColor" />
          <circle cx="11.4" cy="15" r="1.45" fill="currentColor" />
        </svg>
      );
    case 'question':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 18 18"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M6.2 6.2C6.2 4.4 7.5 3.1 9.4 3.1C11.2 3.1 12.4 4.2 12.4 5.8C12.4 7.2 11.4 8 10.1 8.8C9.4 9.2 9.1 9.8 9.1 10.8V11.3"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="9.1" cy="14.9" r="1.45" fill="currentColor" />
        </svg>
      );
    default:
      return <Sparkles size={size} className={className} strokeWidth={2.2} />;
  }
}

export function getTapbackAccent(type: TapbackType): { bg: string; fg: string; label: string } {
  switch (type) {
    case 'love':
      return { bg: '#FF2D55', fg: '#FFFFFF', label: 'Loved' };
    case 'like':
      return { bg: '#007AFF', fg: '#FFFFFF', label: 'Liked' };
    case 'dislike':
      return { bg: '#636366', fg: '#FFFFFF', label: 'Disliked' };
    case 'laugh':
      return { bg: '#007AFF', fg: '#FFFFFF', label: 'Laughed at' };
    case 'emphasize':
      return { bg: '#FF3B30', fg: '#FFFFFF', label: 'Emphasized' };
    case 'question':
      return { bg: '#5856D6', fg: '#FFFFFF', label: 'Questioned' };
    default:
      return { bg: '#007AFF', fg: '#FFFFFF', label: 'Reacted' };
  }
}

export function TapbackPill({
  tapbacks,
  dark = false,
  size = 'sm',
  className = '',
}: {
  tapbacks: TapbackSummary[];
  dark?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  if (!tapbacks || tapbacks.length === 0) return null;

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      {tapbacks.slice(0, 3).map((tb, idx) => {
        const accent = getTapbackAccent(tb.type);
        return (
          <span
            key={`${tb.type}-${idx}`}
            style={{
              backgroundColor: accent.bg,
              color: accent.fg,
              boxShadow: dark
                ? '0 2px 8px rgba(0,0,0,0.45)'
                : '0 2px 6px rgba(0,0,0,0.14)',
            }}
            className={`relative inline-flex items-center gap-1 rounded-full font-semibold imsg-tabular select-none ring-2 ${
              dark ? 'ring-[#000000]' : 'ring-[#FFFFFF]'
            } ${size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'}`}
            title={`${accent.label} (${tb.count})`}
          >
            <TapbackGlyph type={tb.type} size={size === 'md' ? 13 : 11} />
            <span>{tb.count}</span>
          </span>
        );
      })}
    </div>
  );
}

/** Oversized courtroom-verdict Tapback stamp used on stat/award slides */
export function CourtroomTapbackBadge({
  type,
  countText,
  dark = false,
}: {
  type: TapbackType;
  countText?: string;
  dark?: boolean;
}) {
  const accent = getTapbackAccent(type);
  return (
    <div className="relative inline-flex items-center justify-center select-none">
      <div
        style={{
          backgroundColor: accent.bg,
          color: accent.fg,
          boxShadow: dark
            ? '0 10px 28px rgba(0,0,0,0.55)'
            : '0 10px 24px rgba(0,0,0,0.16)',
        }}
        className="w-16 h-16 rounded-full flex items-center justify-center relative"
      >
        <TapbackGlyph type={type} size={28} />
        {/* Classic Apple Messages Tapback trailing thought-dots */}
        <span
          style={{ backgroundColor: accent.bg }}
          className="absolute -bottom-1.5 -left-1 w-3.5 h-3.5 rounded-full"
        />
        <span
          style={{ backgroundColor: accent.bg }}
          className="absolute -bottom-3 -left-2.5 w-2 h-2 rounded-full"
        />
      </div>
      {countText && (
        <span
          className={`ml-3 text-sm font-semibold imsg-tabular ${
            dark ? 'text-[#AEAEB2]' : 'text-[#636366]'
          }`}
        >
          {countText}
        </span>
      )}
    </div>
  );
}

/** Authentic curved SVG iMessage tail that merges seamlessly into rounded-[20px] corners */
function BubbleTail({
  side,
  fill,
}: {
  side: 'left' | 'right';
  fill: string;
}) {
  if (side === 'right') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        className="absolute -right-[5px] bottom-0 pointer-events-none select-none"
        aria-hidden="true"
      >
        <path
          d="M0 18H11.5C14.2 18 16.5 17.2 17.7 16.1C15.2 14.9 13.5 12.1 13.5 8.5V0H0V18Z"
          fill={fill}
        />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      className="absolute -left-[5px] bottom-0 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path
        d="M18 18H6.5C3.8 18 1.5 17.2 0.3 16.1C2.8 14.9 4.5 12.1 4.5 8.5V0H18V18Z"
        fill={fill}
      />
    </svg>
  );
}

export function TimestampDivider({
  label,
  sublabel,
  dark = false,
  className = '',
}: {
  label: string;
  sublabel?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center select-none ${className}`}>
      <span
        className={`text-[12px] font-semibold tracking-tight imsg-tabular ${
          dark ? 'text-[#AEAEB2]' : 'text-[#636366]'
        }`}
      >
        {label}
      </span>
      {sublabel && (
        <span
          className={`text-[11px] font-medium imsg-tabular mt-0.5 ${
            dark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'
          }`}
        >
          {sublabel}
        </span>
      )}
    </div>
  );
}

/** Live animated incoming iMessage typing indicator bubble */
export function TypingIndicatorBubble({
  senderName,
  dark = false,
  className = '',
}: {
  senderName?: string;
  dark?: boolean;
  className?: string;
}) {
  const bg = dark ? IMSG.grayDark : IMSG.grayLight;
  const dotColor = dark ? '#AEAEB2' : '#636366';

  return (
    <div className={`inline-flex flex-col items-start ${className}`}>
      {senderName && (
        <span
          className={`text-[12px] font-medium ml-3 mb-1 ${
            dark ? 'text-[#AEAEB2]' : 'text-[#636366]'
          }`}
        >
          {senderName}
        </span>
      )}
      <div
        style={{ backgroundColor: bg }}
        className="relative inline-flex items-center gap-1.5 px-4 py-3.5 rounded-[20px]"
        aria-label={senderName ? `${senderName} is typing` : 'Typing'}
      >
        <BubbleTail side="left" fill={bg} />
        <span
          style={{ backgroundColor: dotColor }}
          className="w-2.5 h-2.5 rounded-full imsg-typing-dot"
        />
        <span
          style={{ backgroundColor: dotColor }}
          className="w-2.5 h-2.5 rounded-full imsg-typing-dot"
        />
        <span
          style={{ backgroundColor: dotColor }}
          className="w-2.5 h-2.5 rounded-full imsg-typing-dot"
        />
      </div>
    </div>
  );
}

/** Authentic iOS dashed unsent ghost bubble */
export function UnsentBubble({
  senderName,
  timestamp,
  align = 'left',
  dark = true,
  className = '',
}: {
  senderName: string;
  timestamp?: string;
  align?: 'left' | 'right';
  dark?: boolean;
  className?: string;
}) {
  const isRight = align === 'right';
  return (
    <div
      className={`flex flex-col ${isRight ? 'items-end' : 'items-start'} ${className}`}
    >
      <div
        className={`px-4 py-2 rounded-[20px] border-[1.5px] border-dashed text-[14px] italic select-none ${
          dark
            ? 'border-[#48484A] text-[#AEAEB2] bg-[#1C1C1E]/60'
            : 'border-[#AEAEB2] text-[#636366] bg-[#F5F5F7]'
        }`}
      >
        {senderName} unsent a message
      </div>
      {timestamp && (
        <span
          className={`text-[11px] mt-1 px-2 imsg-tabular ${
            dark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'
          }`}
        >
          {timestamp}
        </span>
      )}
    </div>
  );
}

/** Authentic iMessage chat bubble with curved SVG tail, Tapback overlay, and optional Blur toggle */
export function MessageBubble({
  receipt,
  side = 'left',
  dark = false,
  showSender = true,
  showTime = true,
  showTail = true,
  statusText,
  allowBlurToggle = true,
  compact = false,
  exportMode = false,
  className = '',
}: {
  receipt: HydratedReceipt;
  side?: 'left' | 'right';
  dark?: boolean;
  showSender?: boolean;
  showTime?: boolean;
  showTail?: boolean;
  statusText?: string;
  allowBlurToggle?: boolean;
  compact?: boolean;
  exportMode?: boolean;
  className?: string;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const blurred = isBlurred(receipt.id);
  const isRight = side === 'right';

  const bubbleBg = isRight
    ? dark
      ? IMSG.blueDark
      : IMSG.blueLight
    : dark
      ? IMSG.grayDark
      : IMSG.grayLight;

  const textColor = isRight ? '#FFFFFF' : dark ? '#FFFFFF' : '#111111';
  const metaColor = dark ? 'text-[#AEAEB2]' : 'text-[#636366]';

  return (
    <div
      className={`flex flex-col ${isRight ? 'items-end' : 'items-start'} ${className}`}
    >
      {(showSender || showTime) && (
        <div
          className={`flex items-center gap-2 mb-1 px-2 text-[12px] font-medium ${metaColor}`}
        >
          {showSender && <span>{receipt.senderName}</span>}
          {showSender && showTime && <span aria-hidden="true">·</span>}
          {showTime && <span className="imsg-tabular">{receipt.displayTime}</span>}
          {allowBlurToggle && !exportMode && (
            <button
              type="button"
              data-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                toggleBlur(receipt.id);
              }}
              className={`ml-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                blurred
                  ? dark
                    ? 'bg-[#FF453A]/20 text-[#FF6961]'
                    : 'bg-[#FF3B30]/12 text-[#C82319]'
                  : dark
                    ? 'text-[#AEAEB2] hover:bg-white/10 hover:text-white'
                    : 'text-[#636366] hover:bg-black/6 hover:text-black'
              }`}
              title={blurred ? 'Unblur receipt' : 'Blur sensitive receipt'}
            >
              {blurred ? <Eye size={11} /> : <EyeOff size={11} />}
              <span>{blurred ? 'Unblur' : 'Blur'}</span>
            </button>
          )}
        </div>
      )}

      <div className="relative max-w-full">
        {/* Tapbacks docked cleanly on top corner */}
        {receipt.tapbacks && receipt.tapbacks.length > 0 && (
          <div
            className={`absolute -top-3.5 z-10 ${
              isRight ? '-left-2' : '-right-2'
            }`}
          >
            <TapbackPill tapbacks={receipt.tapbacks} dark={dark} size="sm" />
          </div>
        )}

        <div
          style={{
            backgroundColor: bubbleBg,
            color: textColor,
          }}
          className={`relative rounded-[20px] leading-[1.38] break-words ${
            compact ? 'px-3.5 py-2.5 text-[14px]' : 'px-4 py-3 text-[16px]'
          } ${receipt.tapbacks?.length ? 'pt-3.5' : ''}`}
        >
          {showTail && <BubbleTail side={side} fill={bubbleBg} />}
          <span
            className={`block transition-[filter] duration-200 ${
              blurred ? 'blur-[7px] select-none' : ''
            }`}
          >
            {receipt.text}
          </span>
        </div>
      </div>

      {statusText && (
        <span
          className={`mt-1 px-2 text-[11px] font-medium imsg-tabular ${metaColor}`}
        >
          {statusText}
        </span>
      )}
    </div>
  );
}

/** Static/authored text bubble (for verdicts, annotations, or synthetic UI chrome) */
export function SimpleBubble({
  children,
  side = 'right',
  dark = false,
  tone = 'blue',
  showTail = true,
  className = '',
}: {
  children: ReactNode;
  side?: 'left' | 'right';
  dark?: boolean;
  tone?: 'blue' | 'gray' | 'red';
  showTail?: boolean;
  className?: string;
}) {
  const fill =
    tone === 'red'
      ? dark
        ? IMSG.redDark
        : IMSG.redLight
      : tone === 'blue'
        ? dark
          ? IMSG.blueDark
          : IMSG.blueLight
        : dark
          ? IMSG.grayDark
          : IMSG.grayLight;

  const fg = tone === 'gray' ? (dark ? '#FFFFFF' : '#111111') : '#FFFFFF';

  return (
    <div
      style={{ backgroundColor: fill, color: fg }}
      className={`relative rounded-[20px] px-4 py-3 text-[15px] leading-[1.4] ${className}`}
    >
      {showTail && <BubbleTail side={side} fill={fill} />}
      {children}
    </div>
  );
}

/** Authentic iMessage Media Photo Bubble with Tapbacks, Blur toggle, and nested reply */
export function PhotoMediaBubble({
  photo,
  dark = false,
  allowBlurToggle = true,
  exportMode = false,
  imageHeightClass = 'h-56',
}: {
  photo: HydratedPhotoReceipt;
  dark?: boolean;
  allowBlurToggle?: boolean;
  exportMode?: boolean;
  imageHeightClass?: string;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const [imgError, setImgError] = useState(false);
  const blurred = isBlurred(photo.id);
  const metaColor = dark ? 'text-[#AEAEB2]' : 'text-[#636366]';

  return (
    <div className="flex flex-col items-start w-full">
      <div className={`flex items-center justify-between w-full mb-3.5 px-1 text-[12px] font-medium ${metaColor}`}>
        <div className="flex items-center gap-1.5">
          <span className={dark ? 'text-white font-semibold' : 'text-[#111111] font-semibold'}>
            {photo.senderName}
          </span>
          <span aria-hidden="true">·</span>
          <span className="imsg-tabular">{photo.displayTime}</span>
        </div>
        {allowBlurToggle && !exportMode && (
          <button
            type="button"
            data-interactive="true"
            onClick={(e) => {
              e.stopPropagation();
              toggleBlur(photo.id);
            }}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              blurred
                ? 'bg-[#FF3B30]/15 text-[#D70015]'
                : dark
                  ? 'bg-white/10 text-white hover:bg-white/18'
                  : 'bg-black/6 text-[#1C1C1E] hover:bg-black/12'
            }`}
          >
            {blurred ? <Eye size={11} /> : <EyeOff size={11} />}
            <span>{blurred ? 'Unblur photo' : 'Blur photo'}</span>
          </button>
        )}
      </div>

      {/* Rounded iMessage media bubble */}
      <div className="relative w-full">
        {photo.tapbacks.length > 0 && (
          <div className="absolute -top-3 left-3 z-20">
            <TapbackPill tapbacks={photo.tapbacks} dark={dark} size="md" />
          </div>
        )}

        <div
          className={`relative w-full ${imageHeightClass} rounded-[18px] overflow-hidden ${
            dark ? 'bg-[#1C1C1E]' : 'bg-[#E9E9EB]'
          }`}
          style={{
            boxShadow: dark
              ? '0 8px 24px rgba(0,0,0,0.45)'
              : '0 8px 22px rgba(0,0,0,0.09)',
          }}
        >
          {!imgError ? (
            <img
              src={photo.imageUrl}
              alt={photo.caption}
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover transition-[filter] duration-200 ${
                blurred ? 'blur-[18px] scale-105' : ''
              }`}
            />
          ) : (
            <div
              className={`w-full h-full flex flex-col items-center justify-center p-5 text-center ${
                dark ? 'bg-[#1C1C1E] text-[#AEAEB2]' : 'bg-[#E9E9EB] text-[#636366]'
              } ${blurred ? 'blur-[12px]' : ''}`}
            >
              <ImageIcon size={28} className="mb-2 opacity-70" />
              <span className="text-[13px] font-semibold">Attachment #{photo.attachmentId}</span>
              <span className="text-[12px] mt-1 max-w-[30ch] opacity-85">{photo.caption}</span>
            </div>
          )}

          {blurred && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="rounded-full bg-black/75 text-white px-3 py-1 text-[12px] font-semibold">
                Hidden for Shareout
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Caption */}
      <p
        className={`mt-2.5 text-[13.5px] leading-[1.4] px-1 ${
          dark ? 'text-[#D1D1D6]' : 'text-[#3A3A3C]'
        }`}
      >
        {photo.caption}
      </p>

      {/* Nested iMessage thread reply underneath */}
      {photo.topReply && (
        <div className="flex items-start gap-2 mt-2 pl-3 w-full">
          {/* Authentic curved iMessage thread reply connector */}
          <svg
            width="18"
            height="24"
            viewBox="0 0 18 24"
            fill="none"
            className="shrink-0 -mt-1"
            aria-hidden="true"
          >
            <path
              d="M2 0V12C2 17 5.5 20 11 20H17"
              stroke={dark ? '#48484A' : '#C7C7CC'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <div className="flex flex-col items-start min-w-0">
            <span className={`text-[11px] font-medium mb-0.5 ${metaColor}`}>
              {photo.topReply.senderName} · {photo.topReply.displayTime}
            </span>
            <div
              className={`rounded-[16px] px-3 py-2 text-[13.5px] leading-[1.35] ${
                dark ? 'bg-[#2C2C2E] text-white' : 'bg-[#E9E9EB] text-[#111111]'
              }`}
            >
              {photo.topReply.text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Authentic iMessage Rich Link Preview Bubble */
export function LinkPreviewBubble({
  domain,
  title,
  countLabel,
  status = 'Delivered · Ignored',
  dark = false,
}: {
  domain: string;
  title: string;
  countLabel: string;
  status?: string;
  dark?: boolean;
}) {
  return (
    <div className="flex flex-col items-end w-full">
      <div
        className={`w-full rounded-[18px] overflow-hidden ${
          dark ? 'bg-[#2C2C2E] text-white' : 'bg-[#F2F2F7] text-[#111111]'
        }`}
        style={{
          boxShadow: dark
            ? '0 4px 14px rgba(0,0,0,0.35)'
            : '0 2px 10px rgba(0,0,0,0.06)',
        }}
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${
                dark ? 'bg-[#3A3A3C] text-[#0A84FF]' : 'bg-white text-[#007AFF]'
              }`}
            >
              <Globe size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold truncate">{title}</div>
              <div
                className={`text-[11.5px] flex items-center gap-1 ${
                  dark ? 'text-[#AEAEB2]' : 'text-[#636366]'
                }`}
              >
                <span className="truncate">{domain}</span>
                <ExternalLink size={10} />
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold imsg-tabular ${
              dark ? 'bg-[#0A84FF]/20 text-[#64D2FF]' : 'bg-[#007AFF]/12 text-[#0055B3]'
            }`}
          >
            {countLabel}
          </span>
        </div>
      </div>
      <span
        className={`mt-1 px-1 text-[11px] font-medium imsg-tabular ${
          dark ? 'text-[#8E8E93]' : 'text-[#636366]'
        }`}
      >
        {status}
      </span>
    </div>
  );
}

/** Extract all blurrable receipt/photo IDs from any slide so the Share Sheet can list them */
export interface BlurrableItem {
  id: string;
  label: string;
  preview: string;
}

export function extractBlurrableItemsFromSlide(slide: WrappedSlide): BlurrableItem[] {
  const items: BlurrableItem[] = [];
  const pushReceipt = (r?: HydratedReceipt) => {
    if (!r) return;
    items.push({
      id: r.id,
      label: `${r.senderName} (${r.displayTime})`,
      preview: r.text,
    });
  };

  switch (slide.kind) {
    case 'the-incident':
      slide.receipts.forEach(pushReceipt);
      break;
    case 'aged-like-milk':
      slide.pairs.forEach((p) => {
        pushReceipt(p.before);
        pushReceipt(p.after);
      });
      break;
    case 'delusion-index':
      slide.items.forEach((i) => pushReceipt(i.receipt));
      break;
    case 'room-killer-monologue':
      pushReceipt(slide.roomKiller.receipt);
      slide.monologue.receipts.forEach(pushReceipt);
      break;
    case 'secret-one-on-one':
      slide.receipts.forEach(pushReceipt);
      break;
    case 'zero-context':
      slide.receipts.forEach(pushReceipt);
      break;
    case 'top-photos':
      slide.photos.forEach((p) =>
        items.push({
          id: p.id,
          label: `Photo by ${p.senderName} (${p.displayTime})`,
          preview: p.caption,
        }),
      );
      break;
    case 'three-am-demon':
      slide.receipts.forEach(pushReceipt);
      break;
    case 'link-spammer':
      pushReceipt(slide.receipt);
      break;
    case 'yap-vs-ghost':
      pushReceipt(slide.ghost.comebackReceipt);
      break;
    case 'left-on-crickets':
      slide.receipts.forEach(pushReceipt);
      break;
    case 'cast-grid':
      slide.members.forEach((m) => pushReceipt(m.signatureReceipt));
      break;
    default:
      break;
  }

  return items;
}

export function extractBlurrableItemsFromMember(member: CastMember): BlurrableItem[] {
  if (!member.signatureReceipt) return [];
  return [
    {
      id: member.signatureReceipt.id,
      label: `${member.name} (${member.signatureReceipt.displayTime})`,
      preview: member.signatureReceipt.text,
    },
  ];
}
