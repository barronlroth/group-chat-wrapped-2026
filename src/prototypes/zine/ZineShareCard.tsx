import { forwardRef } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import type { CastMember, WrappedSlide } from '../../shared/types';
import { getSlideStamp, getSlideStock, PAPER_STOCKS, type PaperStock } from './zineTheme';
import {
  HighlightMark,
  MaskingTape,
  PaperClipping,
  PolaroidFrame,
  ReceiptSlip,
  RegistrationMarks,
  RubberStamp,
} from './ZinePrimitives';

interface SlideCardProps {
  slide: WrappedSlide;
  chatName: string;
}

/**
 * Exact 540×960 (exports at 1080×1920 @2x) 9:16 vertical Zine Poster for any WrappedSlide.
 * Reads live BlurContext so redacted receipts export cleanly blurred/stamped.
 */
export const ZineSlideShareCard = forwardRef<HTMLDivElement, SlideCardProps>(
  function ZineSlideShareCard({ slide, chatName }, ref) {
    const stock = getSlideStock(slide.kind);
    const stamp = getSlideStamp(slide.kind);

    return (
      <div
        ref={ref}
        className="zine-root relative flex h-[960px] w-[540px] flex-col overflow-hidden p-7 zine-stock-vignette"
        style={{ backgroundColor: stock.bg, color: stock.ink }}
      >
        <RegistrationMarks color={stock.rule} />

        {/* Top Print Masthead Bar */}
        <div
          className="relative z-10 flex items-center justify-between border-y-2 py-2 font-zine-forensic text-[11px] font-bold uppercase tracking-[0.14em]"
          style={{ borderColor: stock.rule, color: stock.secondaryInk }}
        >
          <span className="truncate max-w-[300px]">{chatName}</span>
          <span>WRAPPED 2026</span>
        </div>

        {/* Headline + Stamp */}
        <div
          className="relative z-10 mt-4 border-b-2 pb-4"
          style={{ borderColor: stock.rule }}
        >
          <h2
            className="font-zine-display text-[44px] uppercase leading-[0.94]"
            style={{ color: stock.ink }}
          >
            {slide.headline}
          </h2>
          {slide.subhead && (
            <p
              className="mt-2 font-zine-forensic text-xs font-bold leading-snug"
              style={{ color: stock.secondaryInk }}
            >
              {slide.subhead}
            </p>
          )}
          <div className="mt-3">
            <RubberStamp label={stamp} color={stock.stampInk} rotate={-4} size="sm" />
          </div>
        </div>

        {/* Vertical 9:16 Body */}
        <div className="relative z-10 my-4 flex min-h-0 flex-1 flex-col justify-center overflow-hidden">
          <ShareCardBody slide={slide} stock={stock} />
        </div>

        {/* Footer Verdict + Archive Stamp */}
        <div
          className="relative z-10 mt-auto border-t-2 pt-3"
          style={{ borderColor: stock.rule }}
        >
          <p
            className="font-zine-typewriter text-[13px] leading-snug"
            style={{ color: stock.ink }}
          >
            {slide.verdict}
          </p>
          <div
            className="mt-2.5 flex items-center justify-between font-zine-forensic text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: stock.secondaryInk }}
          >
            <span>GROUP CHAT WRAPPED 2026</span>
            <span>{stock.name}</span>
          </div>
        </div>
      </div>
    );
  },
);

function ShareCardBody({ slide, stock }: { slide: WrappedSlide; stock: PaperStock }) {
  switch (slide.kind) {
    case 'opener':
      return (
        <div className="space-y-5">
          <PaperClipping stock={stock} tilt={-1} tape="top-center" className="p-5">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              {slide.seasonSubtitle}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t-2 border-[#1A1714] pt-4 text-center">
              <div>
                <div className="font-zine-display text-3xl">
                  {slide.totalMessages.toLocaleString()}
                </div>
                <div className="font-zine-forensic text-[10px] font-bold uppercase">TEXTS</div>
              </div>
              <div>
                <div className="font-zine-display text-3xl">{slide.castCount}</div>
                <div className="font-zine-forensic text-[10px] font-bold uppercase">SUSPECTS</div>
              </div>
              <div>
                <div className="font-zine-display text-3xl">{slide.activeDays}</div>
                <div className="font-zine-forensic text-[10px] font-bold uppercase">DAYS</div>
              </div>
            </div>
          </PaperClipping>
        </div>
      );

    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.6} tape="top-center" className="p-4">
            <div className="mb-2 flex justify-between font-zine-forensic text-[11px] font-bold uppercase">
              <span>MONTHLY VOLUME</span>
              <span>PEAK: {slide.busiestMonth.toUpperCase()}</span>
            </div>
            <div className="grid h-40 grid-cols-12 items-end gap-1.5 pt-2">
              {slide.monthlyCounts.map((m) => {
                const pct = Math.max(8, Math.round((m.count / maxCount) * 100));
                const isPeak = slide.busiestMonth
                  .toLowerCase()
                  .startsWith(m.month.toLowerCase());
                return (
                  <div key={m.month} className="flex h-full flex-col items-center justify-end gap-1">
                    <div
                      className="w-full border border-[#1A1714]"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: isPeak ? '#C4281C' : '#1745A8',
                      }}
                    />
                    <span className="font-zine-forensic text-[9px] font-bold uppercase">
                      {m.month.slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </PaperClipping>

          <div className="grid grid-cols-2 gap-3">
            <PaperClipping stock={stock} tilt={0.8} tape="none" className="p-3.5">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                PEAK WINDOW
              </div>
              <div className="mt-1 font-zine-display text-2xl uppercase">
                {slide.peakDayOfWeek}s · {slide.peakHourLabel}
              </div>
            </PaperClipping>
            <PaperClipping stock={stock} tilt={-0.8} tape="none" className="p-3.5">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                LONGEST STREAK
              </div>
              <div className="mt-1 font-zine-display text-3xl uppercase">
                {slide.longestStreakDays} DAYS
              </div>
            </PaperClipping>
          </div>
        </div>
      );
    }

    case 'the-incident':
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.9} tape="top-left" className="p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-zine-display text-5xl text-[#C4281C]">
                {slide.spikeMultiplier.toFixed(1)}× SPIKE
              </span>
              <span className="font-zine-forensic text-xs font-bold uppercase">
                {slide.messageCount} TEXTS · {slide.dateLabel}
              </span>
            </div>
            <p className="mt-2 font-zine-body text-xs leading-snug text-[#1A1714]">
              {slide.summary}
            </p>
          </PaperClipping>

          {slide.receipts.slice(0, 2).map((r, idx) => (
            <ReceiptSlip
              key={r.id}
              receipt={r}
              stock={stock}
              compact
              highlight={idx === 0}
              interactiveBlur={false}
              tilt={idx === 0 ? 0.7 : -0.7}
              tape={idx === 0 ? 'top-right' : 'none'}
            />
          ))}
        </div>
      );

    case 'aged-like-milk': {
      const pair = slide.pairs[0];
      if (!pair) return null;
      return (
        <div className="space-y-4">
          <div className="mb-2 inline-block bg-[#1B1610] px-2.5 py-1 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#FAF4E6]">
            {pair.label}
          </div>
          <ReceiptSlip
            receipt={pair.before}
            stock={stock}
            compact
            interactiveBlur={false}
            tilt={-0.7}
            tape="top-center"
            stampText="THEN"
          />
          <div className="flex items-center justify-center gap-2 py-0.5">
            <div className="h-[2px] flex-1 bg-[#B82117]" />
            <span className="border-2 border-[#B82117] bg-[#FBF5E6] px-2.5 py-0.5 font-zine-forensic text-[11px] font-bold uppercase text-[#B82117]">
              {pair.daysApart} DAYS LATER
            </span>
            <div className="h-[2px] flex-1 bg-[#B82117]" />
          </div>
          <ReceiptSlip
            receipt={pair.after}
            stock={stock}
            compact
            highlight
            interactiveBlur={false}
            tilt={0.7}
            tape="top-center"
            stampText="PERJURY"
          />
          <p className="font-zine-typewriter text-sm font-bold text-[#B82117]">{pair.burn}</p>
        </div>
      );
    }

    case 'room-killer-monologue':
      return (
        <div className="space-y-4">
          <div className="border-2 border-[#F5EFE0]/35 bg-[#24221E] p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-zine-forensic text-xs font-bold uppercase text-[#F7E83A]">
                ROOM KILLER: {slide.roomKiller.name}
              </span>
              <span className="font-zine-display text-3xl text-[#F7E83A]">
                {slide.roomKiller.killCount} KILLS
              </span>
            </div>
            {slide.roomKiller.receipt && (
              <div className="mt-2.5">
                <ReceiptSlip
                  receipt={slide.roomKiller.receipt}
                  stock={stock}
                  compact
                  highlight
                  interactiveBlur={false}
                  tape="none"
                />
              </div>
            )}
          </div>

          <div className="border-2 border-[#F5EFE0]/35 bg-[#24221E] p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-zine-forensic text-xs font-bold uppercase text-[#F7E83A]">
                SOLO PODCAST: {slide.monologue.name}
              </span>
              <span className="font-zine-display text-3xl text-[#F7E83A]">
                {slide.monologue.consecutiveCount} IN A ROW
              </span>
            </div>
            {slide.monologue.receipts[slide.monologue.receipts.length - 1] && (
              <div className="mt-2.5">
                <ReceiptSlip
                  receipt={slide.monologue.receipts[slide.monologue.receipts.length - 1]}
                  stock={stock}
                  compact
                  interactiveBlur={false}
                  tape="none"
                />
              </div>
            )}
          </div>
        </div>
      );

    case 'link-spammer':
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.8} tape="top-left" className="p-5">
            <div className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              {slide.culpritName} // {slide.platformLabel}
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-zine-display text-7xl text-[#C4281C]">
                {slide.ignoreRatePct.toFixed(1)}%
              </span>
              <span className="font-zine-forensic text-xs font-bold uppercase">
                IGNORED ({slide.ignoredCount} / {slide.totalSent})
              </span>
            </div>
          </PaperClipping>

          {slide.receipt && (
            <ReceiptSlip
              receipt={slide.receipt}
              stock={stock}
              highlight
              interactiveBlur={false}
              tilt={0.9}
              tape="top-right"
              stampText="UNWATCHED"
            />
          )}
        </div>
      );

    case 'dirty-deleter': {
      const maxT = Math.max(1, ...slide.leaderboard.map((r) => r.retracted + r.edited));
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.8} tape="top-center" className="p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-zine-display text-5xl uppercase">{slide.cowardName}</span>
              <span className="font-zine-display text-5xl text-[#C4281C]">
                {slide.retractedCount} UNSENT
              </span>
            </div>
            <div className="mt-1 font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              + {slide.editedCount} EDITED // {slide.totalRetracted} TOTAL GROUP RETRACTIONS
            </div>
          </PaperClipping>

          <PaperClipping stock={stock} tilt={0.5} tape="none" className="p-4">
            <div className="space-y-2.5">
              {slide.leaderboard.slice(0, 6).map((row, idx) => (
                <div key={row.name} className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-4 truncate font-zine-forensic text-xs font-bold uppercase">
                    {idx + 1}. {row.name}
                  </span>
                  <div className="col-span-5 flex h-3.5 border border-[#1A1714] bg-[#F2E9D8]">
                    <div
                      className="h-full bg-[#C4281C]"
                      style={{ width: `${Math.round((row.retracted / maxT) * 100)}%` }}
                    />
                    <div
                      className="h-full bg-[#1A1714]"
                      style={{ width: `${Math.round((row.edited / maxT) * 100)}%` }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-zine-forensic text-[11px] font-bold">
                    {row.retracted}u/{row.edited}e
                  </span>
                </div>
              ))}
            </div>
          </PaperClipping>
        </div>
      );
    }

    case 'tapback-politics':
      return (
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <PaperClipping stock={stock} tilt={-0.8} tape="top-left" className="p-4">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
                COMEDIAN
              </div>
              <div className="mt-1 font-zine-display text-3xl uppercase">
                {slide.comedian.name}
              </div>
              <div className="mt-1 font-zine-display text-4xl text-[#1745A8]">
                {slide.comedian.laughsPer100.toFixed(1)}
              </div>
              <div className="font-zine-forensic text-[10px] font-bold uppercase">
                LAUGHS / 100
              </div>
            </PaperClipping>

            <PaperClipping stock={stock} tilt={0.8} tape="top-right" className="p-4">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
                VOID SCREAMER
              </div>
              <div className="mt-1 font-zine-display text-3xl uppercase">
                {slide.voidScreamer.name}
              </div>
              <div className="mt-1 font-zine-display text-4xl text-[#B82117]">
                {slide.voidScreamer.reactionRatePct.toFixed(1)}%
              </div>
              <div className="font-zine-forensic text-[10px] font-bold uppercase">
                REACTION RATE
              </div>
            </PaperClipping>
          </div>

          <PaperClipping stock={stock} tilt={-0.4} tape="none" className="p-4">
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
              LOPSIDED DEVOTION
            </div>
            <div className="mt-1 flex items-center justify-between font-zine-display text-2xl uppercase">
              <span>
                {slide.lopsidedPair.fromName} <ArrowRight className="inline h-4 w-4" />{' '}
                {slide.lopsidedPair.toName}
              </span>
              <span className="text-[#B82117]">
                {slide.lopsidedPair.given} vs {slide.lopsidedPair.returned}
              </span>
            </div>
            <div className="mt-1 font-zine-forensic text-xs">
              {slide.lopsidedPair.tapbackLabel} given vs returned
            </div>
          </PaperClipping>
        </div>
      );

    case 'top-photos': {
      const lead = slide.photos[0];
      if (!lead) return null;
      return (
        <div className="mx-auto w-full max-w-[420px]">
          <PolaroidFrame photo={lead} tilt={-1.5} compact interactiveBlur={false} />
        </div>
      );
    }

    case 'chat-eras':
      return (
        <div className="space-y-3">
          {slide.eras.slice(0, 4).map((era, idx) => (
            <div
              key={era.range}
              className="border-2 border-[#1A1714] bg-[#FBF7EE] p-3 text-[#1A1714] zine-paper-shadow"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="bg-[#ECD9AC] px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase">
                  {era.range}
                </span>
                <span className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                  {era.messageVolume.toLocaleString()} texts
                </span>
              </div>
              <div className="mt-1 font-zine-display text-xl uppercase leading-tight">
                {era.title}
              </div>
              <div className="mt-1 font-zine-typewriter text-xs">
                <HighlightMark tone={idx % 2 === 0 ? 'yellow' : 'pink'}>
                  {era.catchphrase}
                </HighlightMark>
              </div>
            </div>
          ))}
        </div>
      );

    case 'cast-grid':
      return (
        <div className="grid grid-cols-2 gap-3">
          {slide.members.slice(0, 6).map((m, idx) => (
            <div
              key={m.id}
              style={{ transform: `rotate(${idx % 2 === 0 ? -0.8 : 0.8}deg)` }}
              className="border-2 border-[#1B1610] bg-[#FCFBF7] p-3 text-[#1B1610] zine-paper-shadow"
            >
              <div className="flex items-center gap-2">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#1B1610] font-zine-display text-base text-[#FAF4E6]"
                  style={{ backgroundColor: `hsl(${m.accentHue}, 52%, 34%)` }}
                >
                  {m.initials}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-zine-display text-lg uppercase leading-none">
                    {m.name}
                  </div>
                  <div className="truncate font-zine-forensic text-[10px] font-bold text-[#B82117]">
                    {m.archetypeTitle}
                  </div>
                </div>
              </div>
              <div className="mt-2 font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
                {m.signatureStatLabel}: <strong className="text-[#1B1610]">{m.signatureStatValue}</strong>
              </div>
            </div>
          ))}
        </div>
      );

    case 'diagnosis':
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.7} tape="top-center" className="p-5">
            <div className="flex items-center justify-between font-zine-forensic text-[11px] font-bold uppercase text-[#C4281C]">
              <span className="inline-flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5" />
                {slide.seasonRating}
              </span>
              <span>LEAK SURVIVAL: {slide.leakSurvivalPct}%</span>
            </div>
            <div className="mt-2 font-zine-display text-4xl uppercase leading-none">
              {slide.diagnosisTitle}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#1A1714]/25 pt-3">
              {slide.posterStats.map((st) => (
                <div key={st.label}>
                  <div className="font-zine-display text-2xl">{st.value}</div>
                  <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          </PaperClipping>

          <div className="grid grid-cols-2 gap-3">
            <PaperClipping stock={stock} tilt={0.8} tape="none" className="p-3.5">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#1745A8]">
                SEASON MVP
              </div>
              <div className="mt-0.5 font-zine-display text-2xl uppercase">{slide.mvp.name}</div>
            </PaperClipping>
            <PaperClipping stock={stock} tilt={-0.8} tape="none" className="p-3.5">
              <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#C4281C]">
                BIGGEST MENACE
              </div>
              <div className="mt-0.5 font-zine-display text-2xl uppercase">
                {slide.biggestMenace.name}
              </div>
            </PaperClipping>
          </div>
        </div>
      );

    case 'delusion-index':
      return (
        <div className="space-y-3">
          <PaperClipping stock={stock} tilt={-0.8} tape="top-center" className="p-4 text-center">
            <div className="font-zine-display text-6xl text-[#B82117]">
              {slide.executedCount} / {slide.plannedCount}
            </div>
            <div className="font-zine-forensic text-xs font-bold uppercase">
              PLANS ACTUALLY EXECUTED
            </div>
          </PaperClipping>
          {slide.items.slice(0, 3).map((item, i) => (
            <PaperClipping key={`${item.planName}-${i}`} stock={stock} tape="none" className="p-3">
              <div className="flex justify-between font-zine-display text-xl uppercase">
                <span>{item.planName}</span>
                <span className="text-[#B82117]">{item.timesMentioned}×</span>
              </div>
              <div className="font-zine-forensic text-[11px] uppercase text-[#544736]">
                {item.outcome}
              </div>
            </PaperClipping>
          ))}
        </div>
      );

    case 'secret-one-on-one':
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.8} tape="top-center" className="p-4">
            <div className="font-zine-display text-4xl uppercase">
              {slide.memberA} &amp; {slide.memberB}
            </div>
            <div className="mt-1 font-zine-forensic text-xs font-bold uppercase text-[#1745A8]">
              {slide.pairSharePct.toFixed(1)}% OF REPLIES · {slide.longestRally}-MSG RALLY
            </div>
          </PaperClipping>
          {slide.receipts.slice(0, 2).map((r) => (
            <ReceiptSlip
              key={r.id}
              receipt={r}
              stock={stock}
              compact
              interactiveBlur={false}
              tape="none"
            />
          ))}
        </div>
      );

    case 'zero-context':
      return (
        <div className="space-y-3.5">
          {slide.receipts.slice(0, 2).map((r) => (
            <div key={r.id} className="space-y-1">
              <ReceiptSlip
                receipt={r}
                stock={stock}
                compact
                highlight
                interactiveBlur={false}
                stampText={r.exhibitLabel}
              />
              <p className="font-zine-forensic text-[11px] text-[#CFC6B2]">{r.forensicNote}</p>
            </div>
          ))}
        </div>
      );

    case 'wildest-stories':
      return (
        <div className="space-y-3">
          {slide.stories.slice(0, 2).map((st, i) => (
            <PaperClipping key={st.id} stock={stock} tilt={i === 0 ? -0.7 : 0.7} tape="none" className="p-3.5">
              <div className="font-zine-forensic text-[11px] opacity-75">
                #{st.rank} · {st.dateLabel} · {st.protagonist}
              </div>
              <div className="mt-1 font-zine-display text-xl uppercase leading-tight">{st.title}</div>
              <p className="mt-1 font-zine-forensic text-xs leading-snug">{st.recap}</p>
            </PaperClipping>
          ))}
        </div>
      );

    case 'running-gags':
      return (
        <div className="space-y-3">
          {slide.gags.slice(0, 3).map((g, i) => (
            <PaperClipping key={g.phrase} stock={stock} tilt={i % 2 === 0 ? -0.6 : 0.6} tape="none" className="p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="font-zine-display text-2xl uppercase">
                  <HighlightMark>“{g.phrase}”</HighlightMark>
                </span>
                <span className="font-zine-display text-3xl text-[#C4281C]">{g.count}×</span>
              </div>
              <div className="mt-1 font-zine-forensic text-[11px] uppercase text-[#534B41]">
                {g.topOffender} ({g.sharePct}%) — {g.context}
              </div>
            </PaperClipping>
          ))}
        </div>
      );

    case 'three-am-demon':
      return (
        <div className="space-y-4">
          <div className="border-2 border-[#F5EFE0] bg-[#262420] p-4">
            <div className="font-zine-display text-5xl uppercase text-[#F7E83A]">
              {slide.culpritName}
            </div>
            <div className="mt-1 font-zine-forensic text-xs font-bold uppercase text-[#CFC6B2]">
              {slide.lateNightPct.toFixed(1)}% AFTER MIDNIGHT ({slide.lateNightCount} TEXTS) · PEAK{' '}
              {slide.peakLateHour}
            </div>
          </div>
          {slide.receipts.slice(0, 2).map((r) => (
            <ReceiptSlip
              key={r.id}
              receipt={r}
              stock={stock}
              compact
              highlight
              interactiveBlur={false}
              tape="none"
            />
          ))}
        </div>
      );

    case 'one-word-merchant':
      return (
        <div className="space-y-4">
          <PaperClipping stock={stock} tilt={-0.7} tape="top-center" className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="font-zine-display text-4xl uppercase">{slide.merchantName}</span>
              <span className="font-zine-display text-5xl text-[#C4281C]">
                {slide.oneWordPct.toFixed(1)}%
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {slide.topWords.map((w) => (
                <span
                  key={w.word}
                  className="border border-[#1A1714] bg-[#F7E83A] px-2.5 py-1 font-zine-forensic text-xs font-bold"
                >
                  “{w.word}” ×{w.count}
                </span>
              ))}
            </div>
          </PaperClipping>
          <PaperClipping stock={stock} tilt={0.7} tape="none" className="p-4">
            <div className="font-zine-forensic text-[11px] font-bold uppercase text-[#534B41]">
              ESSAY WRITER: {slide.essayWriterName}
            </div>
            <div className="font-zine-display text-3xl text-[#1745A8]">
              {slide.avgWordsPerMsg.toFixed(1)} WORDS / TEXT
            </div>
          </PaperClipping>
        </div>
      );

    case 'yap-vs-ghost':
      return (
        <div className="space-y-3.5">
          <PaperClipping stock={stock} tilt={-0.8} tape="top-left" className="p-4">
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
              YAP KING
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-zine-display text-3xl uppercase">{slide.yapKing.name}</span>
              <span className="font-zine-display text-3xl text-[#1745A8]">
                {slide.yapKing.count.toLocaleString()} ({slide.yapKing.sharePct.toFixed(1)}%)
              </span>
            </div>
          </PaperClipping>
          <PaperClipping stock={stock} tilt={0.8} tape="top-right" className="p-4">
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#C4281C]">
              THE GHOST
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-zine-display text-3xl uppercase">{slide.ghost.name}</span>
              <span className="font-zine-display text-3xl text-[#C4281C]">
                {slide.ghost.silentDays} DAYS GONE
              </span>
            </div>
          </PaperClipping>
          {slide.ghost.comebackReceipt && (
            <ReceiptSlip
              receipt={slide.ghost.comebackReceipt}
              stock={stock}
              compact
              highlight
              interactiveBlur={false}
              tape="none"
            />
          )}
        </div>
      );

    case 'left-on-crickets':
      return (
        <div className="space-y-3.5">
          {slide.receipts.slice(0, 2).map((r) => (
            <div key={r.id} className="space-y-1">
              <ReceiptSlip
                receipt={r}
                stock={stock}
                compact
                highlight
                interactiveBlur={false}
                stampText={r.silenceDuration}
              />
              <p className="font-zine-forensic text-[11px] font-bold text-[#FFE4DB]">{r.note}</p>
            </div>
          ))}
        </div>
      );
  }
}

interface MemberCardProps {
  member: CastMember;
  chatName: string;
  caseIndex: number;
}

/**
 * Exact 540×960 (exports at 1080×1920 @2x) 9:16 Polaroid Mugshot & Roast Card for any CastMember.
 */
export const ZineMemberShareCard = forwardRef<HTMLDivElement, MemberCardProps>(
  function ZineMemberShareCard({ member, chatName, caseIndex }, ref) {
    const stock = PAPER_STOCKS.manila;
    const caseNum = String(caseIndex + 1).padStart(2, '0');

    return (
      <div
        ref={ref}
        className="zine-root relative flex h-[960px] w-[540px] flex-col overflow-hidden p-7 zine-stock-vignette"
        style={{ backgroundColor: stock.bg, color: stock.ink }}
      >
        <RegistrationMarks color={stock.rule} />

        {/* Case Folder Header */}
        <div
          className="relative z-10 flex items-center justify-between border-y-2 py-2 font-zine-forensic text-[11px] font-bold uppercase tracking-[0.14em]"
          style={{ borderColor: stock.rule, color: stock.secondaryInk }}
        >
          <span className="truncate max-w-[290px]">{chatName}</span>
          <span>DEFENDANT #{caseNum} // 2026</span>
        </div>

        {/* Polaroid Mugshot + Defendant Name */}
        <div className="relative z-10 mt-6 flex items-center gap-5">
          <div className="relative shrink-0 -rotate-3 bg-[#FCFBF7] p-2.5 pb-6 zine-polaroid-shadow">
            <MaskingTape position="top-center" />
            <div
              className="flex h-36 w-32 items-center justify-center overflow-hidden border border-[#1B1610] font-zine-display text-6xl text-[#FAF4E6]"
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
            <div className="mt-2 text-center font-zine-forensic text-[10px] font-bold uppercase tracking-widest text-[#1B1610]">
              CASE #{caseNum}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-zine-display text-5xl uppercase leading-[0.9] text-[#1B1610]">
              {member.name}
            </h2>
            <div className="mt-2 font-zine-forensic text-sm font-bold uppercase text-[#B82117]">
              {member.archetypeTitle}
            </div>
            <div className="mt-3">
              <RubberStamp label="GUILTY" color="#B82117" rotate={-5} size="sm" />
            </div>
          </div>
        </div>

        {/* Signature Stat Cutout */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3">
          <PaperClipping stock={stock} tilt={-0.6} tape="none" className="p-3.5">
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
              {member.signatureStatLabel}
            </div>
            <div className="mt-1 font-zine-display text-4xl text-[#B82117]">
              {member.signatureStatValue}
            </div>
          </PaperClipping>
          <PaperClipping stock={stock} tilt={0.6} tape="none" className="p-3.5">
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
              2026 OUTPUT
            </div>
            <div className="mt-1 font-zine-display text-3xl text-[#1B1610]">
              {member.messageCount.toLocaleString()}
            </div>
            <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#544736]">
              {member.sharePct.toFixed(1)}% OF CHAT
            </div>
          </PaperClipping>
        </div>

        {/* Forensic Roast Slip */}
        <div className="relative z-10 mt-5">
          <PaperClipping stock={stock} tilt={0.4} tape="top-right" className="p-4">
            <div className="font-zine-forensic text-[10px] font-bold uppercase tracking-wider text-[#544736]">
              CASE SUMMARY
            </div>
            <p className="mt-1.5 font-zine-body text-sm leading-relaxed text-[#1B1610]">
              {member.fullRoast}
            </p>
          </PaperClipping>
        </div>

        {/* Signature Receipt (Blur-aware!) */}
        {member.signatureReceipt && (
          <div className="relative z-10 mt-5">
            <ReceiptSlip
              receipt={member.signatureReceipt}
              stock={stock}
              compact
              highlight
              interactiveBlur={false}
              tilt={-0.6}
              tape="top-left"
              stampText="EXHIBIT A"
            />
          </div>
        )}

        {/* Footer */}
        <div
          className="relative z-10 mt-auto flex items-center justify-between border-t-2 pt-3 font-zine-forensic text-[10px] font-bold uppercase tracking-[0.16em]"
          style={{ borderColor: stock.rule, color: stock.secondaryInk }}
        >
          <span>GROUP CHAT WRAPPED 2026</span>
          <span>CAST MUGSHOT FILE</span>
        </div>
      </div>
    );
  },
);
