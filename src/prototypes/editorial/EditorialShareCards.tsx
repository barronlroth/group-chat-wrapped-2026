import { forwardRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useBlurControls } from '../../shared/BlurContext';
import type { CastMember, HydratedPhotoReceipt, HydratedReceipt, WrappedSlide } from '../../shared/types';
import { CardBackdrop, MemberMonogram, TapbackBadgeRow } from './EditorialPrimitives';
import { getMemberPalette, getSlidePalette, type EditorialPalette } from './palette';

function CardReceipt({
  receipt,
  palette,
  label,
}: {
  receipt: HydratedReceipt;
  palette: EditorialPalette;
  label?: string;
}) {
  const { isBlurred } = useBlurControls();
  const blurred = isBlurred(receipt.id);

  return (
    <div
      className="rounded-xl p-4"
      style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold truncate">{receipt.senderName}</span>
          {label && (
            <span
              className="editorial-mono rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{ backgroundColor: palette.accent, color: palette.accentFg }}
            >
              {label}
            </span>
          )}
        </div>
        <span className="editorial-mono text-[11px] shrink-0" style={{ color: palette.surfaceMuted }}>
          {receipt.displayTime}
        </span>
      </div>

      {blurred ? (
        <div
          className="editorial-mono rounded-lg px-3 py-2.5 text-xs font-bold uppercase tracking-wider"
          style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: palette.surfaceMuted }}
        >
          [ REDACTED RECEIPT ]
        </div>
      ) : (
        <p className="text-[15px] font-medium leading-snug">“{receipt.text}”</p>
      )}

      {!blurred && receipt.tapbacks.length > 0 && (
        <div className="mt-2.5">
          <TapbackBadgeRow
            tapbacks={receipt.tapbacks}
            bg={palette.accent}
            fg={palette.accentFg}
            compact
          />
        </div>
      )}
    </div>
  );
}

function CardPhoto({
  photo,
  palette,
}: {
  photo: HydratedPhotoReceipt;
  palette: EditorialPalette;
}) {
  const { isBlurred } = useBlurControls();
  const [failed, setFailed] = useState(false);
  const blurred = isBlurred(photo.id);

  return (
    <div
      className="overflow-hidden rounded-xl"
      style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
    >
      <div className="relative h-48 w-full overflow-hidden bg-black/30">
        {!failed ? (
          <img
            src={photo.imageUrl}
            alt={photo.caption}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover ${blurred ? 'blur-2xl brightness-50 scale-105' : ''}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center gap-2">
            <Camera size={22} style={{ color: palette.surfaceMuted }} />
            <span className="editorial-mono text-xs" style={{ color: palette.surfaceMuted }}>
              Attachment #{photo.attachmentId}
            </span>
          </div>
        )}
        <span
          className="editorial-mono absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
          style={{ backgroundColor: palette.accent, color: palette.accentFg }}
        >
          {photo.senderName} · {photo.displayTime}
        </span>
        {blurred && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="editorial-mono rounded bg-black/80 px-2.5 py-1 text-[11px] font-bold uppercase text-white">
              Photo Redacted
            </span>
          </div>
        )}
      </div>
      <div className="p-3.5">
        <p className="text-[13px] font-semibold leading-snug line-clamp-2">{photo.caption}</p>
        {photo.topReply && (
          <p className="mt-1.5 text-xs truncate" style={{ color: palette.surfaceMuted }}>
            <strong style={{ color: palette.surfaceFg }}>{photo.topReply.senderName}:</strong> “
            {photo.topReply.text}”
          </p>
        )}
      </div>
    </div>
  );
}

export interface EditorialShareCardProps {
  slide: WrappedSlide;
  chatName: string;
  year: number;
  isDemo?: boolean;
  scale?: number;
}

export const EditorialShareCard = forwardRef<HTMLDivElement, EditorialShareCardProps>(
  function EditorialShareCard({ slide, chatName, year, isDemo, scale = 1 }, ref) {
    const palette = getSlidePalette(slide.kind);

    return (
      <div
        ref={ref}
        className="editorial-root relative flex flex-col justify-between overflow-hidden select-none"
        style={{
          width: 540,
          height: 960,
          padding: '44px 38px 36px',
          backgroundColor: palette.bg,
          color: palette.fg,
          transform: scale === 1 ? undefined : `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <CardBackdrop palette={palette} />

        {/* Top poster header bar (metadata strip, never an eyebrow above h1) */}
        <div
          className="relative z-10 flex items-center justify-between pb-3.5"
          style={{ borderBottom: `2px solid ${palette.border}` }}
        >
          <span className="editorial-mono text-xs font-bold uppercase tracking-wider truncate max-w-[330px]">
            {chatName}
          </span>
          <span
            className="editorial-mono rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            {isDemo ? `DEMO · ${year}` : `WRAPPED ${year}`}
          </span>
        </div>

        {/* Main poster content */}
        <div className="relative z-10 my-auto flex flex-col gap-5 py-5">
          <h2 className="editorial-display text-[40px] uppercase leading-[0.95]">
            {slide.headline}
          </h2>

          {slide.subhead && (
            <p className="text-[16px] font-bold leading-snug" style={{ color: palette.muted }}>
              {slide.subhead}
            </p>
          )}

          <CardSlideBody slide={slide} palette={palette} />
        </div>

        {/* Bottom verdict & stamp */}
        <div
          className="relative z-10 flex flex-col gap-3 pt-4"
          style={{ borderTop: `2px solid ${palette.border}` }}
        >
          <p className="text-[15px] font-semibold leading-snug">{slide.verdict}</p>
          <div className="flex items-center justify-between editorial-mono text-[11px] font-bold uppercase" style={{ color: palette.muted }}>
            <span>GROUP CHAT WRAPPED {year}</span>
            <span>UNREDACTED RECEIPTS</span>
          </div>
        </div>
      </div>
    );
  },
);

function CardSlideBody({
  slide,
  palette,
}: {
  slide: WrappedSlide;
  palette: EditorialPalette;
}) {
  switch (slide.kind) {
    case 'opener':
      return (
        <div className="grid grid-cols-1 gap-3.5 mt-2">
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div className="editorial-display editorial-tabular text-6xl text-[#D9FF3F]">
              {slide.totalMessages.toLocaleString()}
            </div>
            <div className="editorial-mono mt-1 text-xs uppercase" style={{ color: palette.surfaceMuted }}>
              Total 2026 Messages
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display editorial-tabular text-4xl">{slide.castCount}</div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                Cast Members
              </div>
            </div>
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display editorial-tabular text-4xl">{slide.activeDays}</div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                Active Days
              </div>
            </div>
          </div>
        </div>
      );

    case 'macro-chaos': {
      const maxM = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display text-3xl" style={{ color: palette.accent }}>
                {slide.peakHourLabel}
              </div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                Peak ({slide.peakDayOfWeek})
              </div>
            </div>
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display editorial-tabular text-3xl" style={{ color: palette.accent }}>
                {slide.longestStreakDays}d
              </div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                Longest Streak
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div className="mb-3 flex justify-between editorial-mono text-[11px] font-bold uppercase">
              <span>Monthly Cadence</span>
              <span style={{ color: palette.accent }}>Peak: {slide.busiestMonth}</span>
            </div>
            <div className="flex h-44 items-end gap-1.5">
              {slide.monthlyCounts.map((m) => {
                const pct = Math.max(8, Math.round((m.count / maxM) * 100));
                const isPeak = m.count === maxM;
                return (
                  <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: isPeak ? palette.accent : 'rgba(255,248,236,0.36)',
                        }}
                      />
                    </div>
                    <span
                      className="editorial-mono text-[9px] font-bold uppercase"
                      style={{ color: isPeak ? palette.accent : palette.surfaceMuted }}
                    >
                      {m.month.slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    case 'the-incident':
      return (
        <div className="flex flex-col gap-3.5">
          <div
            className="flex items-center justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div>
              <div className="editorial-mono text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                {slide.dateLabel}
              </div>
              <div className="editorial-display text-2xl text-[#D9FF3F]">
                {slide.messageCount} TEXTS IN 24H
              </div>
            </div>
            <div className="editorial-display editorial-tabular text-4xl text-[#D9FF3F]">
              {slide.spikeMultiplier.toFixed(1)}×
            </div>
          </div>
          {slide.receipts.slice(0, 2).map((r) => (
            <CardReceipt key={r.id} receipt={r} palette={palette} />
          ))}
        </div>
      );

    case 'aged-like-milk': {
      const pair = slide.pairs[0];
      if (!pair) return null;
      return (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="editorial-display text-lg uppercase">{pair.label}</span>
            <span
              className="editorial-mono rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: palette.accent, color: palette.accentFg }}
            >
              {pair.daysApart} DAYS APART
            </span>
          </div>
          <CardReceipt receipt={pair.before} palette={palette} label="BEFORE" />
          <CardReceipt receipt={pair.after} palette={palette} label="AFTER" />
          <p className="text-sm font-bold" style={{ color: palette.muted }}>
            {pair.burn}
          </p>
        </div>
      );
    }

    case 'delusion-index':
      return (
        <div className="flex flex-col gap-3">
          <div
            className="flex items-baseline justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <span className="editorial-mono text-xs font-bold uppercase" style={{ color: palette.surfaceMuted }}>
              Trips Executed / Planned
            </span>
            <span className="editorial-display editorial-tabular text-4xl" style={{ color: palette.accent }}>
              {slide.executedCount} / {slide.plannedCount}
            </span>
          </div>
          {slide.items.slice(0, 3).map((it) => (
            <div
              key={it.planName}
              className="rounded-xl p-3.5"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="editorial-display text-lg uppercase">{it.planName}</span>
                <span className="editorial-mono text-xs font-bold" style={{ color: palette.accent }}>
                  {it.timesMentioned}×
                </span>
              </div>
              <p className="mt-1 text-xs" style={{ color: palette.surfaceMuted }}>
                {it.outcome}
              </p>
            </div>
          ))}
        </div>
      );

    case 'room-killer-monologue':
      return (
        <div className="flex flex-col gap-3.5">
          <div className="rounded-xl p-4" style={{ backgroundColor: '#FF4324', color: '#0B0908' }}>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="editorial-mono text-[10px] font-bold uppercase">Daytime Room Killer</div>
                <div className="editorial-display text-3xl uppercase">{slide.roomKiller.name}</div>
              </div>
              <div className="editorial-display editorial-tabular text-4xl">
                {slide.roomKiller.killCount} kills
              </div>
            </div>
            {slide.roomKiller.receipt && (
              <div className="mt-2.5">
                <CardReceipt
                  receipt={slide.roomKiller.receipt}
                  palette={getSlidePalette('the-incident')}
                />
              </div>
            )}
          </div>

          <div className="rounded-xl p-4" style={{ backgroundColor: '#D9FF3F', color: '#0B0B0D' }}>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="editorial-mono text-[10px] font-bold uppercase">Solo Monologue</div>
                <div className="editorial-display text-3xl uppercase">{slide.monologue.name}</div>
              </div>
              <div className="editorial-display editorial-tabular text-4xl">
                {slide.monologue.consecutiveCount} texts
              </div>
            </div>
            <div className="editorial-mono mt-1 text-xs font-bold uppercase">
              Unanswered for {slide.monologue.durationMins} straight minutes
            </div>
          </div>
        </div>
      );

    case 'tapback-politics':
      return (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-mono text-[10px] font-bold uppercase text-[#D9FF3F]">
                Certified Comedian
              </div>
              <div className="editorial-display mt-1 text-2xl uppercase">{slide.comedian.name}</div>
              <div className="editorial-display editorial-tabular mt-2 text-4xl text-[#D9FF3F]">
                {slide.comedian.laughsPer100.toFixed(1)}
              </div>
              <div className="editorial-mono text-[10px]" style={{ color: palette.surfaceMuted }}>
                Laughs / 100 msgs
              </div>
            </div>

            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-mono text-[10px] font-bold uppercase" style={{ color: palette.surfaceMuted }}>
                Into The Void
              </div>
              <div className="editorial-display mt-1 text-2xl uppercase">{slide.voidScreamer.name}</div>
              <div className="editorial-display editorial-tabular mt-2 text-4xl">
                {slide.voidScreamer.reactionRatePct.toFixed(1)}%
              </div>
              <div className="editorial-mono text-[10px]" style={{ color: palette.surfaceMuted }}>
                Reaction rate
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div className="editorial-mono text-[11px] font-bold uppercase text-[#D9FF3F]">
              Most Lopsided {slide.lopsidedPair.tapbackLabel}
            </div>
            <div className="editorial-display mt-1 text-2xl uppercase">
              {slide.lopsidedPair.fromName} → {slide.lopsidedPair.toName}
            </div>
            <div className="editorial-mono mt-2 text-sm font-bold">
              {slide.lopsidedPair.given} given vs. {slide.lopsidedPair.returned} returned
            </div>
          </div>
        </div>
      );

    case 'secret-one-on-one':
      return (
        <div className="flex flex-col gap-3.5">
          <div
            className="rounded-xl p-4 flex items-baseline justify-between"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <span className="editorial-display text-3xl uppercase">
              {slide.memberA} × {slide.memberB}
            </span>
            <span className="editorial-display editorial-tabular text-3xl" style={{ color: palette.accent }}>
              {slide.pairSharePct.toFixed(1)}%
            </span>
          </div>
          {slide.receipts.slice(0, 2).map((r) => (
            <CardReceipt key={r.id} receipt={r} palette={palette} />
          ))}
        </div>
      );

    case 'zero-context':
      return (
        <div className="flex flex-col gap-3">
          {slide.receipts.slice(0, 2).map((r) => (
            <CardReceipt key={r.id} receipt={r} palette={palette} label={r.exhibitLabel} />
          ))}
        </div>
      );

    case 'wildest-stories':
      return (
        <div className="flex flex-col gap-3">
          {slide.stories.slice(0, 2).map((st) => (
            <div
              key={st.id}
              className="rounded-xl p-3.5"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="text-[11px] font-bold uppercase opacity-75">
                #{st.rank} · {st.dateLabel} · {st.protagonist}
              </div>
              <div className="mt-1 text-base font-extrabold leading-tight">{st.title}</div>
              <p className="mt-1 text-xs leading-snug opacity-90">{st.recap}</p>
            </div>
          ))}
        </div>
      );

    case 'top-photos':
      return (
        <div className="flex flex-col gap-3">
          {slide.photos.slice(0, 2).map((p) => (
            <CardPhoto key={p.id} photo={p} palette={palette} />
          ))}
        </div>
      );

    case 'chat-eras':
      return (
        <div className="flex flex-col gap-2.5">
          {slide.eras.slice(0, 4).map((era) => (
            <div
              key={era.range}
              className="rounded-xl p-3.5"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="flex items-baseline justify-between">
                <span className="editorial-mono text-[11px] font-bold" style={{ color: palette.accent }}>
                  {era.range}
                </span>
                <span className="editorial-mono text-[11px]" style={{ color: palette.surfaceMuted }}>
                  {era.catchphrase}
                </span>
              </div>
              <div className="editorial-display mt-1 text-lg uppercase">{era.title}</div>
            </div>
          ))}
        </div>
      );

    case 'running-gags':
      return (
        <div className="flex flex-col gap-3">
          {slide.gags.slice(0, 3).map((g) => (
            <div
              key={g.phrase}
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="editorial-display text-xl uppercase">“{g.phrase}”</span>
                <span className="editorial-mono text-xs font-bold text-[#D9FF3F]">
                  {g.count}× ({g.topOffender})
                </span>
              </div>
              <p className="mt-1 text-xs" style={{ color: palette.surfaceMuted }}>
                {g.context}
              </p>
            </div>
          ))}
        </div>
      );

    case 'three-am-demon':
      return (
        <div className="flex flex-col gap-3.5">
          <div
            className="flex items-baseline justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div>
              <div className="editorial-display text-3xl uppercase" style={{ color: palette.accent }}>
                {slide.culpritName}
              </div>
              <div className="editorial-mono text-xs" style={{ color: palette.surfaceMuted }}>
                {slide.lateNightCount} texts · Peak {slide.peakLateHour}
              </div>
            </div>
            <div className="editorial-display editorial-tabular text-4xl" style={{ color: palette.accent }}>
              {slide.lateNightPct.toFixed(1)}%
            </div>
          </div>
          {slide.receipts.slice(0, 2).map((r) => (
            <CardReceipt key={r.id} receipt={r} palette={palette} />
          ))}
        </div>
      );

    case 'link-spammer':
      return (
        <div className="flex flex-col gap-3.5">
          <div
            className="flex items-baseline justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div>
              <div className="editorial-display text-3xl uppercase">{slide.culpritName}</div>
              <div className="editorial-mono text-xs" style={{ color: palette.surfaceMuted }}>
                {slide.ignoredCount} / {slide.totalSent} ignored
              </div>
            </div>
            <div className="editorial-display editorial-tabular text-4xl text-[#FFB800]">
              {slide.ignoreRatePct.toFixed(1)}%
            </div>
          </div>
          {slide.receipt && <CardReceipt receipt={slide.receipt} palette={palette} />}
        </div>
      );

    case 'dirty-deleter':
      return (
        <div className="flex flex-col gap-3">
          <div
            className="flex items-baseline justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div>
              <div className="editorial-mono text-[11px] uppercase text-[#D9FF3F]">Prime Unsender</div>
              <div className="editorial-display text-3xl uppercase">{slide.cowardName}</div>
            </div>
            <div className="editorial-display editorial-tabular text-5xl text-[#D9FF3F]">
              {slide.retractedCount}
            </div>
          </div>
          <div
            className="flex flex-col gap-2 rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            {slide.leaderboard.slice(0, 5).map((row) => (
              <div key={row.name} className="flex items-center justify-between text-sm font-bold">
                <span>{row.name}</span>
                <span className="editorial-mono text-xs">
                  <span className="text-[#D9FF3F]">{row.retracted} unsent</span> · {row.edited} edited
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'one-word-merchant':
      return (
        <div className="flex flex-col gap-3">
          <div
            className="rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div className="flex items-baseline justify-between">
              <span className="editorial-display text-3xl uppercase">{slide.merchantName}</span>
              <span className="editorial-display editorial-tabular text-4xl" style={{ color: palette.accent }}>
                {slide.oneWordPct.toFixed(1)}%
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {slide.topWords.slice(0, 4).map((w) => (
                <span
                  key={w.word}
                  className="editorial-mono rounded-full px-2.5 py-1 text-xs font-bold"
                  style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                >
                  “{w.word}” ×{w.count}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-xl p-4" style={{ backgroundColor: '#F7F2E4', color: '#0B0B0D' }}>
            <div className="editorial-mono text-[11px] font-bold uppercase text-[#095231]">
              Essay Writer
            </div>
            <div className="flex items-baseline justify-between">
              <span className="editorial-display text-2xl uppercase">{slide.essayWriterName}</span>
              <span className="editorial-display editorial-tabular text-3xl text-[#095231]">
                {slide.avgWordsPerMsg.toFixed(1)} w/msg
              </span>
            </div>
          </div>
        </div>
      );

    case 'yap-vs-ghost':
      return (
        <div className="flex flex-col gap-3.5">
          <div
            className="flex items-baseline justify-between rounded-xl p-4"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            <div>
              <div className="editorial-mono text-[10px] font-bold uppercase text-[#FFB800]">
                Yap Champion
              </div>
              <div className="editorial-display text-3xl uppercase">{slide.yapKing.name}</div>
            </div>
            <div className="editorial-display editorial-tabular text-3xl text-[#FFB800]">
              {slide.yapKing.count.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl p-4" style={{ backgroundColor: '#1535F5', color: '#FFF8EC' }}>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="editorial-mono text-[10px] font-bold uppercase text-[#D9FF3F]">
                  The Ghost
                </div>
                <div className="editorial-display text-3xl uppercase">{slide.ghost.name}</div>
              </div>
              <div className="editorial-display editorial-tabular text-3xl text-[#D9FF3F]">
                {slide.ghost.silentDays}d silent
              </div>
            </div>
          </div>
          {slide.ghost.comebackReceipt && (
            <CardReceipt receipt={slide.ghost.comebackReceipt} palette={palette} label="COMEBACK" />
          )}
        </div>
      );

    case 'left-on-crickets':
      return (
        <div className="flex flex-col gap-3">
          {slide.receipts.slice(0, 2).map((r) => (
            <CardReceipt key={r.id} receipt={r} palette={palette} label={r.silenceDuration} />
          ))}
        </div>
      );

    case 'cast-grid':
      return (
        <div className="grid grid-cols-2 gap-2.5">
          {slide.members.slice(0, 6).map((m, idx) => {
            const mp = getMemberPalette(idx);
            return (
              <div
                key={m.id}
                className="rounded-xl p-3"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="flex items-center gap-2">
                  <MemberMonogram member={m} bg={mp.bg} fg={mp.fg} size={32} />
                  <div className="min-w-0">
                    <div className="editorial-display text-base uppercase truncate">{m.name}</div>
                    <div className="editorial-mono text-[10px] truncate" style={{ color: '#D9FF3F' }}>
                      {m.signatureStatValue}
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug line-clamp-2" style={{ color: palette.surfaceMuted }}>
                  {m.archetypeTitle}
                </p>
              </div>
            );
          })}
        </div>
      );

    case 'diagnosis':
      return (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl p-4" style={{ backgroundColor: '#D9FF3F', color: '#0B0B0D' }}>
            <div className="editorial-mono text-[11px] font-bold uppercase">Official Diagnosis</div>
            <div className="editorial-display mt-1 text-2xl uppercase">{slide.diagnosisTitle}</div>
            <div className="editorial-mono mt-2 text-xs font-bold">
              {slide.seasonRating} · LEAK SURVIVAL: {slide.leakSurvivalPct}%
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl p-3.5" style={{ backgroundColor: '#1535F5', color: '#FFF8EC' }}>
              <div className="editorial-mono text-[10px] font-bold uppercase text-[#D9FF3F]">MVP</div>
              <div className="editorial-display mt-0.5 text-xl uppercase">{slide.mvp.name}</div>
            </div>
            <div className="rounded-xl p-3.5" style={{ backgroundColor: '#FF4324', color: '#0B0908' }}>
              <div className="editorial-mono text-[10px] font-bold uppercase">Menace</div>
              <div className="editorial-display mt-0.5 text-xl uppercase">
                {slide.biggestMenace.name}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {slide.posterStats.slice(0, 4).map((s) => (
              <div
                key={s.label}
                className="rounded-xl p-3"
                style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
              >
                <div className="editorial-mono text-[10px]" style={{ color: palette.surfaceMuted }}>
                  {s.label}
                </div>
                <div className="editorial-display editorial-tabular mt-0.5 text-2xl text-[#D9FF3F]">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
  }
}

export interface EditorialMemberCardProps {
  member: CastMember;
  memberIndex: number;
  chatName: string;
  year: number;
  isDemo?: boolean;
  scale?: number;
}

export const EditorialMemberCard = forwardRef<HTMLDivElement, EditorialMemberCardProps>(
  function EditorialMemberCard({ member, memberIndex, chatName, year, isDemo, scale = 1 }, ref) {
    const palette = getMemberPalette(memberIndex);

    return (
      <div
        ref={ref}
        className="editorial-root relative flex flex-col justify-between overflow-hidden select-none"
        style={{
          width: 540,
          height: 960,
          padding: '44px 38px 36px',
          backgroundColor: palette.bg,
          color: palette.fg,
          transform: scale === 1 ? undefined : `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <CardBackdrop palette={palette} />

        <div
          className="relative z-10 flex items-center justify-between pb-3.5"
          style={{ borderBottom: `2px solid ${palette.border}` }}
        >
          <span className="editorial-mono text-xs font-bold uppercase tracking-wider truncate max-w-[330px]">
            {chatName}
          </span>
          <span
            className="editorial-mono rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
            style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
          >
            {isDemo ? `DEMO · ${year}` : `DEFENDANT FILE`}
          </span>
        </div>

        <div className="relative z-10 my-auto flex flex-col gap-5 py-4">
          <div className="flex items-center gap-4">
            <MemberMonogram
              member={member}
              bg={palette.surface}
              fg={palette.surfaceFg}
              size={84}
            />
            <div className="min-w-0">
              <h2 className="editorial-display text-5xl uppercase leading-none truncate">
                {member.name}
              </h2>
              <p className="mt-2 text-lg font-bold leading-tight" style={{ color: palette.muted }}>
                {member.archetypeTitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display editorial-tabular text-4xl text-[#D9FF3F]">
                {member.signatureStatValue}
              </div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                {member.signatureStatLabel}
              </div>
            </div>
            <div
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surface, color: palette.surfaceFg }}
            >
              <div className="editorial-display editorial-tabular text-4xl">
                {member.sharePct.toFixed(1)}%
              </div>
              <div className="editorial-mono mt-1 text-[11px] uppercase" style={{ color: palette.surfaceMuted }}>
                {member.messageCount.toLocaleString()} texts
              </div>
            </div>
          </div>

          <p className="text-[17px] font-bold leading-snug">{member.fullRoast}</p>

          {member.signatureReceipt && (
            <CardReceipt
              receipt={member.signatureReceipt}
              palette={palette}
              label="EXHIBIT A"
            />
          )}
        </div>

        <div
          className="relative z-10 flex items-center justify-between pt-4 editorial-mono text-[11px] font-bold uppercase"
          style={{ borderTop: `2px solid ${palette.border}`, color: palette.muted }}
        >
          <span>CAST ROAST · {year}</span>
          <span>VERBATIM SQLITE RECEIPT</span>
        </div>
      </div>
    );
  },
);
