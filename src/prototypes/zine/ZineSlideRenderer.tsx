import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  FileWarning,
  Flame,
  Link2,
  MessageSquareOff,
  Radio,
  ShieldAlert,
  Trash2,
  UserX,
} from 'lucide-react';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { getSlideStamp, getSlideStock, type PaperStock } from './zineTheme';
import {
  HighlightMark,
  MaskingTape,
  PaperClipping,
  PolaroidFrame,
  ReceiptSlip,
  RegistrationMarks,
  RubberStamp,
} from './ZinePrimitives';

interface Props {
  slide: WrappedSlide;
  chatName: string;
  isRevealedSlam: boolean;
  onSelectMember: (member: CastMember) => void;
}

const SLAM_TRANSITION = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 26,
  mass: 0.85,
};

const SLIDE_ENTER = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] as const },
};

function SlideHeader({
  slide,
  stock,
  stampSlam,
}: {
  slide: WrappedSlide;
  stock: PaperStock;
  stampSlam: boolean;
}) {
  const stamp = getSlideStamp(slide.kind);
  return (
    <div
      className="flex flex-wrap items-end justify-between gap-4 border-b-2 pb-3"
      style={{ borderColor: stock.rule }}
    >
      <div className="min-w-0 max-w-4xl">
        <h1
          className="font-zine-display text-3xl uppercase leading-[0.95] sm:text-5xl lg:text-[3.5rem]"
          style={{ color: stock.ink }}
        >
          {slide.headline}
        </h1>
        {slide.subhead && (
          <p
            className="mt-1.5 font-zine-forensic text-xs font-bold tracking-wide sm:text-sm"
            style={{ color: stock.secondaryInk }}
          >
            {slide.subhead}
          </p>
        )}
      </div>
      <div className="shrink-0 pb-1">
        <RubberStamp
          label={stamp}
          color={stock.stampInk}
          rotate={-5}
          size="md"
          slam={stampSlam}
        />
      </div>
    </div>
  );
}

function VerdictStrip({ verdict, stock }: { verdict: string; stock: PaperStock }) {
  return (
    <div
      className="mt-auto flex items-center justify-between gap-4 border-t-2 pt-3"
      style={{ borderColor: stock.rule }}
    >
      <p
        className="max-w-4xl font-zine-typewriter text-sm leading-snug sm:text-[15px]"
        style={{ color: stock.ink }}
      >
        {verdict}
      </p>
      <span
        className="hidden shrink-0 font-zine-forensic text-[11px] font-bold uppercase tracking-widest md:inline"
        style={{ color: stock.secondaryInk }}
      >
        {stock.name}
      </span>
    </div>
  );
}

export default function ZineSlideRenderer({
  slide,
  chatName,
  isRevealedSlam,
  onSelectMember,
}: Props) {
  const stock = getSlideStock(slide.kind);

  return (
    <motion.div
      key={slide.id}
      initial={isRevealedSlam ? { scale: 1.03, opacity: 0.7 } : SLIDE_ENTER.initial}
      animate={isRevealedSlam ? { scale: 1, opacity: 1 } : SLIDE_ENTER.animate}
      transition={isRevealedSlam ? SLAM_TRANSITION : SLIDE_ENTER.transition}
      className="relative flex h-full w-full flex-col overflow-hidden zine-stock-vignette"
      style={{ backgroundColor: stock.bg, color: stock.ink }}
    >
      <RegistrationMarks color={stock.rule} />

      {/* Main Spread Container (leaves clearance for top progress/nav bar) */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1260px] flex-col px-6 pb-6 pt-[5.75rem] sm:px-10 md:px-14">
        {slide.kind === 'opener' ? (
          <OpenerSpread slide={slide} stock={stock} />
        ) : (
          <>
            <SlideHeader slide={slide} stock={stock} stampSlam={isRevealedSlam} />
            <div className="my-3 flex min-h-0 flex-1 flex-col justify-center overflow-y-auto zine-scroll px-2 py-4">
              <SlideBody
                slide={slide}
                stock={stock}
                chatName={chatName}
                isRevealedSlam={isRevealedSlam}
                onSelectMember={onSelectMember}
              />
            </div>
            <VerdictStrip verdict={slide.verdict} stock={stock} />
          </>
        )}
      </div>
    </motion.div>
  );
}

function OpenerSpread({
  slide,
  stock,
}: {
  slide: Extract<WrappedSlide, { kind: 'opener' }>;
  stock: PaperStock;
}) {
  return (
    <div className="flex h-full flex-col justify-between py-2">
      {/* Classic Tabloid Masthead Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-y-[3px] py-2 font-zine-forensic text-xs font-bold uppercase tracking-[0.18em]"
        style={{ borderColor: stock.rule, color: stock.secondaryInk }}
      >
        <span>VOL. 2026 // SPECIAL FORENSIC EDITION</span>
        <span>~/LIBRARY/MESSAGES/CHAT.DB</span>
        <span>UNREDACTED ISSUE</span>
      </div>

      {/* Center Hero Tabloid Cover */}
      <div className="my-auto grid grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h1
            className="font-zine-display text-6xl uppercase leading-[0.88] sm:text-7xl lg:text-[5.75rem]"
            style={{ color: stock.ink }}
          >
            {slide.headline}
          </h1>
          <p
            className="mt-4 max-w-2xl font-zine-typewriter text-lg leading-snug sm:text-xl"
            style={{ color: stock.secondaryInk }}
          >
            {slide.seasonSubtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <RubberStamp label="CASE OPENED" color={stock.stampInk} rotate={-4} size="lg" slam />
            <span className="font-zine-forensic text-xs font-bold uppercase tracking-widest">
              {slide.subhead}
            </span>
          </div>
        </div>

        {/* Right Taped Issue Dossier Card */}
        <div className="lg:col-span-4">
          <PaperClipping stock={stock} tilt={1.8} tape="top-center" className="p-6">
            <div className="border-b-2 border-[#1A1714] pb-2 font-zine-forensic text-xs font-bold uppercase tracking-widest">
              EXHIBIT SUMMARY
            </div>
            <div className="mt-4 space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#1A1714]/25 pb-2">
                <span className="font-zine-forensic text-xs uppercase text-[#534B41]">
                  Total Texts
                </span>
                <span className="font-zine-display text-4xl">
                  {slide.totalMessages.toLocaleString()}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#1A1714]/25 pb-2">
                <span className="font-zine-forensic text-xs uppercase text-[#534B41]">
                  Suspects On File
                </span>
                <span className="font-zine-display text-4xl">{slide.castCount}</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-zine-forensic text-xs uppercase text-[#534B41]">
                  Active Days
                </span>
                <span className="font-zine-display text-4xl">{slide.activeDays}</span>
              </div>
            </div>
          </PaperClipping>
        </div>
      </div>

      {/* Bottom Lead Verdict */}
      <div
        className="border-t-[3px] pt-3 font-zine-typewriter text-base sm:text-lg"
        style={{ borderColor: stock.rule }}
      >
        <HighlightMark>{slide.verdict}</HighlightMark>
      </div>
    </div>
  );
}

function SlideBody({
  slide,
  stock,
  isRevealedSlam,
  onSelectMember,
}: {
  slide: Exclude<WrappedSlide, { kind: 'opener' }>;
  stock: PaperStock;
  chatName: string;
  isRevealedSlam: boolean;
  onSelectMember: (member: CastMember) => void;
}) {
  switch (slide.kind) {
    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Monthly Risograph Chart */}
          <div className="lg:col-span-8">
            <PaperClipping stock={stock} tilt={-0.6} tape="top-left" className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#1A1714]/25 pb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider">
                <span>MONTHLY OUTPUT — 2026</span>
                <span>PEAK MONTH: {slide.busiestMonth.toUpperCase()}</span>
              </div>
              <div className="grid h-52 grid-cols-12 items-end gap-2 pt-4">
                {slide.monthlyCounts.map((m) => {
                  const pct = Math.max(8, Math.round((m.count / maxCount) * 100));
                  const isPeak = slide.busiestMonth
                    .toLowerCase()
                    .startsWith(m.month.toLowerCase());
                  return (
                    <div
                      key={m.month}
                      className="flex h-full flex-col items-center justify-end gap-1.5"
                    >
                      <span className="font-zine-forensic text-[10px] font-bold">
                        {m.count >= 1000 ? `${(m.count / 1000).toFixed(1)}k` : m.count}
                      </span>
                      <div
                        className="w-full border border-[#1A1714] transition-all"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: isPeak ? '#C4281C' : '#1745A8',
                        }}
                      />
                      <span className="font-zine-forensic text-[10px] font-bold uppercase">
                        {m.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </PaperClipping>
          </div>

          {/* Right Side Forensic Callouts */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <PaperClipping stock={stock} tilt={1.4} tape="top-right" className="p-4">
              <div className="flex items-center gap-2 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
                <Clock className="h-4 w-4" />
                <span>Peak Activity Window</span>
              </div>
              <div className="mt-1 font-zine-display text-4xl uppercase">
                {slide.peakDayOfWeek}s · {slide.peakHourLabel}
              </div>
            </PaperClipping>

            <PaperClipping stock={stock} tilt={-1.1} tape="none" className="p-4">
              <div className="flex items-center gap-2 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
                <Flame className="h-4 w-4" />
                <span>Longest Unbroken Streak</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-zine-display text-5xl">{slide.longestStreakDays}</span>
                <span className="font-zine-forensic text-sm font-bold uppercase">
                  Consecutive Days
                </span>
              </div>
            </PaperClipping>
          </div>
        </div>
      );
    }

    case 'the-incident': {
      return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Tabloid Breakdown */}
          <div className="space-y-4 lg:col-span-5">
            <PaperClipping stock={stock} tilt={-1.2} tape="top-left" className="p-5">
              <div className="flex items-center justify-between border-b-2 border-[#1A1714] pb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider">
                <span>{slide.dateLabel}</span>
                <span>{slide.messageCount} MESSAGES</span>
              </div>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-zine-display text-6xl text-[#C4281C]">
                  {slide.spikeMultiplier.toFixed(1)}×
                </span>
                <span className="font-zine-forensic text-xs font-bold uppercase leading-tight">
                  ABOVE NORMAL DAILY BASELINE
                </span>
              </div>
              <p className="mt-3 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                {slide.episodeTitle}
              </p>
              <p className="mt-2 font-zine-body text-sm leading-relaxed text-[#1A1714]">
                {slide.summary}
              </p>
            </PaperClipping>
          </div>

          {/* Right Taped Verbatim Receipts */}
          <div className="space-y-4 lg:col-span-7">
            {slide.receipts.slice(0, 3).map((r, idx) => (
              <motion.div
                key={r.id}
                initial={isRevealedSlam ? { y: -24, opacity: 0, rotate: idx % 2 === 0 ? -4 : 3 } : false}
                animate={{ y: 0, opacity: 1, rotate: idx % 2 === 0 ? -0.9 : 0.9 }}
                transition={{ ...SLAM_TRANSITION, delay: idx * 0.08 }}
              >
                <ReceiptSlip
                  receipt={r}
                  stock={stock}
                  highlight={idx === 0}
                  tape={idx % 2 === 0 ? 'top-center' : 'top-right'}
                  stampText={idx === 0 ? 'EXHIBIT 01' : `EXHIBIT 0${idx + 1}`}
                />
              </motion.div>
            ))}
          </div>
        </div>
      );
    }

    case 'aged-like-milk': {
      return (
        <div className="space-y-6">
          {slide.pairs.slice(0, 2).map((pair, pIdx) => (
            <div key={pair.id} className="relative">
              {/* Pair Label + Burn (generous bottom gap so tape never overlaps text) */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="bg-[#1B1610] px-2.5 py-0.5 font-zine-forensic text-xs font-bold uppercase tracking-widest text-[#FAF4E6]">
                  {pair.label}
                </span>
                <span className="font-zine-typewriter text-sm font-bold text-[#B82117]">
                  {pair.burn}
                </span>
              </div>

              {/* Two Clippings Connected by Crisp Geometric Red Evidence Line */}
              <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-11">
                <div className="md:col-span-5">
                  <ReceiptSlip
                    receipt={pair.before}
                    stock={stock}
                    tilt={pIdx % 2 === 0 ? -0.8 : 0.6}
                    tape="top-center"
                    compact
                    stampText="UNDER OATH"
                  />
                </div>

                {/* Geometric Red Evidence Connector */}
                <div className="flex flex-col items-center justify-center md:col-span-1">
                  <div className="relative flex w-full items-center justify-center py-1">
                    <div className="hidden h-[2.5px] w-full bg-[#B82117] md:block" />
                    <span className="z-10 whitespace-nowrap border-2 border-[#B82117] bg-[#FBF5E6] px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase text-[#B82117]">
                      {pair.daysApart}d
                    </span>
                  </div>
                </div>

                <div className="md:col-span-5">
                  <ReceiptSlip
                    receipt={pair.after}
                    stock={stock}
                    highlight
                    highlightTone="yellow"
                    tilt={pIdx % 2 === 0 ? 0.9 : -0.7}
                    tape="top-center"
                    compact
                    stampText={`${pair.daysApart} DAYS LATER`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'room-killer-monologue': {
      return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Daytime Room Killer */}
          <div className="flex flex-col gap-4 border-2 border-[#F5EFE0]/30 bg-[#23211D] p-5 zine-paper-shadow">
            <div className="flex items-start justify-between gap-3 border-b border-[#F5EFE0]/25 pb-3">
              <div>
                <div className="flex items-center gap-2 font-zine-forensic text-xs font-bold uppercase text-[#F7E83A]">
                  <MessageSquareOff className="h-4 w-4" />
                  <span>Daytime Room Killer</span>
                </div>
                <div className="mt-1 font-zine-display text-4xl uppercase text-[#F5EFE0]">
                  {slide.roomKiller.name}
                </div>
              </div>
              <div className="text-right">
                <div className="font-zine-display text-5xl text-[#F7E83A]">
                  {slide.roomKiller.killCount}
                </div>
                <div className="font-zine-forensic text-[11px] uppercase text-[#CFC6B2]">
                  {slide.roomKiller.killRatePct}% kill rate
                </div>
              </div>
            </div>
            {slide.roomKiller.receipt && (
              <ReceiptSlip
                receipt={slide.roomKiller.receipt}
                stock={stock}
                highlight
                tape="top-center"
                stampText="6+ HRS SILENCE"
              />
            )}
          </div>

          {/* Right: Unbroken Solo Monologue */}
          <div className="flex flex-col gap-4 border-2 border-[#F5EFE0]/30 bg-[#23211D] p-5 zine-paper-shadow">
            <div className="flex items-start justify-between gap-3 border-b border-[#F5EFE0]/25 pb-3">
              <div>
                <div className="flex items-center gap-2 font-zine-forensic text-xs font-bold uppercase text-[#F7E83A]">
                  <Radio className="h-4 w-4" />
                  <span>Unbroken Solo Podcast</span>
                </div>
                <div className="mt-1 font-zine-display text-4xl uppercase text-[#F5EFE0]">
                  {slide.monologue.name}
                </div>
              </div>
              <div className="text-right">
                <div className="font-zine-display text-5xl text-[#F7E83A]">
                  {slide.monologue.consecutiveCount}
                </div>
                <div className="font-zine-forensic text-[11px] uppercase text-[#CFC6B2]">
                  texts in {slide.monologue.durationMins} mins
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {slide.monologue.receipts.slice(0, 2).map((r, i) => (
                <ReceiptSlip
                  key={r.id}
                  receipt={r}
                  stock={stock}
                  compact
                  highlight={i === 1}
                  tape={i === 0 ? 'top-left' : 'none'}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'link-spammer': {
      const maxDom = Math.max(1, ...slide.domainBreakdown.map((d) => d.count));
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <PaperClipping stock={stock} tilt={-1} tape="top-left" className="p-6">
              <div className="flex items-center justify-between border-b-2 border-[#1A1714] pb-2 font-zine-forensic text-xs font-bold uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="h-4 w-4" />
                  {slide.culpritName} // {slide.platformLabel}
                </span>
                <span>
                  {slide.ignoredCount} / {slide.totalSent} IGNORED
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-4">
                <span className="font-zine-display text-7xl text-[#C4281C]">
                  {slide.ignoreRatePct.toFixed(1)}%
                </span>
                <span className="font-zine-forensic text-xs font-bold uppercase leading-snug text-[#4A433A]">
                  DIED ON ARRIVAL WITH ZERO TAPBACKS OR REPLIES
                </span>
              </div>

              {/* Domain Breakdown */}
              <div className="mt-5 space-y-2.5 border-t border-[#1A1714]/25 pt-4">
                {slide.domainBreakdown.map((d) => (
                  <div key={d.domain} className="space-y-1">
                    <div className="flex justify-between font-zine-forensic text-xs font-bold">
                      <span>{d.domain}</span>
                      <span>{d.count} links</span>
                    </div>
                    <div className="h-3 w-full border border-[#1A1714] bg-[#F2E9D8]">
                      <div
                        className="h-full bg-[#1745A8]"
                        style={{ width: `${Math.round((d.count / maxDom) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </PaperClipping>
          </div>

          <div className="lg:col-span-6">
            {slide.receipt ? (
              <ReceiptSlip
                receipt={slide.receipt}
                stock={stock}
                highlight
                tilt={1.3}
                tape="top-right"
                stampText="ZERO CLICKED"
              />
            ) : (
              <PaperClipping stock={stock} tilt={1.2} className="p-6">
                <p className="font-zine-typewriter text-lg">{slide.verdict}</p>
              </PaperClipping>
            )}
          </div>
        </div>
      );
    }

    case 'dirty-deleter': {
      const maxTotal = Math.max(
        1,
        ...slide.leaderboard.map((row) => row.retracted + row.edited),
      );
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <PaperClipping stock={stock} tilt={-1.2} tape="top-center" className="p-6">
              <div className="flex items-center gap-2 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
                <Trash2 className="h-4 w-4 text-[#C4281C]" />
                <span>Primary Retraction Suspect</span>
              </div>
              <div className="mt-2 font-zine-display text-6xl uppercase text-[#1A1714]">
                {slide.cowardName}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t-2 border-[#1A1714] pt-4">
                <div>
                  <div className="font-zine-display text-5xl text-[#C4281C]">
                    {slide.retractedCount}
                  </div>
                  <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#534B41]">
                    Unsent Texts
                  </div>
                </div>
                <div>
                  <div className="font-zine-display text-5xl text-[#1A1714]">
                    {slide.editedCount}
                  </div>
                  <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#534B41]">
                    Panicked Edits
                  </div>
                </div>
              </div>
            </PaperClipping>
          </div>

          <div className="lg:col-span-7">
            <PaperClipping stock={stock} tilt={0.6} tape="top-right" className="p-5">
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#1A1714] pb-2 font-zine-forensic text-xs font-bold uppercase">
                <span>COWARDICE LEDGER (UNSENT + EDITED)</span>
                <span>{slide.totalRetracted} GROUP UNSENT</span>
              </div>
              <div className="space-y-3">
                {slide.leaderboard.map((row, idx) => {
                  const retW = Math.round((row.retracted / maxTotal) * 100);
                  const edW = Math.round((row.edited / maxTotal) * 100);
                  return (
                    <div key={row.name} className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-3 truncate font-zine-forensic text-xs font-bold uppercase">
                        {idx + 1}. {row.name}
                      </span>
                      <div className="col-span-6 flex h-4 overflow-hidden border border-[#1A1714] bg-[#F2E9D8]">
                        <div
                          className="h-full bg-[#C4281C]"
                          style={{ width: `${retW}%` }}
                          title={`${row.retracted} unsent`}
                        />
                        <div
                          className="h-full bg-[#1A1714]"
                          style={{ width: `${edW}%` }}
                          title={`${row.edited} edited`}
                        />
                      </div>
                      <span className="col-span-3 text-right font-zine-forensic text-xs font-bold">
                        <span className="text-[#C4281C]">{row.retracted}u</span> / {row.edited}e
                      </span>
                    </div>
                  );
                })}
              </div>
            </PaperClipping>
          </div>
        </div>
      );
    }

    case 'tapback-politics': {
      const ratioMax = Math.max(1, slide.lopsidedPair.given, slide.lopsidedPair.returned);
      return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Certified Comedian */}
          <PaperClipping stock={stock} tilt={-1} tape="top-left" className="p-5 lg:col-span-4">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#544736]">
              Certified Comedian
            </div>
            <div className="mt-1 font-zine-display text-4xl uppercase">
              {slide.comedian.name}
            </div>
            <div className="mt-3 font-zine-display text-6xl text-[#1745A8]">
              {slide.comedian.laughsPer100.toFixed(1)}
            </div>
            <div className="font-zine-forensic text-xs font-bold uppercase">
              Laughs / 100 Texts ({slide.comedian.totalLaughs} total)
            </div>
          </PaperClipping>

          {/* Void Screamer */}
          <PaperClipping stock={stock} tilt={0.8} tape="top-center" className="p-5 lg:col-span-4">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#544736]">
              Screaming Into The Void
            </div>
            <div className="mt-1 font-zine-display text-4xl uppercase">
              {slide.voidScreamer.name}
            </div>
            <div className="mt-3 font-zine-display text-6xl text-[#B82117]">
              {slide.voidScreamer.reactionRatePct.toFixed(1)}%
            </div>
            <div className="font-zine-forensic text-xs font-bold uppercase">
              Reaction Rate across {slide.voidScreamer.totalSent.toLocaleString()} texts
            </div>
          </PaperClipping>

          {/* Secret Hater or Balance Sheet */}
          <PaperClipping stock={stock} tilt={-0.6} tape="top-right" className="p-5 lg:col-span-4">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#544736]">
              Most Unreciprocated Devotion
            </div>
            <div className="mt-2 font-zine-display text-2xl uppercase">
              {slide.lopsidedPair.fromName} <ArrowRight className="inline h-5 w-5" />{' '}
              {slide.lopsidedPair.toName}
            </div>
            <div className="mt-3 space-y-2">
              <div>
                <div className="flex justify-between font-zine-forensic text-xs font-bold">
                  <span>
                    {slide.lopsidedPair.fromName} gave {slide.lopsidedPair.tapbackLabel}
                  </span>
                  <span>{slide.lopsidedPair.given}</span>
                </div>
                <div className="mt-1 h-3.5 w-full border border-[#1B1610] bg-[#ECD9AC]">
                  <div
                    className="h-full bg-[#B82117]"
                    style={{
                      width: `${Math.round((slide.lopsidedPair.given / ratioMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-zine-forensic text-xs font-bold">
                  <span>{slide.lopsidedPair.toName} returned</span>
                  <span>{slide.lopsidedPair.returned}</span>
                </div>
                <div className="mt-1 h-3.5 w-full border border-[#1B1610] bg-[#ECD9AC]">
                  <div
                    className="h-full bg-[#1B1610]"
                    style={{
                      width: `${Math.max(4, Math.round((slide.lopsidedPair.returned / ratioMax) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
            {slide.secretHater && (
              <div className="mt-4 border-t border-[#1B1610]/25 pt-2.5 font-zine-forensic text-xs">
                <strong>Secret Hater:</strong> {slide.secretHater.name} (
                {slide.secretHater.dislikesAndQuestions} Dislikes &amp; Questions)
              </div>
            )}
          </PaperClipping>
        </div>
      );
    }

    case 'top-photos': {
      const photos = slide.photos.slice(0, 3);
      return (
        <div
          className={`grid grid-cols-1 items-center gap-6 ${
            photos.length === 1
              ? 'mx-auto max-w-md'
              : photos.length === 2
                ? 'mx-auto max-w-4xl md:grid-cols-2'
                : 'md:grid-cols-3'
          }`}
        >
          {photos.map((photo, idx) => (
            <PolaroidFrame
              key={photo.id}
              photo={photo}
              tilt={idx === 0 ? -2.2 : idx === 1 ? 1.8 : -1.2}
              compact={photos.length >= 3}
            />
          ))}
        </div>
      );
    }

    case 'chat-eras': {
      const maxVol = Math.max(1, ...slide.eras.map((e) => e.messageVolume));
      return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {slide.eras.slice(0, 4).map((era, idx) => (
            <div key={era.range} className="relative pt-6">
              {/* Manila Folder Index Tab */}
              <div className="absolute left-3 top-0 border-2 border-b-0 border-[#1A1714] bg-[#ECD9AC] px-3 py-1 font-zine-forensic text-[11px] font-bold uppercase tracking-wider text-[#1A1714]">
                {era.range}
              </div>
              <div className="flex h-full flex-col justify-between border-2 border-[#1A1714] bg-[#FBF7EE] p-4 text-[#1A1714] zine-paper-shadow">
                <div>
                  <h2 className="font-zine-display text-2xl uppercase leading-tight">
                    {era.title}
                  </h2>
                  <p className="mt-2 font-zine-body text-sm leading-snug text-[#4A433A]">
                    {era.summary}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-[#1A1714]/25 pt-3">
                  <div className="font-zine-typewriter text-xs">
                    <HighlightMark tone={idx % 2 === 0 ? 'yellow' : 'pink'}>
                      {era.catchphrase}
                    </HighlightMark>
                  </div>
                  <div>
                    <div className="flex justify-between font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                      <span>Volume</span>
                      <span>{era.messageVolume.toLocaleString()}</span>
                    </div>
                    <div className="mt-1 h-2 w-full border border-[#1A1714] bg-[#F2E9D8]">
                      <div
                        className="h-full bg-[#C4281C]"
                        style={{ width: `${Math.round((era.messageVolume / maxVol) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'cast-grid': {
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {slide.members.map((member, idx) => (
            <button
              key={member.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectMember(member);
              }}
              style={{ transform: `rotate(${idx % 2 === 0 ? -0.9 : 0.9}deg)` }}
              className="group relative flex flex-col justify-between border-2 border-[#1B1610] bg-[#FCFBF7] p-4 text-left text-[#1B1610] transition-transform hover:scale-[1.02] hover:rotate-0 zine-paper-shadow"
            >
              <MaskingTape position={idx % 2 === 0 ? 'top-left' : 'top-right'} />

              <div className="flex items-start gap-3">
                {/* Polaroid Mugshot Avatar Box */}
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border-2 border-[#1B1610] font-zine-display text-2xl text-[#FAF4E6]"
                  style={{ backgroundColor: `hsl(${member.accentHue}, 52%, 34%)` }}
                >
                  {member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{member.initials}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="truncate font-zine-display text-2xl uppercase">
                      {member.name}
                    </h2>
                    <span className="font-zine-forensic text-[11px] font-bold text-[#544736]">
                      {member.sharePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-zine-forensic text-xs font-bold uppercase text-[#B82117]">
                    {member.archetypeTitle}
                  </div>
                </div>
              </div>

              <p className="mt-2.5 line-clamp-2 font-zine-typewriter text-xs leading-snug text-[#3D3428]">
                {member.tagline}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-[#1B1610]/25 pt-2 font-zine-forensic text-[11px] font-bold uppercase">
                <span>
                  {member.signatureStatLabel}:{' '}
                  <strong className="text-[#B82117]">{member.signatureStatValue}</strong>
                </span>
                <span className="bg-[#1B1610] px-2 py-0.5 text-[10px] text-[#F7E83A] transition-colors group-hover:bg-[#B82117] group-hover:text-[#FAF4E6]">
                  OPEN FILE
                </span>
              </div>
            </button>
          ))}
        </div>
      );
    }

    case 'diagnosis': {
      return (
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          {/* Left Official Verdict Poster */}
          <div className="space-y-4 lg:col-span-7">
            <PaperClipping stock={stock} tilt={-0.7} tape="top-left" className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1A1714] pb-2">
                <span className="inline-flex items-center gap-1.5 font-zine-forensic text-xs font-bold uppercase">
                  <ShieldAlert className="h-4 w-4 text-[#C4281C]" />
                  OFFICIAL PSYCHIATRIC CLASSIFICATION
                </span>
                <RubberStamp label={slide.seasonRating} color="#C4281C" rotate={3} size="sm" />
              </div>

              <div className="mt-3 font-zine-display text-4xl uppercase leading-none text-[#1A1714] sm:text-5xl">
                {slide.diagnosisTitle}
              </div>

              {/* Leak Survival Meter */}
              <div className="mt-5">
                <div className="flex items-baseline justify-between font-zine-forensic text-xs font-bold uppercase">
                  <span>Leak Survival Probability</span>
                  <span className="text-[#C4281C]">{slide.leakSurvivalPct}%</span>
                </div>
                <div className="mt-1.5 h-4 w-full border-2 border-[#1A1714] bg-[#F2E9D8]">
                  <div
                    className="h-full bg-[#C4281C]"
                    style={{ width: `${Math.max(3, Math.min(100, slide.leakSurvivalPct))}%` }}
                  />
                </div>
              </div>

              {/* 4 Poster Stats */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#1A1714]/25 pt-4 sm:grid-cols-4">
                {slide.posterStats.map((st) => (
                  <div key={st.label}>
                    <div className="font-zine-display text-2xl text-[#1A1714]">{st.value}</div>
                    <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </PaperClipping>
          </div>

          {/* Right: MVP + Biggest Menace + 2027 Prediction */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PaperClipping stock={stock} tilt={1.1} tape="top-center" className="p-4">
                <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#1745A8]">
                  SEASON MVP
                </div>
                <div className="mt-1 font-zine-display text-3xl uppercase">{slide.mvp.name}</div>
                <p className="mt-1.5 font-zine-body text-xs leading-snug text-[#4A433A]">
                  {slide.mvp.reason}
                </p>
              </PaperClipping>

              <PaperClipping stock={stock} tilt={-1.1} tape="top-center" className="p-4">
                <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#C4281C]">
                  BIGGEST MENACE
                </div>
                <div className="mt-1 font-zine-display text-3xl uppercase">
                  {slide.biggestMenace.name}
                </div>
                <p className="mt-1.5 font-zine-body text-xs leading-snug text-[#4A433A]">
                  {slide.biggestMenace.reason}
                </p>
              </PaperClipping>
            </div>

            <PaperClipping stock={stock} tilt={0.5} tape="none" className="p-4">
              <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#534B41]">
                2027 FORECAST
              </div>
              <p className="mt-1.5 font-zine-typewriter text-sm leading-snug">
                <HighlightMark>{slide.prediction2027}</HighlightMark>
              </p>
            </PaperClipping>
          </div>
        </div>
      );
    }

    case 'delusion-index': {
      return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <PaperClipping stock={stock} tilt={-1.2} tape="top-left" className="p-6 lg:col-span-4">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#544736]">
              EXECUTION RATIO
            </div>
            <div className="mt-2 font-zine-display text-7xl text-[#B82117]">
              {slide.executedCount} / {slide.plannedCount}
            </div>
            <div className="mt-2 font-zine-forensic text-xs font-bold uppercase">
              PLANS THAT SURVIVED THE CHAT
            </div>
          </PaperClipping>

          <div className="space-y-3 lg:col-span-8">
            {slide.items.slice(0, 4).map((item, idx) => (
              <PaperClipping
                key={`${item.planName}-${idx}`}
                stock={stock}
                tilt={idx % 2 === 0 ? 0.5 : -0.5}
                tape="none"
                className="p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-zine-display text-2xl uppercase">{item.planName}</span>
                  <span className="border border-[#B82117] px-2 py-0.5 font-zine-forensic text-xs font-bold uppercase text-[#B82117]">
                    MENTIONED {item.timesMentioned}× · {item.outcome}
                  </span>
                </div>
                {item.receipt && (
                  <div className="mt-2">
                    <ReceiptSlip receipt={item.receipt} stock={stock} compact tape="none" />
                  </div>
                )}
              </PaperClipping>
            ))}
          </div>
        </div>
      );
    }

    case 'secret-one-on-one': {
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <PaperClipping stock={stock} tilt={-1} tape="top-center" className="p-6 lg:col-span-5">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              INTERCEPTED SUB-CHAT
            </div>
            <div className="mt-2 font-zine-display text-5xl uppercase">
              {slide.memberA} &amp; {slide.memberB}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t-2 border-[#1A1714] pt-4">
              <div>
                <div className="font-zine-display text-5xl text-[#1745A8]">
                  {slide.pairSharePct.toFixed(1)}%
                </div>
                <div className="font-zine-forensic text-[11px] font-bold uppercase">
                  OF ALL REPLIES
                </div>
              </div>
              <div>
                <div className="font-zine-display text-5xl text-[#C4281C]">
                  {slide.longestRally}
                </div>
                <div className="font-zine-forensic text-[11px] font-bold uppercase">
                  LONGEST RALLY
                </div>
              </div>
            </div>
          </PaperClipping>

          <div className="space-y-3 lg:col-span-7">
            {slide.receipts.slice(0, 3).map((r, idx) => (
              <ReceiptSlip
                key={r.id}
                receipt={r}
                stock={stock}
                compact
                highlight={idx === 0}
                tilt={idx % 2 === 0 ? 0.8 : -0.8}
                tape={idx === 0 ? 'top-left' : 'none'}
              />
            ))}
          </div>
        </div>
      );
    }

    case 'zero-context': {
      return (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {slide.receipts.slice(0, 3).map((r, idx) => (
            <div key={r.id} className="flex flex-col gap-2">
              <ReceiptSlip
                receipt={r}
                stock={stock}
                highlight
                tilt={idx === 0 ? -1.4 : idx === 1 ? 1.1 : -0.8}
                tape="top-center"
                stampText={r.exhibitLabel}
              />
              <p className="px-2 font-zine-forensic text-xs text-[#CFC6B2]">{r.forensicNote}</p>
            </div>
          ))}
        </div>
      );
    }

    case 'wildest-stories': {
      return (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {slide.stories.slice(0, 3).map((st, idx) => (
            <PaperClipping
              key={st.id}
              stock={stock}
              tilt={idx === 0 ? -1.1 : idx === 1 ? 0.9 : -0.7}
              tape="top-center"
              className="flex flex-col gap-3 p-4"
            >
              <div className="flex items-center justify-between font-zine-forensic text-xs opacity-75">
                <span>#{st.rank} · {st.protagonist}</span>
                <span>{st.dateLabel}</span>
              </div>
              <div className="font-zine-display text-2xl uppercase leading-tight">{st.title}</div>
              <p className="font-zine-forensic text-xs leading-relaxed">{st.recap}</p>
              {st.receipts[0] && (
                <ReceiptSlip receipt={st.receipts[0]} stock={stock} compact />
              )}
            </PaperClipping>
          ))}
        </div>
      );
    }

    case 'running-gags': {
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {slide.gags.slice(0, 4).map((gag, idx) => (
            <PaperClipping
              key={gag.phrase}
              stock={stock}
              tilt={idx % 2 === 0 ? -0.9 : 0.9}
              tape={idx < 2 ? 'top-center' : 'none'}
              className="p-5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-zine-display text-3xl uppercase">
                  <HighlightMark tone={idx % 2 === 0 ? 'yellow' : 'pink'}>
                    “{gag.phrase}”
                  </HighlightMark>
                </span>
                <span className="font-zine-display text-4xl text-[#C4281C]">{gag.count}×</span>
              </div>
              <div className="mt-2 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
                Top Offender: {gag.topOffender} ({gag.sharePct}% share)
              </div>
              <p className="mt-1.5 font-zine-typewriter text-sm text-[#1A1714]">{gag.context}</p>
            </PaperClipping>
          ))}
        </div>
      );
    }

    case 'three-am-demon': {
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="border-2 border-[#F5EFE0] bg-[#262420] p-6 zine-paper-shadow lg:col-span-5">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#F7E83A]">
              PRIME LATE-NIGHT SUSPECT
            </div>
            <div className="mt-2 font-zine-display text-6xl uppercase text-[#F5EFE0]">
              {slide.culpritName}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#F5EFE0]/30 pt-4">
              <div>
                <div className="font-zine-display text-5xl text-[#F7E83A]">
                  {slide.lateNightPct.toFixed(1)}%
                </div>
                <div className="font-zine-forensic text-[11px] uppercase text-[#CFC6B2]">
                  AFTER MIDNIGHT ({slide.lateNightCount})
                </div>
              </div>
              <div>
                <div className="font-zine-display text-4xl text-[#F5EFE0]">
                  {slide.peakLateHour}
                </div>
                <div className="font-zine-forensic text-[11px] uppercase text-[#CFC6B2]">
                  PEAK SPIRAL HOUR
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {slide.receipts.slice(0, 2).map((r, idx) => (
              <ReceiptSlip
                key={r.id}
                receipt={r}
                stock={stock}
                highlight
                tilt={idx % 2 === 0 ? 1 : -1}
                tape="top-right"
                stampText="3 AM LOG"
              />
            ))}
          </div>
        </div>
      );
    }

    case 'one-word-merchant': {
      return (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <PaperClipping stock={stock} tilt={-0.9} tape="top-left" className="p-6 lg:col-span-7">
            <div className="flex items-baseline justify-between border-b-2 border-[#1A1714] pb-2">
              <span className="font-zine-display text-4xl uppercase">{slide.merchantName}</span>
              <span className="font-zine-display text-5xl text-[#C4281C]">
                {slide.oneWordPct.toFixed(1)}%
              </span>
            </div>
            <p className="mt-2 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              OF ALL MESSAGES WERE TWO WORDS OR FEWER
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {slide.topWords.map((w) => (
                <div
                  key={w.word}
                  className="border-2 border-[#1A1714] bg-[#F7E83A] px-3 py-1.5 font-zine-forensic text-sm font-bold text-[#1A1714]"
                >
                  “{w.word}” <span className="opacity-70">×{w.count}</span>
                </div>
              ))}
            </div>
          </PaperClipping>

          <PaperClipping stock={stock} tilt={1.1} tape="top-right" className="p-6 lg:col-span-5">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              MEANWHILE, THE ESSAY WRITER
            </div>
            <div className="mt-2 font-zine-display text-4xl uppercase">
              {slide.essayWriterName}
            </div>
            <div className="mt-3 font-zine-display text-6xl text-[#1745A8]">
              {slide.avgWordsPerMsg.toFixed(1)}
            </div>
            <div className="font-zine-forensic text-xs font-bold uppercase">
              AVERAGE WORDS PER TEXT MESSAGE
            </div>
          </PaperClipping>
        </div>
      );
    }

    case 'yap-vs-ghost': {
      return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <PaperClipping stock={stock} tilt={-1} tape="top-left" className="p-6">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              MOST ACTIVE CONTRIBUTOR
            </div>
            <div className="mt-1 font-zine-display text-5xl uppercase">{slide.yapKing.name}</div>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-zine-display text-6xl text-[#1745A8]">
                {slide.yapKing.count.toLocaleString()}
              </span>
              <span className="font-zine-forensic text-sm font-bold uppercase">
                TEXTS ({slide.yapKing.sharePct.toFixed(1)}% OF CHAT)
              </span>
            </div>
          </PaperClipping>

          <div className="space-y-4">
            <PaperClipping stock={stock} tilt={1} tape="top-right" className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 font-zine-forensic text-xs font-bold uppercase text-[#C4281C]">
                    <UserX className="h-4 w-4" />
                    <span>WITNESS PROTECTION GHOST</span>
                  </div>
                  <div className="mt-1 font-zine-display text-5xl uppercase">
                    {slide.ghost.name}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-zine-display text-5xl text-[#C4281C]">
                    {slide.ghost.silentDays}d
                  </div>
                  <div className="font-zine-forensic text-[11px] font-bold uppercase">
                    CONSECUTIVE SILENCE
                  </div>
                </div>
              </div>
            </PaperClipping>

            {slide.ghost.comebackReceipt && (
              <ReceiptSlip
                receipt={slide.ghost.comebackReceipt}
                stock={stock}
                highlight
                compact
                tape="none"
                stampText="COMEBACK TEXT"
              />
            )}
          </div>
        </div>
      );
    }

    case 'left-on-crickets': {
      return (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {slide.receipts.slice(0, 4).map((r, idx) => (
            <div key={r.id} className="space-y-2">
              <ReceiptSlip
                receipt={r}
                stock={stock}
                highlight={idx === 0}
                tilt={idx % 2 === 0 ? -0.9 : 0.9}
                tape="top-center"
                stampText={r.silenceDuration}
              />
              <div className="flex items-center gap-1.5 px-1 font-zine-forensic text-xs font-bold text-[#FFE4DB]">
                <FileWarning className="h-3.5 w-3.5 shrink-0" />
                <span>{r.note}</span>
              </div>
            </div>
          ))}
        </div>
      );
    }
  }
}
