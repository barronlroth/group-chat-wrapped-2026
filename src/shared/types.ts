export type PrototypeTheme = 'editorial' | 'imessage' | 'zine';
export type PipelineMode = 'writers-room' | 'single-pass';
export type ChatSource = 'imessage' | 'whatsapp' | 'demo';

export type TapbackType =
  | 'love'
  | 'like'
  | 'dislike'
  | 'laugh'
  | 'emphasize'
  | 'question'
  | 'custom';

export interface TapbackSummary {
  type: TapbackType;
  emoji?: string;
  count: number;
  senders?: string[];
}

export interface HydratedReceipt {
  id: string;
  msgId: number;
  senderId: string;
  senderName: string;
  timestamp: string;
  displayTime: string;
  text: string;
  tapbacks: TapbackSummary[];
  totalTapbacks: number;
  isFromMe?: boolean;
}

export interface HydratedPhotoReceipt {
  id: string;
  attachmentId: number;
  msgId: number;
  senderId: string;
  senderName: string;
  displayTime: string;
  imageUrl: string;
  caption: string;
  tapbacks: TapbackSummary[];
  totalTapbacks: number;
  topReply?: {
    senderName: string;
    text: string;
    displayTime: string;
  };
}

export interface CastMember {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  accentHue: number;
  messageCount: number;
  sharePct: number;
  archetypeTitle: string;
  tagline: string;
  fullRoast: string;
  signatureStatLabel: string;
  signatureStatValue: string;
  signatureReceipt?: HydratedReceipt;
}

export interface SuspenseConfig {
  setupLine: string;
  setupSubline?: string;
  revealDelayMs: number;
}

interface SlideBase {
  id: string;
  durationSec: number;
  headline: string;
  subhead?: string;
  verdict: string;
  suspense?: SuspenseConfig;
}

export interface OpenerSlide extends SlideBase {
  kind: 'opener';
  chatName: string;
  seasonSubtitle: string;
  castCount: number;
  totalMessages: number;
  activeDays: number;
}

export interface MacroChaosSlide extends SlideBase {
  kind: 'macro-chaos';
  totalMessages: number;
  peakHourLabel: string;
  peakDayOfWeek: string;
  longestStreakDays: number;
  busiestMonth: string;
  monthlyCounts: { month: string; count: number }[];
}

export interface CastGridSlide extends SlideBase {
  kind: 'cast-grid';
  members: CastMember[];
}

export interface DiagnosisSlide extends SlideBase {
  kind: 'diagnosis';
  diagnosisTitle: string;
  leakSurvivalPct: number;
  seasonRating: string;
  mvp: { name: string; reason: string };
  biggestMenace: { name: string; reason: string };
  prediction2027: string;
  posterStats: { label: string; value: string }[];
}

export interface TheIncidentSlide extends SlideBase {
  kind: 'the-incident';
  dateLabel: string;
  episodeTitle: string;
  messageCount: number;
  spikeMultiplier: number;
  summary: string;
  receipts: HydratedReceipt[];
}

export interface AgedLikeMilkSlide extends SlideBase {
  kind: 'aged-like-milk';
  pairs: {
    id: string;
    label: string;
    daysApart: number;
    before: HydratedReceipt;
    after: HydratedReceipt;
    burn: string;
  }[];
}

export interface DelusionIndexSlide extends SlideBase {
  kind: 'delusion-index';
  plannedCount: number;
  executedCount: number;
  items: {
    planName: string;
    timesMentioned: number;
    outcome: string;
    receipt?: HydratedReceipt;
  }[];
}

export interface RoomKillerMonologueSlide extends SlideBase {
  kind: 'room-killer-monologue';
  roomKiller: {
    name: string;
    killCount: number;
    killRatePct: number;
    receipt?: HydratedReceipt;
  };
  monologue: {
    name: string;
    consecutiveCount: number;
    durationMins: number;
    receipts: HydratedReceipt[];
  };
}

export interface TapbackPoliticsSlide extends SlideBase {
  kind: 'tapback-politics';
  comedian: { name: string; laughsPer100: number; totalLaughs: number };
  voidScreamer: { name: string; reactionRatePct: number; totalSent: number };
  secretHater?: { name: string; dislikesAndQuestions: number };
  lopsidedPair: {
    fromName: string;
    toName: string;
    given: number;
    returned: number;
    tapbackLabel: string;
  };
}

export interface SecretOneOnOneSlide extends SlideBase {
  kind: 'secret-one-on-one';
  memberA: string;
  memberB: string;
  pairSharePct: number;
  longestRally: number;
  receipts: HydratedReceipt[];
}

export interface ZeroContextSlide extends SlideBase {
  kind: 'zero-context';
  receipts: (HydratedReceipt & {
    exhibitLabel: string;
    forensicNote: string;
  })[];
}

export interface TopPhotosSlide extends SlideBase {
  kind: 'top-photos';
  photos: HydratedPhotoReceipt[];
}

export interface ChatErasSlide extends SlideBase {
  kind: 'chat-eras';
  eras: {
    range: string;
    title: string;
    summary: string;
    catchphrase: string;
    messageVolume: number;
  }[];
}

export interface RunningGagsSlide extends SlideBase {
  kind: 'running-gags';
  gags: {
    phrase: string;
    count: number;
    topOffender: string;
    sharePct: number;
    context: string;
  }[];
}

export interface ThreeAmDemonSlide extends SlideBase {
  kind: 'three-am-demon';
  culpritName: string;
  lateNightPct: number;
  lateNightCount: number;
  peakLateHour: string;
  receipts: HydratedReceipt[];
}

export interface LinkSpammerSlide extends SlideBase {
  kind: 'link-spammer';
  culpritName: string;
  platformLabel: string;
  totalSent: number;
  ignoredCount: number;
  ignoreRatePct: number;
  domainBreakdown: { domain: string; count: number }[];
  receipt?: HydratedReceipt;
}

export interface DirtyDeleterSlide extends SlideBase {
  kind: 'dirty-deleter';
  cowardName: string;
  retractedCount: number;
  editorName: string;
  editedCount: number;
  totalRetracted: number;
  leaderboard: { name: string; retracted: number; edited: number }[];
}

export interface OneWordMerchantSlide extends SlideBase {
  kind: 'one-word-merchant';
  merchantName: string;
  oneWordPct: number;
  topWords: { word: string; count: number }[];
  essayWriterName: string;
  avgWordsPerMsg: number;
}

export interface YapVsGhostSlide extends SlideBase {
  kind: 'yap-vs-ghost';
  yapKing: { name: string; count: number; sharePct: number };
  ghost: {
    name: string;
    silentDays: number;
    comebackReceipt?: HydratedReceipt;
  };
}

export interface WildestStoryItem {
  id: string;
  rank: number;
  title: string;
  dateLabel: string;
  protagonist: string;
  recap: string;
  receipts: HydratedReceipt[];
}

export interface WildestStoriesSlide extends SlideBase {
  kind: 'wildest-stories';
  stories: WildestStoryItem[];
}

export interface LeftOnCricketsSlide extends SlideBase {
  kind: 'left-on-crickets';
  receipts: (HydratedReceipt & {
    silenceDuration: string;
    note: string;
  })[];
}

export type WrappedSlide =
  | OpenerSlide
  | MacroChaosSlide
  | CastGridSlide
  | DiagnosisSlide
  | TheIncidentSlide
  | AgedLikeMilkSlide
  | DelusionIndexSlide
  | RoomKillerMonologueSlide
  | TapbackPoliticsSlide
  | SecretOneOnOneSlide
  | ZeroContextSlide
  | TopPhotosSlide
  | ChatErasSlide
  | RunningGagsSlide
  | ThreeAmDemonSlide
  | LinkSpammerSlide
  | DirtyDeleterSlide
  | OneWordMerchantSlide
  | YapVsGhostSlide
  | LeftOnCricketsSlide
  | WildestStoriesSlide;

export type SlideKind = WrappedSlide['kind'];

export interface MemberForensics {
  id: string;
  name: string;
  messageCount: number;
  sharePct: number;
  avgWordsPerMsg: number;
  oneWordPct: number;
  topOneWords: { word: string; count: number }[];
  allCapsCount: number;
  allCapsPct: number;
  lateNightCount: number;
  lateNightPct: number;
  medianReplySecs: number | null;
  daytimeRoomKills: number;
  daytimeRoomKillRatePct: number;
  longestMonologueCount: number;
  longestMonologueMins: number;
  longestSilentDays: number;
  retractedCount: number;
  editedCount: number;
  voiceNoteCount: number;
  linksSent: number;
  linksIgnored: number;
  laughsReceived: number;
  laughsPer100: number;
  totalTapbacksReceived: number;
  reactionRatePct: number;
  tapbacksGiven: number;
  dislikesAndQuestionsGiven: number;
  signatureWords: { word: string; count: number; sharePct: number }[];
}

export interface ForensicDossier {
  year: number;
  totalMessages: number;
  activeDays: number;
  longestStreakDays: number;
  peakHour: number;
  peakHourLabel: string;
  peakDayOfWeek: string;
  monthlyCounts: { month: string; count: number }[];
  heatmap7x24: number[][];
  topSpikeDays: {
    date: string;
    displayDate: string;
    count: number;
    zScore: number;
    multiplier: number;
  }[];
  linkDomains: { domain: string; count: number; ignoredCount: number }[];
  tapbackPairs: {
    fromName: string;
    toName: string;
    total: number;
    loves: number;
    laughs: number;
  }[];
  replyPairs: {
    memberA: string;
    memberB: string;
    exchanges: number;
    sharePct: number;
    longestRally: number;
  }[];
  totalRetracted: number;
  totalEdited: number;
  totalVoiceNotes: number;
  totalAttachments: number;
  members: MemberForensics[];
}

export interface WrappedPayload {
  chatId: string;
  chatName: string;
  source?: ChatSource;
  isDemo: boolean;
  year: number;
  generatedAt: string;
  pipelineUsed: PipelineMode;
  modelUsed: string;
  /** Stored Gemini Interactions API ID (enables stateful follow-up Q&A via previous_interaction_id) */
  interactionId?: string;
  cast: CastMember[];
  slides: WrappedSlide[];
  forensics: ForensicDossier;
}

export interface ChatParticipant {
  handleId: string;
  displayName: string;
  isResolved: boolean;
  isMe?: boolean;
  avatarUrl?: string;
}

export interface ChatListItem {
  chatId: string;
  displayName: string;
  source?: ChatSource;
  messageCount2026: number;
  lastMessageAt: string;
  participants: ChatParticipant[];
  hasCachedWrapped: boolean;
}

export interface HealthStatus {
  ok: boolean;
  hasFullDiskAccess: boolean;
  hasContactsAccess: boolean;
  hasGeminiKey: boolean;
  geminiKeySource: string;
  chatDbPath: string;
  error?: string;
  hasWhatsAppAccess?: boolean;
  wacliCliInstalled?: boolean;
  wacliDbPath?: string;
  whatsAppGroupCount2026?: number;
  whatsAppError?: string;
}
