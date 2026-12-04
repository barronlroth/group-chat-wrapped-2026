import { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Heart,
  HelpCircle,
  Laugh,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useBlurControls } from '../../shared/BlurContext';
import type {
  CastMember,
  HydratedReceipt,
  TapbackSummary,
  WrappedSlide,
} from '../../shared/types';
import type { EditorialPalette } from './palette';

export function EditorialBackdrop({ palette }: { palette: EditorialPalette }) {
  const fill = palette.graphic;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      {palette.motif === 'quarter-arcs' && (
        <>
          <circle cx="1360" cy="120" r="420" fill={fill} />
          <circle cx="80" cy="860" r="340" fill={fill} />
          <rect x="0" y="790" width="1440" height="2" fill={palette.fg} opacity="0.14" />
        </>
      )}
      {palette.motif === 'dot-matrix' && (
        <>
          <rect x="960" y="0" width="480" height="900" fill={fill} />
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, c) => (
              <circle
                key={`${r}-${c}`}
                cx={1020 + c * 52}
                cy={120 + r * 52}
                r="6"
                fill={palette.accent}
                opacity="0.22"
              />
            )),
          )}
        </>
      )}
      {palette.motif === 'diagonal-wedge' && (
        <>
          <polygon points="880,0 1440,0 1440,900 560,900" fill={fill} />
          <line
            x1="880"
            y1="0"
            x2="560"
            y2="900"
            stroke={palette.fg}
            strokeWidth="2"
            opacity="0.18"
          />
        </>
      )}
      {palette.motif === 'concentric-rings' && (
        <>
          <circle cx="1220" cy="460" r="440" fill="none" stroke={fill} strokeWidth="64" />
          <circle cx="1220" cy="460" r="280" fill="none" stroke={fill} strokeWidth="36" />
          <circle cx="1220" cy="460" r="130" fill={fill} />
        </>
      )}
      {palette.motif === 'split-blocks' && (
        <>
          <rect x="0" y="0" width="420" height="320" fill={fill} />
          <rect x="1040" y="540" width="400" height="360" fill={fill} />
        </>
      )}
      {palette.motif === 'radial-burst' && (
        <>
          <circle cx="720" cy="450" r="520" fill="none" stroke={fill} strokeWidth="140" />
          <circle cx="720" cy="450" r="240" fill={fill} />
        </>
      )}
    </svg>
  );
}

export function CardBackdrop({ palette }: { palette: EditorialPalette }) {
  const fill = palette.graphic;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      viewBox="0 0 540 960"
      preserveAspectRatio="xMidYMid slice"
    >
      {palette.motif === 'quarter-arcs' && (
        <>
          <circle cx="510" cy="90" r="230" fill={fill} />
          <circle cx="30" cy="920" r="200" fill={fill} />
        </>
      )}
      {palette.motif === 'dot-matrix' && (
        <>
          <rect x="290" y="0" width="250" height="960" fill={fill} />
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => (
              <circle
                key={`${r}-${c}`}
                cx={330 + c * 42}
                cy={76 + r * 42}
                r="5"
                fill={palette.accent}
                opacity="0.24"
              />
            )),
          )}
        </>
      )}
      {palette.motif === 'diagonal-wedge' && (
        <polygon points="220,0 540,0 540,960 60,960" fill={fill} />
      )}
      {palette.motif === 'concentric-rings' && (
        <>
          <circle cx="460" cy="240" r="250" fill="none" stroke={fill} strokeWidth="44" />
          <circle cx="460" cy="240" r="130" fill={fill} />
        </>
      )}
      {palette.motif === 'split-blocks' && (
        <>
          <rect x="0" y="0" width="200" height="220" fill={fill} />
          <rect x="340" y="680" width="200" height="280" fill={fill} />
        </>
      )}
      {palette.motif === 'radial-burst' && (
        <>
          <circle cx="270" cy="460" r="260" fill="none" stroke={fill} strokeWidth="76" />
          <circle cx="270" cy="460" r="110" fill={fill} />
        </>
      )}
    </svg>
  );
}

export function TapbackBadgeRow({
  tapbacks,
  fg,
  bg,
  compact = false,
}: {
  tapbacks: TapbackSummary[];
  fg: string;
  bg: string;
  compact?: boolean;
}) {
  if (!tapbacks || tapbacks.length === 0) return null;

  const renderIcon = (tb: TapbackSummary) => {
    const size = compact ? 11 : 13;
    switch (tb.type) {
      case 'love':
        return <Heart size={size} strokeWidth={2.4} />;
      case 'like':
        return <ThumbsUp size={size} strokeWidth={2.4} />;
      case 'dislike':
        return <ThumbsDown size={size} strokeWidth={2.4} />;
      case 'laugh':
        return <Laugh size={size} strokeWidth={2.4} />;
      case 'emphasize':
        return <AlertCircle size={size} strokeWidth={2.4} />;
      case 'question':
        return <HelpCircle size={size} strokeWidth={2.4} />;
      default:
        return <Sparkles size={size} strokeWidth={2.4} />;
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tapbacks.map((tb, idx) => (
        <span
          key={`${tb.type}-${tb.emoji ?? idx}`}
          className={`editorial-mono inline-flex items-center gap-1 rounded-full font-bold ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
          }`}
          style={{ backgroundColor: bg, color: fg }}
        >
          {renderIcon(tb)}
          <span>{tb.count}</span>
        </span>
      ))}
    </div>
  );
}

export function EditorialReceiptBlock({
  receipt,
  palette,
  compact = false,
  interactive = true,
  label,
}: {
  receipt: HydratedReceipt;
  palette: EditorialPalette;
  compact?: boolean;
  interactive?: boolean;
  label?: string;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const blurred = isBlurred(receipt.id);

  return (
    <div
      className={`rounded-xl ${compact ? 'p-3.5' : 'p-5'}`}
      style={{
        backgroundColor: palette.surface,
        color: palette.surfaceFg,
      }}
      onClick={interactive ? (e) => e.stopPropagation() : undefined}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-bold tracking-tight truncate ${compact ? 'text-xs' : 'text-sm'}`}>
            {receipt.senderName}
          </span>
          {label && (
            <span
              className="editorial-mono rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{
                backgroundColor: palette.accent,
                color: palette.accentFg,
              }}
            >
              {label}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`editorial-mono ${compact ? 'text-[10px]' : 'text-xs'}`}
            style={{ color: palette.surfaceMuted }}
          >
            {receipt.displayTime}
          </span>
          {interactive && (
            <button
              type="button"
              onClick={() => toggleBlur(receipt.id)}
              title={blurred ? 'Unblur receipt' : 'Blur receipt for export'}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                color: palette.surfaceFg,
              }}
              aria-label={blurred ? 'Show receipt text' : 'Redact receipt text'}
            >
              {blurred ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
          )}
        </div>
      </div>

      {blurred ? (
        <div
          className={`editorial-mono flex items-center justify-between rounded-lg px-3 ${
            compact ? 'py-2 text-xs' : 'py-3 text-sm'
          }`}
          style={{
            backgroundColor: 'rgba(255,255,255,0.09)',
            color: palette.surfaceMuted,
          }}
        >
          <span className="tracking-wider uppercase font-bold">[ REDACTED FOR EXPORT ]</span>
          {interactive && (
            <button
              type="button"
              onClick={() => toggleBlur(receipt.id)}
              className="underline text-xs font-bold cursor-pointer"
              style={{ color: palette.surfaceFg }}
            >
              Reveal
            </button>
          )}
        </div>
      ) : (
        <p
          className={`editorial-body font-medium leading-snug ${
            compact ? 'text-[13px]' : 'text-base md:text-lg'
          }`}
        >
          “{receipt.text}”
        </p>
      )}

      {receipt.tapbacks.length > 0 && !blurred && (
        <div className={compact ? 'mt-2' : 'mt-3'}>
          <TapbackBadgeRow
            tapbacks={receipt.tapbacks}
            bg={palette.accent}
            fg={palette.accentFg}
            compact={compact}
          />
        </div>
      )}
    </div>
  );
}

export function MemberMonogram({
  member,
  bg,
  fg,
  size = 56,
}: {
  member: Pick<CastMember, 'name' | 'initials' | 'avatarUrl'>;
  bg: string;
  fg: string;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (member.avatarUrl && !imgFailed) {
    return (
      <img
        src={member.avatarUrl}
        alt={member.name}
        onError={() => setImgFailed(true)}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className="editorial-display shrink-0 flex items-center justify-center rounded-full select-none"
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        color: fg,
        fontSize: Math.round(size * 0.38),
      }}
    >
      {member.initials}
    </div>
  );
}

export interface BlurrableItem {
  id: string;
  label: string;
  preview: string;
}

export function extractSlideBlurrables(slide: WrappedSlide): BlurrableItem[] {
  const items: BlurrableItem[] = [];
  const pushReceipt = (r?: HydratedReceipt, tag?: string) => {
    if (!r) return;
    items.push({
      id: r.id,
      label: tag ? `${tag} · ${r.senderName}` : `${r.senderName} (${r.displayTime})`,
      preview: r.text,
    });
  };

  switch (slide.kind) {
    case 'the-incident':
      slide.receipts.forEach((r) => pushReceipt(r));
      break;
    case 'aged-like-milk':
      slide.pairs.forEach((p) => {
        pushReceipt(p.before, `${p.label} (Before)`);
        pushReceipt(p.after, `${p.label} (After)`);
      });
      break;
    case 'delusion-index':
      slide.items.forEach((it) => pushReceipt(it.receipt, it.planName));
      break;
    case 'room-killer-monologue':
      pushReceipt(slide.roomKiller.receipt, 'Room Killer');
      slide.monologue.receipts.forEach((r) => pushReceipt(r, 'Monologue'));
      break;
    case 'secret-one-on-one':
      slide.receipts.forEach((r) => pushReceipt(r));
      break;
    case 'zero-context':
      slide.receipts.forEach((r) => pushReceipt(r, r.exhibitLabel));
      break;
    case 'top-photos':
      slide.photos.forEach((p) =>
        items.push({
          id: p.id,
          label: `Photo · ${p.senderName} (${p.displayTime})`,
          preview: p.caption,
        }),
      );
      break;
    case 'three-am-demon':
      slide.receipts.forEach((r) => pushReceipt(r));
      break;
    case 'link-spammer':
      pushReceipt(slide.receipt, 'Link Receipt');
      break;
    case 'yap-vs-ghost':
      pushReceipt(slide.ghost.comebackReceipt, 'Ghost Comeback');
      break;
    case 'left-on-crickets':
      slide.receipts.forEach((r) => pushReceipt(r, r.silenceDuration));
      break;
    case 'cast-grid':
      slide.members.forEach((m) => pushReceipt(m.signatureReceipt, m.name));
      break;
    default:
      break;
  }

  return items;
}
