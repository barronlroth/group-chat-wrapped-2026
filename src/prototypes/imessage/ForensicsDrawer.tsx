import { ChevronDown, ChevronUp, Database } from 'lucide-react';
import type { ForensicDossier } from '../../shared/types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface ForensicsDrawerProps {
  forensics: ForensicDossier;
  open: boolean;
  onToggle: () => void;
}

function formatReplySecs(secs: number | null): string {
  if (secs == null) return '—';
  if (secs < 60) return `${Math.round(secs)}s`;
  if (secs < 3600) return `${Math.round(secs / 60)}m`;
  return `${(secs / 3600).toFixed(1)}h`;
}

export function ForensicsDrawer({ forensics, open, onToggle }: ForensicsDrawerProps) {
  const maxHeat = Math.max(
    1,
    ...forensics.heatmap7x24.flatMap((row) => row),
  );

  return (
    <section className="rounded-[22px] bg-[#1C1C1E] text-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-6 py-5 flex items-center justify-between gap-4 hover:bg-white/4 transition-colors cursor-pointer text-left"
        aria-expanded={open}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[12px] bg-[#0A84FF]/18 text-[#0A84FF] flex items-center justify-center shrink-0">
            <Database size={19} />
          </div>
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-white">
              Receipts &amp; Stats — Raw {forensics.year} Forensics
            </h2>
            <p className="text-[13.5px] text-[#AEAEB2] mt-0.5 imsg-tabular">
              {forensics.totalMessages.toLocaleString()} messages · {forensics.totalRetracted}{' '}
              unsent · {forensics.totalEdited} edited · {forensics.totalAttachments} attachments ·{' '}
              {forensics.members.length} participants
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white shrink-0">
          <span>{open ? 'Hide Forensics' : 'Inspect Forensics'}</span>
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {open && (
        <div className="px-6 pb-7 pt-2 border-t border-white/10 flex flex-col gap-7">
          {/* Macro Forensic Telemetry */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              { label: 'Total Texts', val: forensics.totalMessages.toLocaleString() },
              { label: 'Active Days', val: String(forensics.activeDays) },
              { label: 'Longest Streak', val: `${forensics.longestStreakDays}d` },
              {
                label: 'Peak Time',
                val: `${forensics.peakDayOfWeek.slice(0, 3)} ${forensics.peakHourLabel.replace(':00 ', ' ')}`,
              },
              { label: 'Unsent Texts', val: String(forensics.totalRetracted) },
              { label: 'Edited Texts', val: String(forensics.totalEdited) },
              { label: 'Voice Notes', val: String(forensics.totalVoiceNotes) },
              { label: 'Attachments', val: String(forensics.totalAttachments) },
            ].map((item) => (
              <div key={item.label} className="rounded-[14px] bg-[#2C2C2E] px-3.5 py-3">
                <div className="text-[17px] font-bold text-white imsg-tabular truncate">
                  {item.val}
                </div>
                <div className="text-[11px] text-[#AEAEB2] mt-0.5">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Member Forensic Ledger */}
          <div>
            <h3 className="text-[15px] font-bold text-white mb-3">
              Per-Member Forensic Ledger
            </h3>
            <div className="overflow-x-auto imsg-scroll rounded-[16px] bg-[#141416]">
              <table className="w-full text-left border-collapse text-[13px] imsg-tabular">
                <thead>
                  <tr className="border-b border-white/10 text-[#AEAEB2] text-[11.5px]">
                    <th className="py-3 px-3.5 font-semibold">Member</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Msgs</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Share</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Avg Wds</th>
                    <th className="py-3 px-2.5 font-semibold text-right">1-Word</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Late Night</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Med Reply</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Kills</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Mono</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Unsent</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Laugh/100</th>
                    <th className="py-3 px-2.5 font-semibold text-right">React %</th>
                    <th className="py-3 px-3.5 font-semibold">Signature Words</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {forensics.members.map((m) => (
                    <tr key={m.id} className="hover:bg-white/4">
                      <td className="py-2.5 px-3.5 font-semibold text-white whitespace-nowrap">
                        {m.name}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-white">
                        {m.messageCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#AEAEB2]">
                        {m.sharePct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#D1D1D6]">
                        {m.avgWordsPerMsg.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#D1D1D6]">
                        {m.oneWordPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#D1D1D6]">
                        {m.lateNightPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#0A84FF]">
                        {formatReplySecs(m.medianReplySecs)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#FF453A]">
                        {m.daytimeRoomKills}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#D1D1D6]">
                        {m.longestMonologueCount}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#FF453A]">
                        {m.retractedCount}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#30D158]">
                        {m.laughsPer100.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#D1D1D6]">
                        {m.reactionRatePct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3.5 text-[#AEAEB2] whitespace-nowrap">
                        {m.signatureWords
                          .slice(0, 2)
                          .map((w) => `"${w.word}" (${w.count})`)
                          .join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7x24 Activity Heatmap + Top Spike Days */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-[16px] bg-[#141416] p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[14px] font-bold text-white">7 × 24 Activity Heatmap</h3>
                <span className="text-[11.5px] text-[#AEAEB2] imsg-tabular">
                  12 AM → 11 PM (Local)
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {forensics.heatmap7x24.slice(0, 7).map((row, dayIdx) => (
                  <div key={DAYS[dayIdx] ?? dayIdx} className="flex items-center gap-2">
                    <span className="w-8 text-[11px] font-semibold text-[#AEAEB2] shrink-0">
                      {DAYS[dayIdx]}
                    </span>
                    <div className="flex-1 grid grid-cols-24 gap-[3px]">
                      {row.slice(0, 24).map((val, hr) => {
                        const ratio = val / maxHeat;
                        const alpha = ratio <= 0 ? 0.06 : Math.max(0.14, Math.min(1, ratio));
                        return (
                          <div
                            key={hr}
                            title={`${DAYS[dayIdx]} ${hr}:00 — ${val} msgs`}
                            style={{
                              backgroundColor: `rgba(10, 132, 255, ${alpha.toFixed(2)})`,
                            }}
                            className="h-4 rounded-[3px]"
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pl-10 mt-2 text-[10.5px] text-[#8E8E93] imsg-tabular">
                <span>12 AM</span>
                <span>6 AM</span>
                <span>12 PM</span>
                <span>6 PM</span>
                <span>11 PM</span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[16px] bg-[#141416] p-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-white">Top Z-Score Spike Days</h3>
              <div className="divide-y divide-white/8">
                {forensics.topSpikeDays.slice(0, 5).map((day) => (
                  <div
                    key={day.date}
                    className="py-2.5 flex items-center justify-between gap-3 text-[13px] imsg-tabular"
                  >
                    <div>
                      <span className="font-semibold text-white">{day.displayDate}</span>
                      <span className="text-[#8E8E93] ml-2 text-[12px]">{day.date}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-white font-semibold">{day.count} msgs</span>
                      <span className="rounded-full bg-[#FF453A]/18 text-[#FF6961] px-2 py-0.5 text-[11.5px] font-semibold">
                        {day.multiplier.toFixed(1)}× · z={day.zScore.toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 3-Column Pairs & Domains */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-[16px] bg-[#141416] p-4">
              <h3 className="text-[14px] font-bold text-white mb-2.5">Top Tapback Pairs</h3>
              <div className="divide-y divide-white/8 text-[12.5px] imsg-tabular">
                {forensics.tapbackPairs.slice(0, 5).map((p, i) => (
                  <div key={`${p.fromName}-${p.toName}-${i}`} className="py-2 flex justify-between">
                    <span className="text-[#D1D1D6]">
                      {p.fromName} → {p.toName}
                    </span>
                    <span className="text-white font-semibold">
                      {p.total} ({p.loves} loves / {p.laughs} laughs)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] bg-[#141416] p-4">
              <h3 className="text-[14px] font-bold text-white mb-2.5">Secret 1-on-1 Reply Pairs</h3>
              <div className="divide-y divide-white/8 text-[12.5px] imsg-tabular">
                {forensics.replyPairs.slice(0, 5).map((p, i) => (
                  <div key={`${p.memberA}-${p.memberB}-${i}`} className="py-2 flex justify-between">
                    <span className="text-[#D1D1D6]">
                      {p.memberA} ⇄ {p.memberB}
                    </span>
                    <span className="text-[#0A84FF] font-semibold">
                      {p.exchanges} ({p.sharePct.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] bg-[#141416] p-4">
              <h3 className="text-[14px] font-bold text-white mb-2.5">Ignored Link Domains</h3>
              <div className="divide-y divide-white/8 text-[12.5px] imsg-tabular">
                {forensics.linkDomains.slice(0, 5).map((d) => (
                  <div key={d.domain} className="py-2 flex justify-between">
                    <span className="text-[#D1D1D6] truncate pr-2">{d.domain}</span>
                    <span className="text-[#FF6961] font-semibold shrink-0">
                      {d.ignoredCount} / {d.count} ignored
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
