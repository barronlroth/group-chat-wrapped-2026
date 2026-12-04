import { useMemo } from 'react';
import { ChevronDown, ChevronUp, Database } from 'lucide-react';
import type { ForensicDossier } from '../../shared/types';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface ForensicsDrawerProps {
  forensics: ForensicDossier;
  open: boolean;
  onToggle: () => void;
}

export function ForensicsDrawer({ forensics, open, onToggle }: ForensicsDrawerProps) {
  const maxHeat = useMemo(() => {
    let m = 1;
    for (const row of forensics.heatmap7x24) {
      for (const v of row) {
        if (v > m) m = v;
      }
    }
    return m;
  }, [forensics.heatmap7x24]);

  return (
    <section
      className="rounded-2xl bg-[#121217] text-[#F8F7F2] overflow-hidden"
      style={{ border: '1.5px solid rgba(248, 247, 242, 0.16)' }}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9FF3F] text-[#0B0B0D]">
            <Database size={20} />
          </div>
          <div>
            <h2 className="editorial-display text-xl sm:text-2xl uppercase">
              Receipts &amp; Stats — Raw SQLite Forensics
            </h2>
            <p className="editorial-mono mt-0.5 text-xs text-[#B5B2A8]">
              {forensics.totalMessages.toLocaleString()} messages · {forensics.activeDays} active days ·{' '}
              {forensics.totalRetracted} unsent · {forensics.totalEdited} edited ·{' '}
              {forensics.totalAttachments} attachments
            </p>
          </div>
        </div>

        <span className="editorial-mono inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase">
          {open ? (
            <>
              Collapse <ChevronUp size={15} />
            </>
          ) : (
            <>
              Inspect Dossier <ChevronDown size={15} />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-8 border-t border-white/12 px-6 py-7">
          {/* Macro strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Messages', value: forensics.totalMessages.toLocaleString() },
              { label: 'Active Days', value: `${forensics.activeDays}` },
              { label: 'Longest Streak', value: `${forensics.longestStreakDays}d` },
              { label: 'Unsent Texts', value: `${forensics.totalRetracted}` },
              { label: 'Edited Texts', value: `${forensics.totalEdited}` },
              { label: 'Voice Notes', value: `${forensics.totalVoiceNotes}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-[#1A1A22] p-4">
                <div className="editorial-display editorial-tabular text-2xl text-[#D9FF3F]">
                  {stat.value}
                </div>
                <div className="editorial-mono mt-1 text-[11px] uppercase text-[#B0ADA3]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* 7x24 Activity Heatmap */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="editorial-display text-lg uppercase">7×24 Activity Heatmap</h3>
              <span className="editorial-mono text-xs text-[#B5B2A8]">
                Peak: {forensics.peakDayOfWeek} at {forensics.peakHourLabel}
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[640px] flex flex-col gap-1.5">
                <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 editorial-mono text-[10px] text-[#9E9B92]">
                  <span />
                  {Array.from({ length: 24 }).map((_, h) => (
                    <span key={h} className="text-center">
                      {h % 3 === 0 ? `${h}` : ''}
                    </span>
                  ))}
                </div>
                {forensics.heatmap7x24.map((row, d) => (
                  <div
                    key={DAY_LABELS[d] ?? d}
                    className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1"
                  >
                    <span className="editorial-mono text-[11px] font-bold text-[#C8C5BC]">
                      {DAY_LABELS[d] ?? `D${d}`}
                    </span>
                    {row.map((val, h) => {
                      const ratio = val / maxHeat;
                      const bg =
                        ratio >= 0.78
                          ? '#D9FF3F'
                          : ratio >= 0.52
                            ? '#73B828'
                            : ratio >= 0.28
                              ? '#1F6E43'
                              : ratio > 0.08
                                ? '#173A2C'
                                : '#1B1B22';
                      return (
                        <div
                          key={h}
                          title={`${DAY_LABELS[d]} ${h}:00 — ${val} msgs`}
                          className="h-5 rounded-[3px]"
                          style={{ backgroundColor: bg }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Full Member Forensics Table */}
          <div className="flex flex-col gap-3">
            <h3 className="editorial-display text-lg uppercase">Member Forensics Ledger</h3>
            <div className="overflow-x-auto rounded-xl border border-white/12">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="editorial-mono bg-[#1B1B23] text-[11px] uppercase text-[#C4C1B8]">
                    <th className="px-3.5 py-3">Member</th>
                    <th className="px-3 py-3 text-right">Msgs</th>
                    <th className="px-3 py-3 text-right">Share</th>
                    <th className="px-3 py-3 text-right">Words/Msg</th>
                    <th className="px-3 py-3 text-right">1-Word %</th>
                    <th className="px-3 py-3 text-right">Room Kills</th>
                    <th className="px-3 py-3 text-right">Monologue</th>
                    <th className="px-3 py-3 text-right">Late Night</th>
                    <th className="px-3 py-3 text-right">Unsent/Ed</th>
                    <th className="px-3 py-3 text-right">Laughs/100</th>
                    <th className="px-3 py-3 text-right">React %</th>
                  </tr>
                </thead>
                <tbody className="editorial-mono divide-y divide-white/10">
                  {forensics.members.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.03]">
                      <td className="px-3.5 py-2.5 font-sans text-sm font-bold text-[#F8F7F2]">
                        {m.name}
                      </td>
                      <td className="px-3 py-2.5 text-right">{m.messageCount.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right text-[#D9FF3F]">
                        {m.sharePct.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{m.avgWordsPerMsg.toFixed(1)}</td>
                      <td className="px-3 py-2.5 text-right">{m.oneWordPct.toFixed(1)}%</td>
                      <td className="px-3 py-2.5 text-right">{m.daytimeRoomKills}</td>
                      <td className="px-3 py-2.5 text-right">{m.longestMonologueCount}</td>
                      <td className="px-3 py-2.5 text-right">{m.lateNightPct.toFixed(1)}%</td>
                      <td className="px-3 py-2.5 text-right">
                        {m.retractedCount} / {m.editedCount}
                      </td>
                      <td className="px-3 py-2.5 text-right">{m.laughsPer100.toFixed(1)}</td>
                      <td className="px-3 py-2.5 text-right">{m.reactionRatePct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Spike Days + Link Domains + Tapback/Reply Pairs */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Spike Days */}
            <div className="rounded-xl bg-[#1A1A22] p-5">
              <h3 className="editorial-display text-base uppercase text-[#FF4324]">
                Top Z-Score Spike Days
              </h3>
              <div className="mt-3 flex flex-col gap-2.5">
                {forensics.topSpikeDays.map((day) => (
                  <div
                    key={day.date}
                    className="flex items-baseline justify-between border-b border-white/10 pb-2 editorial-mono text-xs"
                  >
                    <span className="font-bold text-[#F8F7F2]">{day.displayDate}</span>
                    <span className="text-[#C8C5BC]">
                      {day.count} msgs · <strong className="text-[#D9FF3F]">{day.multiplier.toFixed(1)}×</strong> (z={day.zScore.toFixed(1)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Link Domains */}
            <div className="rounded-xl bg-[#1A1A22] p-5">
              <h3 className="editorial-display text-base uppercase text-[#FFB800]">
                Link Domains Sent vs. Ignored
              </h3>
              <div className="mt-3 flex flex-col gap-2.5">
                {forensics.linkDomains.map((dom) => {
                  const pct = dom.count > 0 ? Math.round((dom.ignoredCount / dom.count) * 100) : 0;
                  return (
                    <div
                      key={dom.domain}
                      className="flex items-baseline justify-between border-b border-white/10 pb-2 editorial-mono text-xs"
                    >
                      <span className="font-bold text-[#F8F7F2] truncate">{dom.domain}</span>
                      <span className="text-[#C8C5BC] shrink-0">
                        {dom.ignoredCount}/{dom.count} ignored ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tapback & Reply Pairs */}
            <div className="rounded-xl bg-[#1A1A22] p-5">
              <h3 className="editorial-display text-base uppercase text-[#D9FF3F]">
                Tapback &amp; Reply Alliances
              </h3>
              <div className="mt-3 flex flex-col gap-2.5 editorial-mono text-xs">
                {forensics.tapbackPairs.slice(0, 3).map((tp, i) => (
                  <div
                    key={`${tp.fromName}-${tp.toName}-${i}`}
                    className="flex items-baseline justify-between border-b border-white/10 pb-2"
                  >
                    <span className="font-bold text-[#F8F7F2]">
                      {tp.fromName} → {tp.toName}
                    </span>
                    <span className="text-[#C8C5BC]">
                      {tp.total} ({tp.loves}♡ {tp.laughs}Ha)
                    </span>
                  </div>
                ))}
                {forensics.replyPairs.slice(0, 2).map((rp, i) => (
                  <div
                    key={`${rp.memberA}-${rp.memberB}-${i}`}
                    className="flex items-baseline justify-between border-b border-white/10 pb-2"
                  >
                    <span className="font-bold text-[#D9FF3F]">
                      {rp.memberA} × {rp.memberB}
                    </span>
                    <span className="text-[#C8C5BC]">
                      {rp.sharePct.toFixed(1)}% ({rp.longestRally} rally)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
