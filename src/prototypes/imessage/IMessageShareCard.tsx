import { forwardRef } from 'react';
import { ArrowUp, ChevronLeft, Plus, VolumeX } from 'lucide-react';
import type { CastMember, WrappedPayload, WrappedSlide } from '../../shared/types';
import {
  CommentaryNote,
  ContactAvatar,
  CourtroomTapbackBadge,
  IMSG,
  LinkPreviewBubble,
  MessageBubble,
  PhotoMediaBubble,
  TimestampDivider,
  UnsentBubble,
  getContactColor,
  getNameHue,
  getSlideSurfaceMode,
} from './primitives';
import { findCastMember, getSlideHeaderCopy } from './slideMeta';

function IosStatusBar({ dark }: { dark: boolean }) {
  const fg = dark ? '#FFFFFF' : '#111111';
  return (
    <div
      style={{ color: fg }}
      className="flex items-center justify-between px-7 pt-4 pb-2 select-none shrink-0"
    >
      <span className="text-[15px] font-semibold tracking-tight imsg-tabular">9:41</span>
      <div className="flex items-center gap-2">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
          <rect x="0.5" y="7.5" width="3" height="4" rx="1" fill={fg} />
          <rect x="5" y="5.5" width="3" height="6" rx="1" fill={fg} />
          <rect x="9.5" y="3" width="3" height="8.5" rx="1" fill={fg} />
          <rect x="14" y="0.5" width="3" height="11" rx="1" fill={fg} />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden="true">
          <path d="M1 4.2C4.8 0.9 11.2 0.9 15 4.2" stroke={fg} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M3.6 6.8C6 4.7 10 4.7 12.4 6.8" stroke={fg} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="10.2" r="1.4" fill={fg} />
        </svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none" aria-hidden="true">
          <rect x="0.75" y="1" width="21.5" height="10" rx="2.6" stroke={fg} strokeWidth="1.3" opacity="0.5" />
          <rect x="2.5" y="2.6" width="18" height="6.8" rx="1.4" fill={fg} />
          <path d="M23.5 4.2V7.8C24.5 7.4 25 6.8 25 6C25 5.2 24.5 4.6 23.5 4.2Z" fill={fg} opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}

function IosThreadHeader({
  chatName,
  cast,
  dark,
}: {
  chatName: string;
  cast: CastMember[];
  dark: boolean;
}) {
  return (
    <div
      className={`px-5 pb-3.5 pt-1 flex items-center justify-between border-b shrink-0 ${
        dark ? 'border-white/10' : 'border-black/8'
      }`}
    >
      <div className="flex items-center gap-1 text-[#007AFF]">
        <ChevronLeft size={22} strokeWidth={2.4} />
        <span className="text-[15px] font-medium imsg-tabular">2026</span>
      </div>

      <div className="flex flex-col items-center">
        <div className="flex items-center -space-x-2 mb-1">
          {cast.slice(0, 4).map((m) => (
            <ContactAvatar
              key={m.id}
              name={m.name}
              initials={m.initials}
              avatarUrl={m.avatarUrl}
              accentHue={m.accentHue}
              size={26}
              dark={dark}
              className={dark ? 'ring-2 ring-black' : 'ring-2 ring-white'}
            />
          ))}
        </div>
        <div
          className={`text-[13px] font-semibold tracking-tight leading-tight max-w-[240px] truncate ${
            dark ? 'text-white' : 'text-[#111111]'
          }`}
        >
          {chatName}
        </div>
        <div className={`text-[11px] imsg-tabular ${dark ? 'text-[#AEAEB2]' : 'text-[#636366]'}`}>
          {cast.length} People ›
        </div>
      </div>

      <span
        className={`text-[10.5px] font-bold tracking-tight px-2.5 py-0.5 rounded-full ${
          dark ? 'bg-white/12 text-[#D1D1D6]' : 'bg-black/6 text-[#3A3A3C]'
        }`}
      >
        UNWRAPPED
      </span>
    </div>
  );
}

function IosComposeFooter({ dark, label }: { dark: boolean; label: string }) {
  return (
    <div
      className={`px-5 py-4 border-t flex items-center gap-3 shrink-0 ${
        dark ? 'border-white/10 bg-[#0A0A0C]' : 'border-black/8 bg-[#F9F9FB]'
      }`}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
          dark ? 'bg-[#2C2C2E] text-[#AEAEB2]' : 'bg-[#E9E9EB] text-[#636366]'
        }`}
      >
        <Plus size={18} strokeWidth={2.4} />
      </div>
      <div
        className={`flex-1 rounded-full border px-4 py-1.5 flex items-center justify-between text-[13px] ${
          dark
            ? 'border-white/15 bg-[#1C1C1E] text-[#D1D1D6]'
            : 'border-black/12 bg-white text-[#525257]'
        }`}
      >
        <span className="truncate font-semibold">{label}</span>
        <span
          style={{ backgroundColor: dark ? IMSG.blueDark : IMSG.blueLight }}
          className="w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0 ml-2"
        >
          <ArrowUp size={14} strokeWidth={2.6} />
        </span>
      </div>
    </div>
  );
}

/* =========================================================================
 * 1. BESPOKE 540×960 SLIDE SHAREOUT CARD
 * ======================================================================= */
export interface IMessageShareCardProps {
  slide: WrappedSlide;
  data: WrappedPayload;
}

export const IMessageShareCard = forwardRef<HTMLDivElement, IMessageShareCardProps>(
  function IMessageShareCard({ slide, data }, ref) {
    const mode = getSlideSurfaceMode(slide.kind);
    const dark = mode === 'dark';

    return (
      <div
        ref={ref}
        style={{
          width: 540,
          height: 960,
          backgroundColor: dark ? IMSG.bgDark : IMSG.bgLight,
          color: dark ? '#FFFFFF' : '#111111',
        }}
        className="imsg-root flex flex-col overflow-hidden select-none relative"
      >
        <IosStatusBar dark={dark} />
        <IosThreadHeader chatName={data.chatName} cast={data.cast} dark={dark} />

        <div className="flex-1 px-6 py-5 flex flex-col justify-between overflow-hidden">
          {renderVerticalSlideBody(slide, data, dark)}
        </div>

        <IosComposeFooter
          dark={dark}
          label={`Group Chat Unwrapped ${data.year} · ${data.chatName}`}
        />
      </div>
    );
  },
);

function VerticalHeadline({
  slide,
  data,
  dark,
}: {
  slide: WrappedSlide;
  data: WrappedPayload;
  dark: boolean;
}) {
  const { categoryTitle, editorialSubtitle, contextLine } = getSlideHeaderCopy(slide, data);
  return (
    <div>
      <h2
        className={`text-[28px] font-bold leading-[1.08] tracking-[-0.03em] text-balance ${
          dark ? 'text-white' : 'text-[#111111]'
        }`}
      >
        {categoryTitle}
      </h2>
      {editorialSubtitle && (
        <p
          className={`mt-1.5 text-[15.5px] font-semibold leading-[1.28] ${
            dark ? 'text-[#0A84FF]' : 'text-[#007AFF]'
          }`}
        >
          {editorialSubtitle}
        </p>
      )}
      {contextLine && (
        <p
          className={`mt-1 text-[13px] leading-[1.35] ${
            dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
          }`}
        >
          {contextLine}
        </p>
      )}
    </div>
  );
}

function VerticalAvatar({
  data,
  idOrName,
  size = 38,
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

function renderVerticalSlideBody(slide: WrappedSlide, data: WrappedPayload, dark: boolean) {
  switch (slide.kind) {
    case 'opener': {
      const header = getSlideHeaderCopy(slide, data);
      return (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-5">
          <div className="flex items-center -space-x-3">
            {data.cast.slice(0, 6).map((m) => (
              <ContactAvatar
                key={m.id}
                name={m.name}
                initials={m.initials}
                avatarUrl={m.avatarUrl}
                accentHue={m.accentHue}
                size={52}
                dark
                className="ring-[3px] ring-black"
              />
            ))}
          </div>

          <h2 className="text-[36px] font-bold leading-[1.04] tracking-[-0.035em] text-white text-balance">
            {header.categoryTitle}
          </h2>

          {header.editorialSubtitle && (
            <p className="text-[19px] text-[#0A84FF] font-semibold leading-[1.25] text-balance">
              {header.editorialSubtitle}
            </p>
          )}

          <div className="w-full grid grid-cols-3 gap-3 border-y border-white/12 py-5">
            <div>
              <div className="text-[28px] font-bold text-[#0A84FF] imsg-tabular">
                {slide.totalMessages.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#AEAEB2]">Messages</div>
            </div>
            <div>
              <div className="text-[28px] font-bold text-white imsg-tabular">
                {slide.activeDays}
              </div>
              <div className="text-[12px] text-[#AEAEB2]">Active Days</div>
            </div>
            <div>
              <div className="text-[28px] font-bold text-white imsg-tabular">
                {slide.castCount}
              </div>
              <div className="text-[12px] text-[#AEAEB2]">Members</div>
            </div>
          </div>

          <CommentaryNote dark className="text-[14.5px] text-center">
            {slide.verdict}
          </CommentaryNote>
        </div>
      );
    }

    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />

          <div className="rounded-[20px] bg-[#F5F5F7] p-5">
            <div className="flex items-baseline justify-between mb-4">
              <span className="text-[40px] font-bold leading-none text-[#007AFF] imsg-tabular tracking-[-0.035em]">
                {slide.totalMessages.toLocaleString()}
              </span>
              <span className="text-[12.5px] font-semibold text-[#FF3B30] imsg-tabular">
                Peak: {slide.busiestMonth}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1.5 items-end h-40">
              {slide.monthlyCounts.map((m) => {
                const isPeak = m.count === maxCount;
                const h = Math.max(10, Math.round((m.count / maxCount) * 100));
                return (
                  <div key={m.month} className="flex flex-col items-center h-full justify-end">
                    <div
                      style={{
                        height: `${h}%`,
                        backgroundColor: isPeak ? IMSG.redLight : IMSG.blueLight,
                      }}
                      className="w-full rounded-t-[6px]"
                    />
                    <span className="mt-1.5 text-[10px] font-semibold text-[#525257]">
                      {m.month.slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-black/8 grid grid-cols-3 gap-2">
              <div>
                <div className="text-[11px] text-[#636366]">Peak Hour</div>
                <div className="text-[17px] font-bold text-[#111111] imsg-tabular">
                  {slide.peakHourLabel}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#636366]">Busiest Day</div>
                <div className="text-[17px] font-bold text-[#111111]">{slide.peakDayOfWeek}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#636366]">Streak</div>
                <div className="text-[17px] font-bold text-[#007AFF] imsg-tabular">
                  {slide.longestStreakDays}d
                </div>
              </div>
            </div>
          </div>

          <CommentaryNote dark={false} className="text-[14px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );
    }

    case 'the-incident':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />

          <div className="flex items-baseline gap-6 py-2 border-y border-white/12">
            <div>
              <div className="text-[36px] font-bold text-[#FF453A] leading-none imsg-tabular">
                {slide.spikeMultiplier.toFixed(1)}×
              </div>
              <div className="text-[12px] text-[#AEAEB2] mt-1">Busier than normal</div>
            </div>
            <div>
              <div className="text-[36px] font-bold text-white leading-none imsg-tabular">
                {slide.messageCount}
              </div>
              <div className="text-[12px] text-[#AEAEB2] mt-1">{slide.dateLabel}</div>
            </div>
          </div>

          <div className="rounded-[20px] bg-[#1C1C1E] border border-white/10 p-4 flex flex-col gap-3.5">
            <TimestampDivider label={`iMessage · ${slide.dateLabel}`} dark />
            {slide.receipts.slice(0, 2).map((r) => (
              <MessageBubble key={r.id} receipt={r} cast={data.cast} dark compact />
            ))}
          </div>

          <CommentaryNote dark className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'aged-like-milk': {
      const pair = slide.pairs[0];
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />

          {pair && (
            <div className="rounded-[20px] bg-[#F5F5F7] border border-black/6 p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-[#111111]">{pair.label}</span>
                <span className="rounded-full bg-[#FF3B30] text-white px-2.5 py-0.5 text-[11px] font-semibold imsg-tabular">
                  {pair.daysApart}d later
                </span>
              </div>
              <div className="rounded-[14px] bg-white p-3 border border-black/6">
                <MessageBubble receipt={pair.before} cast={data.cast} dark={false} compact />
              </div>
              <TimestampDivider label={`${pair.daysApart} days later`} dark={false} />
              <div className="rounded-[14px] bg-white p-3 border border-black/6">
                <MessageBubble receipt={pair.after} cast={data.cast} dark={false} compact />
              </div>
              <div className="text-[13px] font-semibold text-[#3A3A3C]">{pair.burn}</div>
            </div>
          )}

          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );
    }

    case 'delusion-index':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[18px] bg-[#F5F5F7] p-4">
              <div className="text-[40px] font-bold leading-none text-[#111111] imsg-tabular">
                {slide.plannedCount}
              </div>
              <div className="text-[12px] text-[#636366] mt-1">Plans proposed</div>
            </div>
            <div className="rounded-[18px] bg-[#F5F5F7] p-4">
              <div className="text-[40px] font-bold leading-none text-[#FF3B30] imsg-tabular">
                {slide.executedCount}
              </div>
              <div className="text-[12px] text-[#636366] mt-1">Actually happened</div>
            </div>
          </div>

          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.items.slice(0, 3).map((item, i) => (
              <div key={`${item.planName}-${i}`} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[14.5px] font-bold text-[#111111] truncate">{item.planName}</div>
                  <div className="text-[12px] text-[#525257] truncate">{item.outcome}</div>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#007AFF] imsg-tabular">
                  {item.timesMentioned}×
                </span>
              </div>
            ))}
          </div>

          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'room-killer-monologue':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <VerticalAvatar data={data} idOrName={slide.roomKiller.name} size={36} dark />
                <div>
                  <div className="text-[16px] font-bold text-white">{slide.roomKiller.name}</div>
                  <div className="text-[11.5px] text-[#AEAEB2]">Daytime Room Killer</div>
                </div>
              </div>
              <span className="text-[28px] font-bold text-[#FF453A] imsg-tabular">
                {slide.roomKiller.killCount} kills
              </span>
            </div>
            {slide.roomKiller.receipt && (
              <MessageBubble receipt={slide.roomKiller.receipt} cast={data.cast} dark compact />
            )}
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FF6961]">
              <VolumeX size={13} />
              <span>6+ HOURS OF DAYTIME SILENCE FOLLOWED</span>
            </div>
          </div>

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-white">
                {slide.monologue.name} — Solo Monologue
              </span>
              <span className="text-[20px] font-bold text-[#0A84FF] imsg-tabular">
                {slide.monologue.consecutiveCount} texts
              </span>
            </div>
            {slide.monologue.receipts[0] && (
              <MessageBubble receipt={slide.monologue.receipts[0]} cast={data.cast} dark compact />
            )}
          </div>
        </>
      );

    case 'tapback-politics':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />

          <div className="flex flex-col gap-3">
            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <CourtroomTapbackBadge type="laugh" />
              <div className="flex-1 ml-2">
                <div className="text-[12px] font-semibold text-[#636366]">Funniest Member</div>
                <div className="text-[22px] font-bold text-[#111111]">{slide.comedian.name}</div>
                <div className="text-[13px] font-semibold text-[#007AFF] imsg-tabular">
                  {slide.comedian.laughsPer100.toFixed(1)} Laughs / 100 texts
                </div>
              </div>
            </div>

            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <CourtroomTapbackBadge type="question" />
              <div className="flex-1 ml-2">
                <div className="text-[12px] font-semibold text-[#636366]">Lowest Reaction Rate</div>
                <div className="text-[22px] font-bold text-[#111111]">{slide.voidScreamer.name}</div>
                <div className="text-[13px] font-semibold text-[#FF3B30] imsg-tabular">
                  {slide.voidScreamer.reactionRatePct.toFixed(1)}% reaction rate
                </div>
              </div>
            </div>

            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <CourtroomTapbackBadge type="love" />
              <div className="flex-1 ml-2">
                <div className="text-[12px] font-semibold text-[#636366]">Most One-Sided</div>
                <div className="text-[18px] font-bold text-[#111111]">
                  {slide.lopsidedPair.fromName} → {slide.lopsidedPair.toName}
                </div>
                <div className="text-[13px] font-semibold text-[#FF2D55] imsg-tabular">
                  Gave {slide.lopsidedPair.given} {slide.lopsidedPair.tapbackLabel} · Got{' '}
                  {slide.lopsidedPair.returned} back
                </div>
              </div>
            </div>
          </div>

          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'secret-one-on-one':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />

          <div className="flex items-center justify-between rounded-[18px] bg-[#F5F5F7] p-4">
            <div className="flex items-center gap-2.5">
              <VerticalAvatar data={data} idOrName={slide.memberA} size={40} />
              <span className="font-bold text-[#636366]">⇄</span>
              <VerticalAvatar data={data} idOrName={slide.memberB} size={40} />
              <div className="text-[17px] font-bold text-[#111111] ml-1">
                {slide.memberA} &amp; {slide.memberB}
              </div>
            </div>
            <span className="text-[22px] font-bold text-[#007AFF] imsg-tabular">
              {slide.pairSharePct.toFixed(0)}%
            </span>
          </div>

          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex flex-col gap-3">
            {slide.receipts.slice(0, 3).map((r) => (
              <MessageBubble key={r.id} receipt={r} cast={data.cast} dark={false} compact />
            ))}
          </div>

          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'zero-context':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />
          <div className="flex flex-col gap-3.5">
            {slide.receipts.slice(0, 3).map((r) => (
              <div key={r.id} className="rounded-[18px] bg-[#1C1C1E] p-3.5">
                <MessageBubble receipt={r} cast={data.cast} dark compact />
              </div>
            ))}
          </div>
          <CommentaryNote dark className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'wildest-stories': {
      const lead = slide.stories[0];
      const runners = slide.stories.slice(1, 3);
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          {lead && (
            <div className="rounded-[18px] bg-[#F5F5F7] border border-black/6 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#007AFF] text-white px-2.5 py-0.5 text-[11px] font-bold">
                  #1 Story of the Year
                </span>
                <span className="text-[11.5px] font-semibold text-[#636366] imsg-tabular">
                  {lead.dateLabel}
                </span>
              </div>
              <div className="text-[17px] font-bold text-[#111111] leading-tight">{lead.title}</div>
              <p className="text-[13px] leading-[1.42] text-[#3A3A3C]">{lead.recap}</p>
              <div className="rounded-[14px] bg-white border border-black/6 p-3 flex flex-col gap-2.5">
                {lead.receipts.slice(0, 2).map((r) => (
                  <MessageBubble key={r.id} receipt={r} cast={data.cast} dark={false} compact />
                ))}
              </div>
            </div>
          )}
          {runners.length > 0 && (
            <div className="rounded-[16px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
              {runners.map((st) => (
                <div key={st.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#111111] truncate">
                      #{st.rank} {st.title}
                    </div>
                    <div className="text-[11.5px] text-[#525257] truncate">{st.protagonist}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#636366] shrink-0 imsg-tabular">
                    {st.dateLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      );
    }

    case 'top-photos': {
      const lead = slide.photos[0];
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          {lead && (
            <PhotoMediaBubble photo={lead} cast={data.cast} dark={false} maxImageHeight={280} />
          )}
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );
    }

    case 'chat-eras':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.eras.slice(0, 4).map((era) => (
              <div key={era.range} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-bold text-[#007AFF] imsg-tabular">
                    {era.range}
                  </span>
                  <span className="text-[11.5px] text-[#636366] imsg-tabular">
                    {era.messageVolume.toLocaleString()} texts
                  </span>
                </div>
                <div className="text-[15.5px] font-bold text-[#111111] mt-0.5">{era.title}</div>
                <div className="text-[12.5px] text-[#525257] mt-0.5">{era.summary}</div>
              </div>
            ))}
          </div>
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'running-gags':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.gags.slice(0, 4).map((g, i) => (
              <div key={`${g.phrase}-${i}`} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[16px] font-bold text-[#111111] truncate">“{g.phrase}”</div>
                  <div className="text-[12px] text-[#525257] truncate">
                    Top user: {g.topOffender} ({g.sharePct}%)
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#007AFF] text-white px-2.5 py-0.5 text-[12px] font-bold imsg-tabular">
                  {g.count}×
                </span>
              </div>
            ))}
          </div>
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'three-am-demon':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />
          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <VerticalAvatar data={data} idOrName={slide.culpritName} size={40} dark />
              <div>
                <div className="text-[20px] font-bold text-white">{slide.culpritName}</div>
                <div className="text-[12.5px] text-[#AEAEB2] imsg-tabular">
                  {slide.lateNightCount} late-night texts · Peak {slide.peakLateHour}
                </div>
              </div>
            </div>
            <span className="text-[30px] font-bold text-[#BF5AF2] imsg-tabular">
              {slide.lateNightPct.toFixed(0)}%
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {slide.receipts.slice(0, 2).map((r) => (
              <MessageBubble key={r.id} receipt={r} cast={data.cast} dark compact />
            ))}
          </div>
          <CommentaryNote dark className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'link-spammer':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="flex items-baseline gap-5">
            <div>
              <div className="text-[48px] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.035em]">
                {slide.ignoreRatePct.toFixed(1)}%
              </div>
              <div className="text-[12px] font-semibold text-[#525257] mt-1">Ignored on arrival</div>
            </div>
            <div>
              <div className="text-[30px] font-bold leading-none text-[#111111] imsg-tabular">
                {slide.ignoredCount}/{slide.totalSent}
              </div>
              <div className="text-[12px] text-[#636366] mt-1">{slide.culpritName}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {slide.domainBreakdown.slice(0, 2).map((d) => (
              <LinkPreviewBubble
                key={d.domain}
                domain={d.domain}
                title={`Shared ${slide.platformLabel}`}
                countLabel={`${d.count} links`}
                dark={false}
              />
            ))}
          </div>

          {slide.receipt && (
            <MessageBubble receipt={slide.receipt} cast={data.cast} dark={false} compact />
          )}
        </>
      );

    case 'dirty-deleter': {
      const cowardIsMe = slide.cowardName.trim().toLowerCase() === 'you';
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />
          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2.5">
            <UnsentBubble senderName={slide.cowardName} align={cowardIsMe ? 'right' : 'left'} dark />
            <UnsentBubble senderName={slide.cowardName} align={cowardIsMe ? 'right' : 'left'} dark />
            <UnsentBubble
              senderName={slide.cowardName}
              align={cowardIsMe ? 'right' : 'left'}
              dark
              timestamp={`${slide.retractedCount} messages unsent in ${data.year}`}
            />
          </div>
          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2">
            {slide.leaderboard.slice(0, 4).map((r) => (
              <div key={r.name} className="flex items-center justify-between text-[13.5px] imsg-tabular">
                <span className="font-semibold text-white">{r.name}</span>
                <span className="text-[#AEAEB2]">
                  <strong className="text-[#FF453A]">{r.retracted}</strong> unsent · {r.edited} edited
                </span>
              </div>
            ))}
          </div>
          <CommentaryNote dark className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );
    }

    case 'one-word-merchant':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <span className="text-[20px] font-bold text-[#111111]">{slide.merchantName}</span>
              <span className="text-[26px] font-bold text-[#007AFF] imsg-tabular">
                {slide.oneWordPct.toFixed(0)}%
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {slide.topWords.slice(0, 4).map((w) => (
                <span
                  key={w.word}
                  className="rounded-full bg-white border border-black/8 py-1 px-3 text-[13.5px] font-semibold text-[#111111]"
                >
                  “{w.word}” ×{w.count}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-baseline justify-between">
            <div>
              <div className="text-[12px] text-[#636366]">Longest Messages</div>
              <div className="text-[20px] font-bold text-[#111111]">{slide.essayWriterName}</div>
            </div>
            <span className="text-[26px] font-bold text-[#111111] imsg-tabular">
              {slide.avgWordsPerMsg.toFixed(1)} w/msg
            </span>
          </div>
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'yap-vs-ghost':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[18px] bg-[#F5F5F7] p-4">
              <div className="text-[11.5px] text-[#636366]">Most Messages</div>
              <div className="text-[20px] font-bold text-[#111111] mt-0.5">{slide.yapKing.name}</div>
              <div className="text-[28px] font-bold text-[#007AFF] imsg-tabular mt-1">
                {slide.yapKing.count.toLocaleString()}
              </div>
            </div>
            <div className="rounded-[18px] bg-[#F5F5F7] p-4">
              <div className="text-[11.5px] text-[#636366]">Biggest Ghost</div>
              <div className="text-[20px] font-bold text-[#111111] mt-0.5">{slide.ghost.name}</div>
              <div className="text-[28px] font-bold text-[#111111] imsg-tabular mt-1">
                {slide.ghost.silentDays}d
              </div>
            </div>
          </div>
          {slide.ghost.comebackReceipt && (
            <MessageBubble receipt={slide.ghost.comebackReceipt} cast={data.cast} dark={false} compact />
          )}
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'left-on-crickets':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />
          <div className="flex flex-col gap-3">
            {slide.receipts.slice(0, 2).map((r) => (
              <div key={r.id} className="rounded-[18px] bg-[#1C1C1E] p-3.5">
                <MessageBubble
                  receipt={r}
                  cast={data.cast}
                  dark
                  compact
                  statusText={`Ignored for ${r.silenceDuration}`}
                />
              </div>
            ))}
          </div>
          <CommentaryNote dark className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'cast-grid':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.members.slice(0, 6).map((m) => (
              <div key={m.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ContactAvatar
                    name={m.name}
                    initials={m.initials}
                    avatarUrl={m.avatarUrl}
                    accentHue={m.accentHue}
                    size={34}
                  />
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-bold text-[#111111] truncate">{m.name}</div>
                    <div className="text-[12px] font-semibold text-[#007AFF] truncate">
                      {m.archetypeTitle}
                    </div>
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-[#525257] imsg-tabular shrink-0">
                  {m.signatureStatValue}
                </span>
              </div>
            ))}
          </div>
          <CommentaryNote dark={false} className="text-[13.5px]">
            {slide.verdict}
          </CommentaryNote>
        </>
      );

    case 'diagnosis':
      return (
        <>
          <VerticalHeadline slide={slide} data={data} dark />

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex items-center justify-between">
            <div>
              <div className="text-[12px] text-[#AEAEB2]">Leak Survival Odds</div>
              <div className="text-[13px] font-semibold text-white mt-0.5">
                Rating: {slide.seasonRating}
              </div>
            </div>
            <span className="text-[40px] font-bold text-[#FF453A] imsg-tabular leading-none">
              {slide.leakSurvivalPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {slide.posterStats.slice(0, 4).map((st) => (
              <div key={st.label} className="rounded-[14px] bg-[#1C1C1E] px-3.5 py-2.5">
                <div className="text-[18px] font-bold text-white imsg-tabular">{st.value}</div>
                <div className="text-[10.5px] text-[#AEAEB2]">{st.label}</div>
              </div>
            ))}
          </div>

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 divide-y divide-white/10 text-[13px]">
            <div className="pb-2.5 flex items-center justify-between">
              <span className="font-semibold text-[#30D158]">MVP</span>
              <span className="font-bold text-white">{slide.mvp.name}</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-semibold text-[#FF453A]">BIGGEST MENACE</span>
              <span className="font-bold text-white">{slide.biggestMenace.name}</span>
            </div>
            <div className="pt-2.5 text-[#D1D1D6] leading-[1.35]">
              <strong className="text-[#0A84FF]">{data.year + 1}:</strong> {slide.prediction2027}
            </div>
          </div>
        </>
      );
  }
}

/* =========================================================================
 * 2. BESPOKE 540×960 iOS CONTACT-POSTER MEMBER ROAST CARD
 * ======================================================================= */
export interface IMessageMemberCardProps {
  member: CastMember;
  cast?: CastMember[];
  chatName: string;
  year: number;
}

export const IMessageMemberCard = forwardRef<HTMLDivElement, IMessageMemberCardProps>(
  function IMessageMemberCard({ member, cast = [], chatName, year }, ref) {
    const posterBg = getContactColor(member.accentHue, true);

    return (
      <div
        ref={ref}
        style={{
          width: 540,
          height: 960,
          backgroundColor: '#000000',
          color: '#FFFFFF',
        }}
        className="imsg-root flex flex-col overflow-hidden select-none relative"
      >
        <div
          style={{
            background: `linear-gradient(180deg, ${posterBg} 0%, #0A0A0C 100%)`,
          }}
          className="flex flex-col items-center pt-4 pb-8 px-6 shrink-0"
        >
          <div className="w-full">
            <IosStatusBar dark />
          </div>

          <div className="mt-4 flex flex-col items-center text-center">
            <ContactAvatar
              name={member.name}
              initials={member.initials}
              avatarUrl={member.avatarUrl}
              accentHue={member.accentHue}
              size={114}
              dark
              className="ring-4 ring-white/25 shadow-xl"
            />
            <h2 className="mt-4 text-[44px] font-bold leading-none tracking-[-0.035em] text-white">
              {member.name}
            </h2>
            <div className="mt-2.5 rounded-full bg-black/45 px-4 py-1 text-[15px] font-semibold text-white">
              {member.archetypeTitle}
            </div>
          </div>
        </div>

        <div className="flex-1 bg-black px-6 pb-5 flex flex-col justify-between">
          <div className="grid grid-cols-2 gap-3 -mt-3">
            <div className="rounded-[18px] bg-[#1C1C1E] px-4 py-3.5">
              <div className="text-[26px] font-bold text-white imsg-tabular leading-tight">
                {member.messageCount.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#AEAEB2] imsg-tabular">
                Messages ({member.sharePct.toFixed(1)}%)
              </div>
            </div>
            <div className="rounded-[18px] bg-[#1C1C1E] px-4 py-3.5">
              <div className="text-[26px] font-bold text-[#0A84FF] imsg-tabular leading-tight">
                {member.signatureStatValue}
              </div>
              <div className="text-[12px] text-[#AEAEB2]">{member.signatureStatLabel}</div>
            </div>
          </div>

          <CommentaryNote dark className="text-[14.5px] leading-[1.45]">
            {member.fullRoast}
          </CommentaryNote>

          {member.signatureReceipt && (
            <div className="rounded-[18px] bg-[#1C1C1E] border border-white/10 p-4">
              <MessageBubble
                receipt={member.signatureReceipt}
                cast={cast.length ? cast : [member]}
                dark
                compact
              />
            </div>
          )}

          <div className="flex items-center justify-between text-[12px] font-semibold text-[#8E8E93] pt-2 border-t border-white/10 imsg-tabular">
            <span>Group Chat Unwrapped {year}</span>
            <span>{chatName}</span>
          </div>
        </div>
      </div>
    );
  },
);
