import type { ForensicDossier, MemberForensics, TapbackSummary } from '../src/shared/types.js';
import { formatShortTime, TARGET_YEAR, type LoadedChatData, type RawMessage } from './imessage.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
// Mon=0 .. Sun=6 (matches demoData.ts heatmap7x24)
const DAY_NAMES_MON_FIRST = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'almost', 'already', 'also', 'always', 'another',
  'anyone', 'anything', 'around', 'because', 'been', 'before', 'being', 'between', 'both',
  'bring', 'came', 'cant', "can't", 'come', 'coming', 'could', "couldn't", 'definitely',
  'didnt', "didn't", 'does', 'doesnt', "doesn't", 'doing', 'done', 'dont', "don't", 'down',
  'each', 'either', 'else', 'even', 'ever', 'every', 'everyone', 'everything', 'feel',
  'find', 'first', 'from', 'getting', 'give', 'going', 'gonna', 'good', 'gotta', 'great',
  'guys', 'haha', 'hahaha', 'hahahaha', 'half', 'have', 'havent', "haven't", 'having',
  'here', 'heres', 'high', 'home', 'hope', 'hour', 'hours', 'http', 'https', 'into', 'isnt',
  "isn't", 'just', 'keep', 'kinda', 'know', 'last', 'later', 'least', 'left', 'lets', "let's",
  'life', 'like', 'literally', 'little', 'lmao', 'lmfao', 'long', 'look', 'looking', 'looks',
  'love', 'made', 'make', 'making', 'many', 'maybe', 'mean', 'might', 'more', 'morning',
  'most', 'much', 'must', 'need', 'never', 'next', 'nice', 'night', 'none', 'nothing', 'okay',
  'once', 'only', 'other', 'others', 'ours', 'over', 'part', 'people', 'place', 'please',
  'pretty', 'probably', 'put', 'quite', 'really', 'right', 'said', 'same', 'saying', 'says',
  'seems', 'seen', 'send', 'sent', 'should', "shouldn't", 'show', 'since', 'some', 'someone',
  'something', 'sometimes', 'soon', 'sorry', 'sort', 'still', 'stop', 'stuff', 'such', 'sure',
  'take', 'taking', 'talk', 'talking', 'tell', 'than', 'thank', 'thanks', 'that', 'thats',
  "that's", 'their', 'them', 'then', 'there', 'theres', 'these', 'they', 'theyre', "they're",
  'thing', 'things', 'think', 'thinking', 'this', 'those', 'though', 'thought', 'three',
  'through', 'time', 'times', 'today', 'together', 'told', 'tomorrow', 'tonight', 'took',
  'totally', 'true', 'trying', 'turn', 'under', 'until', 'used', 'using', 'very', 'wait',
  'wanna', 'want', 'wanted', 'wants', 'wasnt', "wasn't", 'watch', 'watching', 'week', 'weekend',
  'well', 'went', 'were', 'what', 'whats', "what's", 'when', 'where', 'which', 'while', 'whole',
  'whom', 'whose', 'will', 'with', 'without', 'wont', "won't", 'work', 'working', 'world',
  'worse', 'worst', 'would', "wouldn't", 'yeah', 'year', 'years', 'yesterday', 'your', 'youre',
  "you're", 'yours', 'yourself', 'www', 'com', 'org', 'net', 'html', 'instagram', 'tiktok',
  'reel', 'reels', 'twitter', 'youtube', 'spotify', 'liked', 'loved', 'laughed', 'emphasized',
  'questioned', 'disliked', 'reacted',
]);

const URL_REGEX = /https?:\/\/[^\s<>()"']+/gi;

export interface SpikeDayCandidate {
  date: string;
  displayDate: string;
  fullDateLabel: string;
  count: number;
  zScore: number;
  multiplier: number;
  highlightMsgIds: number[];
}

export interface RoomKillCandidate {
  msgId: number;
  senderId: string;
  senderName: string;
  silenceHours: number;
  daytimeSilenceHours: number;
  displayTime: string;
  text: string;
}

export interface MonologueCandidate {
  senderId: string;
  senderName: string;
  consecutiveCount: number;
  durationMins: number;
  msgIds: number[];
}

export interface LinkSpammerCandidate {
  senderId: string;
  senderName: string;
  totalSent: number;
  ignoredCount: number;
  ignoreRatePct: number;
  topPlatformLabel: string;
  domainBreakdown: { domain: string; count: number }[];
  sampleIgnoredMsgIds: number[];
}

export interface GhostCandidate {
  senderId: string;
  senderName: string;
  silentDays: number;
  comebackMsgId?: number;
}

export interface ThreeAmCandidate {
  senderId: string;
  senderName: string;
  lateNightCount: number;
  lateNightPct: number;
  peakLateHour: string;
  sampleMsgIds: number[];
}

export interface LopsidedPairCandidate {
  fromName: string;
  toName: string;
  given: number;
  returned: number;
  tapbackLabel: string;
}

export interface SecretPairCandidate {
  memberA: string;
  memberB: string;
  exchanges: number;
  sharePct: number;
  longestRally: number;
  rallyMsgIds: number[];
}

export interface CricketsCandidate {
  msgId: number;
  senderName: string;
  silenceDuration: string;
  daytimeSilenceHours: number;
  text: string;
}

export interface PhotoCandidate {
  attachmentId: number;
  msgId: number;
  senderId: string;
  senderName: string;
  displayTime: string;
  filename: string;
  mimeType: string;
  captionText: string;
  tapbacks: TapbackSummary[];
  totalTapbacks: number;
  topReply?: {
    msgId: number;
    senderName: string;
    text: string;
    displayTime: string;
  };
}

export interface ForensicCandidates {
  busiestMonthFull: string;
  spikeDays: SpikeDayCandidate[];
  roomKillsBySender: Map<string, RoomKillCandidate[]>;
  topRoomKiller?: {
    senderId: string;
    name: string;
    killCount: number;
    killRatePct: number;
    topKillMsgId?: number;
  };
  longestMonologue?: MonologueCandidate;
  topLinkSpammer?: LinkSpammerCandidate;
  topGhost?: GhostCandidate;
  topThreeAmDemon?: ThreeAmCandidate;
  lopsidedTapbackPair?: LopsidedPairCandidate;
  topSecretPair?: SecretPairCandidate;
  leftOnCrickets: CricketsCandidate[];
  mostReactedMsgIds: number[];
  topPhotos: PhotoCandidate[];
}

export interface ForensicComputationResult {
  dossier: ForensicDossier;
  candidates: ForensicCandidates;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12:00 AM';
  if (h === 12) return '12:00 PM';
  return h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDisplayDate(dateKey: string): { short: string; full: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return {
    short: `${MONTH_NAMES[(m ?? 1) - 1]} ${d}`,
    full: `${FULL_MONTH_NAMES[(m ?? 1) - 1]} ${d}, ${y}`,
  };
}

/**
 * Calculates how many hours between startMs and endMs fall inside "daytime" (07:00 - 23:00 local time),
 * strictly excluding 23:00 - 07:00 overnight sleep windows.
 */
export function computeDaytimeSilenceHours(startMs: number, endMs: number): number {
  if (endMs <= startMs) return 0;
  // Cap at 7 days so loop stays instant even for huge gaps
  const cappedEnd = Math.min(endMs, startMs + 7 * 24 * 3600 * 1000);
  let totalMs = 0;

  const cursor = new Date(startMs);
  cursor.setHours(0, 0, 0, 0);

  while (cursor.getTime() < cappedEnd) {
    const dayStart = new Date(cursor);
    dayStart.setHours(7, 0, 0, 0);
    const dayEnd = new Date(cursor);
    dayEnd.setHours(23, 0, 0, 0);

    const overlapStart = Math.max(startMs, dayStart.getTime());
    const overlapEnd = Math.min(cappedEnd, dayEnd.getTime());
    if (overlapEnd > overlapStart) {
      totalMs += overlapEnd - overlapStart;
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return totalMs / 3_600_000;
}

function normalizeDomain(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    let host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|vm\.|vt\.)/, '');
    if (host === 'twitter.com') host = 'x.com';
    if (host === 'youtu.be') host = 'youtube.com';
    if (host === 'instagr.am') host = 'instagram.com';
    if (host === 'redd.it') host = 'reddit.com';
    return host || null;
  } catch {
    return null;
  }
}

function platformLabelForDomain(domain: string): string {
  switch (domain) {
    case 'instagram.com':
      return 'Instagram Reels';
    case 'tiktok.com':
      return 'TikToks';
    case 'x.com':
      return 'X / Tweets';
    case 'youtube.com':
      return 'YouTube Links';
    case 'open.spotify.com':
      return 'Spotify Links';
    case 'airbnb.com':
      return 'Airbnb Listings';
    case 'reddit.com':
      return 'Reddit Threads';
    default:
      return domain;
  }
}

function isAllCapsRage(text: string): boolean {
  const withoutUrls = text.replace(URL_REGEX, '').trim();
  if (!withoutUrls) return false;
  let alpha = 0;
  let upper = 0;
  for (const ch of withoutUrls) {
    if (/[A-Za-z]/.test(ch)) {
      alpha++;
      if (ch >= 'A' && ch <= 'Z') upper++;
    }
  }
  if (alpha < 5) return false;
  return upper / alpha >= 0.85;
}

function formatSilenceDuration(hours: number): string {
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = Math.round(hours % 24);
    return remH > 0 ? `${days}d ${remH}h` : `${days} days`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function computeForensics(chat: LoadedChatData): ForensicComputationResult {
  const messages = chat.messages;
  const totalMessages = messages.length;

  // Build member registry (all participants who sent >= 1 message, or all chat participants if empty)
  const memberIds = new Set<string>();
  const nameById = new Map<string, string>();
  for (const p of chat.participants) {
    nameById.set(p.handleId, p.displayName);
  }
  for (const m of messages) {
    memberIds.add(m.senderId);
    if (!nameById.has(m.senderId)) {
      nameById.set(m.senderId, m.senderName);
    }
  }
  if (memberIds.size === 0) {
    for (const p of chat.participants) {
      memberIds.add(p.handleId);
    }
  }

  // Macro accumulators
  const heatmap7x24: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  const monthlyArr = Array(12).fill(0);
  const hourTotals = Array(24).fill(0);
  const dayTotals = Array(7).fill(0);
  const dailyCounts = new Map<string, number>();
  const dailyMsgs = new Map<string, RawMessage[]>();

  let totalRetracted = 0;
  let totalEdited = 0;
  let totalVoiceNotes = 0;
  let totalAttachments = 0;

  // Per-member accumulators
  interface MemberAcc {
    id: string;
    name: string;
    messageCount: number;
    textMsgCount: number;
    totalWords: number;
    oneWordCount: number;
    oneWordFreq: Map<string, number>;
    allCapsCount: number;
    lateNightCount: number;
    lateNightHours: number[];
    lateNightMsgs: RawMessage[];
    replySecs: number[];
    daytimeTurns: number;
    daytimeRoomKills: number;
    roomKillCandidates: RoomKillCandidate[];
    longestMonologueCount: number;
    longestMonologueMins: number;
    longestMonologueMsgIds: number[];
    longestSilentDays: number;
    comebackMsgId?: number;
    retractedCount: number;
    editedCount: number;
    voiceNoteCount: number;
    linksSent: number;
    linksIgnored: number;
    linkDomains: Map<string, number>;
    ignoredLinkMsgIds: number[];
    laughsReceived: number;
    totalTapbacksReceived: number;
    tapbacksGiven: number;
    dislikesAndQuestionsGiven: number;
    wordFreq: Map<string, number>;
  }

  const membersMap = new Map<string, MemberAcc>();
  for (const id of memberIds) {
    membersMap.set(id, {
      id,
      name: nameById.get(id) || id,
      messageCount: 0,
      textMsgCount: 0,
      totalWords: 0,
      oneWordCount: 0,
      oneWordFreq: new Map(),
      allCapsCount: 0,
      lateNightCount: 0,
      lateNightHours: Array(5).fill(0),
      lateNightMsgs: [],
      replySecs: [],
      daytimeTurns: 0,
      daytimeRoomKills: 0,
      roomKillCandidates: [],
      longestMonologueCount: 0,
      longestMonologueMins: 0,
      longestMonologueMsgIds: [],
      longestSilentDays: 0,
      retractedCount: 0,
      editedCount: 0,
      voiceNoteCount: 0,
      linksSent: 0,
      linksIgnored: 0,
      linkDomains: new Map(),
      ignoredLinkMsgIds: [],
      laughsReceived: 0,
      totalTapbacksReceived: 0,
      tapbacksGiven: 0,
      dislikesAndQuestionsGiven: 0,
      wordFreq: new Map(),
    });
  }

  const globalDomainStats = new Map<string, { count: number; ignoredCount: number }>();
  const globalWordFreq = new Map<string, number>();
  const tapbackPairMap = new Map<
    string,
    { fromName: string; toName: string; total: number; loves: number; laughs: number }
  >();
  const replyPairMap = new Map<
    string,
    { memberA: string; memberB: string; exchanges: number; longestRally: number; rallyMsgIds: number[] }
  >();

  // Track solo monologue runs
  let runSenderId = '';
  let runMsgIds: number[] = [];
  let runStartMs = 0;
  let runLastMs = 0;

  const flushRun = () => {
    if (!runSenderId || runMsgIds.length === 0) return;
    const acc = membersMap.get(runSenderId);
    if (acc) {
      const durMins = Math.max(1, Math.round((runLastMs - runStartMs) / 60_000));
      if (
        runMsgIds.length > acc.longestMonologueCount ||
        (runMsgIds.length === acc.longestMonologueCount && durMins > acc.longestMonologueMins)
      ) {
        acc.longestMonologueCount = runMsgIds.length;
        acc.longestMonologueMins = durMins;
        acc.longestMonologueMsgIds = [...runMsgIds];
      }
    }
    runSenderId = '';
    runMsgIds = [];
  };

  // Track 2-person back-and-forth rallies
  let rallyPairKey = '';
  let rallyMembers: [string, string] = ['', ''];
  let rallyLastSender = '';
  let rallyLastMs = 0;
  let rallyMsgIds: number[] = [];
  let rallyTurns = 0;

  const flushRally = () => {
    if (!rallyPairKey || rallyTurns < 2) {
      rallyPairKey = '';
      rallyMsgIds = [];
      rallyTurns = 0;
      return;
    }
    const entry = replyPairMap.get(rallyPairKey);
    if (entry && rallyMsgIds.length > entry.longestRally) {
      entry.longestRally = rallyMsgIds.length;
      entry.rallyMsgIds = [...rallyMsgIds];
    }
    rallyPairKey = '';
    rallyMsgIds = [];
    rallyTurns = 0;
  };

  const getOrCreateReplyPair = (name1: string, name2: string) => {
    const [a, b] = name1.localeCompare(name2) <= 0 ? [name1, name2] : [name2, name1];
    const key = `${a}|||${b}`;
    let entry = replyPairMap.get(key);
    if (!entry) {
      entry = { memberA: a, memberB: b, exchanges: 0, longestRally: 0, rallyMsgIds: [] };
      replyPairMap.set(key, entry);
    }
    return { key, entry };
  };

  const leftOnCrickets: CricketsCandidate[] = [];
  const memberMsgIndices = new Map<string, number[]>();
  for (const id of memberIds) memberMsgIndices.set(id, []);

  // Main chronological pass over messages
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const acc = membersMap.get(msg.senderId)!;
    acc.messageCount++;
    memberMsgIndices.get(msg.senderId)!.push(i);

    const d = msg.date;
    const month = d.getMonth();
    const hour = d.getHours();
    const dayMonFirst = (d.getDay() + 6) % 7;

    monthlyArr[month]++;
    hourTotals[hour]++;
    dayTotals[dayMonFirst]++;
    heatmap7x24[dayMonFirst][hour]++;

    const dateKey = toDateKey(d);
    dailyCounts.set(dateKey, (dailyCounts.get(dateKey) ?? 0) + 1);
    const dayList = dailyMsgs.get(dateKey) ?? [];
    dayList.push(msg);
    dailyMsgs.set(dateKey, dayList);

    if (msg.isRetracted) {
      acc.retractedCount++;
      totalRetracted++;
    }
    if (msg.isEdited) {
      acc.editedCount++;
      totalEdited++;
    }
    if (msg.isAudioMessage) {
      acc.voiceNoteCount++;
      totalVoiceNotes++;
    }
    if (msg.attachments.length > 0) {
      totalAttachments += msg.attachments.length;
    }

    // 3 AM Demon (12:00 AM - 4:59 AM)
    if (hour >= 0 && hour < 5) {
      acc.lateNightCount++;
      acc.lateNightHours[hour]++;
      if (msg.text && msg.text.length >= 8) {
        acc.lateNightMsgs.push(msg);
      }
    }

    // Text-level forensics
    const text = msg.text.trim();
    if (text) {
      const urls = text.match(URL_REGEX) ?? [];
      if (urls.length > 0) {
        // Check if another member replied within 15 minutes
        let gotReplyWithin15Min = false;
        const limitMs = msg.timestampMs + 15 * 60 * 1000;
        for (let j = i + 1; j < messages.length && messages[j].timestampMs <= limitMs; j++) {
          if (messages[j].senderId !== msg.senderId) {
            gotReplyWithin15Min = true;
            break;
          }
        }
        const isIgnored = msg.totalTapbacks === 0 && !gotReplyWithin15Min;

        const seenDomainsInMsg = new Set<string>();
        for (const u of urls) {
          const domain = normalizeDomain(u);
          if (!domain || seenDomainsInMsg.has(domain)) continue;
          seenDomainsInMsg.add(domain);

          acc.linksSent++;
          acc.linkDomains.set(domain, (acc.linkDomains.get(domain) ?? 0) + 1);
          if (isIgnored) {
            acc.linksIgnored++;
            if (acc.ignoredLinkMsgIds.length < 25) {
              acc.ignoredLinkMsgIds.push(msg.msgId);
            }
          }

          const g = globalDomainStats.get(domain) ?? { count: 0, ignoredCount: 0 };
          g.count++;
          if (isIgnored) g.ignoredCount++;
          globalDomainStats.set(domain, g);
        }
      }

      const textWithoutUrls = text.replace(URL_REGEX, '').trim();
      if (textWithoutUrls) {
        acc.textMsgCount++;
        const words = textWithoutUrls.split(/\s+/).filter(Boolean);
        acc.totalWords += words.length;

        if (words.length >= 1 && words.length <= 2) {
          acc.oneWordCount++;
          const normalized = textWithoutUrls
            .toLowerCase()
            .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
            .replace(/\s+/g, ' ');
          if (normalized && normalized.length <= 24) {
            acc.oneWordFreq.set(normalized, (acc.oneWordFreq.get(normalized) ?? 0) + 1);
          }
        }

        if (isAllCapsRage(textWithoutUrls)) {
          acc.allCapsCount++;
        }

        // Tokenize for TF-IDF signature catchphrases
        const tokens = textWithoutUrls
          .toLowerCase()
          .replace(/[^a-z'\s]/g, ' ')
          .split(/\s+/);
        for (const rawTok of tokens) {
          const tok = rawTok.replace(/^'+|'+$/g, '');
          if (tok.length < 4 || tok.length > 24) continue;
          if (STOP_WORDS.has(tok)) continue;
          acc.wordFreq.set(tok, (acc.wordFreq.get(tok) ?? 0) + 1);
          globalWordFreq.set(tok, (globalWordFreq.get(tok) ?? 0) + 1);
        }
      }
    }

    // Tapback forensics (ignore self-tapbacks)
    for (const tb of msg.tapbacks) {
      if (tb.senderId === msg.senderId) continue;
      acc.totalTapbacksReceived++;
      if (tb.type === 'laugh') acc.laughsReceived++;

      const giverAcc = membersMap.get(tb.senderId);
      if (giverAcc) {
        giverAcc.tapbacksGiven++;
        if (tb.type === 'dislike' || tb.type === 'question') {
          giverAcc.dislikesAndQuestionsGiven++;
        }
      }

      const pairKey = `${tb.senderName}|||${msg.senderName}`;
      const existing = tapbackPairMap.get(pairKey) ?? {
        fromName: tb.senderName,
        toName: msg.senderName,
        total: 0,
        loves: 0,
        laughs: 0,
      };
      existing.total++;
      if (tb.type === 'love') existing.loves++;
      if (tb.type === 'laugh') existing.laughs++;
      tapbackPairMap.set(pairKey, existing);
    }

    // Solo monologue tracking (break if sender changes OR > 4 hours gap between own messages)
    if (msg.senderId === runSenderId && msg.timestampMs - runLastMs <= 4 * 3_600_000) {
      runMsgIds.push(msg.msgId);
      runLastMs = msg.timestampMs;
    } else {
      flushRun();
      runSenderId = msg.senderId;
      runMsgIds = [msg.msgId];
      runStartMs = msg.timestampMs;
      runLastMs = msg.timestampMs;
    }

    // Reply latency, daytime room kills, secret 1-on-1, and left-on-crickets
    if (i > 0) {
      const prev = messages[i - 1];
      const gapMs = msg.timestampMs - prev.timestampMs;

      // Chronically Online reply time (reply to different sender within 60 mins)
      if (prev.senderId !== msg.senderId && gapMs >= 0 && gapMs <= 60 * 60 * 1000) {
        acc.replySecs.push(Math.round(gapMs / 1000));
      }

      // Secret 1-on-1 adjacent exchanges (within 15 mins)
      if (prev.senderId !== msg.senderId && gapMs >= 0 && gapMs <= 15 * 60 * 1000) {
        const { key, entry } = getOrCreateReplyPair(prev.senderName, msg.senderName);
        entry.exchanges++;

        if (rallyPairKey === key && msg.timestampMs - rallyLastMs <= 20 * 60 * 1000) {
          rallyMsgIds.push(msg.msgId);
          rallyTurns++;
          rallyLastSender = msg.senderId;
          rallyLastMs = msg.timestampMs;
        } else {
          flushRally();
          rallyPairKey = key;
          rallyMembers = [prev.senderId, msg.senderId];
          rallyMsgIds = [prev.msgId, msg.msgId];
          rallyTurns = 2;
          rallyLastSender = msg.senderId;
          rallyLastMs = msg.timestampMs;
        }
      } else if (
        rallyPairKey &&
        (!rallyMembers.includes(msg.senderId) || msg.timestampMs - rallyLastMs > 20 * 60 * 1000)
      ) {
        flushRally();
      } else if (rallyPairKey && msg.senderId === rallyLastSender) {
        // Same person sent a double text inside the 2-person rally
        rallyMsgIds.push(msg.msgId);
        rallyLastMs = msg.timestampMs;
      }

      // Daytime Room Killer & Left on Crickets (evaluate `prev` now that we know `msg` ended the gap)
      const prevHour = prev.date.getHours();
      const prevIsDaytime = prevHour >= 7 && prevHour < 23;
      const prevAcc = membersMap.get(prev.senderId)!;
      if (prevIsDaytime && (prev.senderId !== msg.senderId || gapMs >= 30 * 60 * 1000)) {
        prevAcc.daytimeTurns++;
      }

      if (prevIsDaytime && gapMs >= 6 * 3_600_000) {
        const daytimeSilenceHours = computeDaytimeSilenceHours(prev.timestampMs, msg.timestampMs);
        if (daytimeSilenceHours >= 6) {
          prevAcc.daytimeRoomKills++;
          if (prev.text && prev.text.length >= 4) {
            prevAcc.roomKillCandidates.push({
              msgId: prev.msgId,
              senderId: prev.senderId,
              senderName: prev.senderName,
              silenceHours: round1(gapMs / 3_600_000),
              daytimeSilenceHours: round1(daytimeSilenceHours),
              displayTime: prev.displayTime,
              text: prev.text,
            });
          }
        }
      }

      // Left on Crickets: substantive text, 0 tapbacks, >= 3h daytime silence
      if (
        prev.totalTapbacks === 0 &&
        prev.text &&
        prev.text.replace(URL_REGEX, '').trim().length >= 24 &&
        gapMs >= 3 * 3_600_000
      ) {
        const daytimeSilenceHours = computeDaytimeSilenceHours(prev.timestampMs, msg.timestampMs);
        if (daytimeSilenceHours >= 3) {
          leftOnCrickets.push({
            msgId: prev.msgId,
            senderName: prev.senderName,
            silenceDuration: formatSilenceDuration(gapMs / 3_600_000),
            daytimeSilenceHours: round1(daytimeSilenceHours),
            text: prev.text,
          });
        }
      }
    }

    // Inline thread_originator_guid direct reply credit for Secret 1-on-1
    if (msg.threadOriginatorGuid) {
      const origin = chat.messageByGuid.get(msg.threadOriginatorGuid);
      if (origin && origin.senderId !== msg.senderId) {
        const { entry } = getOrCreateReplyPair(origin.senderName, msg.senderName);
        entry.exchanges++;
      }
    }
  }

  flushRun();
  flushRally();

  // Compute The Ghost (longest silent stretch while OTHER members sent >= 5 messages)
  for (const [id, indices] of memberMsgIndices.entries()) {
    const acc = membersMap.get(id)!;
    if (indices.length === 0 || messages.length === 0) continue;

    let maxSilentDays = 0;
    let bestComebackMsgId: number | undefined;

    for (let k = 1; k < indices.length; k++) {
      const prevIdx = indices[k - 1];
      const curIdx = indices[k];
      const otherMsgsInBetween = curIdx - prevIdx - 1;
      if (otherMsgsInBetween < 5) continue;

      const diffDays = (messages[curIdx].timestampMs - messages[prevIdx].timestampMs) / 86_400_000;
      if (diffDays > maxSilentDays) {
        maxSilentDays = diffDays;
        bestComebackMsgId = messages[curIdx].msgId;
      }
    }

    // Also check silence from start of chat to member's first message
    if (indices[0] >= 10) {
      const diffDays =
        (messages[indices[0]].timestampMs - messages[0].timestampMs) / 86_400_000;
      if (diffDays > maxSilentDays) {
        maxSilentDays = diffDays;
        bestComebackMsgId = messages[indices[0]].msgId;
      }
    }

    acc.longestSilentDays = Math.round(maxSilentDays);
    acc.comebackMsgId = bestComebackMsgId;
  }

  // Active days & longest consecutive streak
  const sortedDateKeys = Array.from(dailyCounts.keys()).sort();
  const activeDays = sortedDateKeys.length;
  let longestStreakDays = activeDays > 0 ? 1 : 0;
  let curStreak = activeDays > 0 ? 1 : 0;
  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prevD = new Date(`${sortedDateKeys[i - 1]}T12:00:00Z`);
    const curD = new Date(`${sortedDateKeys[i]}T12:00:00Z`);
    const diff = Math.round((curD.getTime() - prevD.getTime()) / 86_400_000);
    if (diff === 1) {
      curStreak++;
      if (curStreak > longestStreakDays) longestStreakDays = curStreak;
    } else if (diff > 1) {
      curStreak = 1;
    }
  }

  // Peak hour, peak day, busiest month
  let peakHour = 0;
  for (let h = 1; h < 24; h++) {
    if (hourTotals[h] > hourTotals[peakHour]) peakHour = h;
  }
  let peakDayIdx = 0;
  for (let d = 1; d < 7; d++) {
    if (dayTotals[d] > dayTotals[peakDayIdx]) peakDayIdx = d;
  }
  let busiestMonthIdx = 0;
  for (let m = 1; m < 12; m++) {
    if (monthlyArr[m] > monthlyArr[busiestMonthIdx]) busiestMonthIdx = m;
  }

  // Top 5 Z-score spike days across full span of active year
  let spanDays = activeDays;
  if (sortedDateKeys.length >= 2) {
    const firstMs = new Date(`${sortedDateKeys[0]}T12:00:00Z`).getTime();
    const lastMs = new Date(`${sortedDateKeys[sortedDateKeys.length - 1]}T12:00:00Z`).getTime();
    spanDays = Math.max(activeDays, Math.round((lastMs - firstMs) / 86_400_000) + 1);
  }
  const meanDaily = spanDays > 0 ? totalMessages / spanDays : 0;
  let sumSqDiff = 0;
  for (const count of dailyCounts.values()) {
    sumSqDiff += (count - meanDaily) ** 2;
  }
  const zeroDays = Math.max(0, spanDays - activeDays);
  sumSqDiff += zeroDays * meanDaily ** 2;
  const stdDev = spanDays > 1 ? Math.sqrt(sumSqDiff / spanDays) : 1;

  const spikeDays: SpikeDayCandidate[] = sortedDateKeys
    .map((date) => {
      const count = dailyCounts.get(date) ?? 0;
      const zScore = stdDev > 0 ? (count - meanDaily) / stdDev : 0;
      const multiplier = meanDaily > 0 ? count / meanDaily : 1;
      const dayMessages = dailyMsgs.get(date) ?? [];
      // Pick up to 10 highlight messages for that day (most reacted + substantive)
      const ranked = [...dayMessages]
        .filter((m) => m.text && m.text.length >= 4)
        .sort((a, b) => b.totalTapbacks - a.totalTapbacks || b.text.length - a.text.length)
        .slice(0, 10)
        .sort((a, b) => a.timestampMs - b.timestampMs);
      const formatted = formatDisplayDate(date);
      return {
        date,
        displayDate: formatted.short,
        fullDateLabel: formatted.full,
        count,
        zScore: round1(zScore),
        multiplier: round1(multiplier),
        highlightMsgIds: ranked.map((m) => m.msgId),
      };
    })
    .sort((a, b) => b.zScore - a.zScore || b.count - a.count)
    .slice(0, 5);

  // TF-IDF signature catchphrases per member
  const numActiveMembers = Array.from(membersMap.values()).filter((m) => m.messageCount > 0).length || 1;
  const wordDocFreq = new Map<string, number>();
  for (const acc of membersMap.values()) {
    for (const [w, c] of acc.wordFreq.entries()) {
      if (c >= 2) {
        wordDocFreq.set(w, (wordDocFreq.get(w) ?? 0) + 1);
      }
    }
  }

  // Build sorted MemberForensics[]
  const members: MemberForensics[] = Array.from(membersMap.values())
    .filter((acc) => acc.messageCount > 0)
    .sort((a, b) => b.messageCount - a.messageCount)
    .map((acc) => {
      const sharePct = totalMessages > 0 ? round1((acc.messageCount / totalMessages) * 100) : 0;
      const avgWordsPerMsg =
        acc.textMsgCount > 0 ? round1(acc.totalWords / acc.textMsgCount) : 0;
      const oneWordPct =
        acc.textMsgCount > 0 ? round1((acc.oneWordCount / acc.textMsgCount) * 100) : 0;
      const topOneWords = Array.from(acc.oneWordFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word, count]) => ({ word, count }));
      const allCapsPct =
        acc.textMsgCount > 0 ? round1((acc.allCapsCount / acc.textMsgCount) * 100) : 0;
      const lateNightPct =
        acc.messageCount > 0 ? round1((acc.lateNightCount / acc.messageCount) * 100) : 0;
      const daytimeRoomKillRatePct =
        acc.daytimeTurns > 0 ? round1((acc.daytimeRoomKills / acc.daytimeTurns) * 100) : 0;
      const laughsPer100 =
        acc.messageCount > 0 ? round1((acc.laughsReceived / acc.messageCount) * 100) : 0;
      const reactionRatePct =
        acc.messageCount > 0 ? round1((acc.totalTapbacksReceived / acc.messageCount) * 100) : 0;

      // Signature words: min count >= 5, high sharePct
      const sigWords = Array.from(acc.wordFreq.entries())
        .filter(([, c]) => c >= 5)
        .map(([word, count]) => {
          const total = globalWordFreq.get(word) ?? count;
          const wordSharePct = Math.round((count / total) * 100);
          const df = wordDocFreq.get(word) ?? 1;
          const idf = Math.log((numActiveMembers + 1) / (df + 0.5)) + 1;
          const score = count * (wordSharePct / 100) * idf;
          return { word, count, sharePct: wordSharePct, score };
        })
        .filter((item) => item.sharePct >= 50)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(({ word, count, sharePct: s }) => ({ word, count, sharePct: s }));

      return {
        id: acc.id,
        name: acc.name,
        messageCount: acc.messageCount,
        sharePct,
        avgWordsPerMsg,
        oneWordPct,
        topOneWords,
        allCapsCount: acc.allCapsCount,
        allCapsPct,
        lateNightCount: acc.lateNightCount,
        lateNightPct,
        medianReplySecs: median(acc.replySecs),
        daytimeRoomKills: acc.daytimeRoomKills,
        daytimeRoomKillRatePct,
        longestMonologueCount: acc.longestMonologueCount,
        longestMonologueMins: acc.longestMonologueMins,
        longestSilentDays: acc.longestSilentDays,
        retractedCount: acc.retractedCount,
        editedCount: acc.editedCount,
        voiceNoteCount: acc.voiceNoteCount,
        linksSent: acc.linksSent,
        linksIgnored: acc.linksIgnored,
        laughsReceived: acc.laughsReceived,
        laughsPer100,
        totalTapbacksReceived: acc.totalTapbacksReceived,
        reactionRatePct,
        tapbacksGiven: acc.tapbacksGiven,
        dislikesAndQuestionsGiven: acc.dislikesAndQuestionsGiven,
        signatureWords: sigWords,
      };
    });

  // Sort global domains, tapback pairs, reply pairs
  const linkDomains = Array.from(globalDomainStats.entries())
    .map(([domain, stats]) => ({ domain, count: stats.count, ignoredCount: stats.ignoredCount }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const tapbackPairs = Array.from(tapbackPairMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 20);

  const totalReplyExchanges = Array.from(replyPairMap.values()).reduce(
    (sum, p) => sum + p.exchanges,
    0,
  );
  const sortedReplyEntries = Array.from(replyPairMap.values()).sort(
    (a, b) => b.exchanges - a.exchanges,
  );
  const replyPairs = sortedReplyEntries.slice(0, 12).map((p) => ({
    memberA: p.memberA,
    memberB: p.memberB,
    exchanges: p.exchanges,
    sharePct: totalReplyExchanges > 0 ? round1((p.exchanges / totalReplyExchanges) * 100) : 0,
    longestRally: p.longestRally,
  }));

  const dossier: ForensicDossier = {
    year: TARGET_YEAR,
    totalMessages,
    activeDays,
    longestStreakDays,
    peakHour,
    peakHourLabel: formatHourLabel(peakHour),
    peakDayOfWeek: DAY_NAMES_MON_FIRST[peakDayIdx],
    monthlyCounts: MONTH_NAMES.map((month, idx) => ({ month, count: monthlyArr[idx] })),
    heatmap7x24,
    topSpikeDays: spikeDays.map(({ date, displayDate, count, zScore, multiplier }) => ({
      date,
      displayDate,
      count,
      zScore,
      multiplier,
    })),
    linkDomains,
    tapbackPairs,
    replyPairs,
    totalRetracted,
    totalEdited,
    totalVoiceNotes,
    totalAttachments,
    members,
  };

  // Assemble candidate evidence structures for Gemini & hydration
  const roomKillsBySender = new Map<string, RoomKillCandidate[]>();
  for (const acc of membersMap.values()) {
    const sorted = [...acc.roomKillCandidates].sort(
      (a, b) => b.daytimeSilenceHours - a.daytimeSilenceHours,
    );
    roomKillsBySender.set(acc.id, sorted);
  }

  // Top Room Killer
  const topKillerMember = [...members].sort(
    (a, b) => b.daytimeRoomKills - a.daytimeRoomKills || b.daytimeRoomKillRatePct - a.daytimeRoomKillRatePct,
  )[0];
  const topRoomKiller =
    topKillerMember && topKillerMember.daytimeRoomKills > 0
      ? {
          senderId: topKillerMember.id,
          name: topKillerMember.name,
          killCount: topKillerMember.daytimeRoomKills,
          killRatePct: topKillerMember.daytimeRoomKillRatePct,
          topKillMsgId: roomKillsBySender.get(topKillerMember.id)?.[0]?.msgId,
        }
      : undefined;

  // Longest Solo Monologue
  const topMonoAcc = Array.from(membersMap.values()).sort(
    (a, b) => b.longestMonologueCount - a.longestMonologueCount,
  )[0];
  const longestMonologue: MonologueCandidate | undefined =
    topMonoAcc && topMonoAcc.longestMonologueCount >= 4
      ? {
          senderId: topMonoAcc.id,
          senderName: topMonoAcc.name,
          consecutiveCount: topMonoAcc.longestMonologueCount,
          durationMins: topMonoAcc.longestMonologueMins,
          msgIds: topMonoAcc.longestMonologueMsgIds,
        }
      : undefined;

  // Top Link Spammer
  const topLinkAcc = Array.from(membersMap.values())
    .filter((a) => a.linksSent >= 5)
    .sort((a, b) => b.linksIgnored - a.linksIgnored || b.linksSent - a.linksSent)[0];
  let topLinkSpammer: LinkSpammerCandidate | undefined;
  if (topLinkAcc) {
    const breakdown = Array.from(topLinkAcc.linkDomains.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([domain, count]) => ({ domain, count }));
    topLinkSpammer = {
      senderId: topLinkAcc.id,
      senderName: topLinkAcc.name,
      totalSent: topLinkAcc.linksSent,
      ignoredCount: topLinkAcc.linksIgnored,
      ignoreRatePct: round1((topLinkAcc.linksIgnored / topLinkAcc.linksSent) * 100),
      topPlatformLabel: breakdown[0] ? platformLabelForDomain(breakdown[0].domain) : 'Links',
      domainBreakdown: breakdown,
      sampleIgnoredMsgIds: topLinkAcc.ignoredLinkMsgIds.slice(0, 10),
    };
  }

  // Top Ghost
  const topGhostAcc = Array.from(membersMap.values())
    .filter((a) => a.messageCount >= 5)
    .sort((a, b) => b.longestSilentDays - a.longestSilentDays)[0];
  const topGhost: GhostCandidate | undefined =
    topGhostAcc && topGhostAcc.longestSilentDays >= 3
      ? {
          senderId: topGhostAcc.id,
          senderName: topGhostAcc.name,
          silentDays: topGhostAcc.longestSilentDays,
          comebackMsgId: topGhostAcc.comebackMsgId,
        }
      : undefined;

  // Top 3 AM Demon
  const topLateAcc = Array.from(membersMap.values())
    .filter((a) => a.lateNightCount >= 5)
    .sort((a, b) => b.lateNightCount - a.lateNightCount)[0];
  let topThreeAmDemon: ThreeAmCandidate | undefined;
  if (topLateAcc) {
    let peakLateIdx = 0;
    for (let h = 1; h < 5; h++) {
      if (topLateAcc.lateNightHours[h] > topLateAcc.lateNightHours[peakLateIdx]) peakLateIdx = h;
    }
    const sampleLate = [...topLateAcc.lateNightMsgs]
      .sort((a, b) => b.totalTapbacks - a.totalTapbacks || b.text.length - a.text.length)
      .slice(0, 8)
      .map((m) => m.msgId);
    topThreeAmDemon = {
      senderId: topLateAcc.id,
      senderName: topLateAcc.name,
      lateNightCount: topLateAcc.lateNightCount,
      lateNightPct: round1((topLateAcc.lateNightCount / topLateAcc.messageCount) * 100),
      peakLateHour: formatHourLabel(peakLateIdx),
      sampleMsgIds: sampleLate,
    };
  }

  // Most lopsided tapback pair
  let lopsidedTapbackPair: LopsidedPairCandidate | undefined;
  let bestAsymmetryScore = -1;
  for (const pair of tapbackPairMap.values()) {
    if (pair.total < 5) continue;
    const reverse = tapbackPairMap.get(`${pair.toName}|||${pair.fromName}`);
    const useLoves = pair.loves >= Math.max(5, pair.total * 0.45);
    const useLaughs = !useLoves && pair.laughs >= Math.max(5, pair.total * 0.5);
    const given = useLoves ? pair.loves : useLaughs ? pair.laughs : pair.total;
    const returned = useLoves
      ? (reverse?.loves ?? 0)
      : useLaughs
        ? (reverse?.laughs ?? 0)
        : (reverse?.total ?? 0);
    const label = useLoves ? 'Hearts' : useLaughs ? 'Laughs' : 'Tapbacks';
    const ratio = (given + 1) / (returned + 1);
    const score = (given - returned) * Math.min(ratio, 8);
    if (given > returned && score > bestAsymmetryScore) {
      bestAsymmetryScore = score;
      lopsidedTapbackPair = {
        fromName: pair.fromName,
        toName: pair.toName,
        given,
        returned,
        tapbackLabel: label,
      };
    }
  }

  // Top Secret 1-on-1 pair
  const topReplyEntry = sortedReplyEntries[0];
  const topSecretPair: SecretPairCandidate | undefined =
    topReplyEntry && topReplyEntry.exchanges >= 10
      ? {
          memberA: topReplyEntry.memberA,
          memberB: topReplyEntry.memberB,
          exchanges: topReplyEntry.exchanges,
          sharePct:
            totalReplyExchanges > 0
              ? round1((topReplyEntry.exchanges / totalReplyExchanges) * 100)
              : 0,
          longestRally: topReplyEntry.longestRally,
          rallyMsgIds: topReplyEntry.rallyMsgIds.slice(0, 10),
        }
      : undefined;

  // Most reacted messages overall
  const mostReactedMsgIds = [...messages]
    .filter((m) => m.totalTapbacks > 0 && m.text.length >= 4)
    .sort((a, b) => b.totalTapbacks - a.totalTapbacks)
    .slice(0, 30)
    .map((m) => m.msgId);

  // Top ~10 most-reacted image attachments + immediate funny replies
  const photoCandidates: PhotoCandidate[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (msg.attachments.length === 0) continue;

    // Find best reply within 15 mins from another sender
    let bestReply: PhotoCandidate['topReply'];
    let bestReplyScore = -1;
    const limitMs = msg.timestampMs + 15 * 60 * 1000;
    for (let j = i + 1; j < messages.length && messages[j].timestampMs <= limitMs; j++) {
      const r = messages[j];
      if (r.senderId === msg.senderId || !r.text || r.text.length < 3) continue;
      const score = r.totalTapbacks * 10 + (r.text.length >= 12 ? 3 : 0);
      if (score > bestReplyScore) {
        bestReplyScore = score;
        bestReply = {
          msgId: r.msgId,
          senderName: r.senderName,
          text: r.text,
          displayTime: formatShortTime(r.date),
        };
      }
    }

    const att = msg.attachments[0];
    photoCandidates.push({
      attachmentId: att.attachmentId,
      msgId: msg.msgId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      displayTime: msg.displayTime,
      filename: att.filename,
      mimeType: att.mimeType,
      captionText: msg.text,
      tapbacks: msg.tapbackSummaries,
      totalTapbacks: msg.totalTapbacks,
      topReply: bestReply,
    });
  }

  photoCandidates.sort((a, b) => {
    if (b.totalTapbacks !== a.totalTapbacks) return b.totalTapbacks - a.totalTapbacks;
    const aHasReply = a.topReply ? 1 : 0;
    const bHasReply = b.topReply ? 1 : 0;
    return bHasReply - aHasReply;
  });

  leftOnCrickets.sort((a, b) => b.daytimeSilenceHours - a.daytimeSilenceHours);

  return {
    dossier,
    candidates: {
      busiestMonthFull: FULL_MONTH_NAMES[busiestMonthIdx],
      spikeDays,
      roomKillsBySender,
      topRoomKiller,
      longestMonologue,
      topLinkSpammer,
      topGhost,
      topThreeAmDemon,
      lopsidedTapbackPair,
      topSecretPair,
      leftOnCrickets: leftOnCrickets.slice(0, 15),
      mostReactedMsgIds,
      topPhotos: photoCandidates.slice(0, 10),
    },
  };
}
