import { forwardRef } from 'react';
import { ArrowUp, ChevronLeft, Plus, VolumeX } from 'lucide-react';
import type { CastMember, WrappedPayload, WrappedSlide } from '../../shared/types';
import {
  ContactAvatar,
  CourtroomTapbackBadge,
  IMSG,
  LinkPreviewBubble,
  MessageBubble,
  PhotoMediaBubble,
  SimpleBubble,
  TimestampDivider,
  UnsentBubble,
  getContactColor,
  getNameHue,
  getSlideSurfaceMode,
} from './primitives';

/** Authentic crisp SVG iOS Status Bar (9:41 + signal + wifi + battery) */
function IosStatusBar({ dark }: { dark: boolean }) {
  const fg = dark ? '#FFFFFF' : '#111111';
  return (
    <div
      style={{ color: fg }}
      className="flex items-center justify-between px-7 pt-4 pb-2 select-none shrink-0"
    >
      <span className="text-[15px] font-semibold tracking-tight imsg-tabular">9:41</span>
      <div className="flex items-center gap-2">
        {/* Cellular bars */}
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
          <rect x="0.5" y="7.5" width="3" height="4" rx="1" fill={fg} />
          <rect x="5" y="5.5" width="3" height="6" rx="1" fill={fg} />
          <rect x="9.5" y="3" width="3" height="8.5" rx="1" fill={fg} />
          <rect x="14" y="0.5" width="3" height="11" rx="1" fill={fg} />
        </svg>
        {/* Wi-Fi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden="true">
          <path
            d="M1 4.2C4.8 0.9 11.2 0.9 15 4.2"
            stroke={fg}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M3.6 6.8C6 4.7 10 4.7 12.4 6.8"
            stroke={fg}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="8" cy="10.2" r="1.4" fill={fg} />
        </svg>
        {/* Battery */}
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none" aria-hidden="true">
          <rect x="0.75" y="1" width="21.5" height="10" rx="2.6" stroke={fg} strokeWidth="1.3" opacity="0.5" />
          <rect x="2.5" y="2.6" width="18" height="6.8" rx="1.4" fill={fg} />
          <path d="M23.5 4.2V7.8C24.5 7.4 25 6.8 25 6C25 5.2 24.5 4.6 23.5 4.2Z" fill={fg} opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}

/** Authentic iOS Messages top thread bar */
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
        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
          dark ? 'bg-white/10 text-[#AEAEB2]' : 'bg-black/6 text-[#525257]'
        }`}
      >
        WRAPPED
      </span>
    </div>
  );
}

/** Authentic iMessage bottom compose bar footer */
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
            ? 'border-white/15 bg-[#1C1C1E] text-[#AEAEB2]'
            : 'border-black/12 bg-white text-[#636366]'
        }`}
      >
        <span className="truncate font-medium">{label}</span>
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

        {/* Main 9:16 Content Stage */}
        <div className="flex-1 px-6 py-5 flex flex-col justify-between overflow-hidden">
          {renderVerticalSlideBody(slide, data, dark)}
        </div>

        <IosComposeFooter
          dark={dark}
          label={`iMessage · ${data.chatName} (${data.year})`}
        />
      </div>
    );
  },
);

function VerticalHeadline({
  headline,
  subhead,
  dark,
}: {
  headline: string;
  subhead?: string;
  dark: boolean;
}) {
  return (
    <div>
      <h2
        className={`text-[32px] font-bold leading-[1.06] tracking-[-0.03em] text-balance ${
          dark ? 'text-white' : 'text-[#111111]'
        }`}
      >
        {headline}
      </h2>
      {subhead && (
        <p
          className={`mt-1.5 text-[14.5px] leading-[1.35] ${
            dark ? 'text-[#AEAEB2]' : 'text-[#525257]'
          }`}
        >
          {subhead}
        </p>
      )}
    </div>
  );
}

function renderVerticalSlideBody(slide: WrappedSlide, data: WrappedPayload, dark: boolean) {
  switch (slide.kind) {
    case 'opener':
      return (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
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

          <h2 className="text-[46px] font-bold leading-[0.98] tracking-[-0.035em] text-white text-balance">
            {slide.headline}
          </h2>

          <p className="text-[17px] text-[#AEAEB2] font-medium">
            {slide.subhead || slide.seasonSubtitle}
          </p>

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
              <div className="text-[12px] text-[#AEAEB2]">Defendants</div>
            </div>
          </div>

          <SimpleBubble side="right" dark tone="blue" className="text-[15.5px] font-medium text-left">
            {slide.verdict}
          </SimpleBubble>
        </div>
      );

    case 'macro-chaos': {
      const maxCount = Math.max(1, ...slide.monthlyCounts.map((m) => m.count));
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="rounded-[20px] bg-[#F5F5F7] p-5">
            <div className="flex items-baseline justify-between mb-4">
              <span className="text-[42px] font-bold leading-none text-[#007AFF] imsg-tabular tracking-[-0.035em]">
                {slide.totalMessages.toLocaleString()}
              </span>
              <span className="text-[12.5px] font-semibold text-[#FF3B30] imsg-tabular">
                Peak: {slide.busiestMonth}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1.5 items-end h-44">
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
                <div className="text-[11px] text-[#636366]">Chaos Day</div>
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

          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14.5px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );
    }

    case 'the-incident':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />

          <div className="flex items-center justify-between rounded-[16px] bg-[#1C1C1E] px-5 py-3.5">
            <div>
              <div className="text-[30px] font-bold leading-none text-[#FF453A] imsg-tabular">
                {slide.spikeMultiplier.toFixed(1)}×
              </div>
              <div className="text-[11.5px] text-[#AEAEB2] mt-1">Volume Spike</div>
            </div>
            <div className="text-right">
              <div className="text-[30px] font-bold leading-none text-white imsg-tabular">
                {slide.messageCount}
              </div>
              <div className="text-[11.5px] text-[#AEAEB2] mt-1">{slide.dateLabel}</div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <TimestampDivider label={slide.episodeTitle} dark />
            {slide.receipts.slice(0, 2).map((r, i) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side={i % 2 === 1 ? 'right' : 'left'}
                dark
                compact
                exportMode
                allowBlurToggle={false}
              />
            ))}
          </div>

          <SimpleBubble side="right" dark tone="blue" className="text-[14px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'aged-like-milk': {
      const pairs = slide.pairs.slice(0, 2);
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="flex flex-col gap-3">
            {pairs.map((pair) => (
              <div
                key={pair.id}
                className="rounded-[18px] bg-[#F5F5F7] p-3.5 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#111111]">{pair.label}</span>
                  <span className="rounded-full bg-[#FF3B30] text-white px-2 py-0.5 text-[11px] font-semibold imsg-tabular">
                    {pair.daysApart}d later
                  </span>
                </div>

                <MessageBubble
                  receipt={pair.before}
                  side="left"
                  dark={false}
                  compact
                  exportMode
                  allowBlurToggle={false}
                />

                <MessageBubble
                  receipt={pair.after}
                  side="right"
                  dark={false}
                  compact
                  exportMode
                  allowBlurToggle={false}
                />

                <p className="text-[12px] font-semibold text-[#525257] pt-1 border-t border-black/8">
                  {pair.burn}
                </p>
              </div>
            ))}
          </div>

          <SimpleBubble side="right" dark={false} tone="blue" className="text-[13.5px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );
    }

    case 'room-killer-monologue':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-bold text-white">
                {slide.roomKiller.name} — Room Killer
              </span>
              <span className="text-[20px] font-bold text-[#FF453A] imsg-tabular">
                {slide.roomKiller.killCount} kills
              </span>
            </div>
            {slide.roomKiller.receipt && (
              <MessageBubble
                receipt={slide.roomKiller.receipt}
                side="left"
                dark
                compact
                exportMode
                allowBlurToggle={false}
              />
            )}
            <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-[#FF6961]">
              <VolumeX size={13} />
              <span>Read by 5 · 6+ hours daytime silence</span>
            </div>
          </div>

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-bold text-white">
                {slide.monologue.name} — Solo Podcast
              </span>
              <span className="text-[20px] font-bold text-[#0A84FF] imsg-tabular">
                {slide.monologue.consecutiveCount} texts
              </span>
            </div>
            {slide.monologue.receipts.slice(0, 1).map((r) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side="right"
                dark
                compact
                exportMode
                allowBlurToggle={false}
              />
            ))}
          </div>

          <p className="text-[13.5px] text-[#AEAEB2] leading-[1.4]">{slide.verdict}</p>
        </>
      );

    case 'link-spammer':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="flex items-baseline justify-between rounded-[18px] bg-[#F5F5F7] px-5 py-4">
            <div>
              <div className="text-[46px] font-bold leading-none text-[#FF3B30] imsg-tabular tracking-[-0.03em]">
                {slide.ignoreRatePct.toFixed(1)}%
              </div>
              <div className="text-[12.5px] font-semibold text-[#525257] mt-1">Ignored Rate</div>
            </div>
            <div className="text-right">
              <div className="text-[28px] font-bold text-[#111111] imsg-tabular">
                {slide.ignoredCount}/{slide.totalSent}
              </div>
              <div className="text-[12.5px] text-[#636366]">{slide.platformLabel}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {slide.domainBreakdown.slice(0, 2).map((d) => (
              <LinkPreviewBubble
                key={d.domain}
                domain={d.domain}
                title={`Sent by ${slide.culpritName}`}
                countLabel={`${d.count} links`}
                status="Delivered · Ignored"
                dark={false}
              />
            ))}
          </div>

          {slide.receipt && (
            <MessageBubble
              receipt={slide.receipt}
              side="left"
              dark={false}
              compact
              exportMode
              allowBlurToggle={false}
            />
          )}

          <p className="text-[13.5px] text-[#525257] leading-[1.4]">{slide.verdict}</p>
        </>
      );

    case 'dirty-deleter': {
      const maxRet = Math.max(1, ...slide.leaderboard.map((r) => r.retracted));
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />

          <div className="flex flex-col gap-2.5">
            <UnsentBubble senderName={slide.cowardName} align="left" dark />
            <UnsentBubble senderName={slide.cowardName} align="right" dark />
            <UnsentBubble
              senderName={slide.cowardName}
              align="left"
              dark
              timestamp={`${slide.retractedCount} messages unsent in ${data.year}`}
            />
          </div>

          <div className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2.5">
            {slide.leaderboard.slice(0, 5).map((row, i) => (
              <div key={row.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-white">{row.name}</span>
                  <span className="imsg-tabular text-[#AEAEB2]">
                    <strong className="text-[#FF453A]">{row.retracted}</strong> unsent · {row.edited} edited
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    style={{
                      width: `${Math.max(8, Math.round((row.retracted / maxRet) * 100))}%`,
                      backgroundColor: i === 0 ? IMSG.redDark : IMSG.blueDark,
                    }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>

          <SimpleBubble side="right" dark tone="blue" className="text-[13.5px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );
    }

    case 'tapback-politics':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />

          <div className="flex flex-col gap-3.5">
            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-semibold text-[#636366]">Certified Comedian</div>
                <div className="text-[24px] font-bold text-[#111111]">{slide.comedian.name}</div>
                <div className="text-[13px] font-semibold text-[#007AFF] imsg-tabular">
                  {slide.comedian.laughsPer100.toFixed(1)} Laughs / 100 msgs
                </div>
              </div>
              <CourtroomTapbackBadge type="laugh" />
            </div>

            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-semibold text-[#636366]">Screaming Into Void</div>
                <div className="text-[24px] font-bold text-[#111111]">
                  {slide.voidScreamer.name}
                </div>
                <div className="text-[13px] font-semibold text-[#FF3B30] imsg-tabular">
                  {slide.voidScreamer.reactionRatePct.toFixed(1)}% reaction rate
                </div>
              </div>
              <CourtroomTapbackBadge type="question" />
            </div>

            <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-semibold text-[#636366]">Most Lopsided Pair</div>
                <div className="text-[20px] font-bold text-[#111111]">
                  {slide.lopsidedPair.fromName} → {slide.lopsidedPair.toName}
                </div>
                <div className="text-[13px] font-semibold text-[#FF2D55] imsg-tabular">
                  {slide.lopsidedPair.given} given vs {slide.lopsidedPair.returned} returned
                </div>
              </div>
              <CourtroomTapbackBadge type="love" />
            </div>
          </div>

          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'top-photos': {
      const heroPhoto = slide.photos[0];
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          {heroPhoto && (
            <PhotoMediaBubble
              photo={heroPhoto}
              dark={false}
              exportMode
              allowBlurToggle={false}
              imageHeightClass="h-80"
            />
          )}
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );
    }

    case 'chat-eras':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.eras.slice(0, 4).map((era) => (
              <div key={era.range} className="px-4 py-3.5">
                <div className="flex items-center justify-between text-[12px] font-bold text-[#007AFF] imsg-tabular">
                  <span>{era.range}</span>
                  <span className="text-[#636366]">{era.messageVolume.toLocaleString()} msgs</span>
                </div>
                <div className="text-[16px] font-bold text-[#111111] mt-0.5">{era.title}</div>
                <div className="text-[13px] text-[#525257] mt-0.5">{era.summary}</div>
                <div className="text-[12.5px] font-semibold text-[#111111] mt-1">
                  {era.catchphrase}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[13.5px] text-[#525257] leading-[1.4]">{slide.verdict}</p>
        </>
      );

    case 'cast-grid':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead="Season 2026 Group Info" dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8 overflow-hidden">
            {slide.members.slice(0, 6).map((m) => (
              <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ContactAvatar
                    name={m.name}
                    initials={m.initials}
                    avatarUrl={m.avatarUrl}
                    accentHue={m.accentHue}
                    size={36}
                  />
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-[#111111] truncate">{m.name}</div>
                    <div className="text-[12px] font-semibold text-[#007AFF] truncate">
                      {m.archetypeTitle}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 imsg-tabular">
                  <div className="text-[13px] font-bold text-[#111111]">{m.signatureStatValue}</div>
                  <div className="text-[10.5px] text-[#636366]">{m.signatureStatLabel}</div>
                </div>
              </div>
            ))}
          </div>
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px] font-medium">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'diagnosis':
      return (
        <>
          <div>
            <h2 className="text-[38px] font-bold leading-[1.0] tracking-[-0.035em] text-white">
              {slide.headline}
            </h2>
            <p className="text-[16px] font-semibold text-[#0A84FF] mt-2">{slide.diagnosisTitle}</p>
          </div>

          <div className="rounded-[18px] bg-[#1C1C1E] p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-[#AEAEB2]">Leak Survival Odds</span>
              <span className="text-[36px] font-bold text-[#FF453A] imsg-tabular">
                {slide.leakSurvivalPct}%
              </span>
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${Math.max(4, slide.leakSurvivalPct)}%` }}
                className="h-full rounded-full bg-[#FF453A]"
              />
            </div>
            <div className="mt-3 text-[12.5px] font-semibold text-white imsg-tabular">
              Season Rating: {slide.seasonRating}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-[#1C1C1E] p-4">
              <div className="text-[11px] font-semibold text-[#30D158]">SEASON MVP</div>
              <div className="text-[20px] font-bold text-white mt-0.5">{slide.mvp.name}</div>
              <p className="text-[12px] text-[#D1D1D6] mt-1 leading-[1.35]">{slide.mvp.reason}</p>
            </div>
            <div className="rounded-[16px] bg-[#1C1C1E] p-4">
              <div className="text-[11px] font-semibold text-[#FF453A]">BIGGEST MENACE</div>
              <div className="text-[20px] font-bold text-white mt-0.5">
                {slide.biggestMenace.name}
              </div>
              <p className="text-[12px] text-[#D1D1D6] mt-1 leading-[1.35]">
                {slide.biggestMenace.reason}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {slide.posterStats.slice(0, 4).map((s) => (
              <div key={s.label} className="rounded-[14px] bg-[#1C1C1E] px-2.5 py-3 text-center">
                <div className="text-[17px] font-bold text-white imsg-tabular">{s.value}</div>
                <div className="text-[9.5px] text-[#AEAEB2] mt-0.5 truncate">{s.label}</div>
              </div>
            ))}
          </div>

          <SimpleBubble side="right" dark tone="blue" className="text-[13.5px] font-medium">
            2027 Prediction: {slide.prediction2027}
          </SimpleBubble>
        </>
      );

    /* Remaining dynamic slides (delusion-index, secret-one-on-one, zero-context, running-gags, three-am-demon, one-word-merchant, yap-vs-ghost, left-on-crickets) */
    case 'delusion-index':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="flex items-baseline gap-6 rounded-[18px] bg-[#F5F5F7] px-5 py-4">
            <div>
              <div className="text-[38px] font-bold text-[#111111] imsg-tabular">
                {slide.plannedCount}
              </div>
              <div className="text-[12px] text-[#636366]">Proposed</div>
            </div>
            <div>
              <div className="text-[38px] font-bold text-[#FF3B30] imsg-tabular">
                {slide.executedCount}
              </div>
              <div className="text-[12px] text-[#636366]">Booked</div>
            </div>
          </div>
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8">
            {slide.items.slice(0, 3).map((item) => (
              <div key={item.planName} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-bold text-[#111111]">{item.planName}</span>
                  <span className="text-[12px] font-semibold text-[#007AFF] imsg-tabular">
                    {item.timesMentioned}×
                  </span>
                </div>
                <p className="text-[13px] text-[#525257] mt-0.5">{item.outcome}</p>
              </div>
            ))}
          </div>
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px]">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'secret-one-on-one':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between">
            <span className="text-[19px] font-bold text-[#111111]">
              {slide.memberA} &amp; {slide.memberB}
            </span>
            <span className="text-[13px] font-semibold text-[#007AFF] imsg-tabular">
              {slide.pairSharePct.toFixed(1)}% · {slide.longestRally}-msg rally
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {slide.receipts.slice(0, 3).map((r) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side={r.senderName === slide.memberB ? 'right' : 'left'}
                dark={false}
                compact
                exportMode
                allowBlurToggle={false}
              />
            ))}
          </div>
          <p className="text-[13.5px] text-[#525257]">{slide.verdict}</p>
        </>
      );

    case 'zero-context':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />
          <div className="flex flex-col gap-4">
            {slide.receipts.slice(0, 3).map((r, i) => (
              <div key={r.id} className="flex flex-col gap-1.5">
                <MessageBubble
                  receipt={r}
                  side={i % 2 === 1 ? 'right' : 'left'}
                  dark
                  compact
                  exportMode
                  allowBlurToggle={false}
                />
                <span className="text-[11.5px] text-[#AEAEB2] px-2">
                  {r.exhibitLabel} — {r.forensicNote}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[13.5px] text-[#AEAEB2]">{slide.verdict}</p>
        </>
      );

    case 'running-gags':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] divide-y divide-black/8">
            {slide.gags.slice(0, 4).map((g) => (
              <div key={g.phrase} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[17px] font-bold text-[#111111]">“{g.phrase}”</div>
                  <div className="text-[12.5px] text-[#525257]">
                    {g.topOffender} ({g.sharePct}%) · {g.context}
                  </div>
                </div>
                <span className="rounded-full bg-[#007AFF] text-white px-2.5 py-1 text-[12px] font-bold imsg-tabular">
                  {g.count}×
                </span>
              </div>
            ))}
          </div>
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px]">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'three-am-demon':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />
          <div className="rounded-[18px] bg-[#1C1C1E] px-5 py-4 flex items-center justify-between">
            <div>
              <div className="text-[24px] font-bold text-white">{slide.culpritName}</div>
              <div className="text-[12.5px] text-[#AEAEB2]">Peak hour: {slide.peakLateHour}</div>
            </div>
            <div className="text-right">
              <div className="text-[32px] font-bold text-[#0A84FF] imsg-tabular">
                {slide.lateNightCount}
              </div>
              <div className="text-[12px] text-[#AEAEB2] imsg-tabular">
                {slide.lateNightPct.toFixed(1)}% late-night
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {slide.receipts.slice(0, 2).map((r, i) => (
              <MessageBubble
                key={r.id}
                receipt={r}
                side={i % 2 === 1 ? 'right' : 'left'}
                dark
                compact
                exportMode
                allowBlurToggle={false}
              />
            ))}
          </div>
          <p className="text-[13.5px] text-[#AEAEB2]">{slide.verdict}</p>
        </>
      );

    case 'one-word-merchant':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] p-5 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <span className="text-[20px] font-bold text-[#111111]">{slide.merchantName}</span>
              <span className="text-[24px] font-bold text-[#007AFF] imsg-tabular">
                {slide.oneWordPct.toFixed(1)}%
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {slide.topWords.slice(0, 4).map((w) => (
                <SimpleBubble
                  key={w.word}
                  side="left"
                  tone="gray"
                  dark={false}
                  className="py-1.5 px-3 text-[14px] font-semibold"
                >
                  {w.word} ×{w.count}
                </SimpleBubble>
              ))}
            </div>
          </div>
          <div className="rounded-[18px] bg-[#F5F5F7] p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-[20px] font-bold text-[#111111]">{slide.essayWriterName}</span>
              <span className="text-[24px] font-bold text-[#111111] imsg-tabular">
                {slide.avgWordsPerMsg.toFixed(1)} words/msg
              </span>
            </div>
          </div>
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px]">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'yap-vs-ghost':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark={false} />
          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex items-center justify-between">
            <div>
              <div className="text-[12px] text-[#636366]">Top Yapper</div>
              <div className="text-[22px] font-bold text-[#111111]">{slide.yapKing.name}</div>
            </div>
            <div className="text-right imsg-tabular">
              <div className="text-[26px] font-bold text-[#007AFF]">
                {slide.yapKing.count.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#636366]">{slide.yapKing.sharePct.toFixed(1)}% share</div>
            </div>
          </div>
          <div className="rounded-[18px] bg-[#F5F5F7] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[18px] font-bold text-[#111111]">{slide.ghost.name}</span>
              <span className="rounded-full bg-[#111111] text-white px-2.5 py-0.5 text-[12px] font-bold imsg-tabular">
                {slide.ghost.silentDays}d silent
              </span>
            </div>
            {slide.ghost.comebackReceipt && (
              <MessageBubble
                receipt={slide.ghost.comebackReceipt}
                side="left"
                dark={false}
                compact
                exportMode
                allowBlurToggle={false}
              />
            )}
          </div>
          <SimpleBubble side="right" dark={false} tone="blue" className="text-[14px]">
            {slide.verdict}
          </SimpleBubble>
        </>
      );

    case 'left-on-crickets':
      return (
        <>
          <VerticalHeadline headline={slide.headline} subhead={slide.subhead} dark />
          <div className="flex flex-col gap-4">
            {slide.receipts.slice(0, 2).map((r) => (
              <div key={r.id} className="rounded-[18px] bg-[#1C1C1E] p-4 flex flex-col gap-2">
                <MessageBubble
                  receipt={r}
                  side="right"
                  dark
                  compact
                  exportMode
                  allowBlurToggle={false}
                  statusText={`Ignored for ${r.silenceDuration}`}
                />
                <span className="text-[12px] text-[#AEAEB2]">{r.note}</span>
              </div>
            ))}
          </div>
          <p className="text-[13.5px] text-[#AEAEB2]">{slide.verdict}</p>
        </>
      );
  }
}

/* =========================================================================
 * 2. BESPOKE 540×960 CAST MEMBER iOS CONTACT POSTER ROAST CARD
 * ======================================================================= */
export interface IMessageMemberCardProps {
  member: CastMember;
  chatName: string;
  year: number;
}

export const IMessageMemberCard = forwardRef<HTMLDivElement, IMessageMemberCardProps>(
  function IMessageMemberCard({ member, chatName, year }, ref) {
    const posterBg = getContactColor(member.accentHue ?? getNameHue(member.name), true);

    return (
      <div
        ref={ref}
        style={{
          width: 540,
          height: 960,
          backgroundColor: '#0B0B0E',
          color: '#FFFFFF',
        }}
        className="imsg-root flex flex-col overflow-hidden select-none"
      >
        {/* iOS Contact Poster Top Half */}
        <div
          style={{ backgroundColor: posterBg }}
          className="flex flex-col justify-between pb-7 shrink-0"
        >
          <IosStatusBar dark />

          <div className="px-7 pt-4 flex flex-col items-center text-center">
            <ContactAvatar
              name={member.name}
              initials={member.initials}
              avatarUrl={member.avatarUrl}
              accentHue={member.accentHue}
              size={104}
              dark
              className="ring-4 ring-white/30 shadow-lg"
            />
            <h2 className="mt-5 text-[46px] font-bold leading-[1.0] tracking-[-0.03em] text-white">
              {member.name}
            </h2>
            <div className="mt-2 rounded-full bg-black/28 px-4 py-1 text-[15px] font-semibold text-white">
              {member.archetypeTitle}
            </div>
          </div>
        </div>

        {/* iOS Contact Info Telemetry & Roast */}
        <div className="flex-1 px-6 py-6 flex flex-col justify-between bg-[#0B0B0E]">
          {/* 3-stat iOS Contact Action Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-[16px] bg-[#1C1C1E] p-3.5 text-center">
              <div className="text-[22px] font-bold text-white imsg-tabular">
                {member.messageCount.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#AEAEB2] mt-0.5">Messages</div>
            </div>
            <div className="rounded-[16px] bg-[#1C1C1E] p-3.5 text-center">
              <div className="text-[22px] font-bold text-[#0A84FF] imsg-tabular">
                {member.sharePct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-[#AEAEB2] mt-0.5">Chat Share</div>
            </div>
            <div className="rounded-[16px] bg-[#1C1C1E] p-3.5 text-center">
              <div className="text-[22px] font-bold text-[#FF453A] imsg-tabular truncate">
                {member.signatureStatValue}
              </div>
              <div className="text-[11px] text-[#AEAEB2] mt-0.5 truncate">
                {member.signatureStatLabel}
              </div>
            </div>
          </div>

          {/* Forensic Roast Box */}
          <div className="rounded-[18px] bg-[#1C1C1E] p-5">
            <div className="text-[15.5px] font-semibold text-white leading-[1.35]">
              {member.tagline}
            </div>
            <p className="mt-2 text-[13.5px] text-[#D1D1D6] leading-[1.45]">{member.fullRoast}</p>
          </div>

          {/* Exhibit A Signature Receipt */}
          {member.signatureReceipt && (
            <div className="flex flex-col gap-1.5">
              <TimestampDivider label="Exhibit A · Verbatim Receipt" dark />
              <MessageBubble
                receipt={member.signatureReceipt}
                side="left"
                dark
                compact
                exportMode
                allowBlurToggle={false}
              />
            </div>
          )}
        </div>

        <IosComposeFooter dark label={`${chatName} · Season ${year} Contact Poster`} />
      </div>
    );
  },
);
