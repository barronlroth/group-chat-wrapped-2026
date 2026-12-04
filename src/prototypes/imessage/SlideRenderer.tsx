import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Moon,
  Search,
  Sparkles,
  VolumeX,
  X,
} from 'lucide-react';
import type { CastMember, WrappedPayload, WrappedSlide } from '../../shared/types';
import {
  CommentaryNote,
  ContactAvatar,
  CourtroomTapbackBadge,
  IMSG,
  LinkPreviewBubble,
  MessageBubble,
  PhotoMediaBubble,
  TapbackGlyph,
  TimestampDivider,
  TypingIndicatorBubble,
  UnsentBubble,
  getNameHue,
  getSlideSurfaceMode,
} from './primitives';
import {
  findCastMember,
  getSlideHeaderCopy,
  type LinearDeckStep,
} from './slideMeta';

const IMSG_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.8,
};

const SLAM_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 26,
  mass: 0.9,
};

interface SlideRendererProps {
  step: LinearDeckStep;
  data: WrappedPayload;
  onSelectMember: (member: CastMember) => void;
  onGoToFinale: () => void;
  onNext: () => void;
}

export function SlideRenderer({
  step,
  data,
  onSelectMember,
  onGoToFinale,
  onNext,
}: SlideRendererProps) {
  const { slide } = step;
  const mode = getSlideSurfaceMode(slide.kind);
  const dark = mode === 'dark';

  // Standalone Suspense Tease Slide (first-class linear slide — no interstitial trap)
  if (step.type === 'tease' && slide.suspense) {
    const header = getSlideHeaderCopy(slide, data);
    const culpritGuess = inferTypingSender(slide);
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-8 pt-24 pb-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl flex flex-col items-center text-center"
          >
            <h1
              className={`text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.025em] ${
                dark ? 'text-[#0A84FF]' : 'text-[#007AFF]'
              }`}
            >
              {header.categoryTitle}
            </h1>

            <p
              className={`mt-5 text-[clamp(1.9rem,4vw,3.3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-balance ${
                dark ? 'text-white' : 'text-[#111111]'
              }`}
            >
              {slide.suspense.setupLine}
            </p>

            {slide.suspense.setupSubline && (
              <p
                className={`mt-4 text-[18px] leading-[1.45] max-w-[46ch] ${
                  dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
                }`}
              >
                {slide.suspense.setupSubline}
              </p>
            )}

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.1 }}
              className="mt-9 flex flex-col items-center gap-4"
            >
              <TypingIndicatorBubble senderName={culpritGuess} dark={dark} />
              <button
                type="button"
                data-interactive="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onNext();
                }}
                className="mt-1 rounded-full bg-[#0A84FF] hover:bg-[#1E8FFF] text-white text-[14px] font-semibold px-5 py-2.5 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Reveal the Receipts</span>
                <ArrowRight size={15} />
              </button>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col justify-center px-6 md:px-14 lg:px-20 pt-22 pb-16 overflow-y-auto imsg-scroll">
      <div className="w-full max-w-[1160px] mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SLAM_SPRING}
          >
            {renderSlideContent(slide, data, dark, onSelectMember, onGoToFinale)}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function inferTypingSender(slide: WrappedSlide): string {
  switch (slide.kind) {
    case 'the-incident':
      return 'Pulling thread history';
    case 'room-killer-monologue':
      return 'Pulling thread history';
    case 'link-spammer':
      return 'Incoming link';
    case 'three-am-demon':
      return 'Late-night message';
    case 'dirty-deleter':
      return 'Someone is unsending';
    default:
      return 'Incoming message';
  }
}

/**
 * Spotify-Wrapped-style Category H1 + Editorialized Subtitle.
 * Strictly NO eyebrow kicker above H1; H1 names the clear category immediately.
 */
function SlideHeading({
  slide,
  data,
  dark,
  align = 'left',
}: {
  slide: WrappedSlide;
  data: WrappedPayload;
  dark: boolean;
  align?: 'left' | 'center';
}) {
  const { categoryTitle, editorialSubtitle, contextLine } = getSlideHeaderCopy(slide, data);

  return (
    <div className={align === 'center' ? 'text-center mx-auto max-w-3xl' : 'max-w-3xl'}>
      <h1
        className={`text-[clamp(1.9rem,3.7vw,3.2rem)] font-bold leading-[1.06] tracking-[-0.03em] text-balance ${
          dark ? 'text-white' : 'text-[#111111]'
        }`}
      >
        {categoryTitle}
      </h1>
      {editorialSubtitle && (
        <p
          className={`mt-2 text-[clamp(1.05rem,1.6vw,1.35rem)] font-semibold leading-[1.3] tracking-[-0.015em] ${
            dark ? 'text-[#0A84FF]' : 'text-[#007AFF]'
          }`}
        >
          {editorialSubtitle}
        </p>
      )}
      {contextLine && (
        <p
          className={`mt-1.5 text-[15px] leading-[1.42] ${
            dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
          }`}
        >
          {contextLine}
        </p>
      )}
    </div>
  );
}

/** Helper to render a CastMember avatar by name/id with real photo & First+Last initials */
function MemberAvatar({
  data,
  idOrName,
  size = 44,
  dark = false,
}: {
  data: WrappedPayload;
  idOrName: string;
  size?: number;
  dark?: boolean;
}) {
  const m = findCastMember(data.cast, idOrName);
  return (
    <ContactAvatar
      name={m?.name ?? idOrName}
      initials={m?.initials}
      avatarUrl={m?.avatarUrl}
      accentHue={m?.accentHue ?? getNameHue(idOrName)}
      size={size}
      dark={dark}
    />
  );
}

/** Interactive Wildest Stories of 2026 view with Top 3 selector + framed sequential iMessage thread */
function WildestStoriesView({
  slide,
  data,
}: {
  slide: Extract<WrappedSlide, { kind: 'wildest-stories' }>;
  data: WrappedPayload;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const stories = slide.stories.slice(0, 3);
  const active = stories[selectedIdx] ?? stories[0];

  if (!active) return null;

  return (
    <div className="flex flex-col gap-5">
      <SlideHeading slide={slide} data={data} dark={false} />

      {/* Top 3 Story Selector Pills */}
      {stories.length > 1 && (
        <div
          data-interactive="true"
          className="flex flex-wrap items-center gap-2"
        >
          {stories.map((st, idx) => {
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIdx(idx);
                }}
                className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  isSelected
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-[#F5F5F7] hover:bg-[#E9E9EB] text-[#111111]'
                }`}
              >
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full imsg-tabular ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-black/8 text-[#525257]'
                  }`}
                >
                  #{st.rank}
                </span>
                <span className="truncate max-w-[260px]">{st.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Story Spread: Recap Left + Real Sequential iMessage Thread Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-[20px] bg-[#F5F5F7] border border-black/6 p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#007AFF]/12 text-[#007AFF] px-2.5 py-0.5 text-[11.5px] font-bold">
                {active.rank === 1 ? '#1 Story of the Year' : `Story #${active.rank}`}
              </span>
              <span className="text-[12.5px] font-semibold text-[#636366] imsg-tabular">
                {active.dateLabel}
              </span>
            </div>

            <h2 className="text-[22px] font-bold leading-[1.15] tracking-[-0.02em] text-[#111111]">
              {active.title}
            </h2>

            <div className="flex items-center gap-2.5">
              <MemberAvatar data={data} idOrName={active.protagonist} size={32} />
              <span className="text-[13.5px] font-semibold text-[#3A3A3C]">
                Featuring {active.protagonist}
              </span>
            </div>

            <p className="text-[14.5px] leading-[1.52] text-[#2C2C2E]">{active.recap}</p>
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>

        {/* Framed Sequential Real iMessage Thread */}
        <div className="lg:col-span-7 rounded-[22px] bg-[#F5F5F7] border border-black/6 p-5 flex flex-col gap-4">
          <TimestampDivider
            label={`iMessage · ${active.dateLabel}`}
            sublabel="Actual thread as it unfolded"
            dark={false}
          />
          <div className="flex flex-col gap-3.5">
            {active.receipts.slice(0, 4).map((r, rIdx) => (
              <motion.div
                key={`${active.id}-${r.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: rIdx * 0.07 }}
              >
                <MessageBubble receipt={r} cast={data.cast} dark={false} compact />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function renderSlideContent(
  slide: WrappedSlide,
  data: WrappedPayload,
  dark: boolean,
  onSelectMember: (member: CastMember) => void,
  onGoToFinale: () => void,
) {
  switch (slide.kind) {
    /* =====================================================================
     * 1. OPENER (Anchor 1 — Midnight Dark)
     * =================================================================== */
    case 'opener': {
      const header = getSlideHeaderCopy(slide, data);
      return (
        <div className="flex flex-col items-center text-center">
          {/* Overlapping iOS Group Chat Avatar Stack with real Contact photos */}
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={IMSG_SPRING}
            className="flex items-center justify-center -space-x-3 mb-6"
          >
            {data.cast.slice(0, 6).map((m) => (
              <ContactAvatar
                key={m.id}
                name={m.name}
                initials={m.initials}
                avatarUrl={m.avatarUrl}
                accentHue={m.accentHue}
                size={58}
                dark
                className="ring-[3px] ring-black"
              />
            ))}
          </motion.div>

          <h1 className="text-[clamp(2.4rem,5.2vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.035em] text-white text-balance max-w-4xl">
            {header.categoryTitle}
          </h1>

          {header.editorialSubtitle && (
            <p className="mt-3.5 text-[clamp(1.2rem,2.2vw,1.75rem)] text-[#0A84FF] font-semibold tracking-[-0.02em] max-w-3xl text-balance">
              {header.editorialSubtitle}
            </p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...IMSG_SPRING, delay: 0.1 }}
            className="mt-8 grid grid-cols-3 gap-6 md:gap-12 border-y border-white/12 py-5 px-4 w-full max-w-2xl"
          >
            <div>
              <div className="text-[clamp(1.8rem,3.4vw,2.8rem)] font-bold text-[#0A84FF] imsg-tabular tracking-[-0.03em]">
                {slide.totalMessages.toLocaleString()}
              </div>
              <div className="text-[13px] text-[#AEAEB2] mt-0.5">Messages in {data.year}</div>
            </div>
            <div>
              <div className="text-[clamp(1.8rem,3.4vw,2.8rem)] font-bold text-white imsg-tabular tracking-[-0.03em]">
                {slide.activeDays}
              </div>
              <div className="text-[13px] text-[#AEAEB2] mt-0.5">Active Days</div>
            </div>
            <div>
              <div className="text-[clamp(1.8rem,3.4vw,2.8rem)] font-bold text-white imsg-tabular tracking-[-0.03em]">
                {slide.castCount}
              </div>
              <div className="text-[13px] text-[#AEAEB2] mt-0.5">Members</div>
            </div>
          </motion.div>

          <CommentaryNote dark className="mt-7 max-w-2xl text-center text-[16px]">
            {slide.verdict}
          </CommentaryNote>
        </div>
      );
    }

    /* =====================================================================
     * 2. MACRO CHAOS — MOST ACTIVE MONTH (Anchor 2 — Daylight Light)
     * =================================================================== */
    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <SlideHeading slide={slide} data={data} dark={false} />
            <div className="flex items-baseline gap-2 shrink-0">
              <span className="text-[clamp(2.8rem,5vw,4.5rem)] font-bold tracking-[-0.035em] leading-none text-[#007AFF] imsg-tabular">
                {slide.totalMessages.toLocaleString()}
              </span>
              <span className="text-[15px] font-semibold text-[#636366]">total messages</span>
            </div>
          </div>

          <div className="rounded-[20px] bg-[#F5F5F7] p-6">
            <div className="flex items-center justify-between mb-5">
              <span className="text-[14px] font-semibold text-[#111111]">
                {data.year} Monthly Message Volume
              </span>
              <span className="text-[13px] font-semibold text-[#FF3B30] imsg-tabular">
                Peak: {slide.busiestMonth} ({maxCount.toLocaleString()} msgs)
              </span>
            </div>

            <div className="grid grid-cols-12 gap-2 md:gap-3 items-end h-40">
              {slide.monthlyCounts.map((m, i) => {
                const isPeak = m.count === maxCount;
                const heightPct = Math.max(8, Math.round((m.count / maxCount) * 100));
                return (
                  <div key={m.month} className="flex flex-col items-center h-full justify-end">
                    <span
                      className={`text-[11px] font-semibold imsg-tabular mb-1.5 ${
                        isPeak ? 'text-[#FF3B30]' : 'text-[#636366]'
                      }`}
                    >
                      {m.count}
                    </span>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.5,
                        delay: i * 0.025,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        height: `${heightPct}%`,
                        originY: 1,
                        backgroundColor: isPeak ? IMSG.redLight : IMSG.blueLight,
                      }}
                      className="w-full rounded-t-[8px] rounded-b-[3px]"
                    />
                    <span className="mt-2 text-[12px] font-medium text-[#525257]">{m.month}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-black/8 grid grid-cols-3 gap-4">
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Peak Hour</div>
                <div className="text-[21px] font-bold text-[#111111] imsg-tabular mt-0.5">
                  {slide.peakHourLabel}
                </div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Busiest Day of Week</div>
                <div className="text-[21px] font-bold text-[#111111] mt-0.5">
                  {slide.peakDayOfWeek}s
                </div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Longest Active Streak</div>
                <div className="text-[21px] font-bold text-[#007AFF] imsg-tabular mt-0.5">
                  {slide.longestStreakDays} days
                </div>
              </div>
            </div>
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );
    }

    /* =====================================================================
     * 3. THE INCIDENT — MOST ACTIVE DAY (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'the-incident':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark />

            <div className="flex items-baseline gap-6 pt-3 border-t border-white/12">
              <div>
                <div className="text-[42px] font-bold leading-none text-[#FF453A] imsg-tabular tracking-[-0.03em]">
                  {slide.spikeMultiplier.toFixed(1)}×
                </div>
                <div className="text-[13px] text-[#AEAEB2] mt-1">Busier than a normal day</div>
              </div>
              <div>
                <div className="text-[42px] font-bold leading-none text-white imsg-tabular tracking-[-0.03em]">
                  {slide.messageCount}
                </div>
                <div className="text-[13px] text-[#AEAEB2] mt-1">Messages on {slide.dateLabel}</div>
              </div>
            </div>

            <CommentaryNote dark>{slide.summary}</CommentaryNote>
          </div>

          {/* Explicit Real iMessage Thread Frame */}
          <div className="lg:col-span-7 rounded-[22px] bg-[#1C1C1E] border border-white/10 p-6 flex flex-col gap-5">
            <TimestampDivider label={`iMessage · ${slide.dateLabel}`} sublabel={slide.episodeTitle} dark />

            <div className="flex flex-col gap-4">
              {slide.receipts.slice(0, 3).map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...IMSG_SPRING, delay: idx * 0.1 }}
                >
                  <MessageBubble receipt={r} cast={data.cast} dark />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      );

    /* =====================================================================
     * 4. AGED LIKE MILK — BIGGEST SWITCH-UPS (Dynamic — Daylight Light)
     * =================================================================== */
    case 'aged-like-milk':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="flex flex-col gap-4">
            {slide.pairs.slice(0, 2).map((pair, pIdx) => (
              <motion.div
                key={pair.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: pIdx * 0.1 }}
                className="rounded-[20px] bg-[#F5F5F7] border border-black/6 p-5"
              >
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[13.5px] font-bold tracking-tight text-[#111111]">
                    {pair.label}
                  </span>
                  <span className="rounded-full bg-[#FF3B30] text-white px-2.5 py-0.5 text-[12px] font-semibold imsg-tabular">
                    {pair.daysApart} {pair.daysApart === 1 ? 'day' : 'days'} later
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-start">
                  <div className="md:col-span-5 rounded-[16px] bg-white p-3.5 border border-black/6">
                    <div className="text-[11px] font-semibold text-[#636366] mb-2">First they said</div>
                    <MessageBubble receipt={pair.before} cast={data.cast} dark={false} compact />
                  </div>
                  <div className="md:col-span-1 flex justify-center md:pt-10">
                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#007AFF] shadow-sm border border-black/6">
                      <ArrowRight size={16} strokeWidth={2.5} />
                    </div>
                  </div>
                  <div className="md:col-span-5 rounded-[16px] bg-white p-3.5 border border-black/6">
                    <div className="text-[11px] font-semibold text-[#FF3B30] mb-2">
                      {pair.daysApart} {pair.daysApart === 1 ? 'day' : 'days'} later
                    </div>
                    <MessageBubble receipt={pair.after} cast={data.cast} dark={false} compact />
                  </div>
                </div>

                <p className="mt-3 text-[13.5px] font-medium text-[#3A3A3C]">{pair.burn}</p>
              </motion.div>
            ))}
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 5. DELUSION INDEX — PLANS THAT NEVER HAPPENED (Daylight Light)
     * =================================================================== */
    case 'delusion-index':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark={false} />
            <div className="flex items-baseline gap-6 pt-3 border-t border-black/10">
              <div>
                <div className="text-[50px] font-bold leading-none text-[#111111] imsg-tabular tracking-[-0.03em]">
                  {slide.plannedCount}
                </div>
                <div className="text-[13px] text-[#636366] mt-1">Plans proposed</div>
              </div>
              <div>
                <div className="text-[50px] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.03em]">
                  {slide.executedCount}
                </div>
                <div className="text-[13px] text-[#636366] mt-1">Actually happened</div>
              </div>
            </div>
            <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
          </div>

          <div className="lg:col-span-7 rounded-[20px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.items.slice(0, 4).map((item, idx) => (
              <div key={`${item.planName}-${idx}`} className="p-4 md:p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FF3B30]/12 text-[#FF3B30] flex items-center justify-center shrink-0">
                      <X size={14} strokeWidth={2.6} />
                    </span>
                    <div>
                      <div className="text-[16px] font-semibold text-[#111111]">
                        {item.planName}
                      </div>
                      <div className="text-[13.5px] text-[#525257] mt-0.5">{item.outcome}</div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#007AFF] imsg-tabular">
                    {item.timesMentioned} mentions
                  </span>
                </div>
                {item.receipt && (
                  <div className="pl-2">
                    <MessageBubble receipt={item.receipt} cast={data.cast} dark={false} compact />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 6. ROOM KILLER VS MONOLOGUE (Midnight Dark)
     * =================================================================== */
    case 'room-killer-monologue':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={IMSG_SPRING}
              className="rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MemberAvatar data={data} idOrName={slide.roomKiller.name} size={46} dark />
                    <div>
                      <div className="text-[20px] font-bold text-white">
                        {slide.roomKiller.name}
                      </div>
                      <div className="text-[13px] text-[#AEAEB2]">Daytime Room Killer</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[36px] font-bold leading-none text-[#FF453A] imsg-tabular">
                      {slide.roomKiller.killCount}
                    </div>
                    <div className="text-[11.5px] text-[#AEAEB2] imsg-tabular">
                      {slide.roomKiller.killRatePct.toFixed(1)}% kill rate
                    </div>
                  </div>
                </div>

                {slide.roomKiller.receipt && (
                  <div className="mt-6">
                    <MessageBubble
                      receipt={slide.roomKiller.receipt}
                      cast={data.cast}
                      dark
                      statusText="6+ hours of daytime silence followed"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-[12.5px] font-semibold text-[#FF6961] imsg-tabular">
                <VolumeX size={14} />
                <span>CONVERSATION ENDED ON IMPACT</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.08 }}
              className="rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <MemberAvatar data={data} idOrName={slide.monologue.name} size={46} dark />
                    <div>
                      <div className="text-[20px] font-bold text-white">
                        {slide.monologue.name}
                      </div>
                      <div className="text-[13px] text-[#AEAEB2]">Longest Unanswered Monologue</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[36px] font-bold leading-none text-[#0A84FF] imsg-tabular">
                      {slide.monologue.consecutiveCount}
                    </div>
                    <div className="text-[11.5px] text-[#AEAEB2] imsg-tabular">
                      texts in {slide.monologue.durationMins} mins
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {slide.monologue.receipts.slice(0, 2).map((r, i) => (
                    <MessageBubble
                      key={r.id}
                      receipt={r}
                      cast={data.cast}
                      dark
                      compact
                      showSender={i === 0}
                    />
                  ))}
                  {slide.monologue.consecutiveCount > 2 && (
                    <div className="text-[12px] font-semibold text-[#0A84FF] imsg-tabular px-2">
                      + {slide.monologue.consecutiveCount - 2} more unbroken messages with 0 replies
                    </div>
                  )}
                </div>
              </div>

              <CommentaryNote dark className="text-[13.5px]">
                {slide.verdict}
              </CommentaryNote>
            </motion.div>
          </div>
        </div>
      );

    /* =====================================================================
     * 7. TAPBACK POLITICS — REACTION LEADERBOARD (Daylight Light)
     * =================================================================== */
    case 'tapback-politics':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={IMSG_SPRING}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="laugh" countText="Funniest Member" />
              <div>
                <div className="flex items-center gap-2.5">
                  <MemberAvatar data={data} idOrName={slide.comedian.name} size={34} />
                  <div className="text-[26px] font-bold text-[#111111] tracking-[-0.02em]">
                    {slide.comedian.name}
                  </div>
                </div>
                <div className="text-[36px] font-bold text-[#007AFF] imsg-tabular leading-tight mt-1.5">
                  {slide.comedian.laughsPer100.toFixed(1)}
                </div>
                <div className="text-[13.5px] text-[#525257] imsg-tabular">
                  Laughs per 100 messages ({slide.comedian.totalLaughs.toLocaleString()} total)
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.08 }}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="question" countText="Lowest Reaction Rate" />
              <div>
                <div className="flex items-center gap-2.5">
                  <MemberAvatar data={data} idOrName={slide.voidScreamer.name} size={34} />
                  <div className="text-[26px] font-bold text-[#111111] tracking-[-0.02em]">
                    {slide.voidScreamer.name}
                  </div>
                </div>
                <div className="text-[36px] font-bold text-[#FF3B30] imsg-tabular leading-tight mt-1.5">
                  {slide.voidScreamer.reactionRatePct.toFixed(1)}%
                </div>
                <div className="text-[13.5px] text-[#525257] imsg-tabular">
                  Reaction rate across {slide.voidScreamer.totalSent.toLocaleString()} texts
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.16 }}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="love" countText="Most One-Sided" />
              <div>
                <div className="text-[22px] font-bold text-[#111111] tracking-[-0.02em]">
                  {slide.lopsidedPair.fromName} → {slide.lopsidedPair.toName}
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[13px] font-semibold">
                    <span>{slide.lopsidedPair.fromName} gave</span>
                    <span className="text-[#FF2D55] imsg-tabular">
                      {slide.lopsidedPair.given} {slide.lopsidedPair.tapbackLabel}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/8 overflow-hidden">
                    <div className="h-full bg-[#FF2D55] rounded-full w-full" />
                  </div>
                  <div className="flex items-center justify-between text-[13px] font-semibold mt-1">
                    <span>{slide.lopsidedPair.toName} returned</span>
                    <span className="text-[#636366] imsg-tabular">
                      {slide.lopsidedPair.returned} {slide.lopsidedPair.tapbackLabel}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/8 overflow-hidden">
                    <div
                      className="h-full bg-[#8E8E93] rounded-full"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.round(
                            (slide.lopsidedPair.returned /
                              Math.max(1, slide.lopsidedPair.given)) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {slide.secretHater && (
              <div className="inline-flex items-center gap-2.5 rounded-full bg-[#F5F5F7] px-4 py-2 text-[13.5px] font-semibold text-[#111111] shrink-0">
                <span className="w-6 h-6 rounded-full bg-[#636366] text-white flex items-center justify-center">
                  <TapbackGlyph type="dislike" size={12} />
                </span>
                <span>
                  Biggest Critic: {slide.secretHater.name} ({slide.secretHater.dislikesAndQuestions}{' '}
                  Dislikes &amp; Questions)
                </span>
              </div>
            )}
            <CommentaryNote dark={false} className="flex-1">
              {slide.verdict}
            </CommentaryNote>
          </div>
        </div>
      );

    /* =====================================================================
     * 8. SECRET 1-ON-1 CHAT (Daylight Light)
     * =================================================================== */
    case 'secret-one-on-one':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark={false} />
            <div className="flex items-center gap-3">
              <MemberAvatar data={data} idOrName={slide.memberA} size={48} />
              <span className="text-[18px] font-bold text-[#636366]">⇄</span>
              <MemberAvatar data={data} idOrName={slide.memberB} size={48} />
              <div className="ml-2">
                <div className="text-[18px] font-bold text-[#111111]">
                  {slide.memberA} &amp; {slide.memberB}
                </div>
                <div className="text-[13px] text-[#636366] imsg-tabular">
                  {slide.pairSharePct.toFixed(1)}% of all replies · {slide.longestRally}-msg rally
                </div>
              </div>
            </div>
            <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
          </div>

          <div className="lg:col-span-7 rounded-[22px] bg-[#F5F5F7] border border-black/6 p-6 flex flex-col gap-4">
            <TimestampDivider label="iMessage · Actual Back-and-Forth" dark={false} />
            {slide.receipts.slice(0, 4).map((r) => (
              <MessageBubble key={r.id} receipt={r} cast={data.cast} dark={false} compact />
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 9. ZERO CONTEXT HALL OF FAME (Midnight Dark)
     * =================================================================== */
    case 'zero-context':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {slide.receipts.slice(0, 4).map((r, idx) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.08 }}
                className="rounded-[20px] bg-[#1C1C1E] p-5 flex flex-col justify-between gap-3"
              >
                <MessageBubble receipt={r} cast={data.cast} dark compact />
                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="font-semibold text-[#0A84FF]">{r.exhibitLabel}</span>
                  <span className="text-[#AEAEB2] text-right">{r.forensicNote}</span>
                </div>
              </motion.div>
            ))}
          </div>
          <CommentaryNote dark>{slide.verdict}</CommentaryNote>
        </div>
      );

    case 'wildest-stories':
      return <WildestStoriesView slide={slide} data={data} />;

    /* =====================================================================
     * 10. TOP PHOTOS — MOST-REACTED PHOTOS (Daylight Light, UNCROPPED)
     * =================================================================== */
    case 'top-photos':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div
            className={`grid grid-cols-1 items-start ${
              slide.photos.length === 1
                ? 'max-w-lg mx-auto'
                : slide.photos.length === 2
                  ? 'md:grid-cols-2 gap-7'
                  : 'md:grid-cols-3 gap-6'
            }`}
          >
            {slide.photos.slice(0, 3).map((photo, idx) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.08 }}
              >
                <PhotoMediaBubble
                  photo={photo}
                  cast={data.cast}
                  dark={false}
                  maxImageHeight={slide.photos.length >= 3 ? 270 : 330}
                />
              </motion.div>
            ))}
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 11. CHAT ERAS (Daylight Light)
     * =================================================================== */
    case 'chat-eras':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="rounded-[22px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.eras.slice(0, 4).map((era, idx) => (
              <motion.div
                key={era.range}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.06 }}
                className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center"
              >
                <div className="md:col-span-2">
                  <div className="text-[13px] font-bold text-[#007AFF] imsg-tabular">
                    {era.range}
                  </div>
                  <div className="text-[12px] text-[#636366] imsg-tabular">
                    {era.messageVolume.toLocaleString()} texts
                  </div>
                </div>
                <div className="md:col-span-6">
                  <div className="text-[17px] font-bold text-[#111111]">{era.title}</div>
                  <div className="text-[14px] text-[#525257] mt-0.5">{era.summary}</div>
                </div>
                <div className="md:col-span-4 flex md:justify-end">
                  <span className="rounded-[12px] bg-white border border-black/8 px-3.5 py-2 text-[13.5px] font-semibold text-[#111111]">
                    {era.catchphrase}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 12. RUNNING GAGS (Daylight Light)
     * =================================================================== */
    case 'running-gags':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="rounded-[22px] bg-[#F5F5F7] p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 rounded-[12px] bg-white px-3.5 py-2 text-[14px] text-[#636366]">
              <Search size={15} />
              <span>In This Conversation — Top Recurring Phrases</span>
            </div>

            <div className="divide-y divide-black/8">
              {slide.gags.slice(0, 4).map((gag, idx) => (
                <div
                  key={`${gag.phrase}-${idx}`}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[19px] font-bold text-[#111111]">“{gag.phrase}”</div>
                    <div className="text-[13.5px] text-[#525257] mt-0.5">{gag.context}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[13px] font-semibold text-[#525257]">
                      Top user: {gag.topOffender} ({gag.sharePct}%)
                    </span>
                    <span className="rounded-full bg-[#007AFF] text-white px-3 py-1 text-[13px] font-bold imsg-tabular">
                      {gag.count}×
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 13. 3 AM DEMON (Midnight Dark)
     * =================================================================== */
    case 'three-am-demon':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark />
            <div className="flex items-center gap-4 pt-2">
              <div className="w-12 h-12 rounded-full bg-[#5E5CE6]/20 text-[#BF5AF2] flex items-center justify-center shrink-0">
                <Moon size={22} />
              </div>
              <div>
                <div className="text-[28px] font-bold text-white leading-tight">
                  {slide.culpritName}
                </div>
                <div className="text-[14px] text-[#AEAEB2] imsg-tabular">
                  {slide.lateNightCount} texts ({slide.lateNightPct.toFixed(1)}%) · Peak{' '}
                  {slide.peakLateHour}
                </div>
              </div>
            </div>
            <CommentaryNote dark>{slide.verdict}</CommentaryNote>
          </div>

          <div className="lg:col-span-7 rounded-[22px] bg-[#1C1C1E] border border-white/10 p-6 flex flex-col gap-5">
            <TimestampDivider label={`iMessage · Late Night (${slide.peakLateHour})`} dark />
            {slide.receipts.slice(0, 3).map((r) => (
              <MessageBubble key={r.id} receipt={r} cast={data.cast} dark />
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 14. LINK SPAMMER (Daylight Light)
     * =================================================================== */
    case 'link-spammer':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark={false} />

            <div className="flex items-baseline gap-6 pt-2">
              <div>
                <div className="text-[clamp(3rem,5vw,4.4rem)] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.035em]">
                  {slide.ignoreRatePct.toFixed(1)}%
                </div>
                <div className="text-[13.5px] font-semibold text-[#525257] mt-1">
                  Got zero replies or reactions
                </div>
              </div>
              <div>
                <div className="text-[clamp(2rem,3.4vw,3rem)] font-bold leading-none text-[#111111] imsg-tabular tracking-[-0.03em]">
                  {slide.ignoredCount} / {slide.totalSent}
                </div>
                <div className="text-[13.5px] text-[#636366] mt-1">
                  {slide.culpritName}’s {slide.platformLabel}
                </div>
              </div>
            </div>

            {slide.receipt && (
              <div className="rounded-[18px] bg-[#F5F5F7] border border-black/6 p-4">
                <MessageBubble receipt={slide.receipt} cast={data.cast} dark={false} compact />
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="rounded-[22px] bg-[#F5F5F7] p-5 flex flex-col gap-3.5">
              <TimestampDivider label={`Top Domains Shared by ${slide.culpritName}`} dark={false} />
              {slide.domainBreakdown.slice(0, 3).map((d) => (
                <LinkPreviewBubble
                  key={d.domain}
                  domain={d.domain}
                  title={`Shared ${slide.platformLabel}`}
                  countLabel={`${d.count} links`}
                  status="Zero replies within 15 min"
                  dark={false}
                />
              ))}
            </div>
            <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
          </div>
        </div>
      );

    /* =====================================================================
     * 15. DIRTY DELETER (Midnight Dark)
     * =================================================================== */
    case 'dirty-deleter': {
      const maxRetracted = Math.max(1, ...slide.leaderboard.map((l) => l.retracted));
      const cowardIsMe = slide.cowardName.trim().toLowerCase() === 'you';
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark />

            <div className="rounded-[22px] bg-[#1C1C1E] border border-white/10 p-5 flex flex-col gap-3">
              <TimestampDivider label="Messages · Unsent History" dark className="mb-1" />
              {[0, 1, 2, 3].map((n) => (
                <motion.div
                  key={n}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...IMSG_SPRING, delay: n * 0.07 }}
                >
                  <UnsentBubble
                    senderName={slide.cowardName}
                    align={cowardIsMe ? 'right' : 'left'}
                    dark
                    timestamp={
                      n === 3
                        ? `${slide.retractedCount} messages unsent by ${slide.cowardName} in ${data.year}`
                        : undefined
                    }
                  />
                </motion.div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="rounded-[22px] bg-[#1C1C1E] p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[15px] font-bold text-white">Unsent &amp; Edited Leaderboard</span>
                <span className="text-[12.5px] font-semibold text-[#AEAEB2] imsg-tabular">
                  {slide.totalRetracted} unsent total
                </span>
              </div>

              <div className="flex flex-col gap-3.5">
                {slide.leaderboard.slice(0, 6).map((row, idx) => {
                  const pct = Math.max(6, Math.round((row.retracted / maxRetracted) * 100));
                  return (
                    <div key={row.name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[14px]">
                        <span className="font-semibold text-white">{row.name}</span>
                        <span className="imsg-tabular text-[13px] text-[#AEAEB2]">
                          <strong className="text-[#FF453A]">{row.retracted}</strong> unsent ·{' '}
                          <span className="text-white">{row.edited}</span> edited
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.5, delay: idx * 0.05 }}
                          style={{
                            width: `${pct}%`,
                            originX: 0,
                            backgroundColor: idx === 0 ? IMSG.redDark : IMSG.blueDark,
                          }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <CommentaryNote dark>{slide.verdict}</CommentaryNote>
          </div>
        </div>
      );
    }

    /* =====================================================================
     * 16. ONE-WORD MERCHANT VS ESSAY WRITER (Daylight Light)
     * =================================================================== */
    case 'one-word-merchant':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MemberAvatar data={data} idOrName={slide.merchantName} size={42} />
                  <span className="text-[22px] font-bold text-[#111111]">{slide.merchantName}</span>
                </div>
                <span className="text-[28px] font-bold text-[#007AFF] imsg-tabular">
                  {slide.oneWordPct.toFixed(1)}%
                </span>
              </div>
              <div className="text-[13px] text-[#636366] -mt-2">
                Messages with 2 words or fewer
              </div>
              <div className="flex flex-wrap gap-2 mt-1">
                {slide.topWords.slice(0, 5).map((w) => (
                  <span
                    key={w.word}
                    className="rounded-full bg-white border border-black/8 py-1.5 px-3.5 text-[14.5px] font-semibold text-[#111111]"
                  >
                    “{w.word}”{' '}
                    <span className="text-[12px] text-[#636366] imsg-tabular ml-1">
                      ×{w.count}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MemberAvatar data={data} idOrName={slide.essayWriterName} size={42} />
                  <span className="text-[22px] font-bold text-[#111111]">
                    {slide.essayWriterName}
                  </span>
                </div>
                <span className="text-[28px] font-bold text-[#111111] imsg-tabular">
                  {slide.avgWordsPerMsg.toFixed(1)}
                </span>
              </div>
              <div className="text-[13px] text-[#636366] -mt-2">Average words per message</div>
              <CommentaryNote dark={false} className="bg-white">
                {slide.verdict}
              </CommentaryNote>
            </div>
          </div>
        </div>
      );

    /* =====================================================================
     * 17. YAP VS GHOST (Daylight Light)
     * =================================================================== */
    case 'yap-vs-ghost':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <MemberAvatar data={data} idOrName={slide.yapKing.name} size={48} />
                <div>
                  <div className="text-[22px] font-bold text-[#111111]">{slide.yapKing.name}</div>
                  <div className="text-[13px] text-[#636366]">Most Messages Sent</div>
                </div>
              </div>
              <div className="text-[48px] font-bold text-[#007AFF] imsg-tabular tracking-[-0.03em]">
                {slide.yapKing.count.toLocaleString()}
              </div>
              <div className="text-[14px] font-medium text-[#525257] imsg-tabular">
                {slide.yapKing.sharePct.toFixed(1)}% of every message sent in {data.year}
              </div>
            </div>

            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MemberAvatar data={data} idOrName={slide.ghost.name} size={48} />
                  <div>
                    <div className="text-[22px] font-bold text-[#111111]">{slide.ghost.name}</div>
                    <div className="text-[13px] text-[#636366]">Longest Silent Stretch</div>
                  </div>
                </div>
                <span className="rounded-full bg-[#111111] text-white px-3 py-1 text-[13px] font-bold imsg-tabular">
                  {slide.ghost.silentDays} days
                </span>
              </div>

              <TimestampDivider
                label={`${slide.ghost.silentDays} days of silence before this comeback`}
                dark={false}
              />

              {slide.ghost.comebackReceipt && (
                <MessageBubble receipt={slide.ghost.comebackReceipt} cast={data.cast} dark={false} compact />
              )}
            </div>
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 18. LEFT ON CRICKETS (Midnight Dark)
     * =================================================================== */
    case 'left-on-crickets':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading slide={slide} data={data} dark />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {slide.receipts.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-[20px] bg-[#1C1C1E] border border-white/10 p-5 flex flex-col justify-between gap-3"
              >
                <MessageBubble
                  receipt={r}
                  cast={data.cast}
                  dark
                  compact
                  statusText={`Ignored for ${r.silenceDuration}`}
                />
                <div className="flex items-center gap-1.5 text-[12.5px] text-[#AEAEB2] pt-2 border-t border-white/8">
                  <Clock size={13} />
                  <span>{r.note}</span>
                </div>
              </div>
            ))}
          </div>
          <CommentaryNote dark>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 19. UNIFIED CAST MUGSHOT GRID (Daylight Light iOS Group Info)
     * =================================================================== */
    case 'cast-grid':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading slide={slide} data={data} dark={false} />

          <div className="rounded-[22px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0">
              {slide.members.map((member, idx) => (
                <motion.button
                  key={member.id}
                  type="button"
                  data-interactive="true"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...IMSG_SPRING, delay: idx * 0.05 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMember(member);
                  }}
                  className="group text-left p-5 transition-colors hover:bg-white cursor-pointer border-b border-black/8 md:border-r md:last:border-r-0 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ContactAvatar
                        name={member.name}
                        initials={member.initials}
                        avatarUrl={member.avatarUrl}
                        accentHue={member.accentHue}
                        size={46}
                      />
                      <div className="min-w-0">
                        <div className="text-[17px] font-bold text-[#111111] truncate">
                          {member.name}
                        </div>
                        <div className="text-[13px] font-semibold text-[#007AFF] truncate">
                          {member.archetypeTitle}
                        </div>
                      </div>
                    </div>
                    <ChevronRight
                      size={18}
                      className="text-[#AEAEB2] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                    />
                  </div>

                  <p className="text-[13.5px] leading-[1.4] text-[#3A3A3C] line-clamp-2">
                    {member.tagline}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-black/6 text-[12px] font-semibold imsg-tabular">
                    <span className="text-[#636366]">
                      {member.messageCount.toLocaleString()} texts ({member.sharePct.toFixed(1)}%)
                    </span>
                    <span className="text-[#111111]">
                      {member.signatureStatLabel}: {member.signatureStatValue}
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          <CommentaryNote dark={false}>{slide.verdict}</CommentaryNote>
        </div>
      );

    /* =====================================================================
     * 20. FINAL DIAGNOSIS & SEASON POSTER (Midnight Dark)
     * =================================================================== */
    case 'diagnosis':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <SlideHeading slide={slide} data={data} dark />

            <div className="rounded-[20px] bg-[#1C1C1E] p-5 flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] font-semibold text-[#AEAEB2]">
                  Group Chat Leak Survival Probability
                </span>
                <span className="text-[32px] font-bold text-[#FF453A] imsg-tabular leading-none">
                  {slide.leakSurvivalPct}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: `${Math.max(4, Math.min(100, slide.leakSurvivalPct))}%`,
                    originX: 0,
                  }}
                  className="h-full rounded-full bg-[#FF453A]"
                />
              </div>
              <div className="flex items-center justify-between text-[13px] text-[#AEAEB2]">
                <span>Season Rating: {slide.seasonRating}</span>
                <span>{data.year + 1} Forecast</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {slide.posterStats.slice(0, 4).map((st) => (
                <div key={st.label} className="rounded-[16px] bg-[#1C1C1E] px-4 py-3.5">
                  <div className="text-[22px] font-bold text-white imsg-tabular">{st.value}</div>
                  <div className="text-[11px] font-medium text-[#AEAEB2] mt-0.5">{st.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-[22px] bg-[#1C1C1E] p-5 divide-y divide-white/10">
              <div className="pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#30D158]">SEASON MVP</span>
                  <Check size={14} className="text-[#30D158]" />
                </div>
                <div className="flex items-center gap-2.5 mt-1.5">
                  <MemberAvatar data={data} idOrName={slide.mvp.name} size={30} dark />
                  <div className="text-[22px] font-bold text-white">{slide.mvp.name}</div>
                </div>
                <p className="text-[13.5px] text-[#D1D1D6] mt-1 leading-[1.4]">{slide.mvp.reason}</p>
              </div>

              <div className="py-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#FF453A]">BIGGEST MENACE</span>
                  <Sparkles size={14} className="text-[#FF453A]" />
                </div>
                <div className="flex items-center gap-2.5 mt-1.5">
                  <MemberAvatar data={data} idOrName={slide.biggestMenace.name} size={30} dark />
                  <div className="text-[22px] font-bold text-white">
                    {slide.biggestMenace.name}
                  </div>
                </div>
                <p className="text-[13.5px] text-[#D1D1D6] mt-1 leading-[1.4]">
                  {slide.biggestMenace.reason}
                </p>
              </div>

              <div className="pt-4">
                <div className="text-[12px] font-semibold text-[#0A84FF]">
                  {data.year + 1} PREDICTION
                </div>
                <p className="text-[14px] text-white mt-1 leading-[1.45]">{slide.prediction2027}</p>
              </div>
            </div>

            <button
              type="button"
              data-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                onGoToFinale();
              }}
              className="w-full rounded-[16px] bg-[#0A84FF] hover:bg-[#1E8FFF] active:scale-[0.99] text-white font-semibold text-[16px] py-3.5 px-5 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Open 9:16 Export Gallery &amp; Stats</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
  }
}
