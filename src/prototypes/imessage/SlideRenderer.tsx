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
  ContactAvatar,
  CourtroomTapbackBadge,
  IMSG,
  LinkPreviewBubble,
  MessageBubble,
  PhotoMediaBubble,
  SimpleBubble,
  TapbackGlyph,
  TimestampDivider,
  TypingIndicatorBubble,
  UnsentBubble,
  getNameHue,
  getSlideSurfaceMode,
} from './primitives';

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
  slide: WrappedSlide;
  data: WrappedPayload;
  beat: 'tease' | 'reveal';
  onSelectMember: (member: CastMember) => void;
  onGoToFinale: () => void;
  onRevealNow: () => void;
}

export function SlideRenderer({
  slide,
  data,
  beat,
  onSelectMember,
  onGoToFinale,
  onRevealNow,
}: SlideRendererProps) {
  const mode = getSlideSurfaceMode(slide.kind);
  const dark = mode === 'dark';

  // 2-Beat Suspense Tease Screen (live animated iMessage typing indicator!)
  if (beat === 'tease' && slide.suspense) {
    const culpritGuess = inferTypingSender(slide);
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-8 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-2xl flex flex-col items-center text-center"
        >
          <TimestampDivider
            label="Today · Live Forensic Readout"
            dark={dark}
            className="mb-8"
          />

          <h1
            className={`text-[clamp(2.1rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-balance ${
              dark ? 'text-white' : 'text-[#111111]'
            }`}
          >
            {slide.suspense.setupLine}
          </h1>

          {slide.suspense.setupSubline && (
            <p
              className={`mt-4 text-[19px] leading-[1.4] max-w-[46ch] ${
                dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
              }`}
            >
              {slide.suspense.setupSubline}
            </p>
          )}

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ ...IMSG_SPRING, delay: 0.12 }}
            className="mt-10 flex flex-col items-center gap-3"
          >
            <TypingIndicatorBubble senderName={culpritGuess} dark={dark} />
            <button
              type="button"
              data-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                onRevealNow();
              }}
              className={`mt-2 text-[12px] font-medium px-3 py-1 rounded-full transition-colors cursor-pointer ${
                dark
                  ? 'text-[#AEAEB2] hover:bg-white/10 hover:text-white'
                  : 'text-[#636366] hover:bg-black/6 hover:text-black'
              }`}
            >
              Click or wait to reveal receipt
            </button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col justify-center px-6 md:px-14 lg:px-20 pt-22 pb-10 overflow-hidden">
      <div className="w-full max-w-[1160px] mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${slide.id}-${beat}`}
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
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
      return slide.receipts[0]?.senderName ? `${slide.receipts[0].senderName} is typing` : 'Incoming receipt';
    case 'room-killer-monologue':
      return 'Forensic thread';
    case 'link-spammer':
      return 'Incoming Instagram Reel';
    case 'three-am-demon':
      return '2:41 AM notification';
    case 'dirty-deleter':
      return 'Someone is unsending';
    default:
      return 'Incoming receipt';
  }
}

/** Shared slide title + subhead block — strictly NO eyebrow kicker above the heading */
function SlideHeading({
  headline,
  subhead,
  dark,
  align = 'left',
}: {
  headline: string;
  subhead?: string;
  dark: boolean;
  align?: 'left' | 'center';
}) {
  return (
    <div className={align === 'center' ? 'text-center mx-auto max-w-3xl' : 'max-w-3xl'}>
      <h1
        className={`text-[clamp(2rem,4.1vw,3.6rem)] font-bold leading-[1.04] tracking-[-0.03em] text-balance ${
          dark ? 'text-white' : 'text-[#111111]'
        }`}
      >
        {headline}
      </h1>
      {subhead && (
        <p
          className={`mt-2.5 text-[17px] md:text-[18px] leading-[1.4] ${
            dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
          }`}
        >
          {subhead}
        </p>
      )}
    </div>
  );
}

/** Verdict footer bubble styled as an outgoing blue iMessage response */
function VerdictBar({
  verdict,
  dark,
  status = 'Delivered',
  className = '',
}: {
  verdict: string;
  dark: boolean;
  status?: string;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...IMSG_SPRING, delay: 0.18 }}
      className={`flex flex-col items-end ${className}`}
    >
      <SimpleBubble side="right" dark={dark} tone="blue" className="max-w-[58ch] font-medium">
        {verdict}
      </SimpleBubble>
      <span
        className={`mt-1 px-2 text-[11px] font-medium imsg-tabular ${
          dark ? 'text-[#8E8E93]' : 'text-[#636366]'
        }`}
      >
        {status}
      </span>
    </motion.div>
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
    case 'opener':
      return (
        <div className="flex flex-col items-center text-center">
          {/* Overlapping iOS Group Chat Avatar Stack */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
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
                size={54}
                dark
                className="ring-[3px] ring-black"
              />
            ))}
          </motion.div>

          <h1 className="text-[clamp(2.8rem,6vw,5.4rem)] font-bold leading-[0.98] tracking-[-0.035em] text-white text-balance max-w-4xl">
            {slide.headline}
          </h1>

          <p className="mt-4 text-[20px] text-[#AEAEB2] font-medium">
            {slide.subhead || slide.seasonSubtitle}
          </p>

          {/* Giant crisp telemetry strip */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...IMSG_SPRING, delay: 0.12 }}
            className="mt-9 grid grid-cols-3 gap-6 md:gap-12 border-y border-white/12 py-5 px-4 w-full max-w-2xl"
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
              <div className="text-[13px] text-[#AEAEB2] mt-0.5">Defendants</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...IMSG_SPRING, delay: 0.22 }}
            className="mt-8 flex flex-col items-center"
          >
            <SimpleBubble side="right" dark tone="blue" className="max-w-xl text-[17px] font-medium">
              {slide.verdict}
            </SimpleBubble>
            <span className="mt-1.5 text-[11px] font-medium text-[#8E8E93] imsg-tabular">
              Read by {slide.castCount} · ~/Library/Messages/chat.db
            </span>
          </motion.div>
        </div>
      );

    /* =====================================================================
     * 2. MACRO CHAOS (Anchor 2 — Daylight Light)
     * =================================================================== */
    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <div className="flex flex-col gap-7">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={dark} />
            <div className="flex items-baseline gap-2 shrink-0">
              <span className="text-[clamp(3.2rem,5.8vw,5.2rem)] font-bold tracking-[-0.035em] leading-none text-[#007AFF] imsg-tabular">
                {slide.totalMessages.toLocaleString()}
              </span>
              <span className="text-[15px] font-semibold text-[#636366]">texts</span>
            </div>
          </div>

          {/* Apple Screen Time / Messages Monthly Telemetry Chart */}
          <div className="rounded-[20px] bg-[#F5F5F7] p-6 md:p-7">
            <div className="flex items-center justify-between mb-5">
              <span className="text-[14px] font-semibold text-[#111111]">
                2026 Monthly Message Volume
              </span>
              <span className="text-[13px] font-semibold text-[#FF3B30] imsg-tabular">
                Peak: {slide.busiestMonth} ({maxCount.toLocaleString()})
              </span>
            </div>

            <div className="grid grid-cols-12 gap-2 md:gap-3 items-end h-44">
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
                        duration: 0.55,
                        delay: i * 0.03,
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

            {/* Clean hairline telemetry row */}
            <div className="mt-6 pt-5 border-t border-black/8 grid grid-cols-3 gap-4">
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Peak Hour</div>
                <div className="text-[22px] font-bold text-[#111111] imsg-tabular mt-0.5">
                  {slide.peakHourLabel}
                </div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Most Unhinged Day</div>
                <div className="text-[22px] font-bold text-[#111111] mt-0.5">
                  {slide.peakDayOfWeek}s
                </div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#636366]">Longest Streak</div>
                <div className="text-[22px] font-bold text-[#007AFF] imsg-tabular mt-0.5">
                  {slide.longestStreakDays} days
                </div>
              </div>
            </div>
          </div>

          <VerdictBar verdict={slide.verdict} dark={dark} status="Read by everyone" />
        </div>
      );
    }

    /* =====================================================================
     * 3. THE INCIDENT (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'the-incident':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />

            <div className="flex items-baseline gap-5 pt-2 border-t border-white/12">
              <div>
                <div className="text-[44px] font-bold leading-none text-[#FF453A] imsg-tabular tracking-[-0.03em]">
                  {slide.spikeMultiplier.toFixed(1)}×
                </div>
                <div className="text-[13px] text-[#AEAEB2] mt-1">Above daily baseline</div>
              </div>
              <div>
                <div className="text-[44px] font-bold leading-none text-white imsg-tabular tracking-[-0.03em]">
                  {slide.messageCount}
                </div>
                <div className="text-[13px] text-[#AEAEB2] mt-1">{slide.dateLabel}</div>
              </div>
            </div>

            <p className="text-[15.5px] leading-[1.5] text-[#D1D1D6]">{slide.summary}</p>
          </div>

          {/* macOS Messages Forensic Thread Column */}
          <div className="lg:col-span-7 rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col gap-5">
            <TimestampDivider label={slide.dateLabel} sublabel={slide.episodeTitle} dark />

            <div className="flex flex-col gap-5">
              {slide.receipts.slice(0, 3).map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ ...IMSG_SPRING, delay: idx * 0.12 }}
                >
                  <MessageBubble
                    receipt={r}
                    side={idx % 2 === 1 ? 'right' : 'left'}
                    dark
                    className="max-w-[88%]"
                    statusText={idx === slide.receipts.length - 1 ? 'Delivered · Evidence logged' : undefined}
                  />
                </motion.div>
              ))}
            </div>

            <div className="pt-3 border-t border-white/10 text-[14px] text-[#AEAEB2] leading-[1.45]">
              {slide.verdict}
            </div>
          </div>
        </div>
      );

    /* =====================================================================
     * 4. AGED LIKE MILK (Dynamic — Daylight Light)
     * =================================================================== */
    case 'aged-like-milk':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="flex flex-col gap-5">
            {slide.pairs.slice(0, 2).map((pair, pIdx) => (
              <motion.div
                key={pair.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: pIdx * 0.12 }}
                className="rounded-[20px] bg-[#F5F5F7] p-5"
              >
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[13px] font-bold tracking-tight text-[#111111]">
                    {pair.label}
                  </span>
                  <span className="rounded-full bg-[#FF3B30] text-white px-2.5 py-0.5 text-[12px] font-semibold imsg-tabular">
                    {pair.daysApart} {pair.daysApart === 1 ? 'day' : 'days'} later
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
                  <div className="md:col-span-5">
                    <MessageBubble receipt={pair.before} side="left" dark={false} compact />
                  </div>
                  <div className="md:col-span-1 flex justify-center">
                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#007AFF] shadow-sm">
                      <ArrowRight size={16} strokeWidth={2.5} />
                    </div>
                  </div>
                  <div className="md:col-span-5">
                    <MessageBubble receipt={pair.after} side="right" dark={false} compact />
                  </div>
                </div>

                <p className="mt-3 text-[13.5px] font-medium text-[#525257]">{pair.burn}</p>
              </motion.div>
            ))}
          </div>

          <VerdictBar verdict={slide.verdict} dark={false} status="Archived in chat.db" />
        </div>
      );

    /* =====================================================================
     * 5. DELUSION INDEX (Dynamic — Daylight Light)
     * =================================================================== */
    case 'delusion-index':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />
            <div className="flex items-baseline gap-6 pt-3 border-t border-black/10">
              <div>
                <div className="text-[52px] font-bold leading-none text-[#111111] imsg-tabular tracking-[-0.03em]">
                  {slide.plannedCount}
                </div>
                <div className="text-[13px] text-[#636366] mt-1">Plans proposed</div>
              </div>
              <div>
                <div className="text-[52px] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.03em]">
                  {slide.executedCount}
                </div>
                <div className="text-[13px] text-[#636366] mt-1">Actually booked</div>
              </div>
            </div>
            <VerdictBar verdict={slide.verdict} dark={false} className="items-start" />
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
                  <div className="pl-9">
                    <MessageBubble receipt={item.receipt} side="left" dark={false} compact />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 6. ROOM KILLER VS MONOLOGUE (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'room-killer-monologue':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Daytime Room Killer */}
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={IMSG_SPRING}
              className="rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ContactAvatar
                      name={slide.roomKiller.name}
                      accentHue={getNameHue(slide.roomKiller.name)}
                      size={44}
                      dark
                    />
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
                      side="left"
                      dark
                      statusText="Read by 5 · Replied by 0"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-[12.5px] font-semibold text-[#FF6961] imsg-tabular">
                <VolumeX size={14} />
                <span>6+ HOURS OF DAYTIME SILENCE FOLLOWED</span>
              </div>
            </motion.div>

            {/* Right: Unbroken Solo Monologue */}
            <motion.div
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.1 }}
              className="rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <ContactAvatar
                      name={slide.monologue.name}
                      accentHue={getNameHue(slide.monologue.name)}
                      size={44}
                      dark
                    />
                    <div>
                      <div className="text-[20px] font-bold text-white">
                        {slide.monologue.name}
                      </div>
                      <div className="text-[13px] text-[#AEAEB2]">Longest Solo Podcast</div>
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
                      side="right"
                      dark
                      compact
                      showSender={i === 0}
                    />
                  ))}
                  {slide.monologue.consecutiveCount > 2 && (
                    <div className="self-end text-[12px] font-semibold text-[#0A84FF] imsg-tabular px-2">
                      + {slide.monologue.consecutiveCount - 2} more unbroken messages with 0 replies
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 text-[13.5px] text-[#D1D1D6]">
                {slide.verdict}
              </div>
            </motion.div>
          </div>
        </div>
      );

    /* =====================================================================
     * 7. TAPBACK POLITICS (Dynamic — Daylight Light)
     * =================================================================== */
    case 'tapback-politics':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Certified Comedian */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={IMSG_SPRING}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="laugh" countText="Certified Comedian" />
              <div>
                <div className="text-[28px] font-bold text-[#111111] tracking-[-0.02em]">
                  {slide.comedian.name}
                </div>
                <div className="text-[38px] font-bold text-[#007AFF] imsg-tabular leading-tight mt-1">
                  {slide.comedian.laughsPer100.toFixed(1)}
                </div>
                <div className="text-[13.5px] text-[#525257] imsg-tabular">
                  Laughs per 100 messages ({slide.comedian.totalLaughs.toLocaleString()} total)
                </div>
              </div>
            </motion.div>

            {/* Screaming Into the Void */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.08 }}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="question" countText="Screaming Into the Void" />
              <div>
                <div className="text-[28px] font-bold text-[#111111] tracking-[-0.02em]">
                  {slide.voidScreamer.name}
                </div>
                <div className="text-[38px] font-bold text-[#FF3B30] imsg-tabular leading-tight mt-1">
                  {slide.voidScreamer.reactionRatePct.toFixed(1)}%
                </div>
                <div className="text-[13.5px] text-[#525257] imsg-tabular">
                  Reaction rate across {slide.voidScreamer.totalSent.toLocaleString()} texts
                </div>
              </div>
            </motion.div>

            {/* Most Lopsided Pair */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...IMSG_SPRING, delay: 0.16 }}
              className="rounded-[20px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4"
            >
              <CourtroomTapbackBadge type="love" countText="Unrequited Tapbacks" />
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
              <div className="inline-flex items-center gap-2.5 rounded-full bg-[#F5F5F7] px-4 py-2 text-[13.5px] font-semibold text-[#111111]">
                <span className="w-6 h-6 rounded-full bg-[#636366] text-white flex items-center justify-center">
                  <TapbackGlyph type="dislike" size={12} />
                </span>
                <span>
                  Secret Hater: {slide.secretHater.name} ({slide.secretHater.dislikesAndQuestions}{' '}
                  Dislikes &amp; Questions)
                </span>
              </div>
            )}
            <VerdictBar verdict={slide.verdict} dark={false} className="md:ml-auto" />
          </div>
        </div>
      );

    /* =====================================================================
     * 8. SECRET 1-ON-1 (Dynamic — Daylight Light)
     * =================================================================== */
    case 'secret-one-on-one':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />
            <div className="flex items-center gap-3">
              <ContactAvatar name={slide.memberA} accentHue={getNameHue(slide.memberA)} size={48} />
              <span className="text-[18px] font-bold text-[#636366]">⇄</span>
              <ContactAvatar name={slide.memberB} accentHue={getNameHue(slide.memberB)} size={48} />
              <div className="ml-2">
                <div className="text-[18px] font-bold text-[#111111]">
                  {slide.memberA} &amp; {slide.memberB}
                </div>
                <div className="text-[13px] text-[#636366] imsg-tabular">
                  {slide.pairSharePct.toFixed(1)}% of all replies · {slide.longestRally}-msg rally
                </div>
              </div>
            </div>
            <VerdictBar verdict={slide.verdict} dark={false} className="items-start" />
          </div>

          <div className="lg:col-span-7 rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col gap-4">
            <TimestampDivider label="Everyone else muted this conversation" dark={false} />
            {slide.receipts.slice(0, 4).map((r) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side={r.senderName === slide.memberB ? 'right' : 'left'}
                dark={false}
                compact
                className="max-w-[85%]"
              />
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 9. ZERO CONTEXT HALL OF FAME (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'zero-context':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {slide.receipts.slice(0, 4).map((r, idx) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.08 }}
                className="rounded-[20px] bg-[#1C1C1E] p-5 flex flex-col justify-between gap-3"
              >
                <MessageBubble receipt={r} side={idx % 2 === 1 ? 'right' : 'left'} dark compact />
                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="font-semibold text-[#0A84FF]">{r.exhibitLabel}</span>
                  <span className="text-[#AEAEB2] text-right">{r.forensicNote}</span>
                </div>
              </motion.div>
            ))}
          </div>
          <VerdictBar verdict={slide.verdict} dark />
        </div>
      );

    /* =====================================================================
     * 10. TOP PHOTOS (Dynamic — Daylight Light)
     * =================================================================== */
    case 'top-photos':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div
            className={`grid grid-cols-1 ${
              slide.photos.length === 1
                ? 'max-w-lg mx-auto'
                : slide.photos.length === 2
                  ? 'md:grid-cols-2 gap-8'
                  : 'md:grid-cols-3 gap-6'
            }`}
          >
            {slide.photos.slice(0, 3).map((photo, idx) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.1 }}
              >
                <PhotoMediaBubble
                  photo={photo}
                  dark={false}
                  imageHeightClass={slide.photos.length >= 3 ? 'h-48' : 'h-60'}
                />
              </motion.div>
            ))}
          </div>

          <VerdictBar verdict={slide.verdict} dark={false} status="Saved from Attachments" />
        </div>
      );

    /* =====================================================================
     * 11. CHAT ERAS (Dynamic — Daylight Light)
     * =================================================================== */
    case 'chat-eras':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="rounded-[22px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.eras.slice(0, 4).map((era, idx) => (
              <motion.div
                key={era.range}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...IMSG_SPRING, delay: idx * 0.07 }}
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
                  <SimpleBubble
                    side={idx % 2 === 0 ? 'left' : 'right'}
                    tone={idx % 2 === 0 ? 'gray' : 'blue'}
                    dark={false}
                    className="py-2 px-3.5 text-[13.5px] font-medium"
                  >
                    {era.catchphrase}
                  </SimpleBubble>
                </div>
              </motion.div>
            ))}
          </div>

          <VerdictBar verdict={slide.verdict} dark={false} />
        </div>
      );

    /* =====================================================================
     * 12. RUNNING GAGS (Dynamic — Daylight Light)
     * =================================================================== */
    case 'running-gags':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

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
                      Top offender: {gag.topOffender} ({gag.sharePct}%)
                    </span>
                    <span className="rounded-full bg-[#007AFF] text-white px-3 py-1 text-[13px] font-bold imsg-tabular">
                      {gag.count}×
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <VerdictBar verdict={slide.verdict} dark={false} />
        </div>
      );

    /* =====================================================================
     * 13. 3 AM DEMON (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'three-am-demon':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />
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
            <VerdictBar verdict={slide.verdict} dark className="items-start" />
          </div>

          <div className="lg:col-span-7 rounded-[22px] bg-[#1C1C1E] p-6 flex flex-col gap-5">
            <TimestampDivider label={`Do Not Disturb Active · ${slide.peakLateHour}`} dark />
            {slide.receipts.slice(0, 3).map((r, i) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side={i % 2 === 1 ? 'right' : 'left'}
                dark
                statusText="Delivered Quietly"
              />
            ))}
          </div>
        </div>
      );

    /* =====================================================================
     * 14. LINK SPAMMER (Dynamic — Daylight Light)
     * =================================================================== */
    case 'link-spammer':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

            <div className="flex items-baseline gap-6 pt-2">
              <div>
                <div className="text-[clamp(3.2rem,5.4vw,4.8rem)] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.035em]">
                  {slide.ignoreRatePct.toFixed(1)}%
                </div>
                <div className="text-[13.5px] font-semibold text-[#525257] mt-1">
                  Ignored on arrival
                </div>
              </div>
              <div>
                <div className="text-[clamp(2.2rem,3.6vw,3.2rem)] font-bold leading-none text-[#111111] imsg-tabular tracking-[-0.03em]">
                  {slide.ignoredCount} / {slide.totalSent}
                </div>
                <div className="text-[13.5px] text-[#636366] mt-1">
                  {slide.culpritName}’s {slide.platformLabel}
                </div>
              </div>
            </div>

            {slide.receipt && (
              <div className="mt-1">
                <MessageBubble receipt={slide.receipt} side="left" dark={false} />
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="rounded-[22px] bg-[#F5F5F7] p-5 flex flex-col gap-3.5">
              <TimestampDivider label={`Sent by ${slide.culpritName}`} dark={false} />
              {slide.domainBreakdown.slice(0, 3).map((d) => (
                <LinkPreviewBubble
                  key={d.domain}
                  domain={d.domain}
                  title={`Shared ${slide.platformLabel} link`}
                  countLabel={`${d.count} links`}
                  status="Delivered · Zero replies within 15m"
                  dark={false}
                />
              ))}
            </div>
            <VerdictBar verdict={slide.verdict} dark={false} status="Left on Delivered" />
          </div>
        </div>
      );

    /* =====================================================================
     * 15. DIRTY DELETER (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'dirty-deleter': {
      const maxRetracted = Math.max(1, ...slide.leaderboard.map((l) => l.retracted));
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Stacked Unsent Dashed Ghost Bubbles */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />

            <div className="rounded-[22px] bg-[#1C1C1E] p-5 flex flex-col gap-3">
              <TimestampDivider label="Today · 2:41 AM" dark className="mb-1" />
              {[0, 1, 2, 3].map((n) => (
                <motion.div
                  key={n}
                  initial={{ opacity: 0, x: n % 2 === 0 ? -12 : 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...IMSG_SPRING, delay: n * 0.08 }}
                >
                  <UnsentBubble
                    senderName={slide.cowardName}
                    align={n % 2 === 1 ? 'right' : 'left'}
                    dark
                    timestamp={
                      n === 3
                        ? `${slide.retractedCount} messages retracted by ${slide.cowardName} in 2026`
                        : undefined
                    }
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right: Cowardice Leaderboard */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="rounded-[22px] bg-[#1C1C1E] p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[15px] font-bold text-white">Cowardice Leaderboard</span>
                <span className="text-[12.5px] font-semibold text-[#AEAEB2] imsg-tabular">
                  {slide.totalRetracted} unsent · {slide.editedCount} top edits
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

            <VerdictBar verdict={slide.verdict} dark status="Logged by date_retracted" />
          </div>
        </div>
      );
    }

    /* =====================================================================
     * 16. ONE-WORD MERCHANT VS ESSAY WRITER (Dynamic — Daylight Light)
     * =================================================================== */
    case 'one-word-merchant':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-bold text-[#111111]">{slide.merchantName}</span>
                <span className="text-[28px] font-bold text-[#007AFF] imsg-tabular">
                  {slide.oneWordPct.toFixed(1)}%
                </span>
              </div>
              <div className="text-[13px] text-[#636366] -mt-2">
                Messages with 2 words or fewer
              </div>
              <div className="flex flex-wrap gap-2.5 mt-2">
                {slide.topWords.slice(0, 5).map((w) => (
                  <SimpleBubble
                    key={w.word}
                    side="left"
                    tone="gray"
                    dark={false}
                    className="py-2 px-3.5 text-[15px] font-semibold"
                  >
                    {w.word}{' '}
                    <span className="text-[12px] text-[#636366] imsg-tabular ml-1">
                      ×{w.count}
                    </span>
                  </SimpleBubble>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-bold text-[#111111]">
                  {slide.essayWriterName}
                </span>
                <span className="text-[28px] font-bold text-[#111111] imsg-tabular">
                  {slide.avgWordsPerMsg.toFixed(1)}
                </span>
              </div>
              <div className="text-[13px] text-[#636366] -mt-2">Average words per message</div>
              <SimpleBubble side="right" tone="blue" dark={false} className="text-[15px]">
                {slide.verdict}
              </SimpleBubble>
            </div>
          </div>
        </div>
      );

    /* =====================================================================
     * 17. YAP VS GHOST (Dynamic — Daylight Light)
     * =================================================================== */
    case 'yap-vs-ghost':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[22px] bg-[#F5F5F7] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <ContactAvatar
                  name={slide.yapKing.name}
                  accentHue={getNameHue(slide.yapKing.name)}
                  size={48}
                />
                <div>
                  <div className="text-[22px] font-bold text-[#111111]">{slide.yapKing.name}</div>
                  <div className="text-[13px] text-[#636366]">Top Volume Contributor</div>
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
                  <ContactAvatar
                    name={slide.ghost.name}
                    accentHue={getNameHue(slide.ghost.name)}
                    size={48}
                  />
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
                label={`${slide.ghost.silentDays} days of uninterrupted silence`}
                dark={false}
              />

              {slide.ghost.comebackReceipt && (
                <MessageBubble receipt={slide.ghost.comebackReceipt} side="left" dark={false} compact />
              )}
            </div>
          </div>

          <VerdictBar verdict={slide.verdict} dark={false} />
        </div>
      );

    /* =====================================================================
     * 18. LEFT ON CRICKETS (Dynamic — Midnight Dark)
     * =================================================================== */
    case 'left-on-crickets':
      return (
        <div className="flex flex-col gap-6">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {slide.receipts.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-[20px] bg-[#1C1C1E] p-5 flex flex-col justify-between gap-3"
              >
                <MessageBubble
                  receipt={r}
                  side="right"
                  dark
                  compact
                  statusText={`Read · Ignored for ${r.silenceDuration}`}
                />
                <div className="flex items-center gap-1.5 text-[12.5px] text-[#AEAEB2]">
                  <Clock size={13} />
                  <span>{r.note}</span>
                </div>
              </div>
            ))}
          </div>
          <VerdictBar verdict={slide.verdict} dark />
        </div>
      );

    /* =====================================================================
     * 19. UNIFIED CAST MUGSHOT GRID (Anchor 3 — Daylight Light iOS Group Info)
     * =================================================================== */
    case 'cast-grid':
      return (
        <div className="flex flex-col gap-5">
          <SlideHeading headline={slide.headline} subhead={slide.subhead} dark={false} />

          {/* Authentic iOS Group Info Contact Sheet */}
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

          <VerdictBar verdict={slide.verdict} dark={false} status="Tap any contact for 9:16 Roast Card" />
        </div>
      );

    /* =====================================================================
     * 20. FINAL DIAGNOSIS & SEASON POSTER (Anchor 4 — Midnight Dark)
     * =================================================================== */
    case 'diagnosis':
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <h1 className="text-[clamp(2.4rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em] text-white text-balance">
              {slide.headline}
            </h1>
            <p className="text-[19px] font-semibold text-[#0A84FF]">{slide.diagnosisTitle}</p>

            {/* Leak Survival Meter */}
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
                <span>2027 Forecast logged</span>
              </div>
            </div>

            {/* Poster Telemetry Strip */}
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
                <div className="text-[22px] font-bold text-white mt-1">{slide.mvp.name}</div>
                <p className="text-[13.5px] text-[#D1D1D6] mt-1 leading-[1.4]">{slide.mvp.reason}</p>
              </div>

              <div className="py-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#FF453A]">BIGGEST MENACE</span>
                  <Sparkles size={14} className="text-[#FF453A]" />
                </div>
                <div className="text-[22px] font-bold text-white mt-1">
                  {slide.biggestMenace.name}
                </div>
                <p className="text-[13.5px] text-[#D1D1D6] mt-1 leading-[1.4]">
                  {slide.biggestMenace.reason}
                </p>
              </div>

              <div className="pt-4">
                <div className="text-[12px] font-semibold text-[#0A84FF]">2027 PREDICTION</div>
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
              <span>Open 9:16 Export Gallery &amp; Forensics</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
  }
}
