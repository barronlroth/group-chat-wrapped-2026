import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { WrappedPayload } from '../../shared/types';
import {
  copyCardToClipboard,
  downloadCardPng,
  downloadCardsZip,
  type ExportCardItem,
} from '../../shared/exportCard';
import { useBlurControls } from '../../shared/BlurContext';
import { formatDurationSecs, getSlideBlurrableItems } from './zineTheme';
import { ZineMemberShareCard, ZineSlideShareCard } from './ZineShareCard';
import type { ShareTarget } from './ZineShareModal';
import { RubberStamp } from './ZinePrimitives';

interface Props {
  data: WrappedPayload;
  muted: boolean;
  onToggleMute: () => void;
  onReplay: () => void;
  onInspect: (target: ShareTarget) => void;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const THUMB_SCALE = 0.44;
const THUMB_W = Math.round(540 * THUMB_SCALE);
const THUMB_H = Math.round(960 * THUMB_SCALE);

export default function ZineFinaleGallery({
  data,
  muted,
  onToggleMute,
  onReplay,
  onInspect,
}: Props) {
  const [searchParams] = useSearchParams();
  const preserved = new URLSearchParams();
  const chatParam = searchParams.get('chat');
  const pipelineParam = searchParams.get('pipeline');
  if (chatParam) preserved.set('chat', chatParam);
  if (pipelineParam) preserved.set('pipeline', pipelineParam);
  const qs = preserved.toString();
  const suffix = qs ? `?${qs}` : '';

  const { isHiddenSlide, toggleHideSlide, isBlurred, toggleBlur, blurredIds, hiddenSlideIds, clearAll } =
    useBlurControls();

  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const memberRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [drawerOpen, setDrawerOpen] = useState(() => searchParams.get('drawer') === '1');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleSlides = data.slides.filter((s) => !isHiddenSlide(s.id));

  const handleCopyNode = async (key: string, node: HTMLElement | null) => {
    if (!node) return;
    setErrorMsg(null);
    setBusyId(`copy-${key}`);
    try {
      await copyCardToClipboard(node);
      setDoneId(`copy-${key}`);
      setTimeout(() => setDoneId((cur) => (cur === `copy-${key}` ? null : cur)), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to copy card');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadNode = async (key: string, node: HTMLElement | null, filename: string) => {
    if (!node) return;
    setErrorMsg(null);
    setBusyId(`dl-${key}`);
    try {
      await downloadCardPng(node, filename);
      setDoneId(`dl-${key}`);
      setTimeout(() => setDoneId((cur) => (cur === `dl-${key}` ? null : cur)), 1800);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to download PNG');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadZip = async () => {
    setErrorMsg(null);
    const items: ExportCardItem[] = [];
    visibleSlides.forEach((slide, idx) => {
      const el = slideRefs.current[slide.id];
      if (el) {
        items.push({
          filename: `${String(idx + 1).padStart(2, '0')}-${slide.kind}.png`,
          element: el,
        });
      }
    });
    data.cast.forEach((member, idx) => {
      const el = memberRefs.current[member.id];
      if (el) {
        const slug = member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        items.push({
          filename: `cast-${String(idx + 1).padStart(2, '0')}-${slug}.png`,
          element: el,
        });
      }
    });

    if (items.length === 0) return;

    const chatSlug = data.chatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setZipProgress({ done: 0, total: items.length });
    try {
      await downloadCardsZip(
        items,
        `${chatSlug}-wrapped-2026-zine.zip`,
        (done, total) => setZipProgress({ done, total }),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build ZIP archive');
    } finally {
      setZipProgress(null);
    }
  };

  const f = data.forensics;
  const maxHeat = Math.max(1, ...f.heatmap7x24.flat());

  return (
    <div className="zine-root h-screen w-screen overflow-y-auto bg-[#F2E9D8] text-[#1A1714] zine-scroll">
      {/* Top Sticky Archive Control Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#1A1714] bg-[#F2E9D8]/96 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="font-zine-display text-xl uppercase tracking-tight">
              {data.chatName}
            </span>
            <span className="border border-[#1A1714] bg-[#ECD9AC] px-2 py-0.5 font-zine-forensic text-[11px] font-bold uppercase">
              2026 ZINE ARCHIVE
            </span>
            {data.isDemo && (
              <span className="border border-[#C4281C] bg-[#C4281C] px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase text-[#FAF4E6]">
                DEMO MODE
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex h-8 items-center gap-1.5 border border-[#1A1714] bg-[#FAF5EA] px-2.5 font-zine-forensic text-[11px] font-bold uppercase hover:bg-[#F7E83A]"
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio'}</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex h-8 items-center gap-1.5 border border-[#1A1714] bg-[#FAF5EA] px-3 font-zine-forensic text-[11px] font-bold uppercase hover:bg-[#F7E83A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>

            {/* Compact Prototype Switcher */}
            <nav
              aria-label="Prototype Switcher"
              className="flex items-center border border-[#1A1714] bg-[#FAF5EA] font-zine-forensic text-[11px] font-bold uppercase"
            >
              <Link
                to={`/editorial${suffix}`}
                className="px-2.5 py-1.5 hover:bg-[#ECD9AC] border-r border-[#1A1714]"
              >
                Editorial
              </Link>
              <Link
                to={`/imessage${suffix}`}
                className="px-2.5 py-1.5 hover:bg-[#ECD9AC] border-r border-[#1A1714]"
              >
                iMessage
              </Link>
              <span className="bg-[#1A1714] px-2.5 py-1.5 text-[#F7E83A] border-r border-[#1A1714]">
                Zine
              </span>
              <Link to="/" className="px-2.5 py-1.5 hover:bg-[#ECD9AC]">
                Chats
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-5 pb-16 pt-8 sm:px-8">
        {/* Finale Masthead Hero */}
        <section className="flex flex-wrap items-end justify-between gap-6 border-b-[3px] border-[#1A1714] pb-6">
          <div className="max-w-3xl">
            <h1 className="font-zine-display text-5xl uppercase leading-[0.92] sm:text-6xl">
              FINALE EXPORT PRESSROOM
            </h1>
            <p className="mt-2 font-zine-typewriter text-base text-[#4A433A]">
              Every slide poster and cast mugshot card is pre-formatted at 1080×1920 (9:16). Redact
              sensitive receipts, hide slides you want off the record, then Cmd+V directly into
              iMessage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipProgress !== null}
              className="inline-flex items-center gap-2 border-2 border-[#1A1714] bg-[#C4281C] px-5 py-3 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#FAF4E6] transition-colors hover:bg-[#A61E14] disabled:opacity-65 zine-paper-shadow"
            >
              {zipProgress ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    Packing {zipProgress.done} / {zipProgress.total}...
                  </span>
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" />
                  <span>
                    Download All (.zip) — {visibleSlides.length + data.cast.length} Cards
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className="inline-flex items-center gap-2 border-2 border-[#1A1714] bg-[#ECD9AC] px-4 py-3 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#1A1714] transition-colors hover:bg-[#F7E83A]"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Receipts &amp; Stats</span>
              {drawerOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </section>

        {/* Active Redaction / Hidden Summary Strip */}
        {(blurredIds.size > 0 || hiddenSlideIds.size > 0) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-[#1A1714] bg-[#F7E83A] px-4 py-2 font-zine-forensic text-xs font-bold uppercase text-[#191816]">
            <span>
              ACTIVE PRIVACY FILTERS: {blurredIds.size} REDACTED RECEIPT
              {blurredIds.size === 1 ? '' : 'S'} · {hiddenSlideIds.size} HIDDEN SLIDE
              {hiddenSlideIds.size === 1 ? '' : 'S'}
            </span>
            <button
              type="button"
              onClick={clearAll}
              className="border border-[#191816] bg-[#FAF5EA] px-2.5 py-0.5 hover:bg-[#191816] hover:text-[#F7E83A]"
            >
              Clear All Filters
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 border-2 border-[#C4281C] bg-[#FAF5EA] px-4 py-2.5 font-zine-forensic text-xs font-bold text-[#C4281C]">
            {errorMsg}
          </div>
        )}

        {/* Collapsible Raw Forensics "Receipts & Stats" Drawer */}
        {drawerOpen && (
          <section className="mt-6 border-2 border-[#1A1714] bg-[#FBF7EE] p-6 zine-paper-shadow">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1A1714] pb-3">
              <h2 className="font-zine-display text-3xl uppercase">
                RAW FORENSICS LEDGER — {f.year}
              </h2>
              <span className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
                PIPELINE: {data.pipelineUsed} · MODEL: {data.modelUsed}
              </span>
            </div>

            {/* Macro Counters */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {[
                { label: 'Total Texts', value: f.totalMessages.toLocaleString() },
                { label: 'Active Days', value: String(f.activeDays) },
                { label: 'Longest Streak', value: `${f.longestStreakDays}d` },
                { label: 'Peak Window', value: `${f.peakDayOfWeek.slice(0, 3)} ${f.peakHourLabel}` },
                { label: 'Unsent Texts', value: String(f.totalRetracted) },
                { label: 'Edited Texts', value: String(f.totalEdited) },
                { label: 'Voice Notes', value: String(f.totalVoiceNotes) },
                { label: 'Attachments', value: String(f.totalAttachments) },
              ].map((stat) => (
                <div key={stat.label} className="border border-[#1A1714]/40 bg-[#F2E9D8] p-3">
                  <div className="font-zine-display text-2xl text-[#1A1714]">{stat.value}</div>
                  <div className="font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Member Forensics Table */}
            <div className="mt-6 overflow-x-auto">
              <div className="mb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                MEMBER-BY-MEMBER FORENSIC BREAKDOWN
              </div>
              <table className="w-full min-w-[920px] border-collapse border border-[#1A1714] font-zine-forensic text-xs">
                <thead>
                  <tr className="bg-[#1A1714] text-left text-[11px] uppercase text-[#FAF5EA]">
                    <th className="p-2">Member</th>
                    <th className="p-2 text-right">Msgs</th>
                    <th className="p-2 text-right">Share</th>
                    <th className="p-2 text-right">Words/Msg</th>
                    <th className="p-2 text-right">1-Word%</th>
                    <th className="p-2 text-right">Late Night</th>
                    <th className="p-2 text-right">Med. Reply</th>
                    <th className="p-2 text-right">Room Kills</th>
                    <th className="p-2 text-right">Monologue</th>
                    <th className="p-2 text-right">Unsent/Ed</th>
                    <th className="p-2 text-right">Laugh/100</th>
                    <th className="p-2 text-right">React%</th>
                    <th className="p-2">Signature Words</th>
                  </tr>
                </thead>
                <tbody>
                  {f.members.map((m, i) => (
                    <tr
                      key={m.id}
                      className={i % 2 === 0 ? 'bg-[#FBF7EE]' : 'bg-[#F2E9D8]/65'}
                    >
                      <td className="border-t border-[#1A1714]/25 p-2 font-bold uppercase">
                        {m.name}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.messageCount.toLocaleString()}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.sharePct.toFixed(1)}%
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.avgWordsPerMsg.toFixed(1)}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.oneWordPct.toFixed(1)}%
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.lateNightPct.toFixed(1)}%
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {formatDurationSecs(m.medianReplySecs)}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.daytimeRoomKills}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.longestMonologueCount} ({m.longestMonologueMins}m)
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.retractedCount}/{m.editedCount}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right font-bold text-[#1745A8]">
                        {m.laughsPer100.toFixed(1)}
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-right">
                        {m.reactionRatePct.toFixed(1)}%
                      </td>
                      <td className="border-t border-[#1A1714]/25 p-2 text-[11px] text-[#534B41]">
                        {m.signatureWords
                          .slice(0, 2)
                          .map((w) => `${w.word} (${w.count})`)
                          .join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Ledger Row: 7x24 Heatmap + Spike Days + Link Domains + Pairs */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* 7x24 Ink Density Heatmap */}
              <div className="lg:col-span-6">
                <div className="mb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                  7×24 ACTIVITY DENSITY (MON–SUN · 12 AM – 11 PM)
                </div>
                <div className="border border-[#1A1714] bg-[#F2E9D8] p-3">
                  <div className="space-y-1">
                    {f.heatmap7x24.map((row, dIdx) => (
                      <div key={DAY_LABELS[dIdx]} className="flex items-center gap-1.5">
                        <span className="w-8 font-zine-forensic text-[10px] font-bold uppercase">
                          {DAY_LABELS[dIdx]}
                        </span>
                        <div className="grid flex-1 grid-cols-24 gap-0.5">
                          {row.map((val, hIdx) => {
                            const alpha = Math.max(0.08, Math.min(1, val / maxHeat));
                            return (
                              <div
                                key={hIdx}
                                title={`${DAY_LABELS[dIdx]} ${hIdx}:00 — ${val} msgs`}
                                className="h-4 border border-[#1A1714]/15"
                                style={{
                                  backgroundColor:
                                    alpha > 0.72
                                      ? `rgba(196, 40, 28, ${alpha})`
                                      : `rgba(23, 69, 168, ${alpha})`,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top Spike Days */}
              <div className="lg:col-span-3">
                <div className="mb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                  TOP Z-SCORE SPIKE DAYS
                </div>
                <div className="space-y-1.5 border border-[#1A1714] bg-[#F2E9D8] p-3 font-zine-forensic text-xs">
                  {f.topSpikeDays.map((s) => (
                    <div
                      key={s.date}
                      className="flex items-center justify-between border-b border-[#1A1714]/20 pb-1 last:border-b-0 last:pb-0"
                    >
                      <span className="font-bold">{s.displayDate}</span>
                      <span>{s.count} msgs</span>
                      <span className="font-bold text-[#C4281C]">{s.multiplier.toFixed(1)}×</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Link Domains & Reply Pairs */}
              <div className="space-y-4 lg:col-span-3">
                <div>
                  <div className="mb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                    UNWATCHED LINK DOMAINS
                  </div>
                  <div className="space-y-1 border border-[#1A1714] bg-[#F2E9D8] p-3 font-zine-forensic text-xs">
                    {f.linkDomains.slice(0, 4).map((d) => (
                      <div key={d.domain} className="flex justify-between gap-2">
                        <span className="truncate font-bold">{d.domain}</span>
                        <span>
                          {d.ignoredCount}/{d.count} ign
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 font-zine-forensic text-xs font-bold uppercase tracking-wider text-[#534B41]">
                    TOP REPLY PAIRS
                  </div>
                  <div className="space-y-1 border border-[#1A1714] bg-[#F2E9D8] p-3 font-zine-forensic text-xs">
                    {f.replyPairs.slice(0, 3).map((rp) => (
                      <div key={`${rp.memberA}-${rp.memberB}`} className="flex justify-between gap-2">
                        <span className="font-bold">
                          {rp.memberA} ↔ {rp.memberB}
                        </span>
                        <span>{rp.sharePct.toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 1: 9:16 SLIDE POSTERS */}
        <section className="mt-10">
          <div className="flex items-baseline justify-between border-b-2 border-[#1A1714] pb-2">
            <h2 className="font-zine-display text-3xl uppercase sm:text-4xl">
              9:16 SLIDE POSTERS ({visibleSlides.length} / {data.slides.length} ACTIVE)
            </h2>
            <span className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              1080 × 1920 PNG READY
            </span>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-6 sm:justify-start">
            {data.slides.map((slide, idx) => {
              const hidden = isHiddenSlide(slide.id);
              const blurrables = getSlideBlurrableItems(slide);
              const anyBlurred = blurrables.some((b) => isBlurred(b.id));
              const copyKey = `copy-slide-${slide.id}`;
              const dlKey = `dl-slide-${slide.id}`;

              return (
                <article
                  key={slide.id}
                  style={{ width: `${THUMB_W + 16}px` }}
                  className={`flex flex-col border-2 border-[#1A1714] bg-[#FAF5EA] p-2 zine-paper-shadow transition-opacity ${
                    hidden ? 'opacity-55' : ''
                  }`}
                >
                  {/* Scaled 9:16 Preview Box */}
                  <div
                    onClick={() => onInspect({ kind: 'slide', slide })}
                    style={{ width: `${THUMB_W}px`, height: `${THUMB_H}px` }}
                    className="group relative cursor-pointer overflow-hidden border border-[#1A1714]/40 bg-[#191816]"
                  >
                    <div
                      style={{
                        transform: `scale(${THUMB_SCALE})`,
                        transformOrigin: 'top left',
                        width: '540px',
                        height: '960px',
                      }}
                    >
                      <ZineSlideShareCard
                        ref={(el) => {
                          slideRefs.current[slide.id] = el;
                        }}
                        slide={slide}
                        chatName={data.chatName}
                      />
                    </div>

                    {hidden && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#191816]/60">
                        <RubberStamp label="SKIPPED" color="#F7E83A" rotate={-8} size="sm" />
                      </div>
                    )}

                    <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 border border-[#1A1714] bg-[#FAF5EA]/95 px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase text-[#1A1714] opacity-0 transition-opacity group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" />
                      Inspect
                    </span>
                  </div>

                  {/* Card Footer Controls */}
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-1 font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                      <span className="truncate">
                        {String(idx + 1).padStart(2, '0')} · {slide.headline}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyNode(`slide-${slide.id}`, slideRefs.current[slide.id])
                        }
                        disabled={busyId === copyKey}
                        className="inline-flex items-center justify-center gap-1 border border-[#1A1714] bg-[#C4281C] px-2 py-1.5 font-zine-forensic text-[10px] font-bold uppercase text-[#FAF4E6] hover:bg-[#A61E14]"
                      >
                        {busyId === copyKey ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : doneId === copyKey ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{doneId === copyKey ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadNode(
                            `slide-${slide.id}`,
                            slideRefs.current[slide.id],
                            `zine-2026-${String(idx + 1).padStart(2, '0')}-${slide.kind}.png`,
                          )
                        }
                        disabled={busyId === dlKey}
                        className="inline-flex items-center justify-center gap-1 border border-[#1A1714] bg-[#F2E9D8] px-2 py-1.5 font-zine-forensic text-[10px] font-bold uppercase text-[#1A1714] hover:bg-[#F7E83A]"
                      >
                        {busyId === dlKey ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : doneId === dlKey ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        <span>PNG</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleHideSlide(slide.id)}
                        className={`flex-1 border border-[#1A1714] px-2 py-1 font-zine-forensic text-[10px] font-bold uppercase ${
                          hidden
                            ? 'bg-[#1A1714] text-[#F7E83A]'
                            : 'bg-[#FAF5EA] text-[#1A1714] hover:bg-[#ECD9AC]'
                        }`}
                      >
                        {hidden ? 'Include in ZIP' : 'Hide from ZIP'}
                      </button>

                      {blurrables.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (anyBlurred) {
                              blurrables.forEach((b) => {
                                if (isBlurred(b.id)) toggleBlur(b.id);
                              });
                            } else {
                              blurrables.forEach((b) => {
                                if (!isBlurred(b.id)) toggleBlur(b.id);
                              });
                            }
                          }}
                          title={anyBlurred ? 'Unblur receipts on card' : 'Blur all receipts on card'}
                          className={`inline-flex items-center gap-1 border border-[#1A1714] px-2 py-1 font-zine-forensic text-[10px] font-bold uppercase ${
                            anyBlurred
                              ? 'bg-[#C4281C] text-[#FAF4E6]'
                              : 'bg-[#FAF5EA] text-[#1A1714] hover:bg-[#F7E83A]'
                          }`}
                        >
                          {anyBlurred ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          <span>{anyBlurred ? 'Show' : 'Blur'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: 9:16 CAST MUGSHOT CARDS */}
        <section className="mt-12">
          <div className="flex items-baseline justify-between border-b-2 border-[#1A1714] pb-2">
            <h2 className="font-zine-display text-3xl uppercase sm:text-4xl">
              9:16 CAST MUGSHOT CARDS ({data.cast.length})
            </h2>
            <span className="font-zine-forensic text-xs font-bold uppercase text-[#534B41]">
              INDIVIDUAL DEFENDANT ROASTS
            </span>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-6 sm:justify-start">
            {data.cast.map((member, idx) => {
              const receiptId = member.signatureReceipt?.id;
              const blurred = receiptId ? isBlurred(receiptId) : false;
              const copyKey = `copy-member-${member.id}`;
              const dlKey = `dl-member-${member.id}`;

              return (
                <article
                  key={member.id}
                  style={{ width: `${THUMB_W + 16}px` }}
                  className="flex flex-col border-2 border-[#1A1714] bg-[#FAF5EA] p-2 zine-paper-shadow"
                >
                  <div
                    onClick={() => onInspect({ kind: 'member', member, caseIndex: idx })}
                    style={{ width: `${THUMB_W}px`, height: `${THUMB_H}px` }}
                    className="group relative cursor-pointer overflow-hidden border border-[#1A1714]/40 bg-[#ECD9AC]"
                  >
                    <div
                      style={{
                        transform: `scale(${THUMB_SCALE})`,
                        transformOrigin: 'top left',
                        width: '540px',
                        height: '960px',
                      }}
                    >
                      <ZineMemberShareCard
                        ref={(el) => {
                          memberRefs.current[member.id] = el;
                        }}
                        member={member}
                        chatName={data.chatName}
                        caseIndex={idx}
                      />
                    </div>
                    <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 border border-[#1A1714] bg-[#FAF5EA]/95 px-2 py-0.5 font-zine-forensic text-[10px] font-bold uppercase text-[#1A1714] opacity-0 transition-opacity group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" />
                      Inspect
                    </span>
                  </div>

                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between font-zine-forensic text-[10px] font-bold uppercase text-[#534B41]">
                      <span>{member.name}</span>
                      <span className="truncate max-w-[140px]">{member.archetypeTitle}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyNode(`member-${member.id}`, memberRefs.current[member.id])
                        }
                        disabled={busyId === copyKey}
                        className="inline-flex items-center justify-center gap-1 border border-[#1A1714] bg-[#C4281C] px-2 py-1.5 font-zine-forensic text-[10px] font-bold uppercase text-[#FAF4E6] hover:bg-[#A61E14]"
                      >
                        {busyId === copyKey ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : doneId === copyKey ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{doneId === copyKey ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadNode(
                            `member-${member.id}`,
                            memberRefs.current[member.id],
                            `zine-2026-cast-${member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                          )
                        }
                        disabled={busyId === dlKey}
                        className="inline-flex items-center justify-center gap-1 border border-[#1A1714] bg-[#F2E9D8] px-2 py-1.5 font-zine-forensic text-[10px] font-bold uppercase text-[#1A1714] hover:bg-[#F7E83A]"
                      >
                        {busyId === dlKey ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : doneId === dlKey ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        <span>PNG</span>
                      </button>
                    </div>

                    {receiptId && (
                      <button
                        type="button"
                        onClick={() => toggleBlur(receiptId)}
                        className={`inline-flex w-full items-center justify-center gap-1 border border-[#1A1714] px-2 py-1 font-zine-forensic text-[10px] font-bold uppercase ${
                          blurred
                            ? 'bg-[#C4281C] text-[#FAF4E6]'
                            : 'bg-[#FAF5EA] text-[#1A1714] hover:bg-[#F7E83A]'
                        }`}
                      >
                        {blurred ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        <span>{blurred ? 'Unblur Receipt' : 'Blur Receipt'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
