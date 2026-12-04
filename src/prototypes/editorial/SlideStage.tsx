import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Eye,
  EyeOff,
  Flame,
  Ghost,
  Link2Off,
  MessageSquareOff,
  Moon,
  Trash2,
} from 'lucide-react';
import { useBlurControls } from '../../shared/BlurContext';
import type {
  CastMember,
  HydratedPhotoReceipt,
  WrappedSlide,
} from '../../shared/types';
import {
  EditorialBackdrop,
  EditorialReceiptBlock,
  MemberMonogram,
  TapbackBadgeRow,
} from './EditorialPrimitives';
import { getMemberPalette, getSlidePalette, type EditorialPalette } from './palette';

interface SlideStageProps {
  slide: WrappedSlide;
  beat: 'tease' | 'reveal';
  onSelectMember: (member: CastMember, index: number) => void;
}

const SLAM_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 26,
  mass: 0.9,
};

const SMOOTH_OUT = [0.16, 1, 0.3, 1] as const;

export function SlideStage({ slide, beat, onSelectMember }: SlideStageProps) {
  const palette = getSlidePalette(slide.kind);
  const isTease = Boolean(slide.suspense) && beat === 'tease';

  if (isTease && slide.suspense) {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden px-8 pt-24 pb-12 md:px-16"
        style={{ backgroundColor: '#0A0A0D', color: '#F9F8F2' }}
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: Math.max(1.2, slide.suspense.revealDelayMs / 1000), ease: 'linear' }}
          className="origin-left h-2 w-full rounded-full"
          style={{ backgroundColor: palette.bg }}
        />

        <div className="my-auto max-w-5xl">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: SMOOTH_OUT }}
            className="editorial-display text-4xl sm:text-6xl lg:text-7xl tracking-tight"
            style={{ color: '#F9F8F2' }}
          >
            {slide.suspense.setupLine}
          </motion.h1>

          {slide.suspense.setupSubline && (
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25, ease: SMOOTH_OUT }}
              className="mt-6 max-w-2xl text-xl sm:text-2xl font-medium"
              style={{ color: palette.bg === '#0B0B0E' ? '#D9FF3F' : palette.bg }}
            >
              {slide.suspense.setupSubline}
            </motion.p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="editorial-mono text-xs uppercase tracking-widest text-[#A5A39B]">
            Hold for forensic reveal
          </span>
          <span
            className="editorial-mono inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase"
            style={{
              backgroundColor: palette.bg === '#0B0B0E' ? '#D9FF3F' : palette.bg,
              color: palette.bg === '#0B0B0E' ? '#0B0B0D' : palette.fg,
            }}
          >
            Click to reveal <ArrowRight size={14} />
          </span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      key={`${slide.id}-${beat}`}
      initial={slide.suspense ? { scale: 1.045, opacity: 0.2 } : { opacity: 0, y: 12 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={slide.suspense ? SLAM_SPRING : { duration: 0.42, ease: SMOOTH_OUT }}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-7 pt-20 pb-8 md:px-14 lg:px-20"
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      <EditorialBackdrop palette={palette} />

      <div className="relative z-10 flex h-full w-full flex-col justify-between gap-5 max-w-[1360px] mx-auto">
        <SlideBody slide={slide} palette={palette} onSelectMember={onSelectMember} />
      </div>
    </motion.div>
  );
}

function SlideHeader({
  headline,
  subhead,
  palette,
  rightSlot,
  compact = false,
}: {
  headline: string;
  subhead?: string;
  palette: EditorialPalette;
  rightSlot?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-4xl">
        <h1
          className={`editorial-display uppercase ${
            compact
              ? 'text-3xl sm:text-4xl lg:text-5xl'
              : 'text-3xl sm:text-5xl lg:text-[3.75rem]'
          }`}
        >
          {headline}
        </h1>
        {subhead && (
          <p
            className="mt-2.5 text-base sm:text-lg font-semibold leading-snug max-w-2xl"
            style={{ color: palette.muted }}
          >
            {subhead}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </header>
  );
}

function SlideVerdictBar({
  verdict,
  palette,
  meta,
}: {
  verdict: string;
  palette: EditorialPalette;
  meta?: string;
}) {
  return (
    <footer
      className="flex flex-col gap-2 pt-4 md:flex-row md:items-end md:justify-between"
      style={{ borderTop: `2px solid ${palette.border}` }}
    >
      <p className="max-w-3xl text-sm sm:text-base font-semibold leading-snug">{verdict}</p>
      {meta && (
        <span
          className="editorial-mono shrink-0 text-xs font-bold uppercase tracking-wider"
          style={{ color: palette.muted }}
        >
          {meta}
        </span>
      )}
    </footer>
  );
}

function PhotoPlate({
  photo,
  palette,
}: {
  photo: HydratedPhotoReceipt;
  palette: EditorialPalette;
}) {
  const { isBlurred, toggleBlur } = useBlurControls();
  const [failed, setFailed] = useState(false);
  const blurred = isBlurred(photo.id);

  return (
    <article
      className="flex flex-col overflow-hidden rounded-xl"
      style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-black/30">
        {!failed ? (
          <img
            src={photo.imageUrl}
            alt={photo.caption}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition-all duration-300 ${
              blurred ? 'scale-105 blur-2xl brightness-50' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
            <Camera size={28} style={{ color: palette.surfaceMuted }} />
            <span className="editorial-mono text-xs uppercase" style={{ color: palette.surfaceMuted }}>
              Local photo attachment #{photo.attachmentId}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span
            className="editorial-mono rounded-full px-2.5 py-1 text-[11px] font-bold uppercase"
            style={{ backgroundColor: palette.accent, color: palette.accentFg }}
          >
            {photo.senderName} · {photo.displayTime}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleBlur(photo.id)}
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'rgba(11,11,14,0.82)', color: '#F8F7F2' }}
        >
          {blurred ? <Eye size={13} /> : <EyeOff size={13} />}
          <span>{blurred ? 'Unblur' : 'Blur'}</span>
        </button>

        {blurred && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="editorial-mono rounded-md bg-black/80 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
              Photo Blurred For Export
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <p className="text-sm sm:text-[15px] font-semibold leading-snug">{photo.caption}</p>
          {photo.topReply && (
            <p className="mt-2 text-xs sm:text-sm" style={{ color: palette.surfaceMuted }}>
              <span className="font-bold" style={{ color: palette.surfaceFg }}>
                {photo.topReply.senderName}:
              </span>{' '}
              “{photo.topReply.text}”
            </p>
          )}
        </div>
        <TapbackBadgeRow
          tapbacks={photo.tapbacks}
          bg={palette.accent}
          fg={palette.accentFg}
          compact
        />
      </div>
    </article>
  );
}

function SlideBody({
  slide,
  palette,
  onSelectMember,
}: {
  slide: WrappedSlide;
  palette: EditorialPalette;
  onSelectMember: (member: CastMember, index: number) => void;
}) {
  switch (slide.kind) {
    case 'opener':
      return (
        <>
          <div className="my-auto grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="editorial-display text-5xl sm:text-7xl lg:text-[5.75rem] uppercase">
                {slide.headline}
              </h1>
              {slide.subhead && (
                <p className="mt-4 text-xl sm:text-2xl font-bold" style={{ color: palette.muted }}>
                  {slide.subhead}
                </p>
              )}

              <div className="mt-9 grid grid-cols-3 gap-4 sm:gap-6 max-w-2xl">
                <div
                  className="rounded-xl p-4 sm:p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-display editorial-tabular text-3xl sm:text-5xl">
                    {slide.totalMessages.toLocaleString()}
                  </div>
                  <div
                    className="editorial-mono mt-1.5 text-xs uppercase"
                    style={{ color: palette.surfaceMuted }}
                  >
                    2026 Texts
                  </div>
                </div>
                <div
                  className="rounded-xl p-4 sm:p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-display editorial-tabular text-3xl sm:text-5xl">
                    {slide.castCount}
                  </div>
                  <div
                    className="editorial-mono mt-1.5 text-xs uppercase"
                    style={{ color: palette.surfaceMuted }}
                  >
                    Defendants
                  </div>
                </div>
                <div
                  className="rounded-xl p-4 sm:p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-display editorial-tabular text-3xl sm:text-5xl">
                    {slide.activeDays}
                  </div>
                  <div
                    className="editorial-mono mt-1.5 text-xs uppercase"
                    style={{ color: palette.surfaceMuted }}
                  >
                    Active Days
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden lg:flex lg:col-span-4 flex-col items-end justify-end">
              <div
                className="rounded-2xl p-6 w-full max-w-[300px]"
                style={{ backgroundColor: palette.accent, color: palette.accentFg }}
              >
                <div className="editorial-display editorial-tabular text-7xl leading-none">
                  2026
                </div>
                <div className="editorial-mono mt-3 text-xs font-bold uppercase tracking-wider opacity-90">
                  {slide.seasonSubtitle}
                </div>
              </div>
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} meta="CLICK OR PRESS →" />
        </>
      );

    case 'macro-chaos': {
      const maxMonth = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div>
                <div className="editorial-display editorial-tabular text-6xl sm:text-7xl lg:text-[5.5rem]">
                  {slide.totalMessages.toLocaleString()}
                </div>
                <p className="editorial-mono mt-1 text-xs font-bold uppercase tracking-wider" style={{ color: palette.muted }}>
                  Total Messages Sent in 2026
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-display text-2xl sm:text-3xl" style={{ color: palette.accent }}>
                    {slide.peakHourLabel}
                  </div>
                  <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                    Peak Hour ({slide.peakDayOfWeek})
                  </div>
                </div>
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-display editorial-tabular text-2xl sm:text-3xl" style={{ color: palette.accent }}>
                    {slide.longestStreakDays}d
                  </div>
                  <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                    Longest Streak
                  </div>
                </div>
              </div>
            </div>

            <div
              className="lg:col-span-7 rounded-2xl p-5 sm:p-6"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="mb-4 flex items-baseline justify-between">
                <span className="font-bold text-sm">Monthly Volume Cadence</span>
                <span className="editorial-mono text-xs font-bold" style={{ color: palette.accent }}>
                  PEAK: {slide.busiestMonth.toUpperCase()}
                </span>
              </div>
              <div className="flex h-52 sm:h-60 items-end gap-2 sm:gap-3">
                {slide.monthlyCounts.map((m, idx) => {
                  const pct = Math.max(6, Math.round((m.count / maxMonth) * 100));
                  const isPeak = m.count === maxMonth;
                  return (
                    <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span
                        className="editorial-mono text-[10px] font-bold"
                        style={{ color: isPeak ? palette.accent : palette.surfaceMuted }}
                      >
                        {m.count >= 1000 ? `${(m.count / 1000).toFixed(1)}k` : m.count}
                      </span>
                      <div className="relative flex w-full flex-1 items-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{
                            duration: 0.42,
                            delay: idx * 0.018,
                            ease: SMOOTH_OUT,
                          }}
                          className="w-full rounded-t-md"
                          style={{
                            backgroundColor: isPeak ? palette.accent : 'rgba(255, 248, 236, 0.34)',
                          }}
                        />
                      </div>
                      <span
                        className="editorial-mono text-[11px] font-bold uppercase"
                        style={{ color: isPeak ? palette.accent : palette.surfaceMuted }}
                      >
                        {m.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'the-incident':
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="rounded-xl px-5 py-3 text-right"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-display editorial-tabular text-4xl sm:text-5xl text-[#D9FF3F]">
                  {slide.spikeMultiplier.toFixed(1)}×
                </div>
                <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                  {slide.dateLabel} · {slide.messageCount} msgs
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="editorial-mono inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase" style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}>
                <Flame size={14} /> {slide.episodeTitle}
              </div>
              <p className="text-lg sm:text-xl font-bold leading-snug">{slide.summary}</p>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-3.5">
              {slide.receipts.slice(0, 3).map((r) => (
                <EditorialReceiptBlock key={r.id} receipt={r} palette={palette} />
              ))}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'aged-like-milk':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />

          <div className="my-auto flex flex-col gap-6 overflow-y-auto pr-1">
            {slide.pairs.slice(0, 2).map((pair, idx) => (
              <div
                key={pair.id}
                className={idx > 0 ? 'pt-5' : ''}
                style={idx > 0 ? { borderTop: `1.5px solid ${palette.border}` } : undefined}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="editorial-display text-lg sm:text-xl uppercase tracking-tight">
                    {pair.label}
                  </span>
                  <span
                    className="editorial-mono rounded-full px-3 py-1 text-xs font-bold uppercase"
                    style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                  >
                    {pair.daysApart} DAYS APART
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  <EditorialReceiptBlock
                    receipt={pair.before}
                    palette={palette}
                    compact
                    label="BEFORE"
                  />
                  <EditorialReceiptBlock
                    receipt={pair.after}
                    palette={palette}
                    compact
                    label="AFTER"
                  />
                </div>

                <p className="mt-2.5 text-sm font-bold" style={{ color: palette.muted }}>
                  {pair.burn}
                </p>
              </div>
            ))}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'delusion-index':
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="rounded-xl px-5 py-3 text-right"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-display editorial-tabular text-4xl sm:text-5xl" style={{ color: palette.accent }}>
                  {slide.executedCount} / {slide.plannedCount}
                </div>
                <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                  Executed vs. Planned
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-4 md:grid-cols-2">
            {slide.items.slice(0, 4).map((item) => (
              <div
                key={item.planName}
                className="flex flex-col justify-between gap-3 rounded-xl p-5"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="editorial-display text-xl sm:text-2xl uppercase">{item.planName}</h2>
                    <span
                      className="editorial-mono shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                    >
                      {item.timesMentioned}× cited
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold" style={{ color: palette.surfaceMuted }}>
                    {item.outcome}
                  </p>
                </div>
                {item.receipt && (
                  <p className="editorial-mono text-xs pt-2 border-t border-white/15">
                    {item.receipt.senderName}: “{item.receipt.text}”
                  </p>
                )}
              </div>
            ))}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'room-killer-monologue':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />

          <div className="my-auto grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: '#FF4324', color: '#0B0908' }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="editorial-mono text-xs font-bold uppercase tracking-wider">
                    Daytime Room Killer
                  </span>
                  <MessageSquareOff size={18} />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-3">
                  <h2 className="editorial-display text-4xl sm:text-5xl uppercase">
                    {slide.roomKiller.name}
                  </h2>
                  <div className="text-right">
                    <div className="editorial-display editorial-tabular text-4xl sm:text-5xl">
                      {slide.roomKiller.killCount}
                    </div>
                    <div className="editorial-mono text-[11px] font-bold uppercase">
                      {slide.roomKiller.killRatePct.toFixed(1)}% kill rate
                    </div>
                  </div>
                </div>
              </div>

              {slide.roomKiller.receipt && (
                <EditorialReceiptBlock
                  receipt={slide.roomKiller.receipt}
                  palette={getSlidePalette('the-incident')}
                  compact
                />
              )}
            </section>

            <section
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: '#D9FF3F', color: '#0B0B0D' }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="editorial-mono text-xs font-bold uppercase tracking-wider">
                    Unbroken Solo Monologue
                  </span>
                  <span className="editorial-mono text-xs font-bold uppercase">
                    {slide.monologue.durationMins} mins straight
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-3">
                  <h2 className="editorial-display text-4xl sm:text-5xl uppercase">
                    {slide.monologue.name}
                  </h2>
                  <div className="text-right">
                    <div className="editorial-display editorial-tabular text-4xl sm:text-5xl">
                      {slide.monologue.consecutiveCount}
                    </div>
                    <div className="editorial-mono text-[11px] font-bold uppercase">
                      texts unanswered
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {slide.monologue.receipts.slice(0, 2).map((r) => (
                  <EditorialReceiptBlock
                    key={r.id}
                    receipt={r}
                    palette={getSlidePalette('opener')}
                    compact
                  />
                ))}
              </div>
            </section>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'tapback-politics': {
      const totalPair = Math.max(1, slide.lopsidedPair.given + slide.lopsidedPair.returned);
      const givenPct = Math.round((slide.lopsidedPair.given / totalPair) * 100);
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div
                className="rounded-xl p-5"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-mono text-xs font-bold uppercase" style={{ color: '#D9FF3F' }}>
                  Certified Comedian
                </div>
                <div className="editorial-display mt-2 text-3xl uppercase">{slide.comedian.name}</div>
                <div className="editorial-display editorial-tabular mt-3 text-5xl text-[#D9FF3F]">
                  {slide.comedian.laughsPer100.toFixed(1)}
                </div>
                <div className="editorial-mono mt-1 text-xs" style={{ color: palette.surfaceMuted }}>
                  Laughs / 100 msgs ({slide.comedian.totalLaughs} total)
                </div>
              </div>

              <div
                className="rounded-xl p-5"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-mono text-xs font-bold uppercase" style={{ color: palette.surfaceMuted }}>
                  Screaming Into The Void
                </div>
                <div className="editorial-display mt-2 text-3xl uppercase">
                  {slide.voidScreamer.name}
                </div>
                <div className="editorial-display editorial-tabular mt-3 text-5xl">
                  {slide.voidScreamer.reactionRatePct.toFixed(1)}%
                </div>
                <div className="editorial-mono mt-1 text-xs" style={{ color: palette.surfaceMuted }}>
                  Reaction rate across {slide.voidScreamer.totalSent.toLocaleString()} texts
                </div>
              </div>

              {slide.secretHater && (
                <div
                  className="rounded-xl p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="editorial-mono text-xs font-bold uppercase" style={{ color: '#FF4324' }}>
                    Secret Hater
                  </div>
                  <div className="editorial-display mt-2 text-3xl uppercase">
                    {slide.secretHater.name}
                  </div>
                  <div className="editorial-display editorial-tabular mt-3 text-5xl text-[#FF4324]">
                    {slide.secretHater.dislikesAndQuestions}
                  </div>
                  <div className="editorial-mono mt-1 text-xs" style={{ color: palette.surfaceMuted }}>
                    Dislikes &amp; Question Marks Issued
                  </div>
                </div>
              )}
            </div>

            <div
              className="rounded-xl p-5"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="font-bold text-base sm:text-lg">
                  Most Lopsided {slide.lopsidedPair.tapbackLabel} Economy:{' '}
                  <span>
                    {slide.lopsidedPair.fromName} → {slide.lopsidedPair.toName}
                  </span>
                </div>
                <div className="editorial-mono text-sm font-bold text-[#D9FF3F]">
                  {slide.lopsidedPair.given} GIVEN vs. {slide.lopsidedPair.returned} RETURNED
                </div>
              </div>
              <div className="mt-3 flex h-5 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${givenPct}%` }}
                  transition={{ duration: 0.7, ease: SMOOTH_OUT }}
                  className="h-full bg-[#D9FF3F]"
                />
              </div>
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'secret-one-on-one':
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="rounded-xl px-5 py-3 text-right"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-display editorial-tabular text-4xl sm:text-5xl" style={{ color: palette.accent }}>
                  {slide.pairSharePct.toFixed(1)}%
                </div>
                <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                  Of all chat replies · {slide.longestRally}-turn rally
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5">
              <div className="editorial-display text-5xl sm:text-6xl uppercase leading-none">
                {slide.memberA}
                <span className="block" style={{ color: palette.accent }}>
                  × {slide.memberB}
                </span>
              </div>
              <p className="editorial-mono mt-4 text-sm font-bold" style={{ color: palette.muted }}>
                Longest back-and-forth without anyone else getting a word in: {slide.longestRally}{' '}
                consecutive messages.
              </p>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {slide.receipts.slice(0, 3).map((r) => (
                <EditorialReceiptBlock key={r.id} receipt={r} palette={palette} compact />
              ))}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'zero-context':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto grid grid-cols-1 gap-4 md:grid-cols-3">
            {slide.receipts.slice(0, 3).map((r) => (
              <div key={r.id} className="flex flex-col gap-2.5">
                <EditorialReceiptBlock
                  receipt={r}
                  palette={palette}
                  label={r.exhibitLabel}
                />
                <p className="px-1 text-sm font-semibold" style={{ color: palette.muted }}>
                  {r.forensicNote}
                </p>
              </div>
            ))}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'wildest-stories':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />
          <div className="my-auto grid grid-cols-1 gap-4 md:grid-cols-3">
            {slide.stories.slice(0, 3).map((st) => (
              <div
                key={st.id}
                className="flex flex-col gap-3 rounded-2xl p-4"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="flex items-center justify-between text-xs font-bold uppercase opacity-75">
                  <span>#{st.rank} · {st.protagonist}</span>
                  <span>{st.dateLabel}</span>
                </div>
                <div className="text-lg font-extrabold leading-tight">{st.title}</div>
                <p className="text-sm leading-snug opacity-90">{st.recap}</p>
                {st.receipts[0] && (
                  <EditorialReceiptBlock receipt={st.receipts[0]} palette={palette} />
                )}
              </div>
            ))}
          </div>
          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'top-photos':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />

          <div
            className={`my-auto grid grid-cols-1 gap-5 ${
              slide.photos.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
            }`}
          >
            {slide.photos.slice(0, 3).map((photo) => (
              <PhotoPlate key={photo.id} photo={photo} palette={palette} />
            ))}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'chat-eras': {
      const maxVol = Math.max(1, ...slide.eras.map((e) => e.messageVolume));
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />

          <div className="my-auto grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {slide.eras.slice(0, 4).map((era) => {
              const barPct = Math.max(12, Math.round((era.messageVolume / maxVol) * 100));
              return (
                <article
                  key={era.range}
                  className="flex flex-col justify-between gap-4 rounded-xl p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="editorial-mono text-xs font-bold uppercase"
                        style={{ color: palette.accent }}
                      >
                        {era.range}
                      </span>
                      <span
                        className="editorial-mono text-[11px]"
                        style={{ color: palette.surfaceMuted }}
                      >
                        {era.messageVolume.toLocaleString()} msgs
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${barPct}%`, backgroundColor: palette.accent }}
                      />
                    </div>
                    <h2 className="editorial-display mt-4 text-xl sm:text-2xl uppercase leading-tight">
                      {era.title}
                    </h2>
                    <p className="mt-2.5 text-sm leading-snug" style={{ color: palette.surfaceMuted }}>
                      {era.summary}
                    </p>
                  </div>

                  <div
                    className="editorial-mono rounded-lg px-3 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      color: palette.accent,
                    }}
                  >
                    {era.catchphrase}
                  </div>
                </article>
              );
            })}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'running-gags': {
      const maxGag = Math.max(1, ...slide.gags.map((g) => g.count));
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto flex flex-col gap-3.5">
            {slide.gags.slice(0, 4).map((gag) => {
              const pct = Math.max(18, Math.round((gag.count / maxGag) * 100));
              return (
                <div
                  key={gag.phrase}
                  className="rounded-xl p-4 sm:p-5"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="editorial-display text-2xl sm:text-3xl uppercase">
                      “{gag.phrase}”
                    </span>
                    <span className="editorial-mono text-sm font-bold text-[#D9FF3F]">
                      {gag.count}× · {gag.topOffender} ({gag.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D9FF3F]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs sm:text-sm" style={{ color: palette.surfaceMuted }}>
                    {gag.context}
                  </p>
                </div>
              );
            })}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'three-am-demon':
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="flex items-center gap-3 rounded-xl px-5 py-3"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <Moon size={28} style={{ color: palette.accent }} />
                <div>
                  <div className="editorial-display editorial-tabular text-4xl" style={{ color: palette.accent }}>
                    {slide.lateNightPct.toFixed(1)}%
                  </div>
                  <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                    {slide.lateNightCount} texts after midnight · Peak {slide.peakLateHour}
                  </div>
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5">
              <div className="editorial-display text-5xl sm:text-7xl uppercase" style={{ color: palette.accent }}>
                {slide.culpritName}
              </div>
              <p className="mt-3 text-lg font-medium" style={{ color: palette.muted }}>
                Peak chaos hour: {slide.peakLateHour} while normal citizens were asleep.
              </p>
            </div>
            <div className="lg:col-span-7 flex flex-col gap-3.5">
              {slide.receipts.slice(0, 3).map((r) => (
                <EditorialReceiptBlock key={r.id} receipt={r} palette={palette} compact />
              ))}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'link-spammer': {
      const maxDomain = Math.max(1, ...slide.domainBreakdown.map((d) => d.count));
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="rounded-xl px-5 py-3 text-right"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-display editorial-tabular text-4xl sm:text-5xl text-[#FFB800]">
                  {slide.ignoreRatePct.toFixed(1)}%
                </div>
                <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                  {slide.ignoredCount} / {slide.totalSent} ignored
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Link2Off size={28} />
                <span className="editorial-display text-4xl sm:text-5xl uppercase">
                  {slide.culpritName}
                </span>
              </div>

              <div
                className="flex flex-col gap-3 rounded-xl p-5"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <span className="editorial-mono text-xs font-bold uppercase text-[#FFB800]">
                  {slide.platformLabel} Graveyard
                </span>
                {slide.domainBreakdown.slice(0, 4).map((d) => (
                  <div key={d.domain} className="flex flex-col gap-1">
                    <div className="flex justify-between text-xs font-bold editorial-mono">
                      <span>{d.domain}</span>
                      <span>{d.count}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FFB800]"
                        style={{ width: `${Math.max(10, Math.round((d.count / maxDomain) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              {slide.receipt && <EditorialReceiptBlock receipt={slide.receipt} palette={palette} />}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'dirty-deleter': {
      const maxAction = Math.max(
        1,
        ...slide.leaderboard.map((row) => row.retracted + row.edited),
      );
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.subhead}
            palette={palette}
            rightSlot={
              <div
                className="flex items-center gap-3 rounded-xl px-5 py-3"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <Trash2 size={24} className="text-[#D9FF3F]" />
                <div>
                  <div className="editorial-display editorial-tabular text-4xl text-[#D9FF3F]">
                    {slide.totalRetracted}
                  </div>
                  <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                    Total Unsent Evidence
                  </div>
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div
                className="rounded-xl p-6"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-mono text-xs font-bold uppercase text-[#D9FF3F]">
                  Prime Unsender
                </div>
                <div className="editorial-display mt-2 text-5xl uppercase">{slide.cowardName}</div>
                <div className="mt-4 flex gap-6 editorial-mono text-sm">
                  <div>
                    <div className="text-2xl font-bold text-[#D9FF3F]">{slide.retractedCount}</div>
                    <div className="text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                      Unsent
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{slide.editedCount}</div>
                    <div className="text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                      Panicked Edits
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="lg:col-span-7 flex flex-col gap-3 rounded-xl p-5"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="flex items-center justify-between editorial-mono text-xs font-bold uppercase" style={{ color: palette.surfaceMuted }}>
                <span>Defendant</span>
                <span>Unsent / Edited</span>
              </div>
              {slide.leaderboard.slice(0, 6).map((row) => {
                const total = row.retracted + row.edited;
                const widthPct = Math.max(8, Math.round((total / maxAction) * 100));
                return (
                  <div key={row.name} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between text-sm font-bold">
                      <span>{row.name}</span>
                      <span className="editorial-mono text-xs">
                        <span className="text-[#D9FF3F]">{row.retracted} unsent</span> · {row.edited}{' '}
                        edited
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D9FF3F]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
    }

    case 'one-word-merchant':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div>
                <span className="editorial-mono text-xs font-bold uppercase" style={{ color: palette.accent }}>
                  One-Word Reply Merchant
                </span>
                <div className="editorial-display mt-2 text-5xl uppercase">{slide.merchantName}</div>
                <div className="editorial-display editorial-tabular mt-2 text-6xl" style={{ color: palette.accent }}>
                  {slide.oneWordPct.toFixed(1)}%
                </div>
                <p className="editorial-mono text-xs uppercase" style={{ color: palette.surfaceMuted }}>
                  Of all messages are 2 words or fewer
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {slide.topWords.slice(0, 5).map((w) => (
                  <span
                    key={w.word}
                    className="editorial-mono rounded-full px-3.5 py-1.5 text-sm font-bold"
                    style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                  >
                    “{w.word}” ×{w.count}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: '#F7F2E4', color: '#0B0B0D' }}
            >
              <div>
                <span className="editorial-mono text-xs font-bold uppercase text-[#095231]">
                  Resident Essay Writer
                </span>
                <div className="editorial-display mt-2 text-5xl uppercase">
                  {slide.essayWriterName}
                </div>
                <div className="editorial-display editorial-tabular mt-2 text-6xl text-[#095231]">
                  {slide.avgWordsPerMsg.toFixed(1)}
                </div>
                <p className="editorial-mono text-xs font-bold uppercase text-[#3A4A40]">
                  Average words per single text
                </p>
              </div>
              <p className="text-base font-semibold">
                Writing dissertations in a group chat where colleagues reply “bet”.
              </p>
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'yap-vs-ghost':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div>
                <span className="editorial-mono text-xs font-bold uppercase text-[#FFB800]">
                  Relentless Yap Champion
                </span>
                <div className="editorial-display mt-2 text-5xl uppercase">{slide.yapKing.name}</div>
                <div className="editorial-display editorial-tabular mt-3 text-6xl text-[#FFB800]">
                  {slide.yapKing.count.toLocaleString()}
                </div>
                <div className="editorial-mono mt-1 text-xs uppercase" style={{ color: palette.surfaceMuted }}>
                  {slide.yapKing.sharePct.toFixed(1)}% of the entire group chat
                </div>
              </div>
            </div>

            <div
              className="flex flex-col justify-between gap-4 rounded-2xl p-6"
              style={{ backgroundColor: '#1535F5', color: '#FFF8EC' }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="editorial-mono text-xs font-bold uppercase text-[#D9FF3F]">
                    Witness Protection Ghost
                  </span>
                  <Ghost size={20} className="text-[#D9FF3F]" />
                </div>
                <div className="editorial-display mt-2 text-5xl uppercase">{slide.ghost.name}</div>
                <div className="editorial-display editorial-tabular mt-2 text-5xl text-[#D9FF3F]">
                  {slide.ghost.silentDays} DAYS SILENT
                </div>
              </div>

              {slide.ghost.comebackReceipt && (
                <EditorialReceiptBlock
                  receipt={slide.ghost.comebackReceipt}
                  palette={getSlidePalette('macro-chaos')}
                  compact
                  label="COMEBACK"
                />
              )}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'left-on-crickets':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} />

          <div className="my-auto grid grid-cols-1 gap-4 md:grid-cols-2">
            {slide.receipts.slice(0, 4).map((r) => (
              <div key={r.id} className="flex flex-col gap-2">
                <EditorialReceiptBlock
                  receipt={r}
                  palette={palette}
                  compact
                  label={`SILENCE: ${r.silenceDuration}`}
                />
                <p className="px-1 text-xs sm:text-sm font-semibold" style={{ color: palette.muted }}>
                  {r.note}
                </p>
              </div>
            ))}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'cast-grid':
      return (
        <>
          <SlideHeader headline={slide.headline} subhead={slide.subhead} palette={palette} compact />

          <div
            className="my-auto grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
            onClick={(e) => e.stopPropagation()}
          >
            {slide.members.map((member, idx) => {
              const mp = getMemberPalette(idx);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onSelectMember(member, idx)}
                  className="group flex flex-col justify-between gap-3 rounded-xl p-4 text-left transition-transform duration-150 hover:-translate-y-1 cursor-pointer"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.surfaceFg,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberMonogram member={member} bg={mp.bg} fg={mp.fg} size={46} />
                      <div className="min-w-0">
                        <div className="editorial-display text-xl uppercase truncate">
                          {member.name}
                        </div>
                        <div
                          className="editorial-mono text-[11px] font-bold uppercase truncate"
                          style={{ color: mp.onDarkTint }}
                        >
                          {member.archetypeTitle}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="editorial-display editorial-tabular text-lg">
                        {member.signatureStatValue}
                      </div>
                      <div
                        className="editorial-mono text-[10px] uppercase"
                        style={{ color: palette.surfaceMuted }}
                      >
                        {member.signatureStatLabel}
                      </div>
                    </div>
                  </div>

                  <p
                    className="text-xs sm:text-[13px] leading-snug line-clamp-2"
                    style={{ color: palette.surfaceMuted }}
                  >
                    {member.tagline}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/15">
                    <span className="editorial-mono text-[11px]" style={{ color: palette.surfaceMuted }}>
                      {member.messageCount.toLocaleString()} texts ({member.sharePct.toFixed(1)}%)
                    </span>
                    <span className="editorial-mono inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#D9FF3F] group-hover:underline">
                      9:16 File <ArrowRight size={12} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );

    case 'diagnosis':
      return (
        <>
          <SlideHeader
            headline={slide.headline}
            subhead={slide.diagnosisTitle}
            palette={palette}
            rightSlot={
              <div
                className="rounded-xl px-5 py-3 text-right"
                style={{ backgroundColor: '#D9FF3F', color: '#0B0B0D' }}
              >
                <div className="editorial-display editorial-tabular text-3xl sm:text-4xl">
                  {slide.seasonRating}
                </div>
                <div className="editorial-mono text-[11px] font-bold uppercase">
                  Leak Survival Rate: {slide.leakSurvivalPct}%
                </div>
              </div>
            }
          />

          <div className="my-auto grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                className="rounded-xl p-5"
                style={{ backgroundColor: '#1535F5', color: '#FFF8EC' }}
              >
                <span className="editorial-mono text-xs font-bold uppercase text-[#D9FF3F]">
                  Season MVP
                </span>
                <div className="editorial-display mt-2 text-3xl uppercase">{slide.mvp.name}</div>
                <p className="mt-2 text-sm leading-snug text-[#D6E0FF]">{slide.mvp.reason}</p>
              </div>

              <div
                className="rounded-xl p-5"
                style={{ backgroundColor: '#FF4324', color: '#0B0908' }}
              >
                <span className="editorial-mono text-xs font-bold uppercase">Biggest Menace</span>
                <div className="editorial-display mt-2 text-3xl uppercase">
                  {slide.biggestMenace.name}
                </div>
                <p className="mt-2 text-sm font-semibold leading-snug text-[#2E0B05]">
                  {slide.biggestMenace.reason}
                </p>
              </div>

              <div
                className="sm:col-span-2 rounded-xl p-5"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <span className="editorial-mono text-xs font-bold uppercase text-[#D9FF3F]">
                  2027 Forensic Forecast
                </span>
                <p className="mt-2 text-base font-semibold leading-snug">{slide.prediction2027}</p>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              {slide.posterStats.slice(0, 4).map((st) => (
                <div
                  key={st.label}
                  className="flex flex-col justify-between rounded-xl p-4"
                  style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
                >
                  <span
                    className="editorial-mono text-[11px] font-bold uppercase"
                    style={{ color: palette.surfaceMuted }}
                  >
                    {st.label}
                  </span>
                  <span className="editorial-display editorial-tabular mt-3 text-3xl sm:text-4xl text-[#D9FF3F]">
                    {st.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <SlideVerdictBar verdict={slide.verdict} palette={palette} />
        </>
      );
  }
}
